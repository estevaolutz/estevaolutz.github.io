class_name Rd
## Renderizador (nomes do original: STY, mkCam, tc, wseg, drawObs, drawArchAt, drawOct, shipBasis, drawTrail, drawShip,
## nameTags). Desde a rodada visual de 21/12/2026 o mundo é 3D de verdade (Scene.world), com profundidade:
## - buildStatic monta os traços fixos da pista em MultiMesh (shaders/lines3d.gdshader);
## - wseg (traço), glow (luz com corpo, em metros) e panel (película) escrevem o que muda por quadro na vista atual;
## - superfícies fixas estão em render/solid.gd, naves em render/ships.gd, partículas em render/fx.gd.

const STY := {rail=['#ff3d7f',1.7,1],wall=['#9a6cff',1.1,1],rib=['#4b2f9e',1,0],grid=['#2a1858',1,0],pylon=['#3c2577',1,0],mount=['#4a2a8a',1.2,0],
 boost=['#ffe14d',2,1],tun=['#2ff0c8',1.3,1],start=['#ffffff',2,1],warn=['#ff9a2e',2,1],conn=['#2ff0c8',1.4,0],hi=['#ffffff',2.2,1],end=['#2ff0c8',2.2,1],
 item=['#2ff0c8',1.6,1],mine=['#ff9a2e',1.6,1],missile=['#ff4d6d',2,1],laser=['#ff6bff',3,1],emp=['#7da8ff',2,1],shield=['#7df9ff',1.3,1],flame=['#ffb347',2,1],spark=['#fff2a8',1.5,1],
 lane=['#6a4bd6',1,0],field=['#6fe3ff',1.8,1],canopy=['#bff6ff',1.3,1],navR=['#ff3355',2.6,1],navG=['#3dff8a',2.6,1],strobe=['#ffffff',3,1],nozzle=['#ff7ad9',1.6,1],core=['#cfe8ff',2.4,1],bflame=['#59b8ff',2.4,1],smoke=['#8a7fa8',1.4,0],chase=['#ffd6e6',2.6,1],truss=['#34217a',1,0],post=['#5b3fb0',1.1,0],lamp=['#ffd27a',2.2,1],arch=['#2ff0c8',1.6,1],tower=['#3a2272',1,0],driftB=['#4db8ff',2,1],driftO=['#ff9a2e',2.2,1],driftP=['#d36bff',2.4,1],charge=['#5dff9a',1.6,1],ghost=['#e8e0ff',1.2,0],gBronze=['#e8935a',1.3,0],gPrata=['#dfe6ff',1.3,0],gOuro=['#ffd84a',1.4,1],obs=['#ff5d5d',2,1],rough=['#a8642a',1,0],div=['#ff3d7f',1.6,1],cp=['#ffe14d',2,1],towerHi=['#5d3bb0',1,0],beacon=['#ff4d6d',2.2,1]}
const ALPHA := [1, .55, .25]
static var _sty := {}
static func set_sty(key: String, hexc: String) -> void:
	var d: Array = STY[key]; _sty[key] = [Color.html(hexc), float(d[1]), int(d[2])]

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
	var far := 800.0; var cock := 0; var fov := 1.0

static func mkCam(pos: Vector3, look: Vector3, up: Vector3, vx: float, vy: float, vw: float, vh: float, fov: float) -> Cam:
	var f := Trk.vnorm(look - pos); var r := f.cross(up)
	if r.length() < 1e-4: r = f.cross(Vector3(0, 0, 1))
	r = Trk.vnorm(r); var u := r.cross(f)
	var c := Cam.new(); c.pos = pos; c.f = f; c.r = r; c.u = u; c.cx = vx + vw / 2; c.cy = vy + vh / 2
	c.fov = fov; c.foc = vh / 2 / tan(fov / 2); c.vx = vx; c.vy = vy; c.vw = vw; c.vh = vh; c.far = 800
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
		a[o + 8] = k.r; a[o + 9] = k.g; a[o + 10] = k.b; a[o + 11] = 1.0; a[o + 12] = anim; a[o + 13] = prm; a[o + 14] = slot; a[o + 15] = nor
		n += 1
	var slot := 0.0
	var nor := 0.0        # marca de piso: normal da pista em octaedro de 5+5 bits (Rd.oct5); 0 = traço comum

static var D: Buf = Buf.new()     # traços da vista atual
static var GL: Buf = Buf.new()    # luzes com corpo da vista atual
static var PAN: Array = []        # películas da vista atual: [a, b, c, d, cor, lisa]
static var VIEW = null
static var NOW := 0.0
const BIG := AABB(Vector3(-1e5, -1e5, -1e5), Vector3(2e5, 2e5, 2e5))

## normal em 10 bits, para o sombreador esconder marcas de piso vistas por baixo
static func oct5(n: Vector3) -> float:
	var q := n / (absf(n.x) + absf(n.y) + absf(n.z)); var v := Vector2(q.x, q.z)
	if q.y < 0: v = Vector2((1 - absf(q.z)) * (1.0 if q.x >= 0 else -1.0), (1 - absf(q.x)) * (1.0 if q.z >= 0 else -1.0))
	return 1.0 + roundf((v.x * .5 + .5) * 31) * 32 + roundf((v.y * .5 + .5) * 31)
## o ponto da pista (centro p, normal U) está virado para a câmera? O que fica apoiado no avesso não se desenha
static func frente(c, p: Vector3, U: Vector3) -> bool: return (c.pos - p).dot(U) > 0

## traço no mundo. bk = faixa de brilho forçada (0 forte, 1 média, 2 fraca)
static func wseg(_c, p: Vector3, q: Vector3, key: String, bk := -1) -> void:
	D.add(p, q, sty(key), (bk + 1) * 2 if bk >= 0 else 0)
static func seg(c, p: Vector3, q: Vector3, key: String, bk := -1) -> void: wseg(c, p, q, key, bk)

## luz com corpo: tipo 0 chama, 1 faixa, 2 bola, 3 bola com risco de lente, 4 fumaça. w, w2 em metros; hot 0..1 = miolo branco
static func glow(p: Vector3, q: Vector3, w: float, kind: int, col: Color, al: float, hot := .6, w2 := 0.0, sd := 0.0) -> void:
	var a := GL.a; var o := GL.n * 16
	if o + 16 > a.size(): a.resize(maxi(4096, a.size() * 2))
	a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = q.x; a[o + 4] = q.y; a[o + 5] = q.z; a[o + 6] = w; a[o + 7] = kind
	a[o + 8] = col.r; a[o + 9] = col.g; a[o + 10] = col.b; a[o + 11] = al; a[o + 12] = hot; a[o + 13] = w2; a[o + 14] = sd; a[o + 15] = 0.0
	GL.a = a; GL.n += 1

## película translúcida (4 pontos)
static func panel(a: Vector3, b: Vector3, c: Vector3, d: Vector3, col: Color, smooth := 0.0) -> void: PAN.append([a, b, c, d, col, smooth])

static func ring(ctr: Vector3, X: Vector3, Y: Vector3, r: float, n: int, key: String, bk := -1) -> void:
	var pr := ctr + X * r
	for q in range(1, n + 1):
		var a := q * TAU / n; var pt := ctr + X * (cos(a) * r) + Y * (sin(a) * r); wseg(null, pr, pt, key, bk); pr = pt

static var _lmats: Array = []
static func line_mats() -> Array:
	if _lmats.is_empty():
		for g in 2:
			var m := Solid._mat("lines3d"); m.set_shader_parameter("pass_glow", 1.0 - g); m.render_priority = 2 + g; _lmats.append(m)
	return _lmats
static var _gmat: ShaderMaterial = null
static func glow_mat() -> ShaderMaterial:
	if _gmat == null: _gmat = Solid._mat("glow3d"); _gmat.render_priority = 4
	return _gmat
static func line_uniforms(far: float, now: float, px: float) -> void:
	for m in _lmats:
		m.set_shader_parameter("far", far); m.set_shader_parameter("now", now); m.set_shader_parameter("pxs", px); m.set_shader_parameter("ships", SHIPS)
		m.set_shader_parameter("halo_far", [.22, .4, .6][Q.level()])
	_gmat.set_shader_parameter("now", now); _gmat.set_shader_parameter("far", far)

# ---------- malha fixa do mundo ----------
class Chunk extends RefCounted:
	var mm: MultiMesh; var c := Vector3.ZERO; var rad := 1e9; var always := false

static var QUAD: ArrayMesh = null
static func quad() -> ArrayMesh:
	if QUAD == null:
		var arr := []; arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-.5, -.5, 0), Vector3(.5, -.5, 0), Vector3(.5, .5, 0), Vector3(-.5, .5, 0)])
		arr[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
		QUAD = ArrayMesh.new(); QUAD.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr); QUAD.custom_aabb = BIG
	return QUAD

static func new_mm() -> MultiMesh:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_2D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = quad(); return mm

static func mk_mm(b: Buf) -> MultiMesh:
	var mm := new_mm(); mm.instance_count = maxi(1, b.n)
	var a := b.a.slice(0, b.n * 16)
	if b.n == 0: a.resize(16); mm.visible_instance_count = 0
	mm.buffer = a; mm.custom_aabb = BIG
	return mm

static func _chunk(b: Buf, always := false) -> Chunk:
	var ch := Chunk.new(); ch.mm = mk_mm(b); ch.always = always
	if not always and b.n > 0:
		var lo := Vector3(1e9, 1e9, 1e9); var hi := -lo
		for i in b.n:
			var o := i * 16
			var A := Vector3(b.a[o], b.a[o + 1], b.a[o + 2]); var B := Vector3(b.a[o + 3], b.a[o + 4], b.a[o + 5])
			lo = lo.min(A).min(B); hi = hi.max(A).max(B)
		ch.c = (lo + hi) / 2; ch.rad = (hi - lo).length() / 2; ch.mm.custom_aabb = AABB(lo - Vector3.ONE * 4, hi - lo + Vector3.ONE * 8)
	return ch

## traços fixos (cristas, arestas dos prédios, trilhos e enfeites). Grade, costelas, faixas e treliças agora são
## desenhadas por pixel nos shaders do piso e do chão.
static func buildStatic(T: Trk.TrackT, o := {}, ridge := PackedVector3Array(), tw: Array = []) -> Array:
	var chunks := []
	var gy := T.minY - 24
	var C := 8   # código de corte por distância (far)
	var b := Buf.new()
	for i in ridge.size(): b.add(ridge[i], ridge[(i + 1) % ridge.size()], sty('mount'), 3 * 2)
	chunks.append(_chunk(b, true))
	b = Buf.new()
	for t in tw: Cons.tracos(b, t.planta, Cons.xf(t, gy), t.ph)
	chunks.append(_chunk(b, true))
	# pista
	var N := T.N; var P := T.P; var R := T.R; var U := T.U; var F := T.F
	var CH := 256
	var i0 := 0
	var RAIL := sty('rail'); var WALL := sty('wall'); var RIB := sty('rib'); var WARN := sty('warn'); var TRUSS := sty('truss')
	var LANE := sty('lane'); var CHASE := sty('chase')
	while i0 < N:
		b = Buf.new()
		for i in range(i0, mini(N, i0 + CH)):
			var j := (i + 1) % N
			var KS: Array = RAIL; var KC := C
			var fli := T.fl[i]; var noL := fli & 2; var nw := fli & 8
			var hw := T.W[i] / 2; var hj := T.W[j] / 2
			var li := P[i] - R[i] * hw; var ri := P[i] + R[i] * hw; var lj := P[j] - R[j] * hj; var rj := P[j] + R[j] * hj
			var wh := 1.7
			var tli := li + U[i] * wh; var tri := ri + U[i] * wh; var tlj := lj + U[j] * wh; var trj := rj + U[j] * wh
			if not T.gap[i] and not T.gap[j]:
				if not noL: b.add(li, lj, KS, KC)
				b.add(ri, rj, WARN if nw else KS, C if nw else KC)
				if nw: b.add(li, lj, WARN, C)
				if not nw:
					if not noL: b.add(tli, tlj, WALL, C)
					b.add(tri, trj, WALL, C)
			if T.gap[i] != T.gap[j]: b.add(li, ri, WARN, C); b.add(tli, tri, WARN, C)
			if (fli & 2) != (T.fl[j] & 2): b.add(li, P[i], WARN, C)
			var p := P[i]; var Ri := R[i]; var Ui := U[i]; var Fi := F[i]
			if fli:
				var hw3 := T.W[i] / 2
				if fli & 1:
					b.add(p + Ui * 1.8, P[j] + U[j] * 1.8, sty('div'), C)
					if i % 4 == 0: b.add(p, p + Ui * 1.8, sty('div'), C)
				b.nor = oct5(Ui)
				if (fli & 32) and i % 5 == 0:
					var c0 := p - Ri * (hw3 / 2) + Ui * .15; var tip := c0 + Fi * 3
					b.add(c0 - Ri * 4, tip, sty('boost'), C); b.add(tip, c0 + Ri * 4, sty('boost'), C)
				if fli & 16:
					var xb := hw3 - 17
					b.add(p + Ri * xb + Ui * .1, P[j] + R[j] * xb + U[j] * .1, sty('charge'), C)
					if i % 10 == 0:
						var cc := p + Ri * (hw3 - 8.5) + Ui * .3
						b.add(cc - Fi * 2, cc + Fi * 2, sty('charge'), C); b.add(cc - Ri * 2, cc + Ri * 2, sty('charge'), C)
				b.nor = 0.0
				if (fli & 8) and i % 6 == 0:
					b.add(p - Ri * hw3, p - Ri * hw3 + Ui * .8, sty('obs'), C); b.add(p + Ri * hw3, p + Ri * hw3 + Ui * .8, sty('obs'), C)
			if T.boost[i] and i % 5 == 0:
				b.nor = oct5(Ui)
				var c0 := p + Ui * .15; var tip := c0 + Fi * 3
				b.add(c0 - Ri * 4, tip, sty('boost'), C); b.add(tip, c0 + Ri * 4, sty('boost'), C)
			b.nor = 0.0
			if T.tunnel[i] and i % 12 == 0:
				var rr := T.W[i] * .72; var cc := p + Ui * 3; var pr = null
				for q in 25:
					var an := q / 24.0 * PI * 2; var pt := cc + Ri * (cos(an) * rr) + Ui * (sin(an) * rr * .8)
					if pr != null: b.add(pr, pt, sty('tun'), C)
					pr = pt
			if i < 3:
				var wi := T.W[i]
				if i == 0:
					var t := p + Ui * 11
					for k in 2:
						var tt := t + Ui * (2.6 * k + 0.0); b.add(tt - Ri * (wi / 2), tt + Ri * (wi / 2), sty('start'), C)
					for k in 16: b.add(t + Ri * (wi * (k / 16.0 - .5)), t + Ri * (wi * ((k + 1) / 16.0 - .5)) + Ui * 2.6, sty('wall'), C)
					b.add(p - Ri * (wi / 2), t - Ri * (wi / 2), sty('start'), C); b.add(p + Ri * (wi / 2), t + Ri * (wi / 2), sty('start'), C); b.add(t - Ri * (wi / 2), t + Ri * (wi / 2), sty('start'), C)
			if i % 24 == 0 and Ui.y > .6 and p.y - gy > 4:
				var hw4 := T.W[i] * .42
				for sd in [-1, 1]:
					var tp3: Vector3 = p + Ri * (hw4 * sd); var free := true
					for k in range(0, N, 8):       # pilar não atravessa a pista que passa embaixo
						var dy: float = tp3.y - P[k].y
						if dy < 5: continue
						var dx: float = P[k].x - tp3.x; var dz: float = P[k].z - tp3.z; var lim := T.W[k] / 2 + 7
						if dx * dx + dz * dz < lim * lim: free = false; break
					if free and not Tema.t.has("vazio"): b.add(tp3, Vector3(tp3.x, gy, tp3.z), sty('pylon'), C)
			var hw2 := T.W[i] / 2
			if i % 36 == 18 and Ui.y > .5 and not T.gap[i] and not T.tunnel[i]:
				for sd in [-1, 1]:
					var base = p + Ri * (sd * (hw2 + .6)) + Ui * 1.7; var top = base + Ui * 8; var arm = top + Ri * (-sd * 3.2)
					b.add(base, top, sty('post'), C); b.add(top, arm, sty('post'), C)
					b.add(arm - Fi * .9, arm + Fi * .9, sty('lamp'), C, 2, i); b.add(arm, arm - Ui * .7, sty('lamp'), C, 2, i)
			if ((T.arch[i] and i % 7 == 0) or (i % 150 == 75 and Ui.y > .5 and not T.tunnel[i])) and not T.gap[i]:
				var pr = null; var ah := T.W[i] * .62
				for q in 25:
					var an := q / 24.0 * PI; var pt := p + Ri * (cos(an) * (hw2 + 1.2)) + Ui * (1.7 + sin(an) * ah)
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
			wseg(c, a, a + h, 'obs'); wseg(c, b, b + h, 'obs'); wseg(c, a + h, b + h, 'obs'); wseg(c, a, b + h, 'obs'); wseg(c, b, a + h, 'obs'); wseg(c, a, b, 'obs'); panel(a, b, b + h, a + h, sty('obs')[0])
		elif ob.type == 'pend':
			var pv := f.p + f.U * 16; var bp = f.p + f.R * o.c + f.U * 2.2
			wseg(c, pv + f.R * (-f.w / 2), pv + f.R * (f.w / 2), 'post'); wseg(c, pv, bp, 'obs'); drawOct(c, bp, f.F, f.U, f.R, t * 4, 'obs', 2); glow(bp, bp, 5.5, 2, sty('obs')[0], .7, .5)
		elif ob.type == 'slot':
			var Hh := 13.0; var hw2 := f.w / 2
			var Pf := func(d: float, y: float) -> Vector3: return f.p + f.R * d + f.U * y
			var lc: float = minf(o.c, o.c2); var rc: float = maxf(o.c, o.c2)
			for ab in [[-hw2, lc - o.hw], [lc + o.hw, rc - o.hw], [rc + o.hw, hw2]]:
				var a: float = ab[0]; var bb: float = ab[1]
				wseg(c, Pf.call(a, 0), Pf.call(bb, 0), 'obs'); wseg(c, Pf.call(a, Hh), Pf.call(bb, Hh), 'obs'); wseg(c, Pf.call(a, 0), Pf.call(a, Hh), 'obs')
				panel(Pf.call(a, 0), Pf.call(bb, 0), Pf.call(bb, Hh), Pf.call(a, Hh), sty('obs')[0])
			for sc in [lc, rc]:
				wseg(c, Pf.call(sc - o.hw, 0), Pf.call(sc - o.hw, Hh), 'field'); wseg(c, Pf.call(sc + o.hw, 0), Pf.call(sc + o.hw, Hh), 'field'); wseg(c, Pf.call(sc - o.hw, Hh), Pf.call(sc + o.hw, Hh), 'obs')
				glow(Pf.call(sc, Hh / 2), Pf.call(sc, Hh / 2), 9.0, 2, sty('field')[0], .3, .0)
		else:
			var base = f.R * (ob.side * f.w / 2); var fc = f.R * o.face
			for dd in [[-2.5, 0], [2.5, 0], [-2.5, 4], [2.5, 4]]:
				wseg(c, f.p + base + f.F * dd[0] + f.U * dd[1], f.p + fc + f.F * dd[0] + f.U * dd[1], 'obs')
			for dz in [-2.5, 2.5]: wseg(c, f.p + fc + f.F * dz, f.p + fc + f.F * dz + f.U * 4, 'obs'); panel(f.p + base + f.F * dz, f.p + fc + f.F * dz, f.p + fc + f.F * dz + f.U * 4, f.p + base + f.F * dz + f.U * 4, sty('obs')[0])
			panel(f.p + fc - f.F * 2.5, f.p + fc + f.F * 2.5, f.p + fc + f.F * 2.5 + f.U * 4, f.p + fc - f.F * 2.5 + f.U * 4, sty('obs')[0], 1.0)
			panel(f.p + base - f.F * 2.5 + f.U * 4, f.p + fc - f.F * 2.5 + f.U * 4, f.p + fc + f.F * 2.5 + f.U * 4, f.p + base + f.F * 2.5 + f.U * 4, sty('obs')[0], 1.0)

static func drawArchAt(c: Cam, T: Trk.TrackT, s: float, key: String) -> void:
	var f := Trk.fr(T, s); var hw := f.w / 2 + 1.2; var pr = null
	for q in 25:
		var an := q / 24.0 * PI; var pt := f.p + f.R * (cos(an) * hw) + f.U * (1.7 + sin(an) * f.w * .7)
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
static var MNAMES: Array = Ships.NAMES

static func models() -> Array: return Ships.models()
static var SHIPS: Array = [Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D(), Transform3D()]        # base de cada nave neste quadro (vaga = r.id), usada pelo shader
static var TMPL := {}               # moldes de traços por modelo/cor/longe/vaga
const LSTY := [[1.15, 1], [.75, 0], [.8, 0], [1.2, 1]]

static func _tmpl(M: Dictionary, mi: int, col: String, far: bool, slot: int) -> PackedFloat32Array:
	var key := "%d|%s|%d|%d" % [mi, col, 1 if far else 0, slot]
	if TMPL.has(key): return TMPL[key]
	var b := Buf.new(); b.slot = slot + 1
	var c := Color.html(col); var cl: Color = sty('canopy')[0]
	for e in M.L:
		if far and e[2]: continue
		var k: Array = LSTY[e[2]]
		b.add(e[0], e[1], [cl if e[2] == 2 else (c if e[2] == 0 else c * .72), k[0], k[1]], 2)
	var t := b.a.slice(0, b.n * 16)
	TMPL[key] = t
	return t

const HOVER := 2.6
static func hoverOf(r: Dictionary) -> float: return HOVER + minf(1.4, r.v / 70)

## base da nave: posição e eixos (F frente, U cima, R direita), já com derrapagem, inclinação, giro de 90° e nariz
static func shipBasis(r: Dictionary, T: Trk.TrackT) -> Dictionary:
	var fm := Trk.fr(T, r.s); var F := fm.F; var U := fm.U; var R := fm.R
	var yaw: float = -r.psi * .35 - r.drift * .25 + (r.spinA if (r.spin > 0 and r.hk == '') else 0.0)
	# cada arma derruba de um jeito: míssil = parafuso com meia-volta; mina = cambalhota para trás; laser = curto-circuito, tremendo
	var hu := 0.0; var hy := 0.0; var hpit := 0.0; var hrol := 0.0
	if r.spin > 0 and r.hk != '':
		hu = clampf(1 - r.spin / r.hT, 0, 1); var ez := smoothstep(0.0, 1.0, hu)
		if r.hk == 'missil': hrol = TAU * 2 * ez * r.hs; yaw += TAU * ez * r.hs; hy = sin(PI * hu) * 5.0
		elif r.hk == 'mina': hpit = TAU * ez; hy = sin(PI * hu) * 9.0
		else:
			var q := 1 - hu; yaw += sin(NOW * 61) * .16 * q; hrol = sin(NOW * 47 + 1) * .3 * q; hpit = sin(NOW * 53 + 2) * .1 * q - .12 * sin(PI * hu); hy = -.8 * sin(PI * hu)
	if yaw: F = Trk.vrot(F, U, yaw); R = Trk.vrot(R, U, yaw)
	var roll: float = r.bankA + r.knA + r.wob * sin(r.wobT * 17); r.bank = roll
	if r.evT > 0: roll -= r.evD * TAU * (1 - smoothstep(0.0, 1.0, 1 - r.evT / Race.EVDUR))      # parafuso da evasão
	roll += hrol
	if roll: U = Trk.vrot(U, F, roll); R = Trk.vrot(R, F, roll)
	var pit: float = r.pit + hpit
	if pit: F = Trk.vrot(F, R, pit); U = Trk.vrot(U, R, pit)
	# inclinada (curva ou giro de 90°) a nave sobe o bastante para a ponta da asa passar acima do piso
	var M: Dictionary = Ships.models()[r.model % Ships.N]; var sc: float = r.sc * 1.45
	var y: float = hoverOf(r) + r.h + r.hb + hy + sin(r.bob * .6) * .38 + sin(r.bob * 1.7) * .12
	y = maxf(y, (M.span * absf(sin(roll)) + M.keel * absf(cos(roll))) * sc + .7)
	var pos = fm.p + fm.R * r.d + fm.U * y
	return {pos=pos, F=F, U=U, R=R, fm=fm}

static func drawTrail(c: Cam, r: Dictionary) -> void:
	var t: Array = r.trail; var n := t.size()
	if n < 2: return
	var col := Color.html(r.col); var bst: bool = r.boost > 0
	if bst: col = col.lerp(Color(.45, .8, 1), .5)
	var w: float = (.85 if bst else .5) * r.sc; var me: float = .55 if (r.pi == VIEW.idx and r.human) else 1.0
	for k in range(1, n):
		if tc(c, t[k]).z < 8 or tc(c, t[k - 1]).z < 8: continue
		var f0 := float(k - 1) / n; var f1 := float(k) / n
		glow(t[k - 1], t[k], w * f0, 1, col, f1 * .75 * me, .5 * f1, w * f1)

static func drawShip(c: Cam, r: Dictionary, T: Trk.TrackT) -> void:
	var B: Dictionary
	if r.fall > 0: B = {pos=r.fp, F=r.fF, U=r.fU, R=Trk.vnorm(r.fF.cross(r.fU))}
	else: B = shipBasis(r, T)
	var dist: float = (B.pos - c.pos).length()
	if dist > c.far: return
	if maxf(r.inv, r.gho) > 0 and r.evT <= 0 and r.spin <= 0 and r.fase <= 0 and int(floor(maxf(r.inv, r.gho) * 12)) % 2: return      # piscando = ninguém bate nela
	var M: Dictionary = models()[r.model % Ships.N]; var sc: float = r.sc * 1.45
	var Bp: Vector3 = B.pos; var BF: Vector3 = B.F; var BU: Vector3 = B.U; var BR: Vector3 = B.R
	var X := Transform3D(Basis(BF * sc, BU * sc, BR * sc), Bp)
	var Wf := func(v: Vector3) -> Vector3: return X * Vector3(v.x, v.y - .45, v.z)
	var far: bool = dist > c.far * .3
	var slot: int = r.id % 10; var rc := Color.html(r.col)
	SHIPS[slot] = X
	D.add_tmpl(_tmpl(M, r.model % Ships.N, r.col, far, slot))
	# casco sólido
	var mi: MeshInstance3D = VIEW.ships[slot]
	if mi.mesh != M.mesh: mi.mesh = M.mesh
	mi.transform = X; mi.visible = true
	if mi.get_meta("c", "") != r.col: mi.set_meta("c", r.col); mi.material_override.set_shader_parameter("col", rc)
	mi.material_override.set_shader_parameter("flash", clampf(r.spin * .5, 0, .6) * (.5 + .5 * sin(NOW * 40)) if (r.spin > 0 and r.hk != 'laser') else 0.0)
	mi.material_override.set_shader_parameter("ghost", clampf(r.fase * 3, 0, 1) * (1.0 if r.fase > .8 or int(r.fase * 10) % 2 else .4))
	if r.fase > 0: glow(Bp, Bp, 7.0, 2, Color(.6, .85, 1), .22, 0)
	if r.spin > 0 and r.hk == 'laser' and not far:      # raios correndo pelo casco
		for q in 5:
			var e: Array = M.L[randi() % M.L.size()]; var a: Vector3 = Wf.call(e[0] + Vector3(0, .45, 0)); var b := a
			for z in 4:
				var n: Vector3 = b + BF * randf_range(-2.4, 2.4) + BU * randf_range(-.9, 1.6) + BR * randf_range(-2.4, 2.4); wseg(c, b, n, 'laser', 0); b = n
			glow(a, a, 2.2, 3, sty('laser')[0], .7, 1)
	if r.fall > 0: return
	# luzes de navegação e estrobo
	if not far:
		if sin(NOW * 6 + r.id) > -.2:
			for n in M.nav:
				var p: Vector3 = Wf.call(Vector3(n[0], n[1], n[2])); glow(p, p, .75, 2, sty(n[3])[0], .95, .9)
		if M.strobe != null and fmod(NOW * 1.3 + r.id * .37, 1.0) < .08:
			var p: Vector3 = Wf.call(Vector3(M.strobe[0], M.strobe[1], M.strobe[2])); glow(p, p, 1.6, 3, Color.WHITE, .9, 1)
	# motores: chama com corpo, núcleo quente e clarão no bocal
	var bst: bool = r.boost > 0; var thr := maxf(.25, minf(1.4, r.thrL * .75 + r.v / 200))
	var fc := Color(.32, .68, 1) if bst else Color(1, .55, .2).lerp(rc, .28)
	for e in M.eng:
		var ctr: Vector3 = Wf.call(Vector3(e[0], e[1], e[2])); var rr: float = e[3] * sc; var big := 1.0 if e[3] > .3 else .7
		var ln := (1.6 + thr * 3.6 + (4.6 if bst else 0.0)) * (.94 + .06 * sin(NOW * 47 + r.id * 3 + e[2])) * big
		var tip := ctr + BF * (-ln)
		glow(ctr + BF * (rr * .3), tip, rr * 1.75, 0, fc, 1.0, .8 if bst else .5, 0.0, r.id * .13 + e[2] * .3)
		if not far:
			glow(ctr, tip.lerp(ctr, .45), rr * .85, 0, Color(.85, .93, 1), .9, 1.0, 0.0, r.id * .31 + e[2])
			glow(ctr - BF * .1, ctr, rr * (2.6 + 1.2 * thr), 3 if bst else 2, fc, .34, .5)
		if not far and dist < 120 and randf() < (.4 if bst else (.1 if thr > .9 else .02)):
			Fx.add({p=tip, v=BF * (r.v * .75 - 20) + Vector3((randf() - .5) * 8, (randf() - .5) * 8, (randf() - .5) * 8), l=.2 + randf() * .2, c='bflame' if bst else 'spark'})
	var fm: Trk.Fm = B.get("fm")
	# campo antigravidade: anéis de energia até a pista, só quando age (o clarão no piso é do shader da pista)
	if r.field > 0 and not far and fm != null:
		var base: Vector3 = fm.p + fm.R * r.d + fm.U * .2; var top: Vector3 = Wf.call(Vector3.ZERO)
		for k in 3:
			var f := fmod(NOW * 2.2 + k / 3.0, 1.0); var rr := (3.4 - f * 1.6) * sc / 1.45
			ring(base.lerp(top, f), fm.F * 1.3, fm.R, rr, 20, 'field', 0 if r.field > .4 else 1)
	# energia baixa: fumaça e faíscas
	if r.en < 45 and randf() < .3:
		var p: Vector3 = Wf.call(Vector3(-1.5, .8, 0))
		Fx.part(p, BF * (r.v * .5) + Vector3((randf() - .5) * 4, 5 + randf() * 4, (randf() - .5) * 4), .9, Color(.55, .5, .66), 1, 1.0, 0.0, 2.6)
		if randf() < .4: Fx.add({p=p, v=BF * (r.v * .7) + Vector3((randf() - .5) * 14, 6, (randf() - .5) * 14), l=.35, c='spark'})
	# escudo: bolha com três anéis girando
	if r.shield > 0:      # espectro translúcido que cobre a nave inteira; pisca devagar quando está acabando
		var q := 1.0 if r.shield > 2.5 else .55 + .45 * cos(r.shield * TAU * 1.5)
		VIEW.bolha(Transform3D(Basis(BF * (5.6 * sc), BU * (2.0 * sc), BR * (M.span * 1.28 * sc)), Bp + BU * (.35 * sc) + BF * (.6 * sc)), false, q * (.45 if VIEW.cam != null and VIEW.cam.cock else 1.0))
	if r.human and G.race.humans > 1:
		var t: Vector3 = Bp + BU * 4.4
		wseg(c, t + BR * -.8, t + BU * -1, r.col); wseg(c, t + BR * .8, t + BU * -1, r.col)
