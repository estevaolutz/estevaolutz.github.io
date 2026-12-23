class_name Cabine
## Cabine em 3D (23/12/2026; antes era um contorno 2D). Fica presa à câmera de dentro: painel com couro e costura, colunas do
## para-brisa, consoles com teclas e um manche com tela que gira com a inclinação. Os números das telas são desenhados
## em 2D por cima (Hud.telas), sempre nítidos, na posição projetada de cada tela.
## Desenha-se em medidas de tela: P(x, y, z) com y de -1 (baixo) a 1 (alto), x na mesma unidade (borda = proporção) e z = distância.

const T0 := .671                      # tan(meio campo) de referência; a cabine acompanha a abertura da câmera (view.gd)

class B3 extends RefCounted:
	var P := PackedVector3Array(); var N := PackedVector3Array(); var C := PackedColorArray(); var U := PackedVector2Array(); var K := PackedVector2Array()
	func v(p: Vector3, n: Vector3, uv: Vector2, k: float, ao := 1.0, g := 0.0) -> void:
		P.append(p); N.append(n); C.append(Color(ao, g, 0)); U.append(uv); K.append(Vector2(k, 0))
	func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, k: float, ao := 1.0, g := 0.0) -> void:
		var n := (b - a).cross(d - a).normalized(); var w := (b - a).length() * 100; var h := (d - a).length() * 100
		for e in [[a, Vector2(0, 0)], [b, Vector2(w, 0)], [c, Vector2(w, h)], [a, Vector2(0, 0)], [c, Vector2(w, h)], [d, Vector2(0, h)]]: v(e[0], n, e[1], k, ao, g)
	## malha de linhas com normais suaves; ks/aos por faixa entre linhas
	func sheet(G2: Array, ks: Array, aos: Array, hard := false) -> void:
		var nr := G2.size(); var nc: int = G2[0].size()
		for i in nr - 1:
			for j in nc - 1:
				var q := [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]
				for e in q:
					var a: int = e[0]; var b: int = e[1]
					var du: Vector3 = G2[a][mini(b + 1, nc - 1)] - G2[a][maxi(b - 1, 0)]
					var dv: Vector3 = (G2[i + 1][b] - G2[i][b]) if hard else (G2[mini(a + 1, nr - 1)][b] - G2[maxi(a - 1, 0)][b])
					v(G2[a][b], du.cross(dv).normalized(), Vector2(G2[a][b].x * 100, float(a - i)), ks[i], lerpf(aos[i], aos[i + 1], a - i))
	## barra ao longo de um caminho; prof = [[u, v, material da face seguinte]...] em metros da cabine, u = de lado, v = para o piloto
	func sweep(path: Array, prof: Array, tap := 1.0, ao := 1.0) -> void:
		var pts := []; var n := path.size()
		for i in n - 1:
			for q in 6: pts.append((path[i] as Vector3).cubic_interpolate(path[i + 1], path[maxi(0, i - 1)], path[mini(n - 1, i + 2)], q / 6.0))
		pts.append(path[n - 1])
		var rows := []; var dist := 0.0; var ds := []
		for i in pts.size():
			var t: Vector3 = (pts[mini(i + 1, pts.size() - 1)] - pts[maxi(i - 1, 0)]).normalized(); var eye: Vector3 = -(pts[i] as Vector3).normalized()
			var s := t.cross(eye).normalized(); var d := s.cross(t).normalized(); var k := lerpf(1.0, tap, float(i) / (pts.size() - 1)); var row := []
			for e in prof: row.append(pts[i] + (s * e[0] + d * e[1]) * k)
			rows.append(row); ds.append(dist)
			if i < pts.size() - 1: dist += (pts[i + 1] - pts[i]).length() * 100
		var m := prof.size()
		for i in rows.size() - 1:
			for j in m:
				var a: Vector3 = rows[i][j]; var b: Vector3 = rows[i][(j + 1) % m]; var c: Vector3 = rows[i + 1][(j + 1) % m]; var d: Vector3 = rows[i + 1][j]
				var nn := (b - a).cross(d - a).normalized(); var w := (b - a).length() * 100; var k: float = prof[j][2]
				for e in [[a, 0.0, 0], [b, w, 0], [c, w, 1], [a, 0.0, 0], [c, w, 1], [d, 0.0, 1]]: v(e[0], nn, Vector2(ds[i + e[2]], e[1]), k, ao)
	## bloco chanfrado de frente para o piloto: centro, meia-largura, meia-altura, saliência, chanfro
	func bloco(c: Vector3, hx: float, hy: float, dz: float, bv: float, kf: float, ks: float, ao := 1.0, g := 0.0, rot := 0.0) -> void:
		var X := Vector3(cos(rot), sin(rot), 0); var Y := Vector3(-sin(rot), cos(rot), 0); var Z := Vector3(0, 0, dz)
		var o := []; var i := []; var b := []
		for s in [[-1, -1], [1, -1], [1, 1], [-1, 1]]:
			b.append(c + X * hx * s[0] + Y * hy * s[1]); o.append(c + X * hx * s[0] + Y * hy * s[1] + Z * .7); i.append(c + X * (hx - bv) * s[0] + Y * (hy - bv) * s[1] + Z)
		quad(i[0], i[1], i[2], i[3], kf, ao, g)
		for q in 4:
			var w := (q + 1) % 4; quad(b[q], b[w], o[w], o[q], ks, ao * .55, g); quad(o[q], o[w], i[w], i[q], ks, ao, g)
	func disco(c: Vector3, r: float, dz: float, kf: float, ks: float, n := 16, g := 0.0) -> void:
		for q in n:
			var a := Vector3(cos(q * TAU / n), sin(q * TAU / n), 0); var b := Vector3(cos((q + 1) * TAU / n), sin((q + 1) * TAU / n), 0); var Z := Vector3(0, 0, dz)
			quad(c + a * r, c + b * r, c + b * r * .82 + Z, c + a * r * .82 + Z, ks, 1.0, g)
			for e in [c + Z, c + a * r * .82 + Z, c + b * r * .82 + Z]: v(e, Vector3(0, 0, 1), Vector2(e.x, e.y) * 100, kf, 1.0, g)
	func mesh() -> ArrayMesh:
		var ar := []; ar.resize(Mesh.ARRAY_MAX); ar[Mesh.ARRAY_VERTEX] = P; ar[Mesh.ARRAY_NORMAL] = N; ar[Mesh.ARRAY_COLOR] = C; ar[Mesh.ARRAY_TEX_UV] = U; ar[Mesh.ARRAY_TEX_UV2] = K
		var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); return am

static func pt(x: float, y: float, z: float) -> Vector3: return Vector3(x * T0 * z, y * T0 * z, -z)

## tela com moldura; devolve o retângulo útil [centro, meia-largura, meia-altura] no espaço da cabine
static func _tela(m: B3, x: float, y: float, z: float, hx: float, hy: float, k: float) -> Array:
	var u := T0 * z * k; var c := pt(x, y, z)
	m.bloco(c, hx * u + .011, hy * u + .011, .016, .007, 1, 1, .8); m.bloco(c + Vector3(0, 0, .0135), hx * u + .003, hy * u + .003, .003, .0015, 3, 2)
	for q in [[-1, -1], [1, -1], [1, 1], [-1, 1]]: m.disco(c + Vector3((hx * u + .0065) * q[0], (hy * u + .0065) * q[1], .0155), .0022, .001, 7, 1, 6)
	return [c + Vector3(0, 0, .0166), hx * u, hy * u]

## cabine inteira para uma proporção de tela; estilo (0 a 2) muda colunas e manche de uma nave para outra
static func build(asp: float, est: int) -> Dictionary:
	var m := B3.new(); var k := clampf(asp * .97 / 1.22, .5, 1.0); var rng := RandomNumberGenerator.new(); rng.seed = 7 + est
	var top := func(x: float) -> float: return lerpf(-.585, -.78, smoothstep(.62 * k, 1.35 * k, absf(x))) - .02 * cos(x / k * 5) * (1.0 if est == 1 else 0.0)
	# painel: dorso de couro, beiço arredondado, garganta com filete aceso e a face dos instrumentos
	var W := asp * 1.16; var n := 48; var rows := []
	for e in [[.0, .98], [.018, .90], [-.012, .78], [-.052, .69], [-.085, .655], [-.112, .655], [-.128, .675], [-.13, .72], [-.62, .70]]:
		var row := []
		for j in n + 1:
			var x := lerpf(-W, W, float(j) / n); var y: float = top.call(x) + e[0] * (k if e[0] > -.5 else 1.0); row.append(pt(x, y, e[1]))
		rows.append(row)
	m.sheet(rows, [4, 4, 4, 4, 7, 7, 7, 0], [1, 1, 1, 1, .9, .6, .35, .45, .95])
	var led := []; var fio := []
	for j in range(0, n + 1, 2):
		var x := lerpf(-W, W, float(j) / n); led.append(pt(x, top.call(x) - .126 * k, .664)); fio.append(pt(x, top.call(x) + .012, .93))
	m.sweep(led, [[-.0016, 0, 2], [.0016, 0, 2], [.0016, .002, 2], [-.0016, .002, 2]])
	# saídas de ar no dorso
	for sd in [-1, 1]:
		for q in 5:
			var x: float = sd * (.2 + q * .055) * k; m.bloco(pt(x, top.call(x) - .03, .735), .006, .0045, .006, .001, 7, 1, .8)
	# telas laterais
	var ty := -.838; var th := .106
	var A := {esq=_tela(m, -.80 * k, ty, .665, .245, th, k), dir=_tela(m, .80 * k, ty, .665, .245, th, k), k=k}
	# teclas entre as telas e o manche, e consoles até a borda
	for sd in [-1, 1]:
		for q in 3: m.bloco(pt(sd * .50 * k, ty + (q - 1) * .072 * k, .675), .0085 * k, .0095 * k, .006, .002, 6, 7, 1.0, rng.randf())
		var x0: float = 1.10 * k
		if asp - x0 > .16:
			var nx := int((asp - x0 - .04) / .085)
			for i in nx:
				for q in 3:
					var x: float = sd * (x0 + .04 + i * .085); var y: float = top.call(x) - .185 - q * .068
					if y < -1.05: continue
					if q == 1 and i % 3 == 1: m.disco(pt(x, y, .675), .0125, .012, 1, 7, 14); m.bloco(pt(x, y + .008, .675) + Vector3(0, 0, .012), .001, .005, .001, .0003, 2, 2)
					elif q == 0 and i % 4 == 2: m.bloco(pt(x, y, .675), .012, .0035, .004, .001, 2, 1)
					else: m.bloco(pt(x, y, .675), .013, .0085, .006, .002, 6 if rng.randf() < .55 else 0, 7, 1.0, rng.randf())
	# colunas do para-brisa: saem do painel e passam por cima da cabeça
	var pw: float = [.026, .021, .030][est]; var pd: float = [.020, .026, .016][est]
	for sd in [-1.0, 1.0]:
		var bx: float = maxf(asp * [.745, .78, .72][est], minf(1.12 * k, asp * .86)); var C := [pt(sd * bx, -.98, .80), pt(sd * bx * 1.015, -.62, .79), pt(sd * asp * [.87, .855, .885][est], .10, .66), pt(sd * asp * .985, .74, .53), pt(sd * asp * 1.13, 1.25, .42)]
		m.sweep(C, [[-pw, -pd, 0], [-pw, pd * .4, 1], [-pw * .72, pd, 0], [pw * .72, pd, 1], [pw, pd * .4, 0], [pw, -pd, 0]], .8)
		var q0: float = -sd * pw * .93; var C2 := []; for p in C: C2.append(p)      # filete aceso no lado de dentro
		m.sweep(C2, [[q0 * .80 - .0016, pd * .93, 2], [q0 * .80 + .0016, pd * .93, 2], [q0 * .80 + .0016, pd * 1.06, 2], [q0 * .80 - .0016, pd * 1.06, 2]], .8)
		for t in [.2, .42, .64]:      # parafusos e emenda
			var p := (C[1] as Vector3).lerp(C[2], t) if t < .5 else (C[2] as Vector3).lerp(C[3], t - .4); m.disco(p - p.normalized() * (pd * .95), .0042, .0022, 7, 1, 6)
		# parapeito lateral: vem do painel para perto do piloto
		var S := [pt(sd * bx * .98, -.80, .80), pt(sd * asp * .93, -.735, .60), pt(sd * asp * 1.10, -.66, .42), pt(sd * asp * 1.4, -.60, .30)]
		m.sweep(S, [[-.020, -.03, 0], [-.020, .010, 5], [-.013, .016, 4], [.013, .016, 0], [.020, .010, 0], [.020, -.03, 0]])
	# arco de cima
	var ay: float = [.985, 1.0, .97][est]; var arc := []
	for q in 9:
		var x := lerpf(-1.1, 1.1, q / 8.0); arc.append(pt(x * asp, ay - .10 * pow(absf(x), 3), .60))
	m.sweep(arc, [[-.016, -.02, 0], [-.016, .008, 1], [-.010, .015, 0], [.010, .015, 0], [.016, .008, 0], [.016, -.02, 0]])
	# manche: corpo com tela, dois punhos e gatilhos; gira em torno do eixo
	var w := B3.new(); var z := .565; var u := T0 * z * k; var c := Vector3.ZERO
	var tel := _corpo(w, u, est)
	A.vol = tel; A.volp = pt(0, -.835, z); A.casco = m.mesh(); A.manche = w.mesh()
	# coluna do manche entra no painel
	var g := B3.new(); g.quad(Vector3(-1, -1, 0), Vector3(1, -1, 0), Vector3(1, 1, 0), Vector3(-1, 1, 0), 0)
	for i in g.P.size(): g.U[i] = Vector2(g.P[i].x, g.P[i].y); g.P[i] = pt(g.P[i].x * asp * 1.05, g.P[i].y * 1.05, .99)
	A.vidro = g.mesh(); return A

static func _corpo(w: B3, u: float, est: int) -> Array:
	var hx := .245 * u; var hy := .112 * u
	w.bloco(Vector3(0, -.01 * u, -.012), hx + .05 * u, hy + .045 * u, .018, .012, 0, 0); w.bloco(Vector3(0, 0, .004), hx + .018 * u, hy + .018 * u, .006, .004, 1, 1); w.bloco(Vector3(0, 0, .0095), hx + .004, hy + .004, .002, .001, 3, 2)
	for sd in [-1.0, 1.0]:
		var o: float = [.0, .02, -.01][est] * u
		var pt2 := [Vector3(sd * (hx + .03 * u), -.02 * u, -.006), Vector3(sd * (hx + .115 * u), .055 * u, .002), Vector3(sd * (hx + .155 * u + o), .165 * u, .014), Vector3(sd * (hx + .125 * u + o), .255 * u, .018)]
		var lo := [Vector3(sd * (hx + .03 * u), -.04 * u, -.006), Vector3(sd * (hx + .12 * u), -.09 * u, .002), Vector3(sd * (hx + .13 * u + o), -.24 * u, .010)]
		var r := .052 * u; var pr := []
		for q in 8: pr.append([cos(q * TAU / 8 + .39) * r, sin(q * TAU / 8 + .39) * r, 7.0])
		# o "olho" do sweep é a origem da câmera: aqui as peças estão no espaço do manche, então desloca antes
		_tubo(w, pt2, pr); _tubo(w, lo, pr)
		w.disco(pt2[3] + Vector3(0, 0, .010), 0.036 * u, .004, 6, 1, 16, .8 if sd > 0 else .1)
		w.bloco(Vector3(sd * (hx + .085 * u), -.012 * u, .010), .016 * u, .024 * u, .004, .0015, 6, 7, 1.0, .5)
		w.bloco(Vector3(sd * (hx + .15 * u + o), .13 * u, .018), .012 * u, .05 * u, .004, .0015, 5, 5)
	return [Vector3(0, 0, .0118), hx, hy]

static func _tubo(w: B3, path: Array, prof: Array) -> void:
	var off := Vector3(0, 0, -.6); var p := []; var i0 := w.P.size()
	for v in path: p.append(v + off)
	w.sweep(p, prof, .85)
	for i in range(i0, w.P.size()): w.P[i] -= off
