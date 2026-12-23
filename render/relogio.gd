class_name Relogio
## Peças da Relojoaria do Céu (mundo 4): engrenagens que giram, moinhos, torres de relógio, sinos, pêndulos, ampulhetas e balões.
## Mesma técnica de render/props.gd (malha facetada com aresta acesa, shaders/prop.gdshader, MultiMesh). O que cada lugar tem vem de
## Tema.t.rel = {tipo: densidade}. O MultiMesh precisa de use_colors: sem ele o motor zera COLOR (as distâncias às arestas) e a face inteira acende. O giro do shader é em torno do Y local: para uma roda em pé, a base é que deita.

static var _m := {}

## igual ao F3 de Props, mas a aresta escondida vai de .5 a 1 em vez de ser constante (derivada zero deixaria o smoothstep do shader indefinido)
class Fc extends Props.F3:
	func tri(a: Vector3, b: Vector3, c: Vector3, ab := true, bc := true, ca := true, k := 0.0, ua := Vector2.ZERO, ub := Vector2.ZERO, uc := Vector2.ZERO) -> void:
		var x := 0.0 if bc else .5; var y := 0.0 if ca else .5; var z := 0.0 if ab else .5
		V.append(a); V.append(b); V.append(c); C.append(Color(1, y, z)); C.append(Color(x, 1, z)); C.append(Color(x, y, 1)); U.append(ua); U.append(ub); U.append(uc)
		for q in 3: U2.append(Vector2(k, 0))

## anel achatado (dentes = 0: aro liso) com eixo Y, raio externo 1; ri = raio interno, t = meia-espessura
static func _aro(f: Props.F3, ri: float, t: float, dentes: int, n := 28, prof := .15, k := 0.0, re := 1.0) -> void:
	var P := []
	if dentes > 0:
		for i in dentes:
			for e in [[.0, 1 - prof], [.22, 1 - prof], [.32, 1.0], [.68, 1.0], [.78, 1 - prof]]:
				var a: float = (i + e[0]) / dentes * TAU; P.append(Vector3(cos(a), 0, sin(a)) * e[1])
	else: for i in n: P.append(Vector3(cos(i * TAU / n), 0, sin(i * TAU / n)))
	var u := Vector3(0, t, 0)
	for i in P.size(): P[i] *= re
	for i in P.size():
		var a: Vector3 = P[i]; var b: Vector3 = P[(i + 1) % P.size()]; var ai := a.normalized() * ri; var bi := b.normalized() * ri
		for s in [1.0, -1.0]:
			f.tri(a + u * s, b + u * s, bi + u * s, true, false, false, k); f.tri(a + u * s, bi + u * s, ai + u * s, false, true, false, k)
		f.tri(a - u, b - u, b + u, false, dentes > 0, false, k); f.tri(a - u, b + u, a + u, false, false, dentes > 0, k)
		f.tri(ai - u, bi - u, bi + u, false, false, false, k); f.tri(ai - u, bi + u, ai + u, false, false, false, k)

## sólido de revolução: pares (raio, altura); só alguns meridianos acendem
static func _torno(f: Props.F3, pf: Array, n: int, o := Vector3.ZERO, k := 0.0) -> void:
	for q in pf.size() - 1:
		for i in n:
			var c := cos(i * TAU / n); var s := sin(i * TAU / n); var c2 := cos((i + 1) * TAU / n); var s2 := sin((i + 1) * TAU / n); var r: float = pf[q][0]; var y: float = pf[q][1]; var r2: float = pf[q + 1][0]; var y2: float = pf[q + 1][1]
			var a := o + Vector3(c * r, y, s * r); var b := o + Vector3(c2 * r, y, s2 * r); var d := o + Vector3(c2 * r2, y2, s2 * r2); var e := o + Vector3(c * r2, y2, s * r2); var m := i % 2 == 0
			f.tri(a, b, d, q == 0, false, false, k); f.tri(a, d, e, false, q == pf.size() - 2, m, k)

static func _caixa(f: Props.F3, a: Vector3, b: Vector3, k := 0.0) -> void:      # a = canto menor, b = canto maior
	var v := func(x: int, y: int, z: int) -> Vector3: return Vector3(b.x if x else a.x, b.y if y else a.y, b.z if z else a.z)
	for q in [[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [[1, 0, 1], [0, 0, 1], [0, 1, 1], [1, 1, 1]], [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]], [[0, 0, 1], [0, 0, 0], [0, 1, 0], [0, 1, 1]], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]]]:
		f.quad(v.callv(q[0]), v.callv(q[1]), v.callv(q[2]), v.callv(q[3]), k)

## mostrador no plano (X, Y) virado para +N, com ponteiros
static func _mostrador(f: Props.F3, c: Vector3, X: Vector3, N: Vector3, r: float, h: float) -> void:
	var Y := Vector3.UP; var n := 24
	for i in n:
		var a := X * cos(i * TAU / n) + Y * sin(i * TAU / n); var b := X * cos((i + 1) * TAU / n) + Y * sin((i + 1) * TAU / n)
		f.tri(c + a * r + N * .01, c + b * r + N * .01, c + N * .01, true, false, false); f.quad(c + a * r * .98 + N * .014, c + b * r * .98 + N * .014, c + b * r * .88 + N * .014, c + a * r * .88 + N * .014, 2.0)
	for i in 12:
		var a := X * cos(i * TAU / 12) + Y * sin(i * TAU / 12); var p := a.cross(N) * r * .03; f.quad(c + a * r * .8 - p + N * .015, c + a * r * .8 + p + N * .015, c + a * r * .64 + p + N * .015, c + a * r * .64 - p + N * .015, 2.0)
	for e in [[h, .5, .05], [h * 12, .74, .035]]:
		var an: float = PI / 2 - e[0] / 12.0 * TAU; var a := X * cos(an) + Y * sin(an); var p: Vector3 = a.cross(N) * r * e[2]
		f.tri(c + a * r * e[1] + N * .02, c - a * r * .1 + p + N * .02, c - a * r * .1 - p + N * .02, true, true, true, 2.0)

static func meshes(kind: String) -> Array:
	if _m.has(kind): return _m[kind]
	var out := []
	match kind:
		'gear':                      # três rodas: raios, disco furado e coroa dupla
			for v in 3:
				var f := Fc.new()
				_aro(f, [.72, .62, .80][v], .07, [18, 12, 26][v], 0, [.13, .2, .09][v]); _aro(f, .11, .12, 0, 10, .15, 0.0, .24)
				var nr: int = [6, 4, 8][v]
				for i in nr:
					var a := i * TAU / nr; var d := Vector3(cos(a), 0, sin(a)); f.tube(d * .1, d * [.74, .64, .82][v], .05, .035, 4)
				f.tube(Vector3(0, -.22, 0), Vector3(0, .22, 0), .07, .07, 8, 2.0)
				out.append(f.mesh())
		'eixo':                      # mancal que segura a roda em pé
			var f := Fc.new()
			for s in [-1, 1]: f.tube(Vector3(-.42, -1.3, s * .2), Vector3(0, 0, s * .2), .06, .04, 4); f.tube(Vector3(.42, -1.3, s * .2), Vector3(0, 0, s * .2), .06, .04, 4)
			out.append(f.mesh())
		'torre':
			for v in 3:
				var f := Fc.new(); var w: float = [.12, .10, .14][v]; var hh: float = [7.2, 10.1, 3.66][v]
				_caixa(f, Vector3(-w, -.1, -w), Vector3(w, .62, w)); _caixa(f, Vector3(-w * 1.25, .62, -w * 1.25), Vector3(w * 1.25, .65, w * 1.25)); _caixa(f, Vector3(-w * 1.12, .65, -w * 1.12), Vector3(w * 1.12, .65 + w * 2.3, w * 1.12)); var y := .65 + w * 2.3
				for q in 4:
					var N := Vector3([1, 0, -1, 0][q], 0, [0, 1, 0, -1][q]); _mostrador(f, N * w * 1.12 + Vector3(0, .65 + w * 1.15, 0), N.cross(Vector3.UP), N, w * .92, hh)
					var c0 := N.rotated(Vector3.UP, PI / 4) * w * 1.6; var c1 := N.rotated(Vector3.UP, -PI / 4) * w * 1.6
					f.tri(c0 + Vector3(0, y, 0), c1 + Vector3(0, y, 0), Vector3(0, y + w * [2.6, 3.6, 1.7][v], 0))
					for z in 3:                  # janelas em quatro vidros
						for e in 4:
							var X := N.cross(Vector3.UP) * w * (.03 if e % 2 else -.15); var o := N * w * 1.004 + Vector3(0, .12 + z * .17 + (.036 if e > 1 else 0.0), 0); f.quad(o + X, o + X + N.cross(Vector3.UP) * w * .12, o + X + N.cross(Vector3.UP) * w * .12 + Vector3(0, .03, 0), o + X + Vector3(0, .03, 0), 2.0)
				f.tube(Vector3(0, y + w * 1.6, 0), Vector3(0, y + w * 4.4, 0), .008, 0.0, 4, 2.0)
				out.append(f.mesh())
		'moinho':                    # torre octogonal com galeria; as pás são outra malha, que gira
			var f := Fc.new(); _torno(f, [[.17, -.1], [.12, .5], [.105, .92]], 8); _torno(f, [[.17, .46], [.17, .49], [.12, .49]], 8); _torno(f, [[.125, .92], [.09, 1.02], [.0, 1.07]], 8); f.tube(Vector3(0, .97, .0), Vector3(0, .97, .19), .03, .025, 6, 2.0)
			out.append(f.mesh())
		'pas':
			var f := Fc.new(); f.tube(Vector3(0, -.03, 0), Vector3(0, .05, 0), .07, .04, 8, 2.0)
			for i in 5:
				var a := i * TAU / 5; var d := Vector3(cos(a), 0, sin(a)); var p := Vector3(-sin(a), 0, cos(a)); var u := Vector3(0, .035, 0); f.tube(Vector3.ZERO, d, .018, .010, 4)
				for q in 5:                  # painéis da vela com vão entre eles
					var r0 := .2 + q * .16; f.quad(d * r0 + p * .02, d * (r0 + .14) + p * .02, d * (r0 + .14) + p * (.2 - q * .012) + u, d * r0 + p * (.2 - q * .012) + u, 0.0)
			out.append(f.mesh())
		'sino':                      # pórtico com o sino pendurado
			for v in 2:
				var f := Fc.new(); var s := 1.0 if v == 0 else .8
				_torno(f, [[.31, .28], [.27, .34], [.215, .46], [.185, .62], [.15, .70], [.05, .735]], 14, Vector3(0, (1 - s) * .74, 0) if v else Vector3.ZERO); _torno(f, [[.315, .275], [.30, .30]], 14, Vector3.ZERO, 2.0)
				f.tube(Vector3(0, .5, 0), Vector3(0, .27, 0), .012, .012, 4); _torno(f, [[.0, .20], [.05, .24], [.0, .29]], 8, Vector3.ZERO, 2.0)
				for q in [-1, 1]:
					f.tube(Vector3(q * .52, -.1, .16), Vector3(q * .43, .84, 0), .04, .03, 4); f.tube(Vector3(q * .52, -.1, -.16), Vector3(q * .43, .84, 0), .04, .03, 4)
				_caixa(f, Vector3(-.56, .84, -.06), Vector3(.56, .90, .06)); f.tube(Vector3(0, .73, 0), Vector3(0, .84, 0), .03, .03, 4)
				for q in 6: f.tri(Vector3(-.5 + q * .167, .90, 0), Vector3(-.333 + q * .167, .90, 0), Vector3(-.417 + q * .167, .98 + .06 * (1 - absf(q - 2.5) / 2.5), 0))
				out.append(f.mesh())
		'pendulo':
			var f := Fc.new()
			for q in [-1, 1]: f.tube(Vector3(q * .34, -.1, 0), Vector3(q * .05, 1, 0), .03, .025, 4)
			_caixa(f, Vector3(-.12, .98, -.06), Vector3(.12, 1.05, .06)); out.append(f.mesh())
		'prumo':                     # haste com o disco; a origem é o ponto de suspensão
			var f := Fc.new(); f.tube(Vector3(0, 0, 0), Vector3(0, -.66, 0), .012, .012, 4)
			var g := Fc.new(); _aro(g, .70, .16, 0, 24); _aro(g, .0, .10, 0, 24, .15, 2.0)
			for i in g.V.size():
				var p := g.V[i] * .13; f.V.append(Vector3(p.x, -.72 + p.z, p.y)); f.C.append(g.C[i]); f.U.append(g.U[i]); f.U2.append(g.U2[i])
			out.append(f.mesh())
		'ampulheta':
			var f := Fc.new(); _torno(f, [[.24, .06], [.25, .2], [.15, .38], [.03, .5], [.15, .62], [.25, .8], [.24, .94]], 12); _torno(f, [[.0, .30], [.12, .19], [.21, .07]], 10, Vector3.ZERO, 2.0); f.tube(Vector3(0, .5, 0), Vector3(0, .28, 0), .012, .012, 4, 2.0)
			for y in [.0, .94]: _torno(f, [[.0, y], [.32, y], [.32, y + .06], [.0, y + .06]], 8)
			for i in 4: var a := PI / 4 + i * PI / 2; f.tube(Vector3(cos(a) * .29, 0, sin(a) * .29), Vector3(cos(a) * .29, 1, sin(a) * .29), .018, .018, 4)
			out.append(f.mesh())
		'balao':
			for v in 2:
				var f := Fc.new(); _torno(f, [[.10, -.95], [.34, -.62], [.72, -.18], [.92, .25], [.88, .62], [.55, .93], [.0, 1.05]], 12); _torno(f, [[.925, .18], [.935, .25], [.915, .34]], 12, Vector3.ZERO, 2.0)
				_caixa(f, Vector3(-.13, -1.52, -.13), Vector3(.13, -1.32, .13)); for q in 4: var a := PI / 4 + q * PI / 2; f.tube(Vector3(cos(a) * .17, -1.32, sin(a) * .17), Vector3(cos(a) * .2, -.85, sin(a) * .2), .008, .008, 3)
				if v: _aro(f, .55, .03, 14)      # balão-relógio: uma roda na cintura
				out.append(f.mesh())
	_m[kind] = out
	return out

static func build(T: Trk.TrackT, gy: float, mats: Dictionary) -> Array:
	var out := []
	if not Tema.t.has('rel'): return out
	var rel: Dictionary = Tema.t.rel; var rng := RandomNumberGenerator.new(); rng.seed = 77 + T.N; var lv := Q.level(); var L := {}; var oc := []      # oc = lugares tomados
	for k in ['torre', 'sino', 'moinho', 'pendulo', 'ampulheta', 'gear', 'balao']:
		var alvo := int([16, 26, 38][lv] * float(rel.get(k, 0.0))); var n := 0
		for tent in alvo * 5:
			if n >= alvo: break
			var i := rng.randi() % T.N; var sd := 1.0 if rng.randf() < .5 else -1.0; var perto := pow(rng.randf(), 1.6)
			var h: float; var raio: float; var solto: bool = k == 'balao' or (k == 'gear' and rng.randf() < .4)
			match k:
				'torre': h = rng.randf_range(110, 260); raio = h * .2
				'sino': h = rng.randf_range(60, 125); raio = h * .6
				'moinho': h = rng.randf_range(70, 135); raio = h * .72
				'pendulo': h = rng.randf_range(90, 170); raio = h * .42
				'ampulheta': h = rng.randf_range(55, 120); raio = h * .36
				'gear': h = (rng.randf_range(34, 105) if not solto else rng.randf_range(12, 34)); raio = h * 1.06
				_: h = rng.randf_range(11, 24); raio = h * 1.6
			var p := T.P[i] + T.R[i] * (T.W[i] * .5 + 18 + raio + perto * 300) * sd; var top: float
			if solto:
				p.y = maxf(T.P[i].y + rng.randf_range(-30, 95), gy + raio * 1.3)
				if not Props._free(T, p, raio + 6, false, 0): continue
			else:
				p.y = gy - 6; top = gy + (h * 1.3 if k != 'gear' else h * 1.6)
				if not Props._free(T, p, raio, true, top): continue
			var ok := true
			for q in oc: if Vector2(q.x - p.x, q.z - p.z).length() < q.y + raio * .8: ok = false; break
			if not ok: continue
			n += 1; oc.append(Vector3(p.x, raio * .8, p.z)); var sem := rng.randf(); var olha := atan2(T.P[i].x - p.x, T.P[i].z - p.z)      # de frente para a pista
			match k:
				'gear':
					var gi := (1 if rng.randf() < .5 else -1) * 9.0 / h
					if solto: _p(L, k, Basis(Vector3.UP, rng.randf() * TAU) * Basis(Vector3.RIGHT, rng.randf_range(.5, 1.6)), h, p, sem, gi)
					else:
						p.y = gy + h * rng.randf_range(.05, .5); var y0 := olha + rng.randf_range(-.6, .6); _p(L, k, Basis(Vector3.UP, y0) * Basis(Vector3.RIGHT, PI / 2), h, p, sem, gi); _p(L, 'eixo', Basis(Vector3.UP, y0), h, p, sem, 0)
						if rng.randf() < .6:            # segunda roda engrenada na primeira (mesmo módulo aproximado, gira ao contrário)
							var r2 := h * rng.randf_range(.4, .62); var q := p + Basis(Vector3.UP, y0) * Vector3((h + r2) * .86, (h + r2) * .40, 0)
							if Props._free(T, q, r2 + 6, false, 0): _p(L, k, Basis(Vector3.UP, y0) * Basis(Vector3.RIGHT, PI / 2), r2, q, sem, -gi * h / r2)
				'moinho':
					var B := Basis(Vector3.UP, olha + rng.randf_range(-.5, .5)); _p(L, k, B, h, p, sem, 0); _p(L, 'pas', B * Basis(Vector3.RIGHT, PI / 2), h * .66, p + B * Vector3(0, h * .97, h * .20), sem, rng.randf_range(.5, .9))
				'pendulo':
					var B := Basis(Vector3.UP, olha + rng.randf_range(-.4, .4)); _p(L, k, B, h, p, sem, 0); _p(L, 'prumo', B * Basis(Vector3.BACK, rng.randf_range(-.35, .35)), h, p + Vector3(0, h * .98, 0), sem, 0)
				'balao': _p(L, k, Basis(Vector3.UP, sem * TAU), h, p, sem, .06)
				_: _p(L, k, Basis(Vector3.UP, olha + (rng.randf_range(-.35, .35) if k != 'torre' else rng.randf_range(-.6, .6))), h, p, sem, 0)
	for k in L:
		var ms := meshes(k)
		for v in ms.size():
			var S := []
			for i in range(v, L[k].size(), ms.size()): S.append(L[k][i])
			if S.is_empty(): continue
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.use_colors = true; mm.mesh = ms[v]; mm.instance_count = S.size()
			for i in S.size(): mm.set_instance_transform(i, S[i][0]); mm.set_instance_custom_data(i, S[i][1]); mm.set_instance_color(i, Color.WHITE)
			var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mats.prop; mi.custom_aabb = Rd.BIG; mi.set_meta('obj', 'relogio'); mi.set_meta('xs', S.map(func(q): return q[0])); mi.set_meta('gi', S.map(func(q): return q[1].g)); out.append(mi)
	return out

static func _p(L: Dictionary, k: String, b: Basis, h: float, p: Vector3, sem: float, giro: float) -> void:
	if not L.has(k): L[k] = []
	L[k].append([Transform3D(b * Basis.from_scale(Vector3.ONE * h), p), Color(sem, giro, 0, 0)])
