class_name Solid
## Malhas sólidas do mundo, montadas uma vez por pista: piso, muretas de energia, túneis, prédios, cordilheira.
## Uma única Node3D (Scene.world) vista pelas duas câmeras no modo 2 jogadores.

static func _mat(sh: String) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/%s.gdshader" % sh); return m

static func _mi(ar: Array, mat: Material) -> MeshInstance3D:
	var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar)
	var mi := MeshInstance3D.new(); mi.mesh = am; mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

class A3 extends RefCounted:
	var V := PackedVector3Array(); var N := PackedVector3Array(); var U := PackedVector2Array(); var U2 := PackedVector2Array(); var C := PackedColorArray(); var I := PackedInt32Array()
	func arr() -> Array:
		var a := []; a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = V
		if N.size(): a[Mesh.ARRAY_NORMAL] = N
		a[Mesh.ARRAY_TEX_UV] = U
		if U2.size(): a[Mesh.ARRAY_TEX_UV2] = U2
		if C.size(): a[Mesh.ARRAY_COLOR] = C
		a[Mesh.ARRAY_INDEX] = I
		return a

const CH := 256
## piso + muretas + túneis de um pedaço [i0, i0+CH) da pista. hi = peça escolhida no construtor
static func track_chunk(T: Trk.TrackT, i0: int, mats: Dictionary, hi: int) -> Array:
	var N := T.N; var out := []
	var nc := 4 if Q.level() == 0 else 8
	var D := A3.new(); var W := A3.new(); var X := A3.new()
	var step := 2
	var i1 := mini(N, i0 + CH)
	var row := nc + 1 + 2
	var prev := -1; var pfl := 0
	var wprev := [-1, -1]
	var wh := 1.7
	var tprev := -1
	var TN := 20
	var i := i0
	var list := PackedInt32Array()
	while i < i1: list.append(i); i += step
	list.append(i1)
	for q in list.size():
		var raw := list[q]; var j := raw % N
		var hw := T.W[j] / 2; var p := T.P[j]; var R := T.R[j]; var U := T.U[j]
		var s := raw * T.ds
		var f := T.fl[j]
		# vão: se alguma amostra do passo está no vão, não fecha a faixa
		var open := false
		if q > 0:
			for k in range(list[q - 1], raw + 1):
				if T.gap[k % N]: open = true
		var base := D.V.size()
		var col := Color(1.0 if T.boost[j] else 0.0, 1.0 if f & 16 else 0.0, 1.0 if f & 4 else 0.0, 1.0 if f & 8 else 0.0)
		var sel := 1.0 if T.piece[j] == hi else 0.0
		D.V.append(p - R * (hw * .985) - U * 1.5); D.U.append(Vector2(-(hw + 1.5), s))
		for k in nc + 1:
			var x := -hw + 2.0 * hw * k / nc
			D.V.append(p + R * x); D.U.append(Vector2(x, s))
		D.V.append(p + R * (hw * .985) - U * 1.5); D.U.append(Vector2(hw + 1.5, s))
		for k in row: D.N.append(U); D.U2.append(Vector2(hw, sel)); D.C.append(col)
		if prev >= 0 and not open:
			var half := bool((f | pfl) & 2)         # vão só na pista da esquerda
			for k in row - 1:
				if half and k < (row - 1) / 2: continue
				var a := prev + k; var b := base + k
				D.I.append_array([a, b, b + 1, a, b + 1, a + 1])
		prev = base; pfl = f
		# muretas
		var nw := bool(f & 8) or T.piece[j] == -1 and hi > -900
		for sd in 2:
			if nw or T.gap[j] or (sd == 0 and f & 2):
				wprev[sd] = -1; continue
			var e := p + R * (hw * (1 if sd else -1)); var wb := W.V.size()
			W.V.append(e); W.V.append(e + U * wh); W.U.append(Vector2(0, s)); W.U.append(Vector2(1, s))
			if wprev[sd] >= 0 and not open:
				var a: int = wprev[sd]; W.I.append_array([a, a + 1, wb + 1, a, wb + 1, wb])
			wprev[sd] = wb
		# túnel
		if T.tunnel[j]:
			var tb := X.V.size(); var rr := T.W[j] * .72; var cc := p + U * 3
			for k in TN + 1:
				var an := k * TAU / TN
				X.V.append(cc + R * (cos(an) * rr) + U * (sin(an) * rr * .8)); X.U.append(Vector2(float(k) / TN, s))
			if tprev >= 0:
				for k in TN:
					var a := tprev + k; var b := tb + k
					X.I.append_array([a, b, b + 1, a, b + 1, a + 1])
			tprev = tb
		else: tprev = -1
	if D.I.size(): out.append(_mi(D.arr(), mats.deck))
	if W.I.size(): out.append(_mi(W.arr(), mats.wall))
	if X.I.size(): out.append(_mi(X.arr(), mats.tube))
	return out

## prédios extras (só visuais) para encher o horizonte, longe da pista pela mesma regra de trackDecor
static func extra_towers(T: Trk.TrackT, n: int) -> Array:
	var rng := RandomNumberGenerator.new(); rng.seed = 77 + T.N
	var out := []; var ex := 900.0
	for k in n:
		var x := rng.randf_range(T.box[0] - ex, T.box[1] + ex); var z := rng.randf_range(T.box[2] - ex, T.box[3] + ex)
		var w := rng.randf_range(8, 26); var h := 24 + rng.randf() * rng.randf() * 260; var ok := true
		var lim := (w + 60) * (w + 60)
		for i in range(0, T.N, 8):
			var dx := T.P[i].x - x; var dz := T.P[i].z - z
			if dx * dx + dz * dz < lim: ok = false; break
		if ok: out.append({x=x, z=z, w=w, h=h, ph=rng.randf() * 6})
	return out

static func towers(list: Array, gy: float, mat: Material, taper: float) -> MeshInstance3D:
	var A := A3.new()
	var g := gy - 22                         # enterra um pouco: o chão ondula
	for t in list:
		var w: float = t.w; var h: float = t.h + 22; var tw := w * taper; var sd := fmod(absf(t.x * .137 + t.z * .071), 1.0)
		var b := [Vector3(t.x - w, g, t.z - w), Vector3(t.x + w, g, t.z - w), Vector3(t.x + w, g, t.z + w), Vector3(t.x - w, g, t.z + w)]
		var u := [Vector3(t.x - tw, g + h, t.z - tw), Vector3(t.x + tw, g + h, t.z - tw), Vector3(t.x + tw, g + h, t.z + tw), Vector3(t.x - tw, g + h, t.z + tw)]
		var ln := [.25, .95, .55, .1]
		for q in 4:
			var n := (q + 1) % 4; var o := A.V.size()
			A.V.append_array([b[q], b[n], u[n], u[q]])
			A.U.append_array([Vector2(0, 0), Vector2(w * 2, 0), Vector2(w + tw, h), Vector2(w - tw, h)])
			for k in 4: A.U2.append(Vector2(sd, h)); A.C.append(Color(ln[q], 0, 0))
			A.I.append_array([o, o + 1, o + 2, o, o + 2, o + 3])
		var o := A.V.size()
		A.V.append_array(u); A.U.append_array([Vector2(0, h), Vector2(1, h), Vector2(1, h), Vector2(0, h)])
		for k in 4: A.U2.append(Vector2(sd, h)); A.C.append(Color(.6, 0, 0))
		A.I.append_array([o, o + 1, o + 2, o, o + 2, o + 3])
	return _mi(A.arr(), mat) if A.V.size() else null

## cordilheira: a crista do original com relevo intermediário, em silhueta até o chão
static func ridge(T: Trk.TrackT, amp: float) -> PackedVector3Array:
	var gy := T.minY - 24; var o := PackedVector3Array(); var n := T.mount.size()
	var rng := RandomNumberGenerator.new(); rng.seed = 5
	for i in n:
		var a: Vector3 = T.mount[i]; var b: Vector3 = T.mount[(i + 1) % n]
		for q in 3:
			var p := a.lerp(b, q / 3.0); p.y = gy + (p.y - gy) * amp
			if q: p.y += rng.randf_range(-.22, .16) * (p.y - gy)
			o.append(p)
	return o
static func mounts(R: PackedVector3Array, gy: float, mat: Material) -> MeshInstance3D:
	var A := A3.new(); var n := R.size()
	for i in n + 1:
		var p := R[i % n]; A.V.append(Vector3(p.x, gy - 30, p.z)); A.V.append(p); A.U.append(Vector2(0, 0)); A.U.append(Vector2(1, 0))
		if i: var o := i * 2; A.I.append_array([o - 2, o - 1, o + 1, o - 2, o + 1, o])
	return _mi(A.arr(), mat)

static func grid_plane(n: int, ext: float) -> ArrayMesh:
	var V := PackedVector3Array(); var I := PackedInt32Array()
	for z in n + 1:
		for x in n + 1: V.append(Vector3((x * 2.0 / n - 1) * ext, 0, (z * 2.0 / n - 1) * ext))
	for z in n:
		for x in n:
			var a := z * (n + 1) + x; I.append_array([a, a + 1, a + n + 2, a, a + n + 2, a + n + 1])
	var ar := []; ar.resize(Mesh.ARRAY_MAX); ar[Mesh.ARRAY_VERTEX] = V; ar[Mesh.ARRAY_INDEX] = I
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); m.custom_aabb = AABB(Vector3(-1e5, -1e5, -1e5), Vector3(2e5, 2e5, 2e5))
	return m

static func star_mesh(n: int) -> ArrayMesh:
	var rng := RandomNumberGenerator.new(); rng.seed = 9
	var A := A3.new(); var tint := [Color(.85, .9, 1), Color(1, .85, .75), Color(.75, .85, 1), Color(1, 1, 1)]
	for i in n:
		var a := rng.randf() * TAU; var y := pow(rng.randf(), 1.3) * .96 + .02; var r := sqrt(1 - y * y); var d := Vector3(cos(a) * r, y, sin(a) * r)
		var c: Color = tint[i % 4]; c.a = pow(rng.randf(), 5.0); var o := A.V.size()
		for q in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]: A.V.append(d); A.U.append(q); A.C.append(c)
		A.I.append_array([o, o + 1, o + 2, o, o + 2, o + 3])
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A.arr()); m.custom_aabb = AABB(Vector3(-1e5, -1e5, -1e5), Vector3(2e5, 2e5, 2e5))
	return m
