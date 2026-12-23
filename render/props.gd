class_name Props
## Objetos do cenário dos mundos novos. Malhas facetadas com aresta acesa (shaders/prop.gdshader), desenhadas em MultiMesh:
## no chão (Tema.t.obj): shard (cristal), coral, kelp (alga) · flutuando (Tema.t.float): jelly (medusa), fish, rock, gem.
## Construções (Tema.t.cons, plantas de render/cons.gd): bases no chão dos mundos sem cidade e estações no espaço.
## Todos ficam longe da pista: a folga é conferida contra o traçado inteiro.

class F3 extends RefCounted:
	var V := PackedVector3Array(); var C := PackedColorArray(); var U := PackedVector2Array(); var U2 := PackedVector2Array()
	## triângulo; ab/bc/ca = a aresta aparece?
	func tri(a: Vector3, b: Vector3, c: Vector3, ab := true, bc := true, ca := true, k := 0.0, ua := Vector2.ZERO, ub := Vector2.ZERO, uc := Vector2.ZERO) -> void:
		# coordenada baricêntrica do vértice oposto a cada aresta (0 em cima da aresta)
		var ch := 0.0 if ab else 1.0; var ah := 0.0 if bc else 1.0; var bh := 0.0 if ca else 1.0
		V.append(a); C.append(Color(1, bh, ch)); V.append(b); C.append(Color(ah, 1, ch)); V.append(c); C.append(Color(ah, bh, 1))
		U.append(ua); U.append(ub); U.append(uc)
		for q in 3: U2.append(Vector2(k, 0))
	func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, k := 0.0, w := 1.0, h := 1.0) -> void:
		tri(a, b, c, true, true, false, k, Vector2(0, 0), Vector2(w, 0), Vector2(w, h)); tri(a, c, d, false, true, true, k, Vector2(0, 0), Vector2(w, h), Vector2(0, h))
	func tube(a: Vector3, b: Vector3, ra: float, rb: float, n: int, k := 0.0, w := 0.0) -> void:
		var d := (b - a).normalized(); var x := d.cross(Vector3(0, 0, 1) if absf(d.z) < .9 else Vector3(1, 0, 0)).normalized(); var y := d.cross(x)
		var L := (b - a).length()
		for i in n:
			var p := x * cos(i * TAU / n) + y * sin(i * TAU / n); var q := x * cos((i + 1) * TAU / n) + y * sin((i + 1) * TAU / n)
			if rb < .01: tri(a + p * ra, a + q * ra, b, true, true, true, k)
			else: quad(a + p * ra, a + q * ra, b + q * rb, b + p * rb, k, maxf(1, w / n), maxf(1, L * (w / 40.0)))
	func mesh() -> ArrayMesh:
		var ar := []; ar.resize(Mesh.ARRAY_MAX); ar[Mesh.ARRAY_VERTEX] = V; ar[Mesh.ARRAY_COLOR] = C; ar[Mesh.ARRAY_TEX_UV] = U; ar[Mesh.ARRAY_TEX_UV2] = U2
		var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); return m

static var _m := {}
## malhas na escala 1 (altura ou raio 1)
static func meshes(kind: String) -> Array:
	if _m.has(kind): return _m[kind]
	var rng := RandomNumberGenerator.new(); rng.seed = hash(kind) % 100000; var out := []
	match kind:
		'shard':                     # feixe de cristais hexagonais
			for v in 3:
				var f := F3.new()
				for j in 1 + v * 2:
					var a := j * 2.4; var r := 0.0 if j == 0 else .16 + .05 * j; var h := 1.0 if j == 0 else rng.randf_range(.3, .7)
					var b := Vector3(cos(a) * r, -.05, sin(a) * r); var t := b + Vector3(cos(a) * .22 * (1 if j else 0) + .05, h, sin(a) * .22 * (1 if j else 0)); var w := .11 if j == 0 else .07
					f.tube(b, b.lerp(t, .8), w, w * .92, 6); f.tube(b.lerp(t, .8), t, w * .92, 0.0, 6)
				out.append(f.mesh())
		'coral':
			for v in 3:
				var f := F3.new()
				_branch(f, rng, Vector3(0, -.05, 0), Vector3(0, 1, 0), .34, .055, 4 if v else 5)
				out.append(f.mesh())
		'kelp':
			var f := F3.new()
			for j in 5:
				var a := j * 1.3; var o := Vector3(cos(a), 0, sin(a)) * .06 * j; var pv := o
				for q in range(1, 9):
					var y := q / 8.0 * (1 - j * .1); var p := o + Vector3(sin(y * 5 + j) * .05, y, cos(y * 4 + j) * .05); var w := .022 * (1 - y * .6); var s := Vector3(cos(a + y * 2), 0, sin(a + y * 2)) * w
					f.quad(pv - s, pv + s, p + s * .9, p - s * .9)
					if q % 2 == 0: f.tri(p, p + s * 5 + Vector3(0, .05, 0), p + Vector3(0, .05, 0), true, true, true, 2.0 if q == 8 else 0.0)
					pv = p
			out.append(f.mesh())
		'rock', 'gem':
			for v in 3:
				var f := F3.new(); var P := []; var ph := (1 + sqrt(5.0)) / 2
				for e in [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]]:
					P.append(Vector3(e[0], e[1], e[2]).normalized() * (rng.randf_range(.62, 1.1) if kind == 'rock' else 1.0))
				if kind == 'gem':
					f.tube(Vector3(0, -.1, 0), Vector3(0, 1.25, 0), .5, 0.0, 6 + v); f.tube(Vector3(0, -.1, 0), Vector3(0, -.9, 0), .5, 0.0, 6 + v)
				else:
					for t in [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]:
						var a: Vector3 = P[t[0]]; var b: Vector3 = P[t[1]]; var c: Vector3 = P[t[2]]; var m := (a + b + c) / 3 * rng.randf_range(.92, 1.18)
						f.tri(a, b, m, true, false, false, .4); f.tri(b, c, m, true, false, false, .4); f.tri(c, a, m, true, false, false, .4)
				out.append(f.mesh())
		'fish':                      # cardume: setas pequenas
			var f := F3.new()
			for j in 26:
				var c := Vector3(rng.randf_range(-1, 1), rng.randf_range(-.4, .4), rng.randf_range(-1, 1)); var s := rng.randf_range(.05, .09)
				var t := Vector3(-c.z, 0, c.x).normalized() * s * 1.6; var u := Vector3(0, s * .6, 0)
				f.tri(c + t, c - t * .5 + u, c - t * .5 - u, true, true, true, 2.0 if j % 5 == 0 else 0.0); f.tri(c - t * .4, c - t + u * .8, c - t - u * .8)
			out.append(f.mesh())
	_m[kind] = out
	return out

static func _branch(f: F3, rng: RandomNumberGenerator, p: Vector3, d: Vector3, l: float, r: float, n: int) -> void:
	var q := p + d * l; f.tube(p, q, r, r * .72, 5)
	if n <= 1:
		f.tube(q, q + d * r * 1.6, r * .95, 0.0, 5, 2.0); return
	for k in 2 + (1 if rng.randf() < .35 else 0):
		var e := (d + Vector3(rng.randf_range(-.85, .85), rng.randf_range(-.05, .4), rng.randf_range(-.85, .85))).normalized(); _branch(f, rng, q, e, l * rng.randf_range(.62, .84), r * .7, n - 1)

static func jelly_mesh() -> ArrayMesh:
	var A := Solid.A3.new(); var R := 18; var S := 7
	for i in S + 1:
		var a := i / float(S) * PI * .56
		for j in R + 1:
			var b := j * TAU / R; var n := Vector3(sin(a) * cos(b), cos(a), sin(a) * sin(b)); A.V.append(n * Vector3(1, .85, 1)); A.N.append(n); A.U.append(Vector2(float(j) / R, .35 * i / S))
	for i in S:
		for j in R: var a := i * (R + 1) + j; A.I.append_array([a, a + 1, a + R + 2, a, a + R + 2, a + R + 1])
	for k in 9:
		var b := k * TAU / 9; var r := .35 + .4 * (k % 3) / 2.0; var o := A.V.size(); var s := Vector3(-sin(b), 0, cos(b)) * .035
		for q in 9:
			var y := -q / 8.0 * 2.3; var p := Vector3(cos(b) * r, y, sin(b) * r); A.V.append(p - s); A.V.append(p + s); A.N.append(Vector3(cos(b), 0, sin(b))); A.N.append(Vector3(cos(b), 0, sin(b)))
			A.U.append(Vector2(k / 9.0, .37 + .63 * q / 8.0)); A.U.append(Vector2(k / 9.0, .37 + .63 * q / 8.0))
			if q: var z := o + q * 2; A.I.append_array([z - 2, z - 1, z + 1, z - 2, z + 1, z])
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A.arr()); return m

## distância livre: nenhum ponto do traçado (e da câmera) a menos de rad do centro. ground = objeto vertical (só conta o plano)
static func _free(T: Trk.TrackT, p: Vector3, rad: float, ground: bool, top: float) -> bool:
	for i in range(0, T.N, 6):
		var d := T.P[i] - p; var lim := rad + T.W[i] * .5 + 12
		if ground:
			if d.x * d.x + d.z * d.z < lim * lim and T.P[i].y < top + 25: return false
		elif d.length_squared() < lim * lim: return false
	return true

static func build(T: Trk.TrackT, gy: float, mats: Dictionary) -> Array:
	var t := Tema.t; var out := []; var rng := RandomNumberGenerator.new(); rng.seed = 31 + T.N; var lv := Q.level()
	var obj: String = t.get('obj', ''); var fl: String = t.get('float', '')
	var m: ShaderMaterial = mats.tower; m.set_shader_parameter("neon", Tema.c('rail')); m.set_shader_parameter("key_dir", t.dir); m.set_shader_parameter("key_col", Tema.c('key')); m.set_shader_parameter("solo", 0.0 if t.has('vazio') else 1.0)
	var A := []                      # lugares tomados pelas construções: [centro, raio]
	if t.has('cons'): out.append_array(_cons(T, gy, m, t.cons, lv, A))
	if obj != '':
		var L := []; var n: int = [110, 190, 290][lv]
		for k in n:
			var i := rng.randi() % T.N; var side := (1 if rng.randf() < .5 else -1); var off: float = 26 + pow(rng.randf(), 1.8) * 380
			var p := T.P[i] + T.R[i] * (T.W[i] * .5 + off) * side; p.y = gy
			var h: float
			match obj:
				'shard': h = (44 + rng.randf() * rng.randf() * 170) * t.get('big', 1.0)
				'coral': h = 42 + rng.randf() * 90
				_: h = 90 + rng.randf() * 130
			if A.any(func(q): return Vector2(q[0].x - p.x, q[0].z - p.z).length() < q[1] + h * .28) or not _free(T, p, h * .4 + 4, true, gy + h * 1.2): continue      # conferir com --test=invade
			var b := Basis(Vector3.UP, rng.randf() * TAU) * Basis(Vector3.RIGHT, rng.randf_range(-.16, .16) if obj == 'shard' else 0.0)
			L.append([Transform3D(b.scaled(Vector3(h, h, h) if obj != 'shard' else Vector3(h * .9, h, h * .9)), p), Color(rng.randf(), 0, 0.0 if obj == 'shard' else (.02 if obj == 'coral' else .1), 0)])
		_emit(out, obj, L, mats.prop)
	if fl != '':
		var L := []; var n: int = int([26, 44, 70][lv] * t.get('nf', 1.0))
		for k in n * 3:
			if L.size() >= n: break
			var i := rng.randi() % T.N; var a := rng.randf() * TAU; var off := 30 + pow(rng.randf(), 1.5) * 260
			var s: float
			match fl:
				'jelly': s = 7 + rng.randf() * 13
				'fish': s = 16 + rng.randf() * 16
				'gem': s = 5 + rng.randf() * 16
				_: s = 7 + rng.randf() * rng.randf() * 62
			var p := T.P[i] + Vector3(cos(a), 0, sin(a)) * (T.W[i] * .5 + off + s); p.y += rng.randf_range(-40, 80) if not t.has('vazio') else rng.randf_range(-130, 130)
			if not t.has('vazio'): p.y = maxf(p.y, gy + s * 2.4)
			if A.any(func(q): return (q[0] - p).length() < q[1] + s * 1.3) or not _free(T, p, s * 1.6 + 8, false, 0): continue
			var spin := 0.0 if fl == 'jelly' else (rng.randf_range(-.12, .12) if fl != 'fish' else .16)
			var b := Basis(Vector3.UP, rng.randf() * TAU) * (Basis(Vector3.RIGHT, rng.randf_range(-.7, .7)) if fl == 'rock' else Basis())
			L.append([Transform3D(b.scaled(Vector3.ONE * s), p), Color(rng.randf(), spin, 0, 0)])
		_emit(out, fl, L, mats.jelly if fl == 'jelly' else mats.prop)
	return out

## bases e estações: giram a escolha para as vizinhas não repetirem; as do chão ganham traços de neon (as do espaço têm peças que giram)
static func _cons(T: Trk.TrackT, gy: float, mat: Material, nomes: Array, lv: int, A: Array) -> Array:
	var rng := RandomNumberGenerator.new(); rng.seed = 97 + T.N; var I := []; var sp: bool = Tema.t.has('vazio'); var b := Rd.Buf.new()
	var n: int = ([16, 24, 34] if sp else [14, 22, 30])[lv]
	for k in n * 5:
		if I.size() >= n: break
		var nome: String = nomes[I.size() % nomes.size()]; var i := rng.randi() % T.N; var off := pow(rng.randf(), 1.8) * 280; var p: Vector3; var s: float; var X: Transform3D; var rad: float
		if sp:
			s = 38 + rng.randf() * 66; if nome == 'cargueiro': s = 11 + rng.randf() * 9
			rad = s * 1.6 + 8; var a := rng.randf() * TAU; p = T.P[i] + Vector3(cos(a), 0, sin(a)) * (T.W[i] * .5 + 20 + off + rad); p.y += rng.randf_range(-70, 95)
			if not _free(T, p, rad, false, 0): continue
			X = Transform3D((Basis(Vector3.UP, rng.randf() * TAU) * Basis(Vector3.RIGHT, rng.randf_range(-.5, .5))).scaled_local(Vector3.ONE * s), p)
		else:
			s = 26 + rng.randf() * 26; if nome == 'catedral': s *= 1.5
			rad = s * 1.2; p = T.P[i] + T.R[i] * (T.W[i] * .5 + 24 + off + rad) * (1 if rng.randf() < .5 else -1); p.y = gy
			if not _free(T, p, rad, true, gy + s * 2.1): continue
			X = Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled_local(Vector3.ONE * s), p)
		if A.any(func(q): return (q[0] - p).length() < q[1] + rad): continue
		A.append([p, rad]); I.append([nome, X, rng.randf(), rng.randf_range(.05, .11) * (1 if rng.randf() < .5 else -1)])
		if not sp: Cons.tracos(b, nome, X, rng.randf() * 6)
	var out := Cons.emite(I, mat)
	if b.n:
		var mm := Rd.mk_mm(b)
		for m in Rd.line_mats(): var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = m; out.append(mi)
	return out

static func _emit(out: Array, kind: String, L: Array, mat: Material) -> void:
	var ms: Array = [_jm()] if kind == 'jelly' else meshes(kind)
	for v in ms.size():
		var S := []
		for i in range(v, L.size(), ms.size()): S.append(L[i])
		if S.is_empty(): continue
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = ms[v]; mm.instance_count = S.size()
		for i in S.size(): mm.set_instance_transform(i, S[i][0]); mm.set_instance_color(i, Color.WHITE); mm.set_instance_custom_data(i, S[i][1])
		var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mat; mi.custom_aabb = Rd.BIG; mi.set_meta('obj', kind); mi.set_meta('xs', S.map(func(q): return q[0])); mi.set_meta('gi', S.map(func(q): return q[1].g)); out.append(mi)
static var _j: ArrayMesh = null
static func _jm() -> ArrayMesh:
	if _j == null: _j = jelly_mesh()
	return _j
