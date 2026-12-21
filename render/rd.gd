class_name Rd
## Renderizador wireframe do original ("RENDERIZADOR WIREFRAME" + "NAVES E OBJETOS"): STY, mkCam, tc, seg/wseg,
## face, flush, sky, dproj, drawWorld, drawObs, drawArchAt, MODELS/mkModel, shipBasis, drawTrail, drawShip,
## nameTags, drawOct. Mesma matemática do JS; a projeção dos traços é feita na GPU (shaders/lines.gdshader):
## - a parte fixa do mundo (pista, paredes, grade, torres, montanhas) vira MultiMesh uma vez por pista (buildStatic),
##   em pedaços que são ligados/desligados pela distância da câmera;
## - o que se mexe (naves, obstáculos, itens, faíscas) é escrito a cada quadro num buffer (wseg -> D);
## - as faces translúcidas das naves (face/FB) são projetadas na CPU e pintadas em modo aditivo.

const STY := {rail=['#ff3d7f',1.7,1],wall=['#9a6cff',1.1,1],rib=['#4b2f9e',1,0],grid=['#2a1858',1,0],pylon=['#3c2577',1,0],mount=['#4a2a8a',1.2,0],
 boost=['#ffe14d',2,1],tun=['#2ff0c8',1.3,1],start=['#ffffff',2,1],warn=['#ff9a2e',2,1],conn=['#2ff0c8',1.4,0],hi=['#ffffff',2.2,1],end=['#2ff0c8',2.2,1],
 item=['#2ff0c8',1.6,1],mine=['#ff9a2e',1.6,1],missile=['#ff4d6d',2,1],laser=['#ff6bff',3,1],emp=['#7da8ff',2,1],shield=['#7df9ff',1.3,1],flame=['#ffb347',2,1],spark=['#fff2a8',1.5,1],
 lane=['#6a4bd6',1,0],field=['#6fe3ff',1.8,1],canopy=['#bff6ff',1.3,1],navR=['#ff3355',2.6,1],navG=['#3dff8a',2.6,1],strobe=['#ffffff',3,1],nozzle=['#ff7ad9',1.6,1],core=['#cfe8ff',2.4,1],bflame=['#59b8ff',2.4,1],smoke=['#8a7fa8',1.4,0],chase=['#ffd6e6',2.6,1],truss=['#34217a',1,0],post=['#5b3fb0',1.1,0],lamp=['#ffd27a',2.2,1],arch=['#2ff0c8',1.6,1],tower=['#3a2272',1,0],driftB=['#4db8ff',2,1],driftO=['#ff9a2e',2.2,1],driftP=['#d36bff',2.4,1],charge=['#5dff9a',1.6,1],ghost=['#e8e0ff',1.2,0],obs=['#ff5d5d',2,1],rough=['#a8642a',1,0],div=['#ff3d7f',1.6,1],cp=['#ffe14d',2,1],towerHi=['#5d3bb0',1,0],beacon=['#ff4d6d',2.2,1]}
const ALPHA := [1, .55, .25]
static var _sty := {}

## [Color, largura, brilho] do estilo (cores de nave usam a própria cor, 1,7 px, com brilho — como STY[key]||[key,1.7,1])
static func sty(key: String) -> Array:
	var s = _sty.get(key)
	if s != null: return s
	var d = STY.get(key)
	if d == null: d = [key, 1.7, 1]
	s = [Color.html(d[0]), float(d[1]), int(d[2])]
	_sty[key] = s
	return s

# ---------- câmera ----------
class Cam extends RefCounted:
	var pos: Vector3; var f: Vector3; var r: Vector3; var u: Vector3
	var cx: float; var cy: float; var foc: float; var vx: float; var vy: float; var vw: float; var vh: float
	var far := 800.0; var cock := 0

static func mkCam(pos: Vector3, look: Vector3, up: Vector3, vx: float, vy: float, vw: float, vh: float, fov: float) -> Cam:
	var f := Trk.vnorm(look - pos); var r := f.cross(up)
	if r.length() < 1e-4: r = f.cross(Vector3(0, 0, 1))
	r = Trk.vnorm(r); var u := r.cross(f)
	var c := Cam.new(); c.pos = pos; c.f = f; c.r = r; c.u = u; c.cx = vx + vw / 2; c.cy = vy + vh / 2
	c.foc = vh / 2 / tan(fov / 2); c.vx = vx; c.vy = vy; c.vw = vw; c.vh = vh; c.far = 800
	return c

static func tc(c: Cam, p: Vector3) -> Vector3:
	var d := p - c.pos
	return Vector3(d.dot(c.r), d.dot(c.u), d.dot(c.f))

static func dproj(c: Cam, d: Vector3):
	var z := d.dot(c.f)
	if z < .05: return null
	return Vector3(c.cx + d.dot(c.r) / z * c.foc, c.cy - d.dot(c.u) / z * c.foc, z)

# ---------- buffers de traços ----------
## 16 floats por segmento: A.xyz, B.xyz, largura, código | r,g,b,a | anim, param, 0, 0
class Buf extends RefCounted:
	var a := PackedFloat32Array()
	var n := 0
	## bloco pronto (molde de nave): cópia direta, sem laço em GDScript
	func add_tmpl(t: PackedFloat32Array) -> void:
		a.resize(n * 16); a.append_array(t); n += t.size() / 16
	func add(A: Vector3, B: Vector3, s: Array, code: int, anim := 0, prm := 0.0) -> void:
		var o := n * 16
		if o + 16 > a.size(): a.resize(maxi(4096, a.size() * 2))
		var k: Color = s[0]
		a[o] = A.x; a[o + 1] = A.y; a[o + 2] = A.z; a[o + 3] = B.x; a[o + 4] = B.y; a[o + 5] = B.z; a[o + 6] = s[1]; a[o + 7] = code + s[2]
		a[o + 8] = k.r; a[o + 9] = k.g; a[o + 10] = k.b; a[o + 11] = 1.0; a[o + 12] = anim; a[o + 13] = prm; a[o + 14] = slot; a[o + 15] = 0.0
		n += 1
	var slot := 0.0

static var D: Buf = Buf.new()     # buffer dinâmico da vista atual
static var FB: Array = []         # faces da vista atual: [PackedVector2Array, Color]
static var NOW := 0.0

## seg do JS recebia pontos já na câmera; aqui todo traço é no mundo (a GPU projeta). bk = faixa de distância forçada.
static func wseg(_c, p: Vector3, q: Vector3, key: String, bk := -1) -> void:
	D.add(p, q, sty(key), (bk + 1) * 2 if bk >= 0 else 0)
static func seg(c, p: Vector3, q: Vector3, key: String, bk := -1) -> void: wseg(c, p, q, key, bk)

## face translúcida (preenchimento aditivo): pontos no mundo
static func face(c: Cam, P: Array, col: Color, al: float) -> void:
	if G.LEVE: return
	var o := PackedVector2Array()
	for w in P:
		var q := tc(c, w)
		if q.z < .5: return
		o.append(Vector2(c.cx + q.x / q.z * c.foc, c.cy - q.y / q.z * c.foc))
	FB.append([o, Color(col.r, col.g, col.b, al)])

# ---------- malha fixa do mundo ----------
class Chunk extends RefCounted:
	var mm: MultiMesh; var c := Vector3.ZERO; var rad := 1e9; var always := false

static var QUAD: ArrayMesh = null
static func quad() -> ArrayMesh:
	if QUAD == null:
		var arr := []; arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX] = PackedVector2Array([Vector2(-.5, -.5), Vector2(.5, -.5), Vector2(.5, .5), Vector2(-.5, .5)])
		arr[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
		QUAD = ArrayMesh.new()
		QUAD.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, Mesh.ARRAY_FLAG_USE_2D_VERTICES)
		QUAD.custom_aabb = AABB(Vector3(-1e6, -1e6, -1), Vector3(2e6, 2e6, 2))
	return QUAD

static func mk_mm(b: Buf) -> MultiMesh:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_2D; mm.use_colors = true; mm.use_custom_data = true
	mm.mesh = quad(); mm.instance_count = maxi(1, b.n)
	var a := b.a
	if a.size() != mm.instance_count * 16:
		a = a.slice(0, b.n * 16) if b.n > 0 else PackedFloat32Array([0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0])
	mm.buffer = a
	if b.n == 0: mm.visible_instance_count = 0
	mm.custom_aabb = AABB(Vector3(-1e6, -1e6, -1), Vector3(2e6, 2e6, 2))
	return mm

static func _chunk(b: Buf, always := false) -> Chunk:
	var ch := Chunk.new(); ch.mm = mk_mm(b); ch.always = always
	if not always and b.n > 0:
		var lo := Vector3(1e9, 1e9, 1e9); var hi := -lo
		for i in b.n:
			var o := i * 16
			var A := Vector3(b.a[o], b.a[o + 1], b.a[o + 2]); var B := Vector3(b.a[o + 3], b.a[o + 4], b.a[o + 5])
			lo = lo.min(A).min(B); hi = hi.max(A).max(B)
		ch.c = (lo + hi) / 2; ch.rad = (hi - lo).length() / 2
	return ch

## parte fixa de drawWorld (montanhas, grade, torres, pista e enfeites). o.builder/o.hi/o.grid como no JS.
static func buildStatic(T: Trk.TrackT, o := {}) -> Array:
	var chunks := []
	var gy := T.minY - 24
	var C := 8   # código de corte por distância (far)
	# montanhas
	var b := Buf.new()
	var nm := T.mount.size()
	for i in nm:
		var a: Vector3 = T.mount[i]; var c2: Vector3 = T.mount[(i + 1) % nm]
		b.add(a, c2, sty('mount'), 2 * 2)
		if i % 3 == 0: b.add(a, Vector3(a.x, gy, a.z), sty('mount'), 3 * 2)
	chunks.append(_chunk(b, true))
	# grade do chão (o shader recorta o quadrado em volta da câmera, como o JS)
	b = Buf.new()
	var st: float = o.get("grid", 80); var ext: float = o.get("ext", 900.0) + st
	var x0: float = floor((T.box[0] - ext) / st) * st; var x1: float = ceil((T.box[1] + ext) / st) * st
	var z0: float = floor((T.box[2] - ext) / st) * st; var z1: float = ceil((T.box[3] + ext) / st) * st
	var gs := sty('grid')
	var x := x0
	while x <= x1 + .1:
		var z := z0
		while z < z1 - .1:
			b.add(Vector3(x, gy, z), Vector3(x, gy, z + st), gs, 0, 4, st); z += st
		x += st
	var z := z0
	while z <= z1 + .1:
		x = x0
		while x < x1 - .1:
			b.add(Vector3(x, gy, z), Vector3(x + st, gy, z), gs, 0, 4, st); x += st
		z += st
	chunks.append(_chunk(b, true))
	# torres da cidade
	if true:
		b = Buf.new()
		var TW := sty('tower'); var TH := sty('towerHi'); var BC := sty('beacon')
		for t in T.towers:
			var w: float = t.w; var top: float = gy + t.h
			var bs := [[t.x - w, t.z - w], [t.x + w, t.z - w], [t.x + w, t.z + w], [t.x - w, t.z + w]]
			for q in 4:
				var p: Array = bs[q]; var oo: Array = bs[(q + 1) % 4]
				var cc := 16
				b.add(Vector3(p[0], gy, p[1]), Vector3(p[0], top, p[1]), TW, cc)
				b.add(Vector3(p[0], top, p[1]), Vector3(oo[0], top, oo[1]), TH, cc)
				var y := gy + 28
				while y < top - 8:
					b.add(Vector3(p[0], y, p[1]), Vector3(oo[0], y, oo[1]), TW, cc); y += 28
			b.add(Vector3(t.x, top, t.z), Vector3(t.x, top + t.h * .15 + 6, t.z), TH, 16)
			var bp := Vector3(t.x, top + t.h * .15 + 6, t.z)
			b.add(bp + Vector3(-1.5, 0, 0), bp + Vector3(1.5, 0, 0), BC, 16, 3, t.ph); b.add(bp + Vector3(0, -1.5, 0), bp + Vector3(0, 1.5, 0), BC, 16, 3, t.ph)
		chunks.append(_chunk(b, true))
	# pista
	var N := T.N; var P := T.P; var R := T.R; var U := T.U; var F := T.F
	var builder: bool = o.get("builder", false); var hi: int = o.get("hi", -999)
	var CH := 256
	var i0 := 0
	var RAIL := sty('rail'); var WALL := sty('wall'); var RIB := sty('rib'); var WARN := sty('warn'); var TRUSS := sty('truss')
	var LANE := sty('lane'); var CHASE := sty('chase'); var HI := sty('hi'); var CONN := sty('conn')
	while i0 < N:
		b = Buf.new()
		for i in range(i0, mini(N, i0 + CH)):
			var j := (i + 1) % N
			var key := 'conn' if (T.piece[i] == -1 and builder) else ('hi' if T.piece[i] == hi else 'rail')
			var KS: Array = CONN if key == 'conn' else (HI if key == 'hi' else RAIL)
			var KC := C + (32 if key == 'conn' else 0)
			var fli := T.fl[i]; var noL := fli & 2; var nw := fli & 8
			var hw := T.W[i] / 2; var hj := T.W[j] / 2
			var li := P[i] - R[i] * hw; var ri := P[i] + R[i] * hw; var lj := P[j] - R[j] * hj; var rj := P[j] + R[j] * hj
			var wh := 1.7
			var tli := li + U[i] * wh; var tri := ri + U[i] * wh; var tlj := lj + U[j] * wh; var trj := rj + U[j] * wh
			if not T.gap[i] and not T.gap[j]:
				if not noL: b.add(li, lj, KS, KC)
				b.add(ri, rj, WARN if nw else KS, C if nw else KC)
				if nw: b.add(li, lj, WARN, C)
				if key != 'conn' and not nw:
					if not noL: b.add(tli, tlj, WALL, C)
					b.add(tri, trj, WALL, C)
				if i % 4 == 0:
					if noL: b.add(P[i], ri, RIB, C)
					else: b.add(li, ri, HI if key == 'hi' else RIB, C)
				if i % 8 == 0 and key != 'conn' and not nw and not noL:
					b.add(li, tli, WALL, C); b.add(ri, tri, WALL, C)
					var k4 := (i + 4) % N
					if not T.gap[k4]:
						var h4 := T.W[k4] / 2
						var l4 := P[k4] - R[k4] * h4; var r4 := P[k4] + R[k4] * h4
						b.add(li, l4 + U[k4] * wh, TRUSS, C); b.add(tli, l4, TRUSS, C); b.add(ri, r4 + U[k4] * wh, TRUSS, C); b.add(tri, r4, TRUSS, C)
				if i % 6 < 3 and key != 'conn': b.add(P[i], P[j], LANE, C)
				if key == 'rail':
					b.add(li, lj, CHASE, C, 1, i); b.add(ri, rj, CHASE, C, 1, i)
			if T.gap[i] != T.gap[j]: b.add(li, ri, WARN, C); b.add(tli, tri, WARN, C)
			if (fli & 2) != (T.fl[j] & 2): b.add(li, P[i], WARN, C)
			var p := P[i]; var Ri := R[i]; var Ui := U[i]; var Fi := F[i]
			if fli:
				var hw3 := T.W[i] / 2
				if fli & 1:
					b.add(p + Ui * 1.8, P[j] + U[j] * 1.8, sty('div'), C)
					if i % 4 == 0: b.add(p, p + Ui * 1.8, sty('div'), C)
				if (fli & 32) and i % 5 == 0:
					var c0 := p - Ri * (hw3 / 2) + Ui * .15; var tip := c0 + Fi * 3
					b.add(c0 - Ri * 4, tip, sty('boost'), C); b.add(tip, c0 + Ri * 4, sty('boost'), C)
				if (fli & 4) and i % 3 == 0:
					for q in range(1, 4):
						var c0 := p + Ri * (hw3 * q / 4)
						b.add(c0 - Fi * 1.5, c0 + Fi * 1.5 + Ri * 2, sty('rough'), C)
				if fli & 16:
					var xb := hw3 - 17
					if i % 2 == 0: b.add(p + Ri * xb, P[j] + R[j] * xb, sty('charge'), C)
					if i % 10 == 0:
						var cc := p + Ri * (hw3 - 8.5) + Ui * .3
						b.add(cc - Fi * 2, cc + Fi * 2, sty('charge'), C); b.add(cc - Ri * 2, cc + Ri * 2, sty('charge'), C)
				if (fli & 8) and i % 6 == 0:
					b.add(p - Ri * hw3, p - Ri * hw3 + Ui * .8, sty('obs'), C); b.add(p + Ri * hw3, p + Ri * hw3 + Ui * .8, sty('obs'), C)
			if T.boost[i] and i % 5 == 0:
				var c0 := p + Ui * .15; var tip := c0 + Fi * 3
				b.add(c0 - Ri * 4, tip, sty('boost'), C); b.add(tip, c0 + Ri * 4, sty('boost'), C)
			if T.tunnel[i] and i % 5 == 0:
				var rr := T.W[i] * .72; var cc := p + Ui * 3; var pr = null
				for q in 9:
					var an := q / 8.0 * PI * 2; var pt := cc + Ri * (cos(an) * rr) + Ui * (sin(an) * rr * .8)
					if pr != null: b.add(pr, pt, sty('tun'), C)
					pr = pt
			if i < 3:
				var wi := T.W[i]
				for q in range(-3, 4):
					var zz := q * wi / 7
					if (q + i) % 2 == 0: b.add(p + Ri * zz, p + Ri * (zz + wi / 7), sty('start'), C)
				if i == 0:
					var t := p + Ui * 9
					b.add(p - Ri * (wi / 2), t - Ri * (wi / 2), sty('start'), C); b.add(p + Ri * (wi / 2), t + Ri * (wi / 2), sty('start'), C); b.add(t - Ri * (wi / 2), t + Ri * (wi / 2), sty('start'), C)
			if i % 24 == 0 and Ui.y > .6 and p.y - gy > 4:
				var hw4 := T.W[i] * .42
				b.add(p - Ri * hw4, Vector3(p.x - Ri.x * hw4, gy, p.z - Ri.z * hw4), sty('pylon'), C)
				b.add(p + Ri * hw4, Vector3(p.x + Ri.x * hw4, gy, p.z + Ri.z * hw4), sty('pylon'), C)
				b.add(p - Ri * hw4, Vector3(p.x + Ri.x * hw4, (p.y + gy) / 2, p.z + Ri.z * hw4), sty('pylon'), C)
			if builder: continue
			var hw2 := T.W[i] / 2
			if i % 36 == 18 and Ui.y > .5 and not T.gap[i] and not T.tunnel[i]:
				for sd in [-1, 1]:
					var base = p + Ri * (sd * (hw2 + .6)) + Ui * 1.7; var top = base + Ui * 8; var arm = top + Ri * (-sd * 3.2)
					b.add(base, top, sty('post'), C); b.add(top, arm, sty('post'), C)
					b.add(arm - Fi * .9, arm + Fi * .9, sty('lamp'), C, 2, i); b.add(arm, arm - Ui * .7, sty('lamp'), C, 2, i)
			if ((T.arch[i] and i % 7 == 0) or (i % 150 == 75 and Ui.y > .5 and not T.tunnel[i])) and not T.gap[i]:
				var pr = null; var ah := T.W[i] * .62
				for q in 9:
					var an := q / 8.0 * PI; var pt := p + Ri * (cos(an) * (hw2 + 1.2)) + Ui * (1.7 + sin(an) * ah)
					if pr != null: b.add(pr, pt, sty('arch'), C)
					pr = pt
				b.add(p + Ri * (hw2 + 1.2), p + Ri * (hw2 + 1.2) + Ui * 1.7, sty('arch'), C); b.add(p - Ri * (hw2 + 1.2), p - Ri * (hw2 + 1.2) + Ui * 1.7, sty('arch'), C)
			if absf(T.K[i]) > .011 and i % 9 == 0 and not T.gap[i]:
				var sd := 1 if T.K[i] < 0 else -1; var cc := p + Ri * (sd * (hw2 + .4)) + Ui * 3.6; var tip := cc - Ri * (sd * 1.6)
				b.add(tip, cc + Ui * 1.4, WARN, C); b.add(tip, cc - Ui * 1.4, WARN, C)
		chunks.append(_chunk(b))
		i0 += CH
	return chunks

# ---------- partes dinâmicas ----------
static func drawObs(c: Cam, T: Trk.TrackT, t: float) -> void:
	for ob in T.obs:
		var f := Trk.fr(T, ob.s)
		if (f.p - c.pos).length() > c.far: continue
		var o := Trk.obsState(ob, t, f.w)
		if ob.type == 'gate':
			var a = f.p + f.R * (o.c - o.hw); var b = f.p + f.R * (o.c + o.hw); var h := f.U * 6
			wseg(c, a, a + h, 'obs'); wseg(c, b, b + h, 'obs'); wseg(c, a + h, b + h, 'obs'); wseg(c, a, b + h, 'obs'); wseg(c, b, a + h, 'obs'); wseg(c, a, b, 'obs')
		elif ob.type == 'pend':
			var pv := f.p + f.U * 16; var bp = f.p + f.R * o.c + f.U * 2.2
			wseg(c, pv + f.R * (-f.w / 2), pv + f.R * (f.w / 2), 'post'); wseg(c, pv, bp, 'obs'); drawOct(c, bp, f.F, f.U, f.R, t * 4, 'obs', 2)
		elif ob.type == 'slot':
			var Hh := 13.0; var hw2 := f.w / 2
			var Pf := func(d: float, y: float) -> Vector3: return f.p + f.R * d + f.U * y
			for ab in [[-hw2, o.c - o.hw], [o.c + o.hw, hw2]]:
				var a: float = ab[0]; var bb: float = ab[1]
				wseg(c, Pf.call(a, 0), Pf.call(bb, 0), 'obs'); wseg(c, Pf.call(a, Hh), Pf.call(bb, Hh), 'obs'); wseg(c, Pf.call(a, 0), Pf.call(a, Hh), 'obs')
				var xx := a
				while xx < bb - 1:
					var x2 := minf(bb, xx + 7)
					wseg(c, Pf.call(xx, 0), Pf.call(x2, Hh), 'obs'); wseg(c, Pf.call(xx, Hh), Pf.call(x2, 0), 'obs'); xx += 7
			wseg(c, Pf.call(o.c - o.hw, 0), Pf.call(o.c - o.hw, Hh), 'field'); wseg(c, Pf.call(o.c + o.hw, 0), Pf.call(o.c + o.hw, Hh), 'field'); wseg(c, Pf.call(o.c - o.hw, Hh), Pf.call(o.c + o.hw, Hh), 'obs')
		else:
			var base = f.R * (ob.side * f.w / 2); var fc = f.R * o.face
			for dd in [[-2.5, 0], [2.5, 0], [-2.5, 4], [2.5, 4]]:
				wseg(c, f.p + base + f.F * dd[0] + f.U * dd[1], f.p + fc + f.F * dd[0] + f.U * dd[1], 'obs')
			for dz in [-2.5, 2.5]: wseg(c, f.p + fc + f.F * dz, f.p + fc + f.F * dz + f.U * 4, 'obs')

static func drawArchAt(c: Cam, T: Trk.TrackT, s: float, key: String) -> void:
	var f := Trk.fr(T, s); var hw := f.w / 2 + 1.2; var pr = null
	for q in 11:
		var an := q / 10.0 * PI; var pt := f.p + f.R * (cos(an) * hw) + f.U * (1.7 + sin(an) * f.w * .7)
		if pr != null: wseg(c, pr, pt, key)
		pr = pt

const OCT := [Vector3(0, 1.6, 0), Vector3(0, -1.6, 0), Vector3(1.2, 0, 0), Vector3(-1.2, 0, 0), Vector3(0, 0, 1.2), Vector3(0, 0, -1.2)]
const OCTE := [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]]
static func drawOct(c, pos: Vector3, F: Vector3, U: Vector3, R: Vector3, a: float, key: String, sc: float) -> void:
	var ca := cos(a); var sa := sin(a); var Vv := []
	for v in OCT:
		var x: float = v.x * ca - v.z * sa; var z: float = v.x * sa + v.z * ca
		Vv.append(pos + F * (x * sc) + U * (v.y * sc) + R * (z * sc))
	for e in OCTE: wseg(c, Vv[e[0]], Vv[e[1]], key)

# ---------- naves ----------
const SHIP := [Vector3(3.4, .35, 0), Vector3(-2, 0, -2.1), Vector3(-2, 0, 2.1), Vector3(-1.5, .55, 0), Vector3(-2.3, 1.5, 0), Vector3(-.4, -.35, 0), Vector3(-1.3, .25, -.9), Vector3(-1.3, .25, .9), Vector3(.6, .75, 0)]
const SHIPE := [[0, 1], [0, 2], [1, 6], [6, 3], [3, 7], [7, 2], [0, 8], [8, 3], [3, 4], [4, 8], [0, 5], [5, 1], [5, 2], [1, 2]]
const MNAMES := ['Flecha', 'Catamarã', 'Agulha', 'Manta', 'Martelo']

## casco em seções (loft), vidro da cabine, asas e aletas, bocais dos motores, luzes de navegação
static func mkModel() -> Dictionary: return {V=[], E=[], F=[], eng=[], nav=[], strobe=null}
static func m_loft(m: Dictionary, st: Array, n: int, kind := "") -> void:
	var b: int = m.V.size()
	for s in st:
		for i in n:
			var a := float(i) / n * PI * 2
			m.V.append(Vector3(s[0], (s[3] if s.size() > 3 else 0.0) + sin(a) * s[2], (s[4] if s.size() > 4 else 0.0) + cos(a) * s[1]))
	for k in st.size():
		for i in n:
			var p := b + k * n + i; var q := b + k * n + (i + 1) % n
			if st[k][1] > 0: m.E.append([p, q, 2 if kind == 'g' else 0])
			if k < st.size() - 1:
				m.E.append([p, p + n, 2 if kind == 'g' else (1 if i % 2 else 0)]); m.F.append([[p, q, q + n, p + n], 1 if kind == 'g' else 0])
static func m_poly(m: Dictionary, pts: Array, mirror := false, rib = null) -> void:
	var go := func(Pp: Array) -> void:
		var b: int = m.V.size()
		for p in Pp: m.V.append(Vector3(p[0], p[1], p[2]))
		for i in Pp.size(): m.E.append([b + i, b + (i + 1) % Pp.size(), 0])
		if rib != null: m.E.append([b + rib[0], b + rib[1], 1])
		var idx := []
		for i in Pp.size(): idx.append(b + i)
		m.F.append([idx, 0])
	go.call(pts)
	if mirror:
		var mp := []
		for p in pts: mp.append([p[0], p[1], -p[2]])
		mp.reverse(); go.call(mp)
static func m_ring(m: Dictionary, x: float, y: float, z: float, r: float, n: int, kind := 0) -> void:
	var b: int = m.V.size()
	for i in n:
		var a := float(i) / n * PI * 2; m.V.append(Vector3(x, y + sin(a) * r, z + cos(a) * r))
	for i in n: m.E.append([b + i, b + (i + 1) % n, kind])
static func m_line(m: Dictionary, p: Array, q: Array, k := 0) -> void:
	var b: int = m.V.size(); m.V.append(Vector3(p[0], p[1], p[2])); m.V.append(Vector3(q[0], q[1], q[2])); m.E.append([b, b + 1, k])

static var MODELS: Array = []
static var SHIPS: Array = [Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D()]        # base de cada nave neste quadro (vaga = r.id), usada pelo shader
static var TMPL := {}               # moldes de traços por modelo/cor/longe/vaga

static func _tmpl(M: Dictionary, mi: int, col: String, far: bool, slot: int) -> PackedFloat32Array:
	var key := "%d|%s|%d|%d" % [mi, col, 1 if far else 0, slot]
	if TMPL.has(key): return TMPL[key]
	var b := Buf.new(); b.slot = slot + 1
	var Vm: PackedVector3Array = M.Vm
	for e in M.E:
		if far and e[2] == 1: continue
		b.add(Vm[e[0]], Vm[e[1]], sty('canopy' if e[2] == 2 else col), (1 + 1) * 2 if e[2] == 1 else 0)
	for e in M.eng:
		var pr = null; var pi = null
		for q in 11:
			var a := q / 10.0 * PI * 2; var ca := cos(a); var sa := sin(a)
			var pt := Vector3(e[0], e[1] - .45 + sa * e[3] * .88, e[2] + ca * e[3] * .88); var ip := Vector3(e[0], e[1] - .45 + sa * e[3] * .45, e[2] + ca * e[3] * .45)
			if pr != null:
				b.add(pr, pt, sty('nozzle'), 2)
				if not far: b.add(pi, ip, sty('core'), 2)
			pr = pt; pi = ip
	var t := b.a.slice(0, b.n * 16)
	TMPL[key] = t
	return t
static func models() -> Array:
	if not MODELS.is_empty(): return MODELS
	var m := mkModel()  # 0 Flecha
	m_loft(m, [[4.4,0,0,.4],[3.2,.38,.3,.4],[1.4,.72,.5,.42],[-1,.82,.56,.46],[-2.4,.66,.5,.46],[-2.8,.52,.44,.46]], 8)
	m_loft(m, [[2.5,0,0,.82],[1.8,.3,.24,.86],[.7,.36,.3,.92],[-.4,.22,.16,.86]], 6, 'g')
	m_poly(m, [[.7,.38,-.7],[-2.1,.32,-3.6],[-2.7,.32,-3.6],[-2.4,.38,-.75]], true, [0, 2])
	m_poly(m, [[-1.3,.95,-.42],[-2.5,2.1,-.8],[-2.95,2.1,-.8],[-2.75,.95,-.46]], true)
	m_ring(m, -2.85, .46, 0, .44, 10); m.eng.append([-2.9, .46, 0, .44]); m.nav.append_array([[-2.55, .32, -3.6, 'navR'], [-2.55, .32, 3.6, 'navG']]); m.strobe = [-2.9, 2.1, -.8]
	MODELS.append(m)
	m = mkModel()  # 1 Catamarã
	for z in [-1.7, 1.7]: m_loft(m, [[3.6,0,0,.42,z],[2.7,.32,.32,.42,z],[0,.44,.44,.42,z],[-2.7,.42,.42,.42,z],[-3,.36,.36,.42,z]], 8)
	m_loft(m, [[2.6,0,0,.72],[1.8,.42,.36,.76],[-.4,.46,.42,.76],[-1.5,.22,.2,.72]], 6, 'g')
	m_poly(m, [[.9,.46,-1.7],[.9,.46,1.7],[-1.7,.46,1.7],[-1.7,.46,-1.7]], false, [0, 2])
	m_poly(m, [[-.5,.42,-2.1],[-2.1,.32,-3.4],[-2.6,.32,-3.4],[-2.3,.42,-2.1]], true)
	for z in [-1.7, 1.7]:
		m_ring(m, -3.05, .42, z, .36, 8); m.eng.append([-3.1, .42, z, .36])
	m.nav.append_array([[-2.4, .32, -3.4, 'navR'], [-2.4, .32, 3.4, 'navG']]); m.strobe = [-1.5, .9, 0]
	MODELS.append(m)
	m = mkModel()  # 2 Agulha com anel
	m_loft(m, [[5.2,0,0,.5],[3.2,.32,.32,.52],[0,.5,.5,.56],[-2.6,.55,.55,.56],[-3,.42,.42,.56]], 8)
	m_loft(m, [[1.6,0,0,.98],[1,.24,.2,1.02],[-.3,.26,.24,1.06],[-1.1,.14,.12,1]], 6, 'g')
	m_ring(m, -1.3, .56, 0, 2.2, 16); m_ring(m, -1.6, .56, 0, 2.2, 16, 1)
	for q in 4:
		var a := q / 4.0 * PI * 2 + PI / 4
		m_line(m, [-1.3, .56 + sin(a) * .5, cos(a) * .5], [-1.3, .56 + sin(a) * 2.2, cos(a) * 2.2])
		m.eng.append([-1.75, .56 + sin(a) * 2.2, cos(a) * 2.2, .22]); m_ring(m, -1.7, .56 + sin(a) * 2.2, cos(a) * 2.2, .22, 6)
	m_ring(m, -3.05, .56, 0, .42, 10); m.eng.append([-3.1, .56, 0, .42]); m.nav.append_array([[-1.3, .56, -2.2, 'navR'], [-1.3, .56, 2.2, 'navG']]); m.strobe = [-1.3, 2.76, 0]
	MODELS.append(m)
	m = mkModel()  # 3 Manta
	var top := [[3.4,.42,0],[1.6,.42,-1.9],[-.5,.36,-3.8],[-2.3,.34,-3.6],[-1.8,.4,-1.4],[-2.5,.44,0],[-1.8,.4,1.4],[-2.3,.34,3.6],[-.5,.36,3.8],[1.6,.42,1.9]]
	m_poly(m, top)
	var bot := []
	for p in top: bot.append([p[0] - .1, p[1] - .22, p[2] * .96])
	m_poly(m, bot)
	for i in [0, 2, 3, 7, 8]: m_line(m, top[i], [top[i][0] - .1, top[i][1] - .22, top[i][2] * .96], 1)
	m_line(m, [1.6, .42, -1.9], [-1.8, .4, -1.4], 1); m_line(m, [1.6, .42, 1.9], [-1.8, .4, 1.4], 1)
	m_loft(m, [[2.7,0,0,.46],[1.5,.5,.42,.5],[-1,.56,.46,.5],[-2.3,.3,.3,.48]], 8)
	m_loft(m, [[1.6,0,0,.92],[1,.3,.24,.96],[-.2,.3,.26,1],[-.9,.18,.14,.96]], 6, 'g')
	for z in [-1.1, 0, 1.1]:
		m_ring(m, -2.4, .42, z, .3, 8); m.eng.append([-2.45, .42, z, .3])
	m.nav.append_array([[-2.3, .34, -3.6, 'navR'], [-2.3, .34, 3.6, 'navG']]); m.strobe = [-.5, .98, 0]
	MODELS.append(m)
	m = mkModel()  # 4 Martelo
	m_loft(m, [[3.1,.42,.32,.46],[1.2,.52,.46,.48],[-2,.58,.52,.52],[-3,.46,.42,.52],[-3.2,.36,.34,.52]], 8)
	m_loft(m, [[2.2,0,0,.92],[1.5,.28,.22,.96],[.3,.32,.28,1],[-.6,.18,.14,.96]], 6, 'g')
	m_poly(m, [[4.2,.48,-2.8],[4.2,.48,2.8],[3.1,.48,2.8],[3.1,.48,-2.8]], false, [0, 2])
	m_poly(m, [[4.2,-.1,-2.8],[4.2,1.2,-2.8],[3.1,1.2,-2.8],[3.1,-.1,-2.8]], true)
	m_poly(m, [[-1.6,.5,-.5],[-2.8,.44,-2.1],[-3.2,.44,-2.1],[-2.9,.5,-.5]], true)
	m_poly(m, [[-2,1,0],[-3,2.1,0],[-3.4,2.1,0],[-3.2,1,0]])
	for z in [-.42, .42]:
		m_ring(m, -3.25, .52, z, .3, 8); m.eng.append([-3.3, .52, z, .3])
	m.nav.append_array([[3.65, 1.2, -2.8, 'navR'], [3.65, 1.2, 2.8, 'navG']]); m.strobe = [-3.4, 2.1, 0]
	MODELS.append(m)
	for mm in MODELS:
		var cz := 0.0; var Vm := PackedVector3Array()
		for v in mm.V:
			cz = maxf(cz, v.y); Vm.append(Vector3(v.x, v.y - .45, v.z))
		mm.cz = cz; mm.Vm = Vm
	return MODELS

const HOVER := 2.6
static func hoverOf(r: Dictionary) -> float: return HOVER + minf(1.4, r.v / 70)

## base da nave: posição e eixos (F frente, U cima, R direita), já com derrapagem, inclinação, giro de 90° e nariz
static func shipBasis(r: Dictionary, T: Trk.TrackT) -> Dictionary:
	var fm := Trk.fr(T, r.s); var F := fm.F; var U := fm.U; var R := fm.R
	var yaw: float = -r.psi * .35 - r.drift * .25 + (r.spinA if r.spin > 0 else 0.0)
	if yaw: F = Trk.vrot(F, U, yaw); R = Trk.vrot(R, U, yaw)
	var roll: float = r.bankA + r.knA + r.wob * sin(r.wobT * 17); r.bank = roll
	if roll: U = Trk.vrot(U, F, roll); R = Trk.vrot(R, F, roll)
	var pit: float = r.pit
	if pit: F = Trk.vrot(F, R, pit); U = Trk.vrot(U, R, pit)
	var pos = fm.p + fm.R * r.d + fm.U * (hoverOf(r) + r.h + r.hb + sin(r.bob * .6) * .38 + sin(r.bob * 1.7) * .12)
	return {pos=pos, F=F, U=U, R=R, fm=fm}

static func drawTrail(c: Cam, r: Dictionary) -> void:
	var t: Array = r.trail
	if t.size() < 2: return
	var pz := tc(c, t[0]).z
	for k in range(1, t.size()):
		var f := float(k) / t.size(); var cz := tc(c, t[k]).z
		if pz > 7 and cz > 7: wseg(c, t[k - 1], t[k], r.col, 1 if f > .5 else 2)
		pz = cz

static func drawShip(c: Cam, r: Dictionary, T: Trk.TrackT) -> void:
	var B: Dictionary
	if r.fall > 0: B = {pos=r.fp, F=r.fF, U=r.fU, R=Trk.vnorm(r.fF.cross(r.fU))}
	else: B = shipBasis(r, T)
	var dist: float = (B.pos - c.pos).length()
	if dist > c.far: return
	if r.inv > 0 and int(floor(r.inv * 12)) % 2: return
	var M: Dictionary = models()[r.model % 5]; var sc: float = r.sc * 1.45
	var Bp: Vector3 = B.pos; var BF: Vector3 = B.F; var BU: Vector3 = B.U; var BR: Vector3 = B.R
	var X := Transform3D(Basis(BF * sc, BU * sc, BR * sc), Bp)
	var Wf := func(v: Vector3) -> Vector3: return X * Vector3(v.x, v.y - .45, v.z)
	var far: bool = dist > c.far * .5
	# arestas do casco + anéis dos bocais: molde pronto no espaço do modelo (a GPU aplica a base da nave, SHIPS[vaga])
	var slot: int = r.id % 10
	SHIPS[slot] = X
	D.add_tmpl(_tmpl(M, r.model % 5, r.col, far, slot))
	if not far and not G.LEVE:
		var Vv: PackedVector3Array = X * M.Vm
		var rc := Color.html(r.col); var cg := Color.html('#bff6ff')
		var cx := Transform3D(Basis(c.r, c.u, c.f).transposed(), Vector3.ZERO) * Transform3D(Basis.IDENTITY, -c.pos)
		var Q: PackedVector3Array = cx * Vv
		for f in M.F:
			var o := PackedVector2Array(); var ok := true
			for i in f[0]:
				var q := Q[i]
				if q.z < .5: ok = false; break
				o.append(Vector2(c.cx + q.x / q.z * c.foc, c.cy - q.y / q.z * c.foc))
			if ok: FB.append([o, Color(cg.r, cg.g, cg.b, .16) if f[1] else Color(rc.r, rc.g, rc.b, .07)])
	if r.pers == 'chefe':
		var t: Vector3 = Bp + BU * (4.6 * sc / 1.45)
		for q in 3:
			var x := (q - 1) * 1.2
			wseg(c, t + BR * (x - .6), t + BR * x + BU * 1.2, r.col); wseg(c, t + BR * x + BU * 1.2, t + BR * (x + .6), r.col)
	if r.fall > 0: return
	# luzes de navegação e estrobo
	var blink := sin(NOW * 6 + r.id) > -.2
	if blink:
		for n in M.nav:
			var p: Vector3 = Wf.call(Vector3(n[0], n[1], n[2]))
			wseg(c, p - BR * .25, p + BR * .25, n[3], 0); wseg(c, p - BU * .25, p + BU * .25, n[3], 0)
	if M.strobe != null and fmod(NOW * 1.3 + r.id * .37, 1.0) < .08:
		var p: Vector3 = Wf.call(Vector3(M.strobe[0], M.strobe[1], M.strobe[2]))
		wseg(c, p - BR * .5, p + BR * .5, 'strobe', 0); wseg(c, p - BU * .5, p + BU * .5, 'strobe', 0)
	# motores: bocal, chama externa tremulante, núcleo azul, diamantes de choque e faíscas
	var bst: bool = r.boost > 0; var thr := maxf(.25, minf(1.4, r.thrL * .75 + r.v / 200))
	for e in M.eng:
		var ctr: Vector3 = Wf.call(Vector3(e[0], e[1], e[2])); var rr: float = e[3] * sc; var big := 1.0 if e[3] > .3 else .7
		var fk := .85 + randf() * .3; var ln := (1.2 + thr * 3 + (3.5 if bst else 0.0)) * fk * big
		var tip := ctr + BF * (-ln); var cl := ln * .5; var ctip := ctr + BF * (-cl); var fk2 := 'bflame' if bst else 'flame'
		var pr = null; var pi = null
		for q in 11:
			var a := q / 10.0 * PI * 2; var ca := cos(a); var sa := sin(a)
			var pt := ctr + BU * (sa * rr * .88) + BR * (ca * rr * .88); var ip := ctr + BU * (sa * rr * .45) + BR * (ca * rr * .45)
			if q < 10 and not far:
				var w := rr * .35 * (randf() - .5); var tp := tip + BU * w + BR * (rr * .35 * (randf() - .5))
				if q % 2 == 0: wseg(c, pt, tp, fk2, 1)
				elif q % 5 == 1: wseg(c, ip, ctip, 'core', 0)
			pr = pt; pi = ip
		wseg(c, ctr, ctip, 'core', 0); wseg(c, ctip, tip, fk2, 0)
		if not far and (thr > .6 or bst):
			var nd := 4 if bst else (3 if thr > 1 else 2)
			for k in range(1, nd + 1):
				var dc := ctr + BF * (-ln * (.18 + k * .17)); var dr := rr * (.62 - k * .09) * (1 + .15 * sin(NOW * 40 + k))
				var pU := dc + BU * dr; var pR := dc + BR * dr; var pD := dc - BU * dr; var pL := dc - BR * dr
				for xy in [[pU, pR], [pR, pD], [pD, pL], [pL, pU]]: wseg(c, xy[0], xy[1], 'core' if bst else 'nozzle', 1)
		if not far and dist < 120 and randf() < (.45 if bst else (.12 if thr > .9 else .03)):
			G.race.fx.append({p=tip, v=BF * (-(20 + randf() * 25)) + Vector3((randf() - .5) * 8, (randf() - .5) * 8, (randf() - .5) * 8), l=.25 + randf() * .25, c='boost' if bst else 'spark'})
	var fm: Trk.Fm = B.get("fm")
	# reflexo na pista
	if not far and not r.air and fm != null:
		var cc: Vector3 = fm.p + fm.R * r.d + fm.U * .12; var pr = null
		for q in 13:
			var a := q / 12.0 * PI * 2; var pt := cc + fm.F * (cos(a) * 3.4 * sc / 1.45) + fm.R * (sin(a) * 2.2 * sc / 1.45)
			if pr != null: wseg(c, pr, pt, r.col, 2)
			pr = pt
	if r.field > 0 and not far and fm != null:
		var base: Vector3 = fm.p + fm.R * r.d + fm.U * .2; var top: Vector3 = Wf.call(Vector3.ZERO)
		for k in 3:
			var f := fmod(NOW * 2.2 + k / 3.0, 1.0); var cc := base.lerp(top, f); var rr := (3.2 - f * 1.6) * sc / 1.45; var pr = null
			for q in 15:
				var a := q / 14.0 * PI * 2; var pt := cc + fm.F * (cos(a) * rr * 1.3) + fm.R * (sin(a) * rr)
				if pr != null: wseg(c, pr, pt, 'field', 0 if r.field > .4 else 1)
				pr = pt
	# feixes antigravidade até a pista
	if not far and fm != null:
		var hgt: float = HOVER + r.h + r.hb
		if hgt < 9:
			for z in [-1.6, 1.6]:
				for x in [1.2, -1.8]:
					if randf() < .35: continue
					var top: Vector3 = Wf.call(Vector3(x, .2, z)); var bot: Vector3 = fm.p + fm.R * (r.d + z * .9) + fm.F * (x * .9)
					wseg(c, top, bot, r.col, 2)
	# energia baixa: fumaça
	if r.en < 45 and randf() < .25:
		G.race.fx.append({p=Wf.call(Vector3(-1.5, .8, 0)), v=Vector3((randf() - .5) * 4, 4 + randf() * 4, (randf() - .5) * 4), l=.6, c='smoke'})
	# escudo: três anéis girando
	if r.shield > 0:
		var rad := 4.6 * sc / 1.45
		for k in 3:
			var ax := Trk.vrot(BU, BF, k * 1.05 + r.bob * .7); var bx := Trk.vnorm(ax.cross(BF)); var pr = null
			for q in 17:
				var a := q / 16.0 * PI * 2; var pt := Bp + BF * (cos(a) * rad) + bx * (sin(a) * rad * .7)
				if pr != null: wseg(c, pr, pt, 'shield')
				pr = pt
	if r.human and G.race.humans > 1:
		var t: Vector3 = Bp + BU * 4.4
		wseg(c, t + BR * -.8, t + BU * -1, r.col); wseg(c, t + BR * .8, t + BU * -1, r.col)

static func nameTags(c: Cam, me) -> void:
	Cv.text_align = 'center'; Cv.font(600, 12); Cv.shadow_color = 'rgba(0,0,0,.9)'; Cv.shadow_blur = 4
	for r in G.race.racers:
		if r == me or r.out or r.fall > 0: continue
		var B := shipBasis(r, G.race.T); var q := tc(c, B.pos + B.U * (4.2 * r.sc))
		if q.z < 4 or q.z > 90: continue
		var x := c.cx + q.x / q.z * c.foc; var y := c.cy - q.y / q.z * c.foc
		if x < c.vx or x > c.vx + c.vw or y < c.vy or y > c.vy + c.vh: continue
		Cv.alpha = minf(1, (90 - q.z) / 30); Cv.fill_style = r.col; Cv.fill_text(r.name, x, y)
	Cv.alpha = 1; Cv.shadow_blur = 0; Cv.text_align = 'left'

# ---------- céu ----------
const PD := Vector3(0.5622, 0.3066, -0.7973)   # vnorm([.55,.3,-.78])
static var STARS: Array = []
static func _stars() -> void:
	for i in 220:
		var a := randf() * PI * 2; var y := randf() * .9 + .05; var rr := sqrt(1 - y * y)
		STARS.append([Vector3(cos(a) * rr, y, sin(a) * rr), randf()])

static func sky(ci: CanvasItem, c: Cam) -> void:
	if STARS.is_empty(): _stars()
	var PDn := Trk.vnorm(Vector3(.55, .3, -.78)); var PA := Trk.vnorm(PDn.cross(Vector3(0, 1, 0))); var PB := PA.cross(PDn); var MD := Trk.vnorm(Vector3(-.7, .42, .58))
	# degradê #05030f → #0d0626 (60%) → #1a0838
	var x0 := c.vx; var x1 := c.vx + c.vw; var y0 := c.vy; var ym := c.vy + c.vh * .6; var y1 := c.vy + c.vh
	var c0 := Color.html('#05030f'); var c1 := Color.html('#0d0626'); var c2 := Color.html('#1a0838')
	ci.draw_polygon(PackedVector2Array([Vector2(x0, y0), Vector2(x1, y0), Vector2(x1, ym), Vector2(x0, ym)]), PackedColorArray([c0, c0, c1, c1]))
	ci.draw_polygon(PackedVector2Array([Vector2(x0, ym), Vector2(x1, ym), Vector2(x1, y1), Vector2(x0, y1)]), PackedColorArray([c1, c1, c2, c2]))
	var sk := Color.html('#cfc2ff')
	var step := 2 if G.LEVE else 1
	for si in range(0, STARS.size(), step):
		var s: Array = STARS[si]; var d: Vector3 = s[0]
		var z := d.dot(c.f)
		if z < .05: continue
		var sx := c.cx + d.dot(c.r) / z * c.foc; var sy := c.cy - d.dot(c.u) / z * c.foc
		if sx < c.vx or sx > c.vx + c.vw or sy < c.vy or sy > c.vy + c.vh: continue
		ci.draw_rect(Rect2(sx, sy, 1.4, 1.4), Color(sk.r, sk.g, sk.b, .3 + s[1] * .6))
	var pc = dproj(c, PDn)
	if pc != null:
		var pr: float = c.foc * .15 / pc.z; var ctr := Vector2(pc.x, pc.y)
		_radial(ci, ctr, pr * .5, pr * 7, [[0.0, Color(150 / 255.0, 50 / 255.0, 210 / 255.0, .22)], [.5, Color(90 / 255.0, 20 / 255.0, 160 / 255.0, .08)], [1.0, Color(0, 0, 0, 0)]], c)
		ci.draw_circle(ctr, pr, Color.html('#0b0420'), true, -1.0, true)
		var bandc := Color(1, 122 / 255.0, 89 / 255.0, .35)
		for k in range(-4, 5):
			var pts := PackedVector2Array(); var cc := ctr + Vector2(0, k * pr * .22); var ro := -.25
			for q in 65:
				var a := q / 64.0 * TAU; var ex := cos(a) * pr; var ey := sin(a) * pr * .08
				var p := cc + Vector2(ex * cos(ro) - ey * sin(ro), ex * sin(ro) + ey * cos(ro))
				if p.distance_to(ctr) <= pr:
					pts.append(p)
				else:
					if pts.size() > 1: ci.draw_polyline(pts, bandc, 1.0, true)
					pts = PackedVector2Array()
			if pts.size() > 1: ci.draw_polyline(pts, bandc, 1.0, true)
		var circ := PackedVector2Array()
		for q in 97: circ.append(ctr + Vector2(cos(q / 96.0 * TAU), sin(q / 96.0 * TAU)) * pr)
		var orange := Color.html('#ff7a59')
		glow_line(ci, circ, orange, 1.6, 12, orange)
		var ring := PackedVector2Array(); var ringc := Color(1, 190 / 255.0, 120 / 255.0, .8)
		for q in 49:
			var a := q / 48.0 * PI * 2; var d := Trk.vnorm(PDn + PA * (cos(a) * .34) + PB * (sin(a) * .1)); var pp = dproj(c, d)
			if pp == null or (sin(a) < 0 and Vector2(pp.x - pc.x, pp.y - pc.y).length() < pr):
				if ring.size() > 1: glow_line(ci, ring, ringc, 1.3, 12, orange)
				ring = PackedVector2Array(); continue
			ring.append(Vector2(pp.x, pp.y))
		if ring.size() > 1: glow_line(ci, ring, ringc, 1.3, 12, orange)
	var mc = dproj(c, MD)
	if mc != null:
		var mr: float = c.foc * .035 / mc.z; var mk := Color(200 / 255.0, 220 / 255.0, 1, .7)
		ci.draw_arc(Vector2(mc.x, mc.y), mr, 0, TAU, 48, mk, 1.2, true)
		ci.draw_arc(Vector2(mc.x + mr * .35, mc.y - mr * .2), mr * .8, 0, TAU, 48, mk, 1.2, true)

## traço com halo (shadowBlur do canvas aproximado em camadas)
static func glow_line(ci: CanvasItem, pts: PackedVector2Array, col: Color, w: float, blur: float, sh: Color) -> void:
	if not G.LEVE:
		for L in [[0.5, 0.22], [1.0, 0.12], [1.8, 0.05]]:
			ci.draw_polyline(pts, Color(sh.r, sh.g, sh.b, sh.a * L[1]), w + blur * L[0], true)
	ci.draw_polyline(pts, col, w, true)

## degradê radial do canvas (createRadialGradient com o mesmo centro), recortado no retângulo da vista
static func _radial(ci: CanvasItem, ctr: Vector2, r0: float, r1: float, stops: Array, c: Cam) -> void:
	var n := 40; var rings := 10
	var colat := func(t: float) -> Color:
		if t <= stops[0][0]: return stops[0][1]
		for i in range(1, stops.size()):
			if t <= stops[i][0]:
				var a: Array = stops[i - 1]; var b: Array = stops[i]
				return (a[1] as Color).lerp(b[1], (t - a[0]) / (b[0] - a[0]))
		return stops[stops.size() - 1][1]
	# disco interno (cor do primeiro ponto)
	var inner := PackedVector2Array(); var ic: Color = stops[0][1]
	for q in n: inner.append(ctr + Vector2(cos(q * TAU / n), sin(q * TAU / n)) * r0)
	ci.draw_colored_polygon(inner, ic)
	for k in rings:
		var ta := float(k) / rings; var tb := float(k + 1) / rings
		var ra := r0 + (r1 - r0) * ta; var rb := r0 + (r1 - r0) * tb
		var ca: Color = colat.call(ta); var cb: Color = colat.call(tb)
		var pts := PackedVector2Array(); var cols := PackedColorArray(); var idx := PackedInt32Array()
		for q in n + 1:
			var d := Vector2(cos(q * TAU / n), sin(q * TAU / n))
			pts.append(ctr + d * ra); pts.append(ctr + d * rb); cols.append(ca); cols.append(cb)
		for q in n:
			var o := q * 2
			idx.append_array([o, o + 1, o + 3, o, o + 3, o + 2])
		RenderingServer.canvas_item_add_triangle_array(ci.get_canvas_item(), idx, pts, cols)
