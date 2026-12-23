class_name Cons
## Construções do cenário: cada nome de PLANTA é uma malha de poucas faces montada uma vez (e guardada), desenhada em MultiMesh com
## o material único shaders/tower.gdshader. Todo o detalhe fino (janelas, letreiros, painéis, chapas) é do shader; a malha só dá a silhueta.
## Prédios (Solid.towers): escala (w, h, w), planta dentro do quadrado ±1 e altura 0..1. Bases e estações (Props): escala igual nos 3 eixos.
## L = arestas principais, que viram traço de neon (Rd.buildStatic / Props); B = pontos com luz de sinalização.

enum { LISO, JAN, MAQ, LUZ, SOLAR, LETRA, VIDRO, PISCA, MOTOR, COB, POUSO, ROCHA, CASCO, TREL }
const VV := 1; const HH := 2; const GIRA := 4; const VH := 3

class K extends RefCounted:
	var V := PackedVector3Array(); var N := PackedVector3Array(); var U := PackedVector2Array(); var U2 := PackedVector2Array(); var C := PackedColorArray(); var I := PackedInt32Array()
	var L := PackedVector3Array(); var B := PackedVector3Array()
	var rng := RandomNumberGenerator.new()
	var gira := 0                    # sinal somado às faces (peças que giram)
	## (+ .5: a cor é gravada em 8 bits com truncamento)
	## face a-b embaixo, d-c em cima (anti-horário visto de cima, normal para fora)
	func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, k: int, e := VH) -> void:
		var n := (d - a).cross(b - a); if n.length_squared() < 1e-12: n = (c - a).cross(b - a)
		n = n.normalized(); var x := (b - a); if x.length_squared() < 1e-10: x = c - d
		x = x.normalized(); var y := x.cross(n).normalized(); if y.dot(d - a) < 0: y = -y
		var m := (a + b) * .5; var wb := maxf((b - a).length(), 1e-4); var wt := (c - d).length(); var h := maxf((((c + d) * .5) - m).dot(y), 1e-4)
		if absf(n.y) <= .9 and absf(x.y) < .1: h = maxf(absf(((c + d) * .5 - m).y), 1e-4)       # face em pé: altura na vertical (a escala do prédio não é igual)
		var o := V.size(); var col := Color((k + .5) / 255.0, rng.randf(), clampf(wt / wb * .5, 0, 1), ((e | gira) + .5) / 255.0)
		V.append_array([a, b, c, d]); U.append_array([Vector2(-wb / 2, 0), Vector2(wb / 2, 0), Vector2(wt / 2, h), Vector2(-wt / 2, h)])
		for q in 4: N.append(n); U2.append(Vector2(wb, h)); C.append(col)
		I.append_array([o, o + 1, o + 2, o, o + 2, o + 3])
	func loft(P: Array, Q: Array, k: int, e := VH, k2 := -1) -> void:
		for i in P.size(): quad(P[i], P[(i + 1) % P.size()], Q[(i + 1) % P.size()], Q[i], k if k2 < 0 or i % 2 == 0 else k2, e)
	## tampa: UV a partir do centro
	func cap(P: Array, k: int, up := 1.0) -> void:
		var m := Vector3.ZERO; for p in P: m += p / P.size()
		var r := 0.0; for p in P: r = maxf(r, (p - m).length())
		var n: Vector3 = (P[0] - m).cross(P[1] - m).normalized(); if n.y * up < 0: n = -n
		var x: Vector3 = n.cross(Vector3(0, 0, 1) if absf(n.z) < .9 else Vector3(1, 0, 0)).normalized(); var z: Vector3 = n.cross(x)
		var o := V.size(); var col := Color((k + .5) / 255.0, rng.randf(), .5, (gira + .5) / 255.0)
		for p in P: V.append(p); N.append(n); U.append(Vector2((p - m).dot(x), (p - m).dot(z))); U2.append(Vector2(r * 2, r * 2)); C.append(col)
		for i in range(1, P.size() - 1): I.append_array([o, o + i, o + i + 1])
	func ln(P: Array, closed := true) -> void:
		for i in P.size() - (0 if closed else 1): L.append(P[i]); L.append(P[(i + 1) % P.size()])
	func up(P: Array, Q: Array, st := 1) -> void:
		for i in range(0, P.size(), st): L.append(P[i]); L.append(Q[i])
	func box(x: float, z: float, hx: float, hz: float, y0: float, y1: float, k: int, top := COB, tp := 1.0, e := VH) -> Array:
		var P := Cons.rect(x, z, hx, hz, y0); var Q := Cons.rect(x, z, hx * tp, hz * tp, y1); loft(P, Q, k, e)
		if top >= 0: cap(Q, top)
		return [P, Q]
	func cil(x: float, z: float, r0: float, r1: float, y0: float, y1: float, n: int, k: int, top := COB, rot := 0.0, e := HH) -> Array:
		var P := Cons.poly(x, z, r0, n, y0, rot); var Q := Cons.poly(x, z, r1, n, y1, rot); loft(P, Q, k, e)
		if top >= 0: cap(Q, top)
		return [P, Q]
	## tubo entre dois pontos quaisquer
	func tubo(a: Vector3, b: Vector3, ra: float, rb: float, n: int, k: int, e := HH, ta := -1, tb := -1) -> void:
		var d := (b - a).normalized(); var x := d.cross(Vector3(0, 0, 1) if absf(d.z) < .9 else Vector3(1, 0, 0)).normalized(); var y := x.cross(d)
		var P := []; var Q := []
		for i in n: var w := x * cos(i * TAU / n) + y * sin(i * TAU / n); P.append(a + w * ra); Q.append(b + w * rb)
		loft(P, Q, k, e)
		if ta >= 0: cap(P, ta, -1)
		if tb >= 0: cap(Q, tb)
	func domo(x: float, z: float, y: float, r: float, n: int, m := 3, k := VIDRO, alt := 1.0) -> void:
		var P := Cons.poly(x, z, r, n, y)
		for i in range(1, m + 1):
			var a := i * PI / 2 / m; var Q := Cons.poly(x, z, maxf(r * cos(a), .0004), n, y + r * alt * sin(a)); loft(P, Q, k); P = Q
	## antena de prato: c centro, d para onde olha
	func prato(c: Vector3, d: Vector3, r: float, n := 8) -> void:
		d = d.normalized(); tubo(c, c + d * r * .22, r * .3, r * .78, n, LISO); tubo(c + d * r * .22, c + d * r * .5, r * .78, r, n, LISO); tubo(c, c + d * r * .75, r * .03, r * .02, 3, LUZ, 0)
		tubo(c + d * r * .75, c + d * r * .85, r * .07, r * .07, 4, PISCA, 0)
	func painel(o: Vector3, u: Vector3, v: Vector3, k := SOLAR) -> void: quad(o - u * .5, o + u * .5, o + u * .5 + v, o - u * .5 + v, k)
	func sinal(p: Vector3, s := .012) -> void: tubo(p, p + Vector3(0, s * 1.6, 0), s, s, 4, PISCA, 0, -1, PISCA); B.append(p + Vector3(0, s, 0))
	func anel(r0: float, r1: float, y0: float, y1: float, n: int, k_fora: int, k_dentro := LISO, k_faces := LISO) -> void:
		var A := Cons.poly(0, 0, r1, n, y0); var D := Cons.poly(0, 0, r1, n, y1); var E := Cons.poly(0, 0, r0, n, y0); var F := Cons.poly(0, 0, r0, n, y1)
		loft(A, D, k_fora, HH); loft(F, E, k_dentro, HH); loft(D, F, k_faces, VV); loft(E, A, k_faces, VV)
	func mesh() -> ArrayMesh:
		var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = V; a[Mesh.ARRAY_NORMAL] = N; a[Mesh.ARRAY_TEX_UV] = U; a[Mesh.ARRAY_TEX_UV2] = U2; a[Mesh.ARRAY_COLOR] = C; a[Mesh.ARRAY_INDEX] = I
		var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m

static func rect(x: float, z: float, hx: float, hz: float, y: float) -> Array: return [Vector3(x + hx, y, z - hz), Vector3(x + hx, y, z + hz), Vector3(x - hx, y, z + hz), Vector3(x - hx, y, z - hz)]
static func poly(x: float, z: float, r: float, n: int, y: float, rot := 0.0) -> Array:
	var o := []
	for i in n: o.append(Vector3(x + cos(rot + i * TAU / n) * r, y, z + sin(rot + i * TAU / n) * r))
	return o
## quadrado de cantos chanfrados
static func oct(h: float, c: float, y: float) -> Array:
	return [Vector3(h, y, -h + c), Vector3(h, y, h - c), Vector3(h - c, y, h), Vector3(-h + c, y, h), Vector3(-h, y, h - c), Vector3(-h, y, -h + c), Vector3(-h + c, y, -h), Vector3(h - c, y, -h)]

static var _c := {}
static func get_c(nome: String) -> Dictionary:
	if not _c.has(nome):
		var k := K.new(); k.rng.seed = absi(nome.hash()) % 99991; _planta(k, nome); _c[nome] = {m=k.mesh(), L=k.L, B=k.B, v=k.V.size(), t=k.I.size() / 3}
	return _c[nome]

static func _planta(k: K, nome: String) -> void:
	match nome:
		# ---------------- cidade (escala w, h, w) ----------------
		'degraus':                   # arranha-céu em degraus com coroa e agulha
			var y := 0.0
			for s in [[1.0, .34], [.8, .58], [.6, .78], [.4, .9]]:
				var b := k.box(0, 0, s[0], s[0], y, s[1], JAN); k.ln(b[1]); k.up(b[0], b[1]); y = s[1]
			k.box(0, 0, .44, .44, .9, .908, LUZ); k.cil(0, 0, .3, .1, .908, .94, 4, LISO, -1, PI / 4); k.cil(0, 0, .045, .0, .94, 1.12, 4, LUZ, -1); k.sinal(Vector3(0, 1.11, 0), .03)
			for s in [-1, 1]: k.box(s * .9, s * .9, .07, .07, .34, .37, MAQ); k.box(s * .62, -s * .7, .12, .07, .58, .6, MAQ)
			k.box(.0, 1.02, .16, .02, .36, .56, LETRA, -1)
		'chanfro':                   # planta chanfrada, topo cortado em bisel
			var P := oct(1, .34, 0); var Q := oct(1, .34, .8); k.loft(P, Q, JAN); var R := oct(.9, .3, .815); k.loft(Q, R, LUZ, 0)
			var S := []
			for p in R: S.append(Vector3(p.x * .98, .83 + .15 * (p.x + .9) / 1.8, p.z * .98))
			k.loft(R, S, MAQ); k.cap(S, SOLAR); k.ln(S); k.ln(Q); k.up(P, Q, 1)
			k.box(.55, .3, .02, .02, .9, 1.1, LUZ); k.sinal(Vector3(.55, 1.1, .3), .03); k.box(0, -1.02, .5, .02, .66, .76, LETRA, -1)
		'torcida':                   # planta quadrada que gira até o topo
			var P := poly(0, 0, 1.3, 4, 0, PI / 4); var n := 9
			for i in range(1, n + 1):
				var y := i / float(n) * .93; var f := 1.3 - .42 * y; var Q := poly(0, 0, minf(f, 1.0 / maxf(absf(cos(fposmod(y * 1.5, PI / 2) - PI / 4)), .7)), 4, y, PI / 4 + y * 1.5); k.loft(P, Q, JAN, VV); k.up(P, Q); P = Q
			k.ln(P); k.cap(P, POUSO); var T := poly(0, 0, .3, 6, .93); k.loft(T, poly(0, 0, .3, 6, .96), MAQ); k.cap(poly(0, 0, .3, 6, .96), COB); k.cil(.0, 0, .03, .0, .96, 1.1, 3, LUZ, -1); k.sinal(Vector3(0, 1.09, 0), .03)
		'gemeas':                    # duas torres ligadas por passarelas
			for s in [-1, 1]:
				var t := 1.0 if s > 0 else .86; var b := k.box(s * .62, 0, .36, .5, .07, t * .92, JAN); k.up(b[0], b[1]); k.ln(b[1]); var c := k.box(s * .62, 0, .25, .36, t * .92, t * .96, MAQ); k.ln(c[1])
				k.box(s * .62, 0, .015, .015, t * .96, t * 1.1, LUZ, -1); k.sinal(Vector3(s * .62, t * 1.1, 0), .03)
			var b := k.box(0, 0, 1, .8, 0, .07, JAN); k.ln(b[1])
			for y in [.44, .7]: var q := k.box(0, 0, .27, .14, y, y + .035, CASCO); k.box(0, 0, .27, .16, y - .006, y, LUZ, -1); L4(k, q[1])
			k.box(.62, .515, .12, .015, .5, .8, LETRA, -1)
		'cilindro':                  # torre redonda com aletas e pista de pouso
			var b := k.cil(0, 0, .82, .82, 0, .86, 14, JAN, -1); k.cil(0, 0, .82, 1.0, .86, .89, 14, LISO, -1); var c := k.cil(0, 0, 1.0, 1.0, .89, .9, 14, LUZ, POUSO, 0, 0); k.ln(c[1])
			for y in [.22, .45, .66]: k.anel(.82, .9, y, y + .008, 14, LUZ, LUZ, LISO)
			for i in 4:
				var a := i * PI / 2 + PI / 4; var d := Vector3(cos(a), 0, sin(a)); k.quad(d * .82, d * .99, d * .99 + Vector3(0, .8, 0), d * .82 + Vector3(0, .88, 0), LISO); k.L.append(d * .99); k.L.append(d * .99 + Vector3(0, .8, 0))
			k.box(.7, .2, .07, .07, .9, .94, MAQ); k.box(.7, .2, .012, .012, .94, 1.06, LUZ, -1); k.sinal(Vector3(.7, 1.06, .2), .028)
		'helice':                    # miolo redondo com rampa luminosa em volta
			var b := k.cil(0, 0, .62, .5, 0, .92, 12, JAN, COB); k.ln(b[1]); var n := 40; var pv := []
			for i in n + 1:
				var t := i / float(n); var a := t * TAU * 2.5; var y := .03 + t * .84; var r := .62 - .12 * y; var d := Vector3(cos(a), 0, sin(a)); var w := r + .36 - .12 * t; var h := Vector3(0, .018, 0); var y3 := Vector3(0, y, 0)
				var o := [d * r + y3, d * w + y3, d * w + y3 + h, d * r + y3 + h]
				if i: k.quad(pv[1], o[1], o[2], pv[2], LUZ, 0); k.quad(pv[2], o[2], o[3], pv[3], LISO, HH); k.quad(pv[0], o[0], o[1], pv[1], LISO, 0)
				if i % 2 == 0 and i: k.L.append(pv2); k.L.append(o[2])
				if i % 2 == 0: pv2 = o[2]
				pv = o
			k.cil(0, 0, .3, .18, .92, .96, 8, MAQ, COB); k.cil(0, 0, .03, 0, .96, 1.1, 4, LUZ, -1); k.sinal(Vector3(0, 1.09, 0), .03)
		'piramide':                  # torre afunilada com contraventamento em X
			var P := rect(0, 0, 1, 1, 0)
			for i in range(1, 5):
				var y := i * .22; var h := 1.0 - y * .74; var Q := rect(0, 0, h, h, y); k.loft(P, Q, JAN if i < 4 else MAQ); k.ln(Q); k.up(P, Q)
				for j in [0, 2]: k.L.append(P[j]); k.L.append(Q[(j + 1) % 4])
				P = Q
			k.cap(P, COB); k.cil(0, 0, .34, .0, .88, 1.12, 4, LUZ, -1, PI / 4); k.sinal(Vector3(0, 1.11, 0), .03)
		'portal':                    # prédio vazado: duas pernas e um bloco em cima
			for s in [-1, 1]: var b := k.box(s * .72, 0, .28, .55, 0, .66, JAN, -1); k.up(b[0], b[1]); k.box(s * .72, 0, .3, .57, .4, .41, LUZ, -1)
			var c := k.box(0, 0, 1, .6, .66, .92, JAN); k.ln(c[0]); k.ln(c[1]); k.up(c[0], c[1]); k.box(0, 0, .44, .5, .648, .66, LUZ, LUZ)
			k.box(-.5, .1, .2, .2, .92, .96, MAQ); k.box(.4, -.2, .28, .16, .92, .945, MAQ); k.prato(Vector3(.45, .95, .25), Vector3(.5, .15, .3), .13, 7); k.box(-.5, .1, .015, .015, .96, 1.08, LUZ, -1); k.sinal(Vector3(-.5, 1.08, .1), .03)
			k.box(0, .615, .7, .015, .74, .85, LETRA, -1)
		'mirante':                   # torre fina com disco no alto
			var b := k.cil(0, 0, .55, .2, 0, .7, 8, JAN, -1); k.up(b[0], b[1], 2); k.cil(0, 0, .2, .85, .7, .755, 14, LISO, -1); k.cil(0, 0, .85, .98, .755, .775, 14, LUZ, -1, 0, 0); var c := k.cil(0, 0, .98, .8, .775, .82, 14, CASCO, COB); k.ln(c[0])
			k.cil(0, 0, .4, .34, .82, .87, 10, JAN, COB); k.cil(0, 0, .1, .0, .87, 1.15, 5, TREL, -1); k.sinal(Vector3(0, 1.14, 0), .035); k.anel(.3, .42, .3, .306, 8, LUZ); k.anel(.24, .36, .5, .506, 8, LUZ)
		'bloco':                     # prédio baixo e largo, com a cobertura cheia
			var b := k.box(0, 0, 1, 1, 0, .5, JAN); k.up(b[0], b[1]); k.ln(b[1]); var c := k.box(-.3, -.2, .62, .7, .5, .8, JAN); k.up(c[0], c[1]); k.ln(c[1])
			k.cil(.68, .55, .24, .24, .5, .62, 8, MAQ, POUSO); k.box(.68, -.5, .2, .3, .5, .58, MAQ); k.box(.68, -.5, .06, .06, .58, .7, LISO)
			k.box(-.55, .1, .22, .2, .8, .88, MAQ); k.box(0, -.55, .12, .25, .8, .85, LISO); k.prato(Vector3(-.05, .84, .2), Vector3(.4, .3, .5), .16, 7); k.box(-.75, -.75, .012, .012, .8, 1.05, LUZ, -1); k.sinal(Vector3(-.75, 1.05, -.75), .025)
			k.box(.3, 1.015, .5, .015, .3, .44, LETRA, -1); k.box(1.015, -.2, .015, .1, .1, .46, LETRA, -1)
		'patio':                     # quadra com torre de canto e estufa
			var b := k.box(0, 0, 1, 1, 0, .3, JAN); k.ln(b[1]); k.up(b[0], b[1]); var c := k.box(.58, .58, .4, .4, .3, 1, JAN); k.ln(c[1]); k.up(c[0], c[1]); k.box(.58, .58, .3, .3, 1, 1.03, MAQ)
			k.domo(-.35, -.3, .3, .5, 10, 3, VIDRO, .32); k.cil(-.6, .65, .16, .16, .3, .42, 7, MAQ, COB); k.cil(-.2, .7, .12, .12, .3, .39, 7, MAQ, COB); k.box(.165, .58, .015, .12, .45, .9, LETRA, -1)
		'favo':                      # feixe de colunas sextavadas de alturas diferentes
			for i in 7:
				var a := i * TAU / 6; var o := Vector3(cos(a), 0, sin(a)) * (.6 if i else 0.0); var h: float = [1.0, .8, .52, .7, .4, .88, .6][i]
				var b := k.cil(o.x, o.z, .34, .34, 0, h * .95, 6, JAN, -1, PI / 6, VH); var c := k.cil(o.x, o.z, .34, .24, h * .95, h * .965, 6, LUZ, COB, PI / 6, 0); k.ln(b[1])
				if i % 2 == 0: k.up(b[0], b[1], 3)
			k.cil(0, 0, .03, 0, .96, 1.1, 4, LUZ, -1); k.sinal(Vector3(0, 1.09, 0), .03)
		'longe1':                    # versões leves para o horizonte
			var b := k.box(0, 0, 1, 1, 0, .66, JAN); k.up(b[0], b[1]); k.ln(b[1]); var c := k.box(0, 0, .66, .66, .66, .93, JAN); k.up(c[0], c[1]); k.ln(c[1]); k.cil(0, 0, .06, 0, .93, 1.1, 3, LUZ, -1); k.B.append(Vector3(0, 1.1, 0))
		'longe2':
			var P := rect(0, 0, 1, 1, 0); var Q := [Vector3(1, .98, -1), Vector3(1, .98, 1), Vector3(-1, .84, 1), Vector3(-1, .84, -1)]; k.loft(P, Q, JAN); k.cap(Q, SOLAR); k.ln(Q); k.up(P, Q)
		'longe3':
			var b := k.cil(0, 0, .95, .8, 0, .9, 8, JAN, -1); k.cil(0, 0, .86, .5, .9, .95, 8, LUZ, COB, 0, 0); k.ln(b[1]); k.up(b[0], b[1], 2)
		# ---------------- ruínas submersas ----------------
		'zigurate':
			var y := 0.0
			for i in 5:
				var h := 1.0 - i * .18; var b := k.box(0, 0, h, h, y, y + .17, CASCO if i % 2 == 0 else LISO, COB, .94); k.ln(b[1]); k.up(b[0], b[1]); y += .17
			k.box(0, 0, .16, .16, .85, .97, JAN); k.box(0, 0, .22, .22, .97, 1.0, LUZ); k.quad(Vector3(-.16, 0, 1), Vector3(.16, 0, 1), Vector3(.16, .85, .2), Vector3(-.16, .85, .2), MAQ, VV)
		'templo':                    # colunata com frontão, um canto caído
			var b := k.box(0, 0, 1, .8, 0, .14, LISO); k.ln(b[1]); b = k.box(0, 0, .9, .7, .14, .22, LISO); k.box(0, 0, .5, .4, .22, .68, JAN, COB)
			for i in 6:
				for s in [-1, 1]:
					var x := -.8 + i * .32; var q: float = .7 if not (i > 3 and s > 0) else .36 + .1 * (i % 2); k.cil(x, s * .58, .08, .065, .22, q, 6, LISO, COB, 0, VH)
			b = k.box(-.12, 0, .8, .7, .7, .78, LISO); k.ln(b[0]); k.ln(b[1]); k.box(-.12, 0, .81, .71, .735, .745, LUZ, -1)
			var A := Vector3(-.9, .78, .7); var D := Vector3(.66, .78, .7); var T := Vector3(-.12, 1.0, .7); var z := Vector3(0, 0, -1.4)
			k.quad(D, A, T, T, LISO, 0); k.quad(A + z, D + z, T + z, T + z, LISO, 0); k.quad(A, A + z, T + z, T, LISO); k.quad(D + z, D, T, T + z, LISO); k.L.append_array([A, T, T, D, A + z, T + z, T + z, D + z, T, T + z])
		'quebrada':                  # torre partida: cada canto termina numa altura
			var P := oct(1, .3, 0); var Q := oct(.86, .28, .45); k.loft(P, Q, JAN); k.up(P, Q, 2); k.ln(Q); var R := []; var hs := [.95, 1.0, .82, .66, .6, .72, .58, .8]
			for i in 8: R.append(Vector3(Q[i].x * .92, hs[i], Q[i].z * .92))
			k.loft(Q, R, JAN, VV); k.up(Q, R, 2); k.ln(R); k.cap(oct(.8, .26, .56), MAQ); k.box(.3, .2, .05, .05, .56, .9, LISO); k.box(-.3, -.1, .05, .05, .56, .78, LISO)
		'aqueduto':                  # arcos em dois andares
			for i in 4: var b := k.box(-.84 + i * .56, 0, .12, .3, 0, .6, LISO, -1); k.up(b[0], b[1], 2)
			for i in 3:
				var x := -.56 + i * .56; var pv := Vector3(x - .16, .4, 0)
				for j in range(1, 6): var a := PI - j * PI / 5; var p := Vector3(x + cos(a) * .16, .4 + sin(a) * .18, 0); for s in [-1, 1]: var e := Vector3(0, 0, .3 * s); k.quad(p + e, pv + e, Vector3(pv.x, .6, 0) + e, Vector3(p.x, .6, 0) + e, LISO, 0); k.L.append(pv + e); k.L.append(p + e)
				for j in range(1, 6): var a := PI - j * PI / 5; pv = Vector3(x + cos(a - -PI / 5) * .16, .4 + sin(a + PI / 5) * .18, 0); var p := Vector3(x + cos(a) * .16, .4 + sin(a) * .18, 0); k.quad(pv + Vector3(0, 0, .3), p + Vector3(0, 0, .3), p - Vector3(0, 0, .3), pv - Vector3(0, 0, .3), LUZ, 0)
			var c := k.box(0, 0, .98, .34, .6, .68, LISO); k.ln(c[1]); k.ln(c[0])
			for i in 6: if i != 4: k.box(-.84 + i * .33, 0, .05, .2, .68, .88 - .07 * (i % 3), LISO)
		'obelisco':
			var b := k.box(0, 0, 1, 1, 0, .06, LISO); k.ln(b[1]); k.box(0, 0, .7, .7, .06, .12, LISO); b = k.box(0, 0, .42, .42, .12, .86, CASCO, -1, .66); k.up(b[0], b[1]); k.ln(b[1]); k.cil(0, 0, .392, 0, .86, 1.0, 4, LUZ, -1, PI / 4)
			for s in [-1, 1]: k.box(s * .8, .8, .1, .1, .06, .2, LISO); k.box(s * .8, -.8, .1, .1, .06, .14, LISO)
			k.box(0, .4, .1, .01, .2, .7, LETRA, -1)
		# ---------------- rocha, troncos e obras em cima deles ----------------
		'mesa', 'mesa2', 'mesa3':
			var n := 9; var P := []; var lv: Array = {mesa=[[1.0, 0.0], [.78, .16], [.66, .5], [.7, .56], [.6, .9], [.52, 1.0]], mesa2=[[1.0, 0.0], [.7, .2], [.5, .62], [.6, .72], [.62, .84], [.4, 1.0]], mesa3=[[.95, 0.0], [.6, .28], [.42, .55], [.3, .78], [.18, 1.0]]}[nome]
			var rr := []; for i in n: rr.append(k.rng.randf_range(.72, 1.0))
			for j in lv.size():
				var Q := []
				for i in n: var a: float = i * TAU / n + j * .07; var r: float = lv[j][0] * rr[i] * k.rng.randf_range(.92, 1.0); Q.append(Vector3(cos(a) * r, lv[j][1] * (1 + (.03 * sin(i * 2.4) if j else 0.0)), sin(a) * r))
				if j: k.loft(P, Q, ROCHA, HH if j % 2 else 0); k.up(P, Q, 3)
				P = Q
			k.cap(P, COB); k.ln(P)
		'mina':                      # mesa com torre de extração, silos e esteira
			var P := poly(0, 0, 1, 8, 0); var Q := poly(0, 0, .74, 8, .42); k.loft(P, Q, ROCHA, HH); k.cap(Q, COB); k.ln(Q); k.up(P, Q, 2)
			var b := k.box(-.1, 0, .22, .22, .42, .93, TREL, COB, .5); k.up(b[0], b[1]); k.box(-.1, 0, .2, .2, .93, .97, CASCO); k.box(-.1, 0, .24, .24, .925, .93, LUZ); k.sinal(Vector3(-.1, .97, 0), .03)
			for i in 3: var c := k.cil(.4, -.32 + i * .32, .14, .14, .42, .66 - .04 * i, 8, CASCO, COB); k.ln(c[1])
			k.quad(Vector3(.0, .8, .06), Vector3(.0, .8, -.06), Vector3(.4, .68, -.38), Vector3(.4, .68, -.26), LUZ, 0); k.box(-.45, .3, .16, .12, .42, .5, JAN)
		'refinaria':                 # torres de destilação, esferas e tocha
			var b := k.box(0, 0, 1, .9, 0, .06, CASCO); k.ln(b[1])
			for q in [[-.55, -.3, .15, .92], [-.15, -.4, .11, .74], [.2, -.35, .13, .6]]:
				var c := k.cil(q[0], q[1], q[2], q[2] * .85, .06, q[3], 8, CASCO, COB); k.ln(c[1]); k.up(c[0], c[1], 4)
				for y in [.35, .6, .85]: k.cil(q[0], q[1], q[2] * 1.25, q[2] * 1.25, q[3] * y, q[3] * y + .008, 8, LUZ, LISO, 0, 0)
			for x in [-.6, -.1, .4]: k.cil(x, .45, .2, .2, .06, .26, 9, LISO, COB); k.box(x, .45, .21, .21, .2, .205, LUZ, -1)
			b = k.box(.75, .0, .1, .1, .06, .95, TREL, -1, .4); k.up(b[0], b[1]); k.cil(.75, 0, .05, .0, .95, 1.08, 5, MOTOR, -1); k.quad(Vector3(-.55, .5, -.3), Vector3(-.55, .47, -.3), Vector3(.75, .47, 0), Vector3(.75, .5, 0), LISO); k.box(.35, .1, .25, .2, .06, .2, JAN)
		'tronco', 'tronco2', 'tronco_l':         # árvore gigante retorcida, com casulos habitados
			var lg := nome == 'tronco_l'; var n := 5 if lg else 7; var P := []; var m := 4 if lg else 7; var g := 1.0 if nome == 'tronco' else -1.0
			for j in m + 1:
				var t := j / float(m); var Q := []; var r := (.95 * pow(1 - t, 1.7) + .13 + (.1 * smoothstep(.75, 1.0, t))) * .9; var o := Vector3(sin(t * 3.0 * g) * .16 * t, 0, cos(t * 2.4) * .16 * t - .1 * t)
				for i in n: var a := i * TAU / n + t * 1.7 * g; var w := r * (1.0 + .22 * (1 if i % 2 else -1) * (1 - t * .7)); Q.append((o + Vector3(cos(a) * w, t * .95, sin(a) * w)).clamp(Vector3(-1, 0, -1), Vector3(1, 1, 1)))
				if j: k.loft(P, Q, ROCHA, VV); k.up(P, Q, 2)
				P = Q
			if lg: k.cap(P, LUZ); k.ln(P); return      # versão leve para longe, sem casulos
			for q in ([[.5, .3, .42], [.68, 2.6, .34], [.84, 4.6, .46]] if nome == 'tronco' else [[.95, 0.0, .7]]):
				var y: float = q[0]; var a: float = q[1]; var c := Vector3(cos(a) * .3, y, sin(a) * .3) if nome == 'tronco' else Vector3(P[0].x * .5, y, 0); var r: float = q[2]
				k.cil(c.x, c.z, r * .3, r, y - .035, y, 9, LISO, -1); k.cil(c.x, c.z, r, r, y, y + .006, 9, LUZ, COB, 0, 0); k.domo(c.x, c.z, y + .006, r * .72, 9, 3, VIDRO, .1 if nome == 'tronco' else .16); k.B.append(c + Vector3(0, .1, 0))
		'cogumelo':                  # chapéus luminosos empilhados
			var b := k.cil(0, 0, .3, .14, 0, .8, 7, ROCHA, -1); k.up(b[0], b[1], 3)
			for q in [[.42, .62], [.62, .8], [.8, 1.0]]:
				var c := k.cil(0, 0, .16, q[1], q[0] - .02, q[0], 11, LUZ, -1, 0, 0); k.ln(c[1]); k.cil(0, 0, q[1], q[1] * .68, q[0], q[0] + .05, 11, CASCO, -1); k.cil(0, 0, q[1] * .68, .12, q[0] + .05, q[0] + .085, 11, LISO, COB)
			k.B.append(Vector3(0, .93, 0))
		'chamine':                   # fumarola com casca de anéis e garganta em brasa
			var P := poly(0, 0, 1, 8, 0); var lv := [[.7, .14], [.52, .3], [.56, .34], [.36, .6], [.4, .64], [.26, .94], [.32, 1.0]]
			for j in lv.size():
				var Q := []; for i in 8: var a := i * TAU / 8; var r: float = lv[j][0] * k.rng.randf_range(.86, 1.12); Q.append(Vector3(cos(a) * r, lv[j][1], sin(a) * r))
				k.loft(P, Q, ROCHA, HH if j % 2 else 0); if j % 2 == 0: k.up(P, Q, 2)
				P = Q
			k.ln(P); k.cap(poly(0, 0, .2, 8, .985), MOTOR)
		'sonda':                     # plataforma sobre pernas, com torre de perfuração
			for x in [-.72, .72]: for z in [-.72, .72]: k.tubo(Vector3(x * 1.2, 0, z * 1.2), Vector3(x, .5, z), .07, .07, 5, LISO, VH); k.L.append(Vector3(x * 1.2, 0, z * 1.2)); k.L.append(Vector3(x, .5, z))
			k.box(0, 0, .92, .92, .485, .5, LUZ, -1); var b := k.box(0, 0, .95, .95, .5, .58, CASCO); k.ln(b[0]); k.ln(b[1]); k.box(0, 0, .12, .12, 0, .5, TREL, -1)
			b = k.box(.1, .1, .3, .3, .58, .98, TREL, LISO, .3); k.up(b[0], b[1]); k.sinal(Vector3(.1, .98, .1), .035); k.box(-.6, -.5, .28, .3, .58, .7, JAN); k.box(-.6, -.5, .2, .2, .7, .76, JAN, POUSO); k.cil(.65, -.6, .16, .16, .58, .7, 8, MAQ, COB); k.box(-.6, .65, .04, .04, .58, .8, LISO); k.quad(Vector3(-.62, .8, .65), Vector3(-.58, .8, .65), Vector3(-.2, .86, .9), Vector3(-.24, .86, .9), LISO)
		# ---------------- bases no chão (escala igual nos 3 eixos; raio ~1) ----------------
		'cupulas':                   # três cúpulas de vidro ligadas por túneis
			for q in [[0, 0, .52, 12], [.66, .42, .28, 9], [-.55, .6, .22, 8]]:
				var x: float = q[0]; var z: float = q[1]; var r: float = q[2]; var P := k.cil(x, z, r * 1.08, r * 1.08, 0, .1, q[3], CASCO, -1); k.cil(x, z, r * 1.08, r, .1, .12, q[3], LUZ, -1, 0, 0); k.ln(P[1]); k.domo(x, z, .12, r, q[3], 3, VIDRO, .92)
				k.box(x - r * .2, z + r * .1, r * .22, r * .2, .1, .1 + r * .5, JAN); k.box(x + r * .3, z - r * .3, r * .14, r * .16, .1, .1 + r * .32, JAN)
			k.tubo(Vector3(.3, .08, .2), Vector3(.6, .08, .38), .07, .07, 7, CASCO); k.tubo(Vector3(-.3, .08, .34), Vector3(-.5, .08, .55), .06, .06, 7, CASCO)
			k.box(.1, -.75, .2, .14, 0, .12, CASCO); k.tubo(Vector3(.1, .06, -.62), Vector3(.05, .06, -.4), .06, .06, 6, LISO); k.box(-.6, -.35, .02, .02, 0, .7, TREL, -1); k.sinal(Vector3(-.6, .7, -.35), .02); k.prato(Vector3(-.6, .5, -.35), Vector3(-.6, .5, -.4), .14)
		'torre_mar':                 # torre submarina: discos habitados num eixo, com cabos
			k.cil(0, 0, .12, .1, 0, 1.75, 8, LISO, -1); k.cil(0, 0, .5, .16, 0, .14, 9, ROCHA, -1)
			for q in [[.45, .55], [.9, .42], [1.3, .5], [1.62, .26]]:
				var y: float = q[0]; var r: float = q[1]; k.cil(0, 0, .12, r, y - .1, y - .02, 12, LISO, -1); var c := k.cil(0, 0, r, r, y - .02, y + .07, 12, CASCO, -1); k.ln(c[1]); k.cil(0, 0, r, .12, y + .07, y + .15, 12, LISO, -1); k.cil(0, 0, r * 1.02, r * .96, y - .035, y - .02, 12, LUZ, -1, 0, 0)
			k.domo(0, 0, 1.72, .15, 8, 2); k.sinal(Vector3(0, 1.87, 0), .025)
			for i in 3: var a := i * TAU / 3 + .4; k.L.append(Vector3(cos(a) * .95, 0, sin(a) * .95)); k.L.append(Vector3(cos(a) * .4, .9, sin(a) * .4)); k.box(cos(a) * .92, sin(a) * .92, .06, .06, 0, .06, MAQ)
			k.tubo(Vector3(.5, 1.32, 0), Vector3(.78, 1.32, 0), .06, .06, 7, CASCO, HH, -1, MOTOR)
		'polar':                     # módulos sobre pernas hidráulicas, como as estações da Antártida
			for i in 4:
				var x := -.75 + i * .5; var r := .2 if i != 1 else .26; var P := [Vector3(x - .2, .3, r), Vector3(x - .2, .3, -r), Vector3(x - .2, .5, -r * 1.15), Vector3(x - .2, .62, -r * .6), Vector3(x - .2, .62, r * .6), Vector3(x - .2, .5, r * 1.15)]; var Q := []; for p in P: Q.append(p + Vector3(.4, 0, 0))
				k.loft(Q, P, LISO); k.cap(P, LISO); k.cap(Q, LISO); k.ln(P); k.ln(Q)
				for s in [-1, 1]: k.painel(Vector3(x, .36, s * r * 1.16), Vector3(.36 * s, 0, 0), Vector3(0, .14, 0), CASCO); k.tubo(Vector3(x - .12, 0, s * .26), Vector3(x - .06, .32, s * .14), .022, .022, 4, LISO); k.tubo(Vector3(x + .12, 0, s * .26), Vector3(x + .06, .32, s * .14), .022, .022, 4, LISO)
				if i < 3: k.tubo(Vector3(x + .2, .44, 0), Vector3(x + .3, .44, 0), .1, .1, 6, MAQ)
			k.cil(-.25, 0, .16, .16, .62, .72, 8, JAN, -1); k.domo(-.25, 0, .72, .16, 8, 2); k.box(.75, 0, .018, .018, .62, 1.3, TREL, -1); k.sinal(Vector3(.75, 1.3, 0), .02); k.prato(Vector3(.25, .68, 0), Vector3(.5, .5, .3), .16); k.box(-.3, .75, .16, .1, 0, .16, CASCO); k.cil(.3, .7, .1, .1, 0, .22, 7, MAQ, COB)
		'radar':                     # cúpula de radar e mastro de antenas
			var b := k.cil(0, 0, .5, .42, 0, .5, 8, JAN, -1, 0, VH); k.up(b[0], b[1], 2); k.cil(0, 0, .42, .56, .5, .56, 12, LISO, POUSO); k.cil(0, 0, .56, .56, .56, .575, 12, LUZ, -1, 0, 0); k.cil(0, 0, .3, .42, .56, .7, 10, LISO, -1); k.domo(0, 0, .7, .42, 10, 3, CASCO, .95)
			b = k.box(.72, .3, .09, .09, 0, 1.5, TREL, -1, .35); k.up(b[0], b[1]); k.sinal(Vector3(.72, 1.5, .3), .03); k.prato(Vector3(.72, .95, .4), Vector3(.2, .25, 1), .24, 9); k.prato(Vector3(.8, 1.2, .3), Vector3(1, .1, 0), .15, 8); k.box(-.6, .5, .26, .18, 0, .2, CASCO); k.box(-.55, -.55, .16, .16, 0, .14, MAQ)
		'catedral':                  # agulhas góticas de cristal em volta de uma nave alta
			var b := k.cil(0, 0, .42, .3, 0, 1.1, 6, JAN, -1, 0, VH); k.up(b[0], b[1]); k.ln(b[1]); k.cil(0, 0, .34, 0, 1.1, 2.1, 6, VIDRO, -1, 0, VH); k.up(b[1], [Vector3(0, 2.1, 0), Vector3(0, 2.1, 0), Vector3(0, 2.1, 0), Vector3(0, 2.1, 0), Vector3(0, 2.1, 0), Vector3(0, 2.1, 0)], 2); k.cil(0, 0, .345, .345, 1.09, 1.11, 6, LUZ, -1, 0, 0)
			for i in 6:
				var a := i * TAU / 6; var d := Vector3(cos(a), 0, sin(a)); var h := .72 if i % 2 else .55; k.cil(d.x * .82, d.z * .82, .1, .08, 0, h, 4, JAN, -1, a, VH); k.cil(d.x * .82, d.z * .82, .1, 0, h, h + .42, 4, VIDRO, -1, a, VH); k.L.append(d * .82 + Vector3(0, h, 0)); k.L.append(d * .82 + Vector3(0, h + .42, 0))
				var s := Vector3(-d.z, 0, d.x) * .03; k.quad(d * .8 + s + Vector3(0, h - .16, 0), d * .8 - s + Vector3(0, h - .16, 0), d * .34 - s + Vector3(0, h + .3, 0), d * .34 + s + Vector3(0, h + .3, 0), LUZ, 0)
				k.quad(d * .82 + Vector3(0, h - .22, 0), d * .82 + Vector3(0, h - .05, 0), d * .34 + Vector3(0, h + .3, 0), d * .34 + Vector3(0, h + .08, 0), LISO)
		'farol':                     # farol / antena de gelo
			var b := k.cil(0, 0, .34, .16, 0, 1.25, 8, CASCO, -1); k.up(b[0], b[1], 2); k.cil(0, 0, .16, .32, 1.25, 1.32, 9, LISO, COB); k.cil(0, 0, .15, .15, 1.32, 1.5, 7, MOTOR, -1, 0, 0); k.cil(0, 0, .26, .04, 1.5, 1.62, 9, LISO, -1); k.sinal(Vector3(0, 1.62, 0), .025); k.cil(0, 0, .7, .62, 0, .1, 9, CASCO, COB); k.box(.42, .1, .18, .14, .1, .26, JAN)
			for y in [.45, .85]: k.anel(.2, .34 - y * .06, y, y + .012, 8, LUZ)
		# ---------------- espaço (escala igual; tudo dentro do raio 1,55) ----------------
		'roda':                      # roda habitada que gira num eixo parado
			k.cil(0, 0, .15, .15, -.75, .75, 10, CASCO, -1); k.cil(0, 0, .21, .21, -.16, .16, 10, MAQ, -1); k.cil(0, 0, .15, .05, .75, .92, 10, LISO, COB); k.cil(0, 0, .11, .24, -.98, -.75, 10, LISO, -1)
			k.gira = GIRA; k.anel(.8, 1.0, -.1, .1, 24, CASCO, JAN, LISO); k.anel(.86, .94, .1, .115, 24, LUZ); k.anel(1.0, 1.03, -.012, .012, 24, LUZ)
			for i in 6: var a := i * TAU / 6; var d := Vector3(cos(a), 0, sin(a)); k.tubo(d * .18, d * .82, .035, .035, 6, CASCO if i % 2 else TREL); if i % 2: k.tubo(d * 1.0, d * 1.1, .06, .045, 6, MAQ, HH, -1, PISCA)
			k.gira = 0
			for s in [-1, 1]: k.tubo(Vector3(s * .14, -.55, 0), Vector3(s * .42, -.55, 0), .02, .02, 4, LISO); for j in 3: k.painel(Vector3(s * (.55 + j * .27), -.55, -.3), Vector3(.25 * s, 0, 0), Vector3(0, .04, .6))
			k.prato(Vector3(0, .92, 0), Vector3(.3, 1, .2), .2, 10); k.tubo(Vector3(0, .5, .14), Vector3(0, .5, .5), .045, .045, 7, CASCO, HH, -1, LUZ); _nave(k, Vector3(0, .5, .68), .13); k.cap(poly(0, 0, .2, 10, -.97), MOTOR, -1)
		'trelica':                   # viga comprida com módulos, painéis e radiadores
			k.box(0, 0, .05, .05, -.05, .05, LISO); k.tubo(Vector3(-1.35, 0, 0), Vector3(1.35, 0, 0), .06, .06, 4, TREL, VV)
			for s in [-1, 1]:
				for x in [.62, .95, 1.28]: for t in [-1, 1]: k.painel(Vector3(s * x, 0, t * .08), Vector3(.25, 0, 0), Vector3(0, .05, t * .72))
				k.painel(Vector3(s * .34, -.06, 0), Vector3(.18, 0, 0), Vector3(0, -.5, .06), MAQ); k.tubo(Vector3(s * 1.35, 0, 0), Vector3(s * 1.42, 0, 0), .04, .04, 5, PISCA, 0, -1, PISCA)
			k.tubo(Vector3(0, .12, -.62), Vector3(0, .12, .5), .13, .13, 10, CASCO, HH, LISO, LISO); k.tubo(Vector3(0, .12, .5), Vector3(0, .12, .6), .13, .06, 10, LISO, HH, -1, LUZ); k.tubo(Vector3(0, .12, -.18), Vector3(.42, .12, -.18), .1, .1, 9, CASCO, HH, -1, LISO); k.tubo(Vector3(0, .12, -.18), Vector3(-.36, .12, -.18), .1, .1, 9, JAN, HH, -1, LISO); k.tubo(Vector3(0, .12, .15), Vector3(0, .5, .15), .09, .09, 9, CASCO, HH, -1, LISO)
			k.domo(0, .15, .5, .09, 8, 2); k.prato(Vector3(-.3, .22, -.18), Vector3(-.2, 1, -.4), .16, 9); k.anel(.0, .0, 0, 0, 3, LISO); _nave(k, Vector3(0, .12, .8), .12)
		'habitat':                   # cilindro-cidade que gira, com faixas de vidro e espelhos
			k.gira = GIRA; var n := 12; var P := poly(0, 0, .42, n, -.85); var Q := poly(0, 0, .42, n, .85); k.loft(P, Q, JAN, HH, VIDRO); k.cil(0, 0, .42, .2, .85, 1.0, n, CASCO, -1); k.cil(0, 0, .2, .42, -1.0, -.85, n, CASCO, -1); for y in [-.85, -.28, .28, .85]: k.anel(.42, .47, y - .015, y + .015, n, LUZ)
			for i in 3: var a := i * TAU / 3; var d := Vector3(cos(a), 0, sin(a)); var s := Vector3(-d.z, 0, d.x); k.quad(d * .46 + s * .2 + Vector3(0, -.8, 0), d * .46 - s * .2 + Vector3(0, -.8, 0), d * .98 - s * .2 + Vector3(0, .75, 0), d * .98 + s * .2 + Vector3(0, .75, 0), SOLAR)
			k.gira = 0; k.cil(0, 0, .1, .1, 1.0, 1.22, 8, CASCO, LUZ); k.cil(0, 0, .1, .1, -1.2, -1.0, 8, MAQ, -1); k.prato(Vector3(0, -1.2, 0), Vector3(0, -1, 0), .24, 10); _nave(k, Vector3(.24, 1.16, 0), .1)
		'estaleiro':                 # doca aberta com um cargueiro em obras
			for i in 5:
				var z := -.9 + i * .45; var P := []; for q in [[.62, -.4], [.62, .4], [-.62, .4], [-.62, -.4]]: P.append(Vector3(q[0], q[1], z))
				for j in 4: k.tubo(P[j], P[(j + 1) % 4], .035, .035, 4, TREL if j % 2 else LISO, VV)
				k.tubo(Vector3(-.3, .36, z), Vector3(.3, .36, z), .02, .02, 4, LUZ, 0)
			for x in [-.62, .62]: for y in [-.4, .4]: k.tubo(Vector3(x, y, -.95), Vector3(x, y, .95), .04, .04, 4, LISO, VH); k.tubo(Vector3(x, y, .95), Vector3(x, y, 1.02), .03, .03, 4, PISCA, 0, -1, PISCA)
			k.tubo(Vector3(0, -.02, -.8), Vector3(0, -.02, .35), .2, .2, 8, CASCO, VH, LISO); k.tubo(Vector3(0, -.02, .35), Vector3(0, -.02, .8), .2, .05, 8, LISO, VH); for s in [-1, 1]: k.tubo(Vector3(s * .22, -.06, -.85), Vector3(s * .22, -.06, -.4), .08, .08, 7, MAQ, HH, MOTOR)
			k.box(.85, 0, .2, .3, -.2, .25, JAN, LISO); k.box(.85, 0, .2, .3, -.21, -.2, LUZ, -1); k.box(.85, .1, .015, .015, .25, .7, TREL, -1); k.sinal(Vector3(.85, .7, .1), .025); for t in [-1, 1]: k.painel(Vector3(-.98, 0, t * .3), Vector3(.02, .5, 0), Vector3(-.5, 0, 0)); k.tubo(Vector3(-.62, 0, t * .3), Vector3(-1.0, 0, t * .3), .02, .02, 4, LISO)
		'cargueiro':                 # nave de carga pequena, com contêineres e motores
			k.tubo(Vector3(0, 0, -.7), Vector3(0, 0, .55), .07, .07, 6, TREL, VV)
			for i in 4: for s in [-1, 1]: k.box(s * .19, -.5 + i * .28, .11, .12, -.13, .13, CASCO if (i + (1 if s > 0 else 0)) % 2 else MAQ, LISO)
			k.tubo(Vector3(0, 0, .55), Vector3(0, 0, .8), .2, .22, 8, CASCO, VH, LISO); k.tubo(Vector3(0, 0, .8), Vector3(0, 0, 1.05), .22, .06, 8, LISO, VH, -1, LUZ); k.box(0, .7, .1, .08, .18, .3, JAN)
			k.tubo(Vector3(0, 0, -.72), Vector3(0, 0, -.95), .26, .2, 8, MAQ, VH, -1); for a in 3: var d := Vector3(cos(a * TAU / 3 + PI / 2), sin(a * TAU / 3 + PI / 2), 0) * .13; k.tubo(d + Vector3(0, 0, -.92), d + Vector3(0, 0, -1.06), .06, .09, 7, LISO, HH, -1, MOTOR); k.tubo(d + Vector3(0, 0, -1.06), d + Vector3(0, 0, -1.4), .06, .0, 5, MOTOR, 0)
			for s in [-1, 1]: k.tubo(Vector3(s * .32, 0, .3), Vector3(s * .36, 0, .3), .025, .025, 4, PISCA, 0, -1, PISCA)
		'mineradora':                # asteroide cavado, com base, sonda e cabos
			var P := []; var m := 5; var n := 9
			for j in m + 1:
				var a := -PI / 2 + j * PI / m; var Q := []; for i in n: var b := i * TAU / n; var r := k.rng.randf_range(.56, .72); Q.append(Vector3(cos(b) * cos(a) * r, sin(a) * r * .8, sin(b) * cos(a) * r))
				if j: k.loft(P, Q, ROCHA, HH if j % 2 else 0)
				P = Q
			k.cil(0, 0, .5, .46, .42, .56, 10, CASCO, COB); k.cil(0, 0, .48, .48, .555, .57, 10, LUZ, -1, 0, 0); k.domo(-.14, .1, .56, .2, 9, 3); k.box(.2, -.1, .1, .12, .56, .78, JAN); k.box(.2, .22, .03, .03, .56, 1.05, TREL, -1); k.sinal(Vector3(.2, 1.05, .22), .025); k.prato(Vector3(-.2, .66, -.26), Vector3(-.4, 1, -.5), .15, 8)
			k.tubo(Vector3(.6, 0, 0), Vector3(1.05, 0, 0), .16, .16, 8, CASCO, VH); k.tubo(Vector3(1.05, 0, 0), Vector3(1.2, 0, 0), .16, .06, 8, LISO, HH, -1, MOTOR); for s in [-1, 1]: k.painel(Vector3(.85, 0, s * .16), Vector3(.3, 0, 0), Vector3(0, .1, s * .6)); k.tubo(Vector3(-.5, s * .1, s * .3), Vector3(-1.1, s * .16, s * .4), .02, .02, 4, LISO); k.box(-1.15, s * .4, .1, .1, s * .16 - .1, s * .16 + .1, MAQ, LISO)
		'observatorio':              # antena gigante com casa de instrumentos
			var n := 16; var P := poly(0, 0, .16, n, 0); for q in [[.45, .1], [.75, .28], [1.0, .55]]: var Q := poly(0, 0, q[0], n, q[1]); k.loft(P, Q, LISO); P = Q
			k.anel(.99, 1.03, .54, .57, n, LUZ); k.cil(0, 0, .16, .16, -.4, 0, 10, CASCO, -1); k.cil(0, 0, .26, .26, -.62, -.4, 10, JAN, LISO); k.cil(0, 0, .1, .26, -.75, -.62, 10, LISO, -1); k.cap(poly(0, 0, .1, 10, -.75), MOTOR, -1)
			for i in 3: var a := i * TAU / 3; k.tubo(Vector3(cos(a) * .75, .28, sin(a) * .75), Vector3(0, .95, 0), .015, .015, 4, LISO)
			k.cil(0, 0, .07, .07, .88, 1.0, 8, CASCO, LUZ); k.sinal(Vector3(0, 1.0, 0), .03); for s in [-1, 1]: k.tubo(Vector3(s * .16, -.2, 0), Vector3(s * .5, -.2, 0), .02, .02, 4, LISO); for j in 2: k.painel(Vector3(s * (.62 + j * .3), -.2, -.35), Vector3(.28 * s, 0, 0), Vector3(0, .05, .7))
		'aneis':                     # três anéis concêntricos em torno de um núcleo de luz
			k.cil(0, 0, .0, .2, -.34, 0, 6, VIDRO, -1, 0, VH); k.cil(0, 0, .2, .0, 0, .34, 6, VIDRO, -1, 0, VH); k.cil(0, 0, .035, .035, -.7, .7, 6, LUZ, -1, 0, 0); k.cil(0, 0, .12, .05, .7, .95, 8, CASCO, LUZ); k.cil(0, 0, .05, .12, -.95, -.7, 8, CASCO, -1)
			k.gira = GIRA; k.anel(.9, 1.0, -.08, .08, 24, CASCO, JAN); k.anel(1.0, 1.02, -.01, .01, 24, LUZ); for i in 4: var a := i * TAU / 4; var d := Vector3(cos(a), 0, sin(a)); k.tubo(d * .08, d * .91, .025, .025, 5, LISO); k.tubo(d * 1.0, d * 1.14, .05, .03, 6, MAQ, HH, -1, PISCA)
			k.gira = 0; for y in [-.42, .42]: k.anel(.55, .62, y - .05, y + .05, 18, CASCO, LUZ); for i in 3: var a: float = i * TAU / 3 + y; var d := Vector3(cos(a), 0, sin(a)); k.tubo(d * .08 + Vector3(0, y, 0), d * .56 + Vector3(0, y, 0), .02, .02, 4, LISO)

static var pv2 := Vector3.ZERO
static func L4(k: K, P: Array) -> void: k.L.append_array([P[0], P[3], P[1], P[2]])
## lançadeira pequena
static func _nave(k: K, p: Vector3, s: float) -> void:
	k.tubo(p - Vector3(0, 0, s), p + Vector3(0, 0, s * .5), s * .35, s * .35, 6, LISO, VH, MOTOR); k.tubo(p + Vector3(0, 0, s * .5), p + Vector3(0, 0, s * 1.2), s * .35, s * .06, 6, LISO, VH)
	k.quad(p + Vector3(-s, 0, -s), p + Vector3(s, 0, -s), p + Vector3(s * .2, 0, s * .4), p + Vector3(-s * .2, 0, s * .4), LISO)

# ---------- distribuição ----------
const CIDADE := [['bloco', 'patio', 'bloco', 'portal'], ['degraus', 'chanfro', 'torcida', 'gemeas', 'cilindro', 'helice', 'piramide', 'portal', 'favo'], ['mirante', 'helice', 'degraus', 'torcida', 'chanfro', 'cilindro']]
const LONGE := ['longe1', 'longe2', 'longe3']
## planta de um prédio: depende da proporção (baixo, médio, esguio) e da distância da pista
static func escolhe(t: Dictionary) -> String:
	var s := absi(("%d %d" % [t.x * 7, t.z * 7]).hash()) >> 3; var pl: Array = Tema.t.get('plantas', [])
	if pl.size() and t.get('longe', false): pl = Tema.t.get('plantas_longe', pl)
	if pl.size(): return pl[s % pl.size()]
	if t.get('longe', false): return LONGE[s % 3]
	var r: float = t.h / t.w; var l: Array = CIDADE[0 if r < 3.2 else (1 if r < 9 else 2)]
	return l[s % l.size()]

## altura máxima (vezes a meia largura) das plantas que ficam feias esticadas
const TETO := {templo=1.3, aqueduto=1.7, zigurate=1.9, refinaria=3.2, mina=4.0, sonda=3.4, mesa=8.0, mesa2=9.0, mesa3=14.0, cogumelo=6.5, obelisco=8.0, chamine=10.0}
static func alt(t: Dictionary) -> float: return minf(t.h, t.w * TETO.get(t.planta, 99.0))
static func xf(t: Dictionary, gy: float) -> Transform3D: return Transform3D(Basis(Vector3.UP, (absi(hash(int(t.x))) % 4) * PI / 2).scaled_local(Vector3(t.w, alt(t), t.w)), Vector3(t.x, gy, t.z))

## use_colors + branco: sem cor por instância, o gl_compatibility entrega COLOR = 0 ao shader (as arestas dos props também dependem disso).
## MultiMesh por planta. I = [[nome, Transform3D, semente, giro]...]
static func emite(I: Array, mat: Material) -> Array:
	var G2 := {}; var out := []
	for q in I: G2.get_or_add(q[0], []).append(q)
	for nome in G2:
		var S: Array = G2[nome]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; mm.mesh = get_c(nome).m; mm.instance_count = S.size()
		for i in S.size(): mm.set_instance_transform(i, S[i][1]); mm.set_instance_color(i, Color.WHITE); mm.set_instance_custom_data(i, Color(S[i][2], S[i][3], 0, 0))
		var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mat; mi.custom_aabb = Rd.BIG; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.set_meta('obj', nome); mi.set_meta('xs', S.map(func(q): return q[1])); out.append(mi)
	return out

## arestas de neon e luzes de sinalização de uma construção parada
static func tracos(b: Rd.Buf, nome: String, X: Transform3D, ph: float) -> void:
	var c := get_c(nome); var L: PackedVector3Array = X * (c.L as PackedVector3Array); var S := Rd.sty('tower'); var BC := Rd.sty('beacon')
	for i in range(0, L.size(), 2):
		var p := L[i]; if (c.L[i] as Vector3).y < .001: p.y -= 20
		b.add(p, L[i + 1], S, 16)
	for q in (c.B as PackedVector3Array):
		var p := X * q
		b.add(p + Vector3(-1.5, 0, 0), p + Vector3(1.5, 0, 0), BC, 16, 3, ph); b.add(p + Vector3(0, -1.5, 0), p + Vector3(0, 1.5, 0), BC, 16, 3, ph)
