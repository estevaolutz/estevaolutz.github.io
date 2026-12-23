class_name Vulcao
## Peças do Coração de Fogo (mundo 4): vulcões com lava escorrendo, colunas de basalto, presas de obsidiana, gêiseres, arcos de rocha,
## cascatas de lava, cadinhos de forja e rochas em brasa no ar. Mesma técnica de render/props.gd (shaders/prop.gdshader, MultiMesh).
## O que cada lugar tem vem de Tema.t.fogo = {tipo: densidade}. UV2.x = 3 é lava correndo; 2 é ponta em brasa; 0.4 é pedra.
## O MultiMesh precisa de use_colors: sem ele o motor zera COLOR (as distâncias às arestas) e a face inteira acende.

static var _m := {}

## igual ao F3 de Props, mas a aresta escondida vai de .5 a 1 em vez de ser constante (derivada zero deixaria o smoothstep do shader indefinido)
class Fc extends Props.F3:
	func tri(a: Vector3, b: Vector3, c: Vector3, ab := true, bc := true, ca := true, k := 0.0, ua := Vector2.ZERO, ub := Vector2.ZERO, uc := Vector2.ZERO) -> void:
		var x := 0.0 if bc else .5; var y := 0.0 if ca else .5; var z := 0.0 if ab else .5
		V.append(a); V.append(b); V.append(c); C.append(Color(1, y, z)); C.append(Color(x, 1, z)); C.append(Color(x, y, 1)); U.append(ua); U.append(ub); U.append(uc)
		for q in 3: U2.append(Vector2(k, 0))

## sólido de revolução com o raio amassado pelo sorteio; pf = [raio, altura, tipo da faixa]; ondas = nervuras verticais
static func _cone(f: Props.F3, rng: RandomNumberGenerator, pf: Array, n: int, amassa: float, lava := []) -> void:
	var G := []
	var ner := []
	for i in n: ner.append(1.0 + rng.randf_range(-amassa, amassa))
	for q in pf.size():
		var l := []
		for i in n: var a := i * TAU / n; var r: float = pf[q][0] * (1 + (ner[i] - 1) * (1.0 if q < pf.size() - 1 else .4)) * (1 + rng.randf_range(-amassa, amassa) * .35); l.append(Vector3(cos(a) * r, pf[q][1] + (rng.randf_range(-.02, .02) if q else 0.0), sin(a) * r))
		G.append(l)
	for q in pf.size() - 1:
		for i in n:
			var j := (i + 1) % n; var k: float = pf[q][2]
			var risca: bool = amassa > .0 and rng.randf() < .34      # só algumas fraturas acendem, senão vira listra
			f.tri(G[q][i], G[q][j], G[q + 1][j], amassa <= .0, false, risca, k); f.tri(G[q][i], G[q + 1][j], G[q + 1][i], risca, amassa <= .0 or rng.randf() < .3, rng.randf() < .22, k)
	# rios de lava descendo pelas nervuras escolhidas, um pouco acima da encosta
	for i in lava:
		for q in pf.size() - 1:
			if pf[q][2] >= 2.0: continue
			var a: Vector3 = G[q][i]; var b: Vector3 = G[q + 1][i]; var ta := Vector3(-a.z, 0, a.x).normalized(); var wa: float = .012 + .035 * (1 - pf[q][1]) * rng.randf_range(.5, 1.3); var wb: float = .012 + .03 * (1 - pf[q + 1][1]) * .8; var o := Vector3(a.x, .3, a.z).normalized() * .014
			f.tri(a - ta * wa + o, a + ta * wa + o, b + ta * wb + o, false, false, false, 3.0); f.tri(a - ta * wa + o, b + ta * wb + o, b - ta * wb + o, false, false, false, 3.0)

static func _prisma(f: Props.F3, o: Vector3, r: float, h: float, n: int, topo: float, rot := 0.0, incl := Vector3.ZERO) -> void:
	for i in n:
		var a := Vector3(cos(rot + i * TAU / n), 0, sin(rot + i * TAU / n)) * r; var b := Vector3(cos(rot + (i + 1) * TAU / n), 0, sin(rot + (i + 1) * TAU / n)) * r; var u := Vector3(0, h, 0) + incl
		f.quad(o + a, o + b, o + b + u, o + a + u, 0.0); f.tri(o + a + u, o + b + u, o + u, true, false, false, topo)

static func meshes(kind: String) -> Array:
	if _m.has(kind): return _m[kind]
	var rng := RandomNumberGenerator.new(); rng.seed = hash(kind) % 100000; var out := []
	match kind:
		'vulcao':
			for v in 3:
				var f := Fc.new(); var w: float = [.80, .66, .95][v]
				_cone(f, rng, [[w, -.06, 0.0], [w * .70, .16, 0.0], [w * .48, .38, 0.0], [w * .32, .62, 0.0], [w * .21, .86, 0.0], [w * .18, .95, 2.0], [w * .11, .84, 3.0], [.0, .82, 3.0]], 14, .13, [[0, 5, 9], [2, 7, 11], [1, 4, 8, 12]][v])
				out.append(f.mesh())
		'basalto':                   # calçada de colunas hexagonais, mais altas no meio; algumas racharam e brilham
			for v in 3:
				var f := Fc.new(); var r := .085
				for y in range(-3, 4):
					for x in range(-3, 4):
						var c := Vector3((x + (.5 if posmod(y, 2) else .0)) * r * 1.75, 0, y * r * 1.52); var d := c.length()
						if d > .40 + .06 * v or rng.randf() < .10: continue
						var h := clampf((1.0 - d * [1.5, 1.9, 1.1][v]) * rng.randf_range(.72, 1.0), .10, 1.0); _prisma(f, c + Vector3(0, -.05, 0), r, h, 6, 3.0 if rng.randf() < .16 else 0.0, PI / 6)
				out.append(f.mesh())
		'presa':                     # obsidiana: lascas curvas e afiadas, todas viradas para o mesmo lado
			for v in 3:
				var f := Fc.new()
				for j in 3 + v:
					var a := j * 2.4 + v; var o := Vector3(cos(a), 0, sin(a)) * (.0 if j == 0 else .13 + .03 * j); var h := 1.0 if j == 0 else rng.randf_range(.35, .72); var w := .115 * (h * .6 + .4); var cur := rng.randf_range(.16, .34); var pv := []
					for q in 6:
						var t := q / 5.0; var c := o + Vector3(cur * t * t * h, h * t * (1 - .12 * t) - .05, 0.0); var s := w * pow(1 - t, .75) + .001; pv.append([c + Vector3(s * 1.25, 0, 0), c + Vector3(0, 0, s * .8), c + Vector3(-s * .7, 0, 0), c + Vector3(0, 0, -s * .8)])
					for q in 5:
						for i in 4: var A: Vector3 = pv[q][i]; var B: Vector3 = pv[q][(i + 1) % 4]; var D: Vector3 = pv[q + 1][(i + 1) % 4]; var E: Vector3 = pv[q + 1][i]; f.tri(A, B, D, false, true, false, 0.0); f.tri(A, D, E, false, false, true, 0.0)
				out.append(f.mesh())
		'geiser':                    # terraços de enxofre com poças acesas e o jato de vapor subindo em anéis
			for v in 2:
				var f := Fc.new(); var pf := []; var y := -.05; var r := .5
				for q in 6: pf.append([r, y, 0.0]); y += .05 + .012 * q; pf.append([r * .97, y, 3.0 if q % 2 == v else 0.0]); r *= .72
				pf.append([.03, y, 2.0]); _cone(f, rng, pf, 14, .10)
				for z in 3:      # jato: três colunas finas que se abrem no alto
					var a := z * TAU / 3 + v; var o := Vector3(cos(a), 0, sin(a)); var alt: float = [.62, .46, .54][z]
					f.tube(o * .012 + Vector3(0, y, 0), o * .035 + Vector3(0, y + alt * .7, 0), .016, .026, 6, 3.0); f.tube(o * .035 + Vector3(0, y + alt * .7, 0), o * .10 + Vector3(0, y + alt, 0), .026, .004, 6, 3.0)
					for g in 5: var gg := o.rotated(Vector3.UP, rng.randf_range(-1, 1)) * rng.randf_range(.08, .20) + Vector3(0, y + alt * rng.randf_range(.55, 1.1), 0); f.tube(gg, gg + Vector3(0, .035, 0), .012, 0.0, 4, 2.0)
				out.append(f.mesh())
		'arco':                      # arco natural de rocha com lava pingando do meio
			for v in 2:
				var f := Fc.new(); var pv := []; var n := 13
				for q in n:
					var a := PI * q / (n - 1); var c := Vector3(cos(a) * .62, sin(a) * (.86 if v else .74) - .06, 0); var w := (.17 - .075 * sin(a)) * rng.randf_range(.85, 1.2); var nn := Vector3(cos(a), sin(a), 0); var l := []
					for i in 6: var b := i * TAU / 6 + .3; l.append(c + nn * cos(b) * w + Vector3(0, 0, sin(b) * w * 1.1))
					pv.append(l)
				for q in n - 1:
					for i in 6: var A: Vector3 = pv[q][i]; var B: Vector3 = pv[q][(i + 1) % 6]; var D: Vector3 = pv[q + 1][(i + 1) % 6]; var E: Vector3 = pv[q + 1][i]; f.tri(A, B, D, q % 3 == 0, i % 2 == 0, false, 0.0); f.tri(A, D, E, false, false, i % 2 == 1, 0.0)
				var top := .86 if v else .74
				for z in 2: var x := -.12 + z * .2; var y1 := top - .20; f.quad(Vector3(x - .018, y1, .02), Vector3(x + .018, y1, .02), Vector3(x + .010, -.06, .02), Vector3(x - .010, -.06, .02), 3.0)
				out.append(f.mesh())
		'cascata':                   # paredão de colunas com lava caindo na frente
			for v in 2:
				var f := Fc.new()
				for j in 9: var x := (j - 4) * .115; _prisma(f, Vector3(x, -.05, rng.randf_range(-.05, .05)), .075, rng.randf_range(.72, 1.02) * (1.0 - .03 * absf(j - 4) * (j % 3)), 6, 0.0, PI / 6); _prisma(f, Vector3(x + .05, -.05, -.13), .08, rng.randf_range(.8, 1.12), 6, 0.0, PI / 6)
				for j in 3 + v:
					var x := -.30 + j * .21 + rng.randf_range(-.03, .03); var w := rng.randf_range(.022, .055); var y1 := rng.randf_range(.70, .82)
					for s in [1.0, -1.0]: f.quad(Vector3(x - w, y1, .15 if s > 0 else -.24), Vector3(x + w, y1, .15 if s > 0 else -.24), Vector3(x + w * 1.4, -.06, .20 if s > 0 else -.29), Vector3(x - w * 1.4, -.06, .20 if s > 0 else -.29), 3.0)
				out.append(f.mesh())
		'cadinho':                   # forja: pórtico alto com o caldeirão inclinado despejando metal num canal
			var f := Fc.new()
			for x in [-.34, .34]:
				for z in [-.16, .16]: f.tube(Vector3(x * 1.15, -.05, z * 1.3), Vector3(x, .92, z), .032, .024, 4)
				for q in 4: var y := .12 + q * .2; f.tube(Vector3(x * 1.12, y, -.19), Vector3(x * 1.08, y + .18, .18), .010, .010, 3)
			f.tube(Vector3(-.44, .94, -.16), Vector3(.44, .94, -.16), .03, .03, 4); f.tube(Vector3(-.44, .94, .16), Vector3(.44, .94, .16), .03, .03, 4); f.tube(Vector3(-.34, .70, 0), Vector3(.34, .70, 0), .022, .022, 6)
			var B := Basis(Vector3(1, 0, 0), .62); var g := Fc.new(); _cone(g, rng, [[.02, -.20, 0.0], [.13, -.17, 0.0], [.19, .0, 0.0], [.205, .16, 0.0], [.19, .17, 2.0], [.0, .12, 3.0]], 14, .0)
			for i in g.V.size(): f.V.append(B * g.V[i] + Vector3(0, .70, 0)); f.C.append(g.C[i]); f.U.append(g.U[i]); f.U2.append(g.U2[i])
			f.quad(Vector3(-.045, .73, .245), Vector3(.045, .73, .245), Vector3(.03, .03, .30), Vector3(-.03, .03, .30), 3.0); f.quad(Vector3(-.07, .03, .22), Vector3(.07, .03, .22), Vector3(.07, .03, .95), Vector3(-.07, .03, .95), 3.0)
			for x in [-.10, .10]: f.tube(Vector3(x, .02, .20), Vector3(x, .02, .95), .03, .03, 4)
			out.append(f.mesh())
		'alto_forno':                # torre bojuda com anéis em brasa, tubulação e chaminés acesas
			for v in 2:
				var f := Fc.new(); _cone(f, rng, [[.24, -.05, 0.0], [.22, .18, 2.0], [.225, .205, 0.0], [.26, .36, 2.0], [.262, .385, 0.0], [.17, .66, 2.0], [.168, .68, 0.0], [.12, .80, 0.0], [.15, .84, 2.0], [.10, .84, 3.0], [.0, .80, 3.0]], 12, .0)
				for q in 3 + v:
					var a := q * TAU / (3 + v) + .4; var o := Vector3(cos(a), 0, sin(a)); var h := rng.randf_range(.62, 1.0); f.tube(o * .38 + Vector3(0, -.05, 0), o * .38 + Vector3(0, h, 0), .042, .032, 7); f.tube(o * .38 + Vector3(0, h, 0), o * .38 + Vector3(0, h + .03, 0), .042, .042, 7, 2.0); f.tube(o * .38 + Vector3(0, h * .55, 0), o * .19 + Vector3(0, .58, 0), .020, .020, 5)
				out.append(f.mesh())
		'brasa':                     # rocha flutuante rachada, com o miolo aceso
			for v in 3:
				var f := Fc.new(); var P := []; var ph := (1 + sqrt(5.0)) / 2
				for e in [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]]: P.append(Vector3(e[0], e[1], e[2]).normalized() * rng.randf_range(.75, 1.1))
				for t in [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]:
					var a: Vector3 = P[t[0]]; var b: Vector3 = P[t[1]]; var c: Vector3 = P[t[2]]; var m := (a + b + c) / 3; f.tri(a * .93, b * .93, c * .93, false, false, false, 3.0)      # miolo
					f.tri(m + (a - m) * .84, m + (b - m) * .84, m + (c - m) * .84, false, false, false, .4)                                                       # placa de crosta
				out.append(f.mesh())
	_m[kind] = out
	return out

static func build(T: Trk.TrackT, gy: float, mats: Dictionary) -> Array:
	var out := []
	if not Tema.t.has('fogo'): return out
	var fogo: Dictionary = Tema.t.fogo; var rng := RandomNumberGenerator.new(); rng.seed = 177 + T.N; var lv := Q.level(); var L := {}; var oc := []      # oc = lugares tomados
	for k in ['vulcao', 'alto_forno', 'cascata', 'cadinho', 'arco', 'geiser', 'presa', 'basalto', 'brasa']:
		var alvo := int([20, 32, 46][lv] * float(fogo.get(k, 0.0))); var n := 0
		for tent in alvo * 6:
			if n >= alvo: break
			var i := rng.randi() % T.N; var sd := 1.0 if rng.randf() < .5 else -1.0; var perto := pow(rng.randf(), 1.7); var h: float; var raio: float; var alem := 300.0
			match k:
				'vulcao': h = rng.randf_range(120, 300); raio = h * 1.0; alem = 420.0
				'alto_forno': h = rng.randf_range(90, 190); raio = h * .46
				'cascata': h = rng.randf_range(80, 190); raio = h * .60
				'cadinho': h = rng.randf_range(80, 150); raio = h * .98
				'arco': h = rng.randf_range(70, 160); raio = h * .84
				'geiser': h = rng.randf_range(60, 130); raio = h * .56
				'presa': h = rng.randf_range(45, 60) + 130 * rng.randf() * rng.randf(); raio = h * .56
				'basalto': h = rng.randf_range(40, 120); raio = h * .56
				_: h = 6 + 26 * rng.randf() * rng.randf(); raio = h * 1.2
			var p := T.P[i] + T.R[i] * (T.W[i] * .5 + 16 + raio + perto * alem) * sd
			if k == 'brasa':
				p.y = maxf(T.P[i].y + rng.randf_range(-20, 110), gy + raio * 1.6)
				if not Props._free(T, p, raio + 8, false, 0): continue
			else:
				p.y = gy - 4
				if not Props._free(T, p, raio, true, gy + h * 1.2): continue
			var ok := true
			for q in oc: if Vector2(q.x - p.x, q.z - p.z).length() < q.y + raio * .85: ok = false; break
			if not ok: continue
			n += 1; oc.append(Vector3(p.x, raio * .85, p.z)); var sem := rng.randf(); var olha := atan2(T.P[i].x - p.x, T.P[i].z - p.z)      # de frente para a pista
			var b := Basis(Vector3.UP, sem * TAU)
			if k == 'arco' or k == 'cascata' or k == 'cadinho': b = Basis(Vector3.UP, olha + rng.randf_range(-.5, .5))
			elif k == 'presa': b = Basis(Vector3.UP, olha - PI / 2 + PI + rng.randf_range(-.4, .4))      # as presas se curvam para longe da pista
			elif k == 'brasa': b = b * Basis(Vector3.RIGHT, rng.randf_range(-.8, .8))
			if not L.has(k): L[k] = []
			L[k].append([Transform3D(b * Basis.from_scale(Vector3.ONE * h), p), Color(sem, rng.randf_range(-.25, .25) if k == 'brasa' else 0.0, 0, 0)])
	for k in L:
		var ms := meshes(k)
		for v in ms.size():
			var S := []
			for i in range(v, L[k].size(), ms.size()): S.append(L[k][i])
			if S.is_empty(): continue
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.use_colors = true; mm.mesh = ms[v]; mm.instance_count = S.size()
			for i in S.size(): mm.set_instance_transform(i, S[i][0]); mm.set_instance_custom_data(i, S[i][1]); mm.set_instance_color(i, Color.WHITE)
			var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mats.prop; mi.custom_aabb = Rd.BIG; mi.set_meta('obj', k); mi.set_meta('xs', S.map(func(q): return q[0])); mi.set_meta('gi', S.map(func(q): return q[1].g)); out.append(mi)
	return out
