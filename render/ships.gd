class_name Ships
## As cinco primeiras naves (as outras cinco estão no fim), redesenhadas em 21/12/2026: casco sólido e escuro com luz de contorno (shaders/ship.gdshader) e só
## as linhas que importam em neon (o que fica atrás do casco não aparece mais). Mesmos nomes, tamanhos, posição dos
## motores e altura da cabine (cz) de antes: câmera de cockpit e colisões não mudaram.
## Eixos do modelo: x = frente, y = cima, z = direita. Tudo desce 0,45 no fim, como no original.

class M3 extends RefCounted:
	var P := PackedVector3Array(); var N := PackedVector3Array(); var UV := PackedVector2Array()
	var L: Array = []             # [p, q, nível]: 0 contorno, 1 detalhe, 2 vidro, 3 destaque branco
	var eng: Array = []; var nav: Array = []; var strobe = null; var cz := 1.0

	func tri(a: Vector3, b: Vector3, c: Vector3, k: float, na = null, nb = null, nc = null) -> void:
		var n := (b - a).cross(c - a).normalized()
		P.append(a); P.append(b); P.append(c)
		N.append(na if na != null else n); N.append(nb if nb != null else n); N.append(nc if nc != null else n)
		UV.append(Vector2(k, a.x)); UV.append(Vector2(k, b.x)); UV.append(Vector2(k, c.x))
	func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, k: float) -> void:
		tri(a, b, c, k); tri(a, c, d, k)
	func line(a: Vector3, b: Vector3, l := 0) -> void: L.append([a, b, l])

	## casco suave por seções [x, raio z, raio y, y, z]; sq = quão "quadrado" (2 = elipse); longs = ângulos (graus) das linhas
	func loft(st: Array, kind: float, longs: Array, rings: Array, sq := 2.0, lv := 0) -> void:
		var S := []
		var n := st.size()
		for i in n - 1:
			for q in 4:
				var o := []
				for c in 5:
					var a: float = st[maxi(0, i - 1)][c]; var b: float = st[i][c]; var d: float = st[i + 1][c]; var e: float = st[mini(n - 1, i + 2)][c]
					o.append(cubic_interpolate(b, d, a, e, q / 4.0) if c > 0 else lerpf(b, d, q / 4.0))
				o[1] = maxf(o[1], .0); o[2] = maxf(o[2], .0); S.append(o)
		S.append(st[n - 1])
		var pt := func(s: Array, an: float, g := 1.0) -> Vector3:
			var ca := cos(an); var sa := sin(an)
			return Vector3(s[0], s[3] + signf(sa) * pow(absf(sa), 2.0 / sq) * s[2] * g, s[4] + signf(ca) * pow(absf(ca), 2.0 / sq) * s[1] * g)
		var R := 18
		var G2 := []; var NN := []
		for s in S:
			var row := []
			for q in R + 1: row.append(pt.call(s, q * TAU / R))
			G2.append(row)
		for i in S.size():
			var row := []
			for q in R + 1:
				var du: Vector3 = G2[mini(i + 1, S.size() - 1)][q] - G2[maxi(i - 1, 0)][q]
				var dv: Vector3 = G2[i][(q + 1) % R] - G2[i][(q - 1 + R) % R]
				if dv.length() < 1e-4: dv = G2[mini(i + 1, S.size() - 1)][(q + 1) % R] - G2[mini(i + 1, S.size() - 1)][(q - 1 + R) % R]
				row.append(du.cross(dv).normalized())
			NN.append(row)
		for i in S.size() - 1:
			for q in R:
				tri(G2[i][q], G2[i + 1][q], G2[i + 1][q + 1], kind, NN[i][q], NN[i + 1][q], NN[i + 1][q + 1])
				tri(G2[i][q], G2[i + 1][q + 1], G2[i][q + 1], kind, NN[i][q], NN[i + 1][q + 1], NN[i][q + 1])
		var last: Array = S[S.size() - 1]
		if last[1] > .05:
			var c := Vector3(last[0], last[3], last[4])
			for q in R: tri(c, G2[S.size() - 1][q], G2[S.size() - 1][q + 1], 0.0)
		for an in longs:
			for i in S.size() - 1: line(pt.call(S[i], deg_to_rad(an), 1.015), pt.call(S[i + 1], deg_to_rad(an), 1.015), lv)
		for ri in rings:
			for q in R: line(pt.call(st[ri], q * TAU / R, 1.015), pt.call(st[ri], (q + 1) * TAU / R, 1.015), lv if lv == 2 else 1)

	## chapa com espessura (asas, aletas): contorno no neon, face de cima com uma faixa na cor do piloto
	func plate(pts: Array, off: Vector3, mirror := false, stripe := 0.0, lv := 0) -> void:
		for sd in ([1.0, -1.0] if mirror else [1.0]):
			var a := []; var b := []; var ctr := Vector3.ZERO
			for p in pts:
				var v := Vector3(p[0], p[1], p[2] * sd); var o := Vector3(off.x, off.y, off.z * sd)
				a.append(v + o); b.append(v - o); ctr += v / pts.size()
			var n := pts.size()
			var ax := (Vector3(pts[1][0], pts[1][1], pts[1][2]) - Vector3(pts[0][0], pts[0][1], pts[0][2])).cross(Vector3(pts[2][0], pts[2][1], pts[2][2]) - Vector3(pts[1][0], pts[1][1], pts[1][2])).abs()
			var pl := PackedVector2Array()
			for v in a: pl.append(Vector2(v.x, v.z) if ax.y >= ax.z and ax.y >= ax.x else (Vector2(v.x, v.y) if ax.z >= ax.x else Vector2(v.y, v.z)))
			var ix := Geometry2D.triangulate_polygon(pl)
			for i in range(0, ix.size(), 3):
				tri(a[ix[i]], a[ix[i + 1]], a[ix[i + 2]], 0.0); tri(b[ix[i]], b[ix[i + 1]], b[ix[i + 2]], 0.0)
			for i in n:
				var j := (i + 1) % n
				quad(a[i], a[j], b[j], b[i], 3.0)
				line(a[i], a[j], lv)
			if stripe > 0.0:                     # faixa colorida para dentro da borda
				var up: Vector3 = (a[0] - b[0]).normalized() * .012
				for i in n:
					var j := (i + 1) % n
					var c2: Vector3 = ctr + Vector3(off.x, off.y, off.z * sd)
					var ai: Vector3 = a[i].lerp(c2, .16) + up; var aj: Vector3 = a[j].lerp(c2, .16) + up
					var bi: Vector3 = a[i].lerp(c2, .16 + stripe) + up; var bj: Vector3 = a[j].lerp(c2, .16 + stripe) + up
					quad(ai, aj, bj, bi, 2.0)

	## bocal: anel metálico, garganta e linhas
	func nozzle(x: float, y: float, z: float, r: float, len := .34) -> void:
		var R := 14
		for q in R:
			var a0 := q * TAU / R; var a1 := (q + 1) * TAU / R
			var d0 := Vector3(0, sin(a0), cos(a0)); var d1 := Vector3(0, sin(a1), cos(a1)); var c := Vector3(x, y, z)
			var f := Vector3(len, 0, 0)
			quad(c + f + d0 * r * 1.0, c + f + d1 * r * 1.0, c + d1 * r * 1.12, c + d0 * r * 1.12, 3.0)
			quad(c + d0 * r * 1.12, c + d1 * r * 1.12, c + f * .6 + d1 * r * .7, c + f * .6 + d0 * r * .7, 3.0)
			line(c + d0 * r * 1.13, c + d1 * r * 1.13, 0)
		eng.append([x - .04, y, z, r])

	func box(x0: float, x1: float, y0: float, y1: float, z0: float, z1: float, k := 0.0, lv := 1, mirror := true) -> void:
		for sd in ([1.0, -1.0] if mirror else [1.0]):
			var v := []
			for x in [x0, x1]: for y in [y0, y1]: for z in [z0, z1]: v.append(Vector3(x, y, z * sd))
			for f in [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]: quad(v[f[0]], v[f[1]], v[f[2]], v[f[3]], k)
			for e in [[2, 3], [6, 7], [2, 6], [3, 7]]: line(v[e[0]], v[e[1]], lv)

	func done() -> Dictionary:
		var span := 0.0; var keel := 0.0         # meia-envergadura e quanto a barriga desce: usados para a nave inclinada não furar a pista
		for v in P: span = maxf(span, absf(v.z)); keel = maxf(keel, .45 - v.y)
		var o := Vector3(0, -.45, 0)
		for i in P.size(): P[i] += o
		for l in L: l[0] += o; l[1] += o
		var ar := []; ar.resize(Mesh.ARRAY_MAX)
		ar[Mesh.ARRAY_VERTEX] = P; ar[Mesh.ARRAY_NORMAL] = N; ar[Mesh.ARRAY_TEX_UV] = UV
		var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar)
		return {mesh=am, L=L, eng=eng, nav=nav, strobe=strobe, cz=cz, span=span, keel=keel}

static func flecha() -> Dictionary:
	var m := M3.new(); m.cz = 2.1
	m.loft([[4.9, .02, .02, .36, 0], [3.6, .26, .2, .38, 0], [1.6, .56, .42, .42, 0], [-.6, .74, .52, .47, 0], [-2.1, .62, .5, .47, 0], [-2.7, .5, .46, .46, 0]], 0.0, [0, 180, 62, 118], [4], 2.5)
	m.loft([[2.7, .02, .02, .72, 0], [1.9, .26, .24, .8, 0], [.8, .34, .34, .88, 0], [-.5, .26, .24, .88, 0], [-1.4, .04, .05, .86, 0]], 1.0, [90, 25, 155], [2], 2.0, 2)
	# asa em flecha dobrada para baixo, com ponta virada
	m.plate([[.9, .42, .62], [-.7, .30, 2.5], [-1.9, .24, 3.5], [-2.75, .24, 3.6], [-2.45, .32, 2.2], [-2.3, .42, .62]], Vector3(0, .055, 0), true, .16)
	m.plate([[-1.75, .24, 3.5], [-2.5, .95, 3.82], [-3.0, .95, 3.82], [-2.8, .24, 3.6]], Vector3(0, 0, .035), true)
	m.plate([[3.2, .40, .28], [2.35, .42, 1.15], [2.05, .42, 1.15], [2.2, .42, .42]], Vector3(0, .03, 0), true)     # canards
	m.plate([[-1.0, .85, .40], [-2.5, 2.1, .86], [-3.0, 2.1, .86], [-2.65, .85, .46]], Vector3(0, .0, .04), true, .18)
	for sd in [1, -1]: m.loft([[1.5, .20, .22, .30, .78 * sd], [.9, .26, .26, .30, .82 * sd], [-1.2, .24, .24, .34, .76 * sd], [-2.4, .1, .1, .4, .6 * sd]], 0.0, [90 - 70 * sd], [0], 3.0, 1)
	m.nozzle(-2.98, .46, 0, .46)
	m.nav = [[-2.6, .95, -3.82, 'navR'], [-2.6, .95, 3.82, 'navG']]; m.strobe = [-2.9, 2.1, -.86]
	return m.done()

static func catamara() -> Dictionary:
	var m := M3.new(); m.cz = 1.124
	for sd in [1, -1]:
		m.loft([[4.1, .02, .02, .34, 1.7 * sd], [3.0, .26, .24, .38, 1.7 * sd], [.6, .44, .42, .42, 1.7 * sd], [-2.0, .46, .44, .42, 1.7 * sd], [-2.85, .38, .38, .42, 1.7 * sd]], 0.0, [90, 90 - 90 * sd, 90 - 55 * sd], [1, 3], 3.0)
		m.nozzle(-3.1, .42, 1.7 * sd, .38)
	m.loft([[3.0, .02, .02, .6, 0], [1.9, .34, .28, .68, 0], [.2, .48, .4, .74, 0], [-1.5, .34, .3, .7, 0], [-2.6, .05, .06, .62, 0]], 1.0, [90, 20, 160], [2], 2.0, 2)
	m.plate([[1.5, .40, -1.45], [2.0, .40, 0], [1.5, .40, 1.45], [-1.5, .44, 1.45], [-2.1, .44, 0], [-1.5, .44, -1.45]], Vector3(0, .07, 0), false, .14)
	m.plate([[-.3, .40, 2.1], [-1.7, .30, 3.5], [-2.7, .30, 3.6], [-2.4, .40, 2.1]], Vector3(0, .05, 0), true, .2)
	# aerofólio alto ligando os dois cascos
	m.plate([[-1.7, .8, 1.7], [-2.5, 1.62, 1.85], [-3.05, 1.62, 1.85], [-2.7, .8, 1.7]], Vector3(0, 0, .04), true)
	m.plate([[-2.4, 1.62, -1.9], [-2.4, 1.62, 1.9], [-3.1, 1.7, 1.9], [-3.1, 1.7, -1.9]], Vector3(0, .04, 0), false, .2)
	m.box(1.9, 2.5, .18, .5, 1.95, 2.35, 3.0, 1)
	m.nav = [[-2.4, .32, -3.5, 'navR'], [-2.4, .32, 3.5, 'navG']]; m.strobe = [-3.0, 1.75, 0]
	return m.done()

static func agulha() -> Dictionary:
	var m := M3.new(); m.cz = 2.76
	m.loft([[6.0, .01, .01, .5, 0], [3.8, .2, .2, .52, 0], [1.2, .46, .44, .55, 0], [-1.3, .56, .54, .56, 0], [-2.6, .5, .5, .56, 0], [-3.0, .42, .42, .56, 0]], 0.0, [0, 90, 180, 270], [1, 4], 2.0)
	m.loft([[2.3, .02, .02, .86, 0], [1.5, .22, .22, .96, 0], [.2, .28, .3, 1.02, 0], [-1.0, .14, .14, 1.0, 0]], 1.0, [90, 30, 150], [2], 2.0, 2)
	# anel propulsor: aro com volume
	var R := 32; var y0 := .56
	for q in R:
		var a0 := q * TAU / R; var a1 := (q + 1) * TAU / R
		var d0 := Vector3(0, sin(a0), cos(a0)); var d1 := Vector3(0, sin(a1), cos(a1)); var c := Vector3(0, y0, 0)
		var xf := Vector3(-.95, 0, 0); var xb := Vector3(-1.85, 0, 0)
		var o0 := d0 * 1.5; var o1 := d1 * 1.5; var i0 := d0 * 1.3; var i1 := d1 * 1.3
		m.quad(c + xf + d0 * 1.38, c + xf + d1 * 1.38, c + xb + o1, c + xb + o0, 2.0 if q % 4 == 0 else 0.0)
		m.quad(c + xf + d0 * 1.38, c + xf + d1 * 1.38, c + xb + i1, c + xb + i0, 0.0); m.quad(c + xb + o0, c + xb + o1, c + xb + i1, c + xb + i0, 3.0)
		m.line(c + xf + d0 * 1.39, c + xf + d1 * 1.39); m.line(c + xb + d0 * 1.51, c + xb + d1 * 1.51)
	for q in 4:
		var a := q / 4.0 * TAU + PI / 4; var d := Vector3(0, sin(a), cos(a)); var c := Vector3(0, y0, 0); var s := Vector3(0, -d.z, d.y) * .05
		var v := [c + d * .45 + Vector3(-.3, 0, 0), c + d * 1.36 + Vector3(-1.1, 0, 0), c + d * 1.36 + Vector3(-1.7, 0, 0), c + d * .45 + Vector3(-1.9, 0, 0)]
		m.quad(v[0] + s, v[1] + s, v[2] + s, v[3] + s, 0.0); m.quad(v[0] - s, v[1] - s, v[2] - s, v[3] - s, 0.0); m.line(v[0], v[1]); m.line(v[2], v[3], 1)
		m.nozzle(-1.95, y0 + d.y * 1.42, d.z * 1.42, .17, .3)
	m.plate([[-1.2, .56, .5], [-2.6, .5, 1.35], [-3.2, .5, 1.35], [-2.7, .56, .5]], Vector3(0, .04, 0), true, .2)
	# asas compridas (23/12/2026): nivelada não cabe na fenda, só de lado
	m.plate([[.5, .56, 1.3], [-.9, .5, 3.9], [-1.6, .5, 3.9], [-1.75, .56, 1.3]], Vector3(0, .055, 0), true, .16)
	m.plate([[-.6, .22, 3.86], [-1.0, .95, 3.98], [-1.7, .95, 3.98], [-1.7, .22, 3.86]], Vector3(0, 0, .035), true)
	m.nozzle(-3.25, .56, 0, .43)
	m.nav = [[-.9, .55, -3.98, 'navR'], [-.9, .55, 3.98, 'navG']]; m.strobe = [-1.3, 2.1, 0]
	return m.done()

static func manta() -> Dictionary:
	var m := M3.new(); m.cz = 1.225
	m.loft([[3.7, .02, .02, .42, 0], [2.7, .5, .2, .44, 0], [1.0, .86, .4, .48, 0], [-1.0, .9, .44, .5, 0], [-2.4, .95, .3, .46, 0]], 0.0, [35, 145], [], 2.2)
	m.loft([[2.0, .02, .02, .8, 0], [1.2, .28, .24, .9, 0], [0, .32, .28, .94, 0], [-1.3, .08, .08, .9, 0]], 1.0, [90, 25, 155], [1], 2.0, 2)
	# asa de arraia em três panos, caindo nas pontas
	m.plate([[3.0, .42, .5], [1.5, .44, 1.9], [-1.7, .46, 1.9], [-2.4, .46, .7]], Vector3(0, .1, 0), true, .12)
	m.plate([[1.5, .44, 1.9], [-.1, .30, 3.3], [-1.9, .30, 3.3], [-1.7, .46, 1.9]], Vector3(0, .07, 0), true, .16)
	m.plate([[-.1, .30, 3.3], [-1.6, -.12, 4.15], [-2.9, -.12, 4.2], [-1.9, .30, 3.3]], Vector3(0, .04, 0), true)
	m.plate([[-1.4, .6, 1.25], [-2.5, 1.25, 1.75], [-3.0, 1.25, 1.75], [-2.5, .55, 1.3]], Vector3(0, 0, .035), true, .2)
	m.plate([[3.55, .42, .32], [4.35, .3, .95], [4.0, .3, 1.02], [2.9, .42, .72]], Vector3(0, .04, 0), true)       # chifres
	for z in [-1.1, 0.0, 1.1]: m.nozzle(-2.62, .44, z, .32)
	m.nav = [[-2.5, -.1, -4.18, 'navR'], [-2.5, -.1, 4.18, 'navG']]; m.strobe = [-.5, 1.22, 0]
	return m.done()

static func martelo() -> Dictionary:
	var m := M3.new(); m.cz = 2.1
	m.loft([[3.6, .3, .2, .46, 0], [2.0, .5, .4, .48, 0], [0, .66, .54, .5, 0], [-2.0, .74, .58, .52, 0], [-3.0, .62, .5, .52, 0]], 0.0, [45, 135, 0, 180], [2, 4], 4.0)
	m.loft([[2.5, .02, .02, .84, 0], [1.6, .28, .24, .94, 0], [.5, .34, .3, .98, 0], [-.8, .2, .16, .96, 0]], 1.0, [90, 25, 155], [2], 2.4, 2)
	m.plate([[4.55, .50, 0], [4.25, .48, 2.8], [3.15, .48, 2.8], [2.7, .50, .5], [2.7, .50, -.5], [3.15, .48, -2.8], [4.25, .48, -2.8]], Vector3(0, .09, 0), false, .14)
	m.plate([[4.6, .0, 2.86], [4.2, 1.2, 2.92], [3.1, 1.3, 2.92], [2.7, .0, 2.86]], Vector3(0, 0, .06), true, .18)
	m.box(-2.6, .3, .2, .82, .72, 1.12, 0.0, 0)
	m.box(-.2, .34, .28, .74, .78, 1.06, 2.0, 1)
	m.plate([[-1.3, .5, 1.1], [-2.6, .42, 2.3], [-3.3, .42, 2.3], [-2.8, .5, 1.1]], Vector3(0, .06, 0), true, .2)
	m.plate([[-1.2, 1.02, 0], [-2.8, 2.1, 0], [-3.5, 2.1, 0], [-3.1, 1.0, 0]], Vector3(0, 0, .07), false, .16)
	for sd in [1, -1]:
		m.nozzle(-3.3, .52, .42 * sd, .34)
	m.nav = [[3.65, 1.28, -2.95, 'navR'], [3.65, 1.28, 2.95, 'navG']]; m.strobe = [-3.45, 2.12, 0]
	return m.done()

# ---------- naves novas (23/12/2026): com elas são 10, e nenhuma se repete na mesma corrida ----------
static func falcao() -> Dictionary:      # asas enflechadas para a FRENTE e cauda dupla
	var m := M3.new(); m.cz = 2.1
	m.loft([[4.7, .02, .02, .42, 0], [3.4, .3, .24, .44, 0], [1.4, .52, .42, .48, 0], [-.8, .72, .48, .5, 0], [-2.3, .74, .44, .5, 0], [-2.8, .66, .4, .5, 0]], 0.0, [0, 180, 50, 130], [1, 4], 3.0)
	m.loft([[3.0, .02, .02, .74, 0], [2.2, .25, .24, .84, 0], [1.1, .32, .32, .92, 0], [-.3, .16, .16, .9, 0]], 1.0, [90, 25, 155], [2], 2.0, 2)
	m.plate([[-.1, .46, .6], [1.9, .34, 3.75], [1.0, .34, 3.95], [-2.2, .46, .7]], Vector3(0, .055, 0), true, .16)
	m.plate([[2.3, .1, 3.8], [1.9, .75, 3.95], [.6, .75, 3.95], [.7, .1, 3.85]], Vector3(0, 0, .035), true)
	m.plate([[-1.3, .8, .5], [-2.6, 1.95, 1.25], [-3.2, 1.95, 1.25], [-2.7, .8, .55]], Vector3(0, .0, .04), true, .18)
	m.plate([[-2.0, .44, .75], [-2.9, .4, 1.9], [-3.4, .4, 1.9], [-2.8, .44, .75]], Vector3(0, .04, 0), true)
	for sd in [1, -1]: m.nozzle(-3.05, .5, .36 * sd, .33)
	m.nav = [[2.2, .4, -3.95, 'navR'], [2.2, .4, 3.95, 'navG']]; m.strobe = [-3.1, 2.0, 0]
	return m.done()

static func vespa() -> Dictionary:       # corpo curto e quatro asas em X, com um motor em cada ponta
	var m := M3.new(); m.cz = 2.1
	m.loft([[3.4, .02, .02, .7, 0], [2.6, .42, .36, .7, 0], [1.0, .72, .6, .74, 0], [-.8, .6, .52, .74, 0], [-2.2, .26, .24, .74, 0], [-3.5, .08, .08, .8, 0]], 0.0, [0, 180, 270], [1, 2, 3], 2.0)
	m.loft([[2.5, .02, .02, 1.0, 0], [1.8, .32, .26, 1.1, 0], [.8, .4, .34, 1.2, 0], [-.3, .2, .16, 1.16, 0]], 1.0, [90, 25, 155], [2], 2.0, 2)
	for q in [[1.0, 2.25, 2.6], [.45, -.1, 3.0]]:
		m.plate([[.9, q[0], .5], [-.5, q[1], q[2]], [-1.5, q[1], q[2]], [-1.1, q[0], .5]], Vector3(0, .045, 0), true, .18)
		for sd in [1, -1]:
			m.loft([[1.1, .02, .02, q[1], q[2] * sd], [.4, .17, .17, q[1], q[2] * sd], [-1.2, .24, .24, q[1], q[2] * sd], [-1.7, .2, .2, q[1], q[2] * sd]], 0.0, [90, 270], [2], 2.0)
			m.nozzle(-1.95, q[1], q[2] * sd, .22, .3)
	m.plate([[-2.0, .85, 0], [-3.2, 1.7, 0], [-3.7, 1.7, 0], [-3.4, .85, 0]], Vector3(0, 0, .05), false, .2)
	m.nav = [[1.1, 2.25, -2.6, 'navR'], [1.1, 2.25, 2.6, 'navG']]; m.strobe = [-3.6, 1.75, 0]
	return m.done()

static func tridente() -> Dictionary:    # três lanças ligadas por uma travessa
	var m := M3.new(); m.cz = 2.1
	m.loft([[5.4, .01, .01, .5, 0], [3.6, .2, .18, .52, 0], [1.0, .4, .36, .56, 0], [-1.4, .5, .44, .56, 0], [-2.9, .4, .38, .56, 0]], 0.0, [0, 90, 180], [1, 3], 2.4)
	m.loft([[1.9, .02, .02, .8, 0], [1.1, .24, .22, .92, 0], [0, .3, .28, .98, 0], [-1.1, .1, .1, .94, 0]], 1.0, [90, 25, 155], [2], 2.0, 2)
	for sd in [1, -1]:
		m.loft([[4.3, .01, .01, .3, 2.3 * sd], [3.0, .15, .14, .32, 2.3 * sd], [.4, .26, .26, .36, 2.3 * sd], [-1.9, .3, .3, .38, 2.3 * sd], [-2.5, .24, .24, .38, 2.3 * sd]], 0.0, [90, 90 - 90 * sd], [1, 3], 2.4)
		m.nozzle(-2.75, .38, 2.3 * sd, .26, .3)
	m.plate([[.9, .5, .35], [.1, .4, 2.15], [-1.0, .4, 2.15], [-.5, .5, .4]], Vector3(0, .06, 0), true, .16)
	m.plate([[-1.5, .5, .4], [-1.6, .42, 2.1], [-2.2, .42, 2.1], [-2.5, .5, .4]], Vector3(0, .05, 0), true)
	m.plate([[-1.2, .6, 2.3], [-2.3, 1.75, 2.75], [-2.9, 1.75, 2.75], [-2.4, .6, 2.3]], Vector3(0, 0, .04), true, .2)
	m.plate([[-.6, .36, 2.5], [-1.6, .2, 3.6], [-2.2, .2, 3.6], [-2.0, .36, 2.5]], Vector3(0, .04, 0), true)
	m.nozzle(-3.15, .56, 0, .38)
	m.nav = [[-1.9, .22, -3.62, 'navR'], [-1.9, .22, 3.62, 'navG']]; m.strobe = [-2.8, 1.8, 2.75]
	return m.done()

static func lua() -> Dictionary:         # meia-lua com as pontas para a frente
	var m := M3.new(); m.cz = 2.1
	m.loft([[2.7, .02, .02, .5, 0], [1.9, .4, .3, .52, 0], [.4, .66, .46, .56, 0], [-1.4, .62, .44, .56, 0], [-2.5, .4, .32, .54, 0]], 0.0, [0, 180, 50, 130], [1, 3], 2.4)
	m.loft([[1.8, .02, .02, .86, 0], [1.1, .3, .26, .96, 0], [.1, .36, .32, 1.02, 0], [-1.1, .12, .12, .98, 0]], 1.0, [90, 25, 155], [2], 2.0, 2)
	m.plate([[-.3, .5, .3], [-.1, .48, 1.2], [.6, .42, 2.2], [1.8, .34, 3.0], [3.7, .28, 3.55], [2.2, .28, 3.85], [.5, .32, 3.65], [-1.0, .38, 2.9], [-2.1, .46, 1.6], [-2.5, .5, .3]], Vector3(0, .08, 0), true, .14)
	m.plate([[.1, .4, 3.62], [-1.1, 1.2, 3.75], [-1.7, 1.2, 3.7], [-1.0, .4, 3.0]], Vector3(0, 0, .04), true, .2)
	for sd in [1, -1]:
		m.nozzle(-2.55, .5, 1.05 * sd, .3)
	m.nozzle(-2.8, .54, 0, .32)
	m.nav = [[3.7, .3, -3.55, 'navR'], [3.7, .3, 3.55, 'navG']]; m.strobe = [-1.6, 1.25, 3.72]
	return m.done()

static func delta() -> Dictionary:       # triângulo em dois andares, com quatro bocais em linha
	var m := M3.new(); m.cz = 2.1
	m.plate([[4.6, .36, .05], [3.4, .36, .55], [-2.0, .34, 3.5], [-2.7, .34, 3.4], [-2.4, .38, 1.9], [-2.7, .4, .05]], Vector3(0, .09, 0), true, .12)
	m.plate([[2.6, .58, .05], [1.6, .58, .5], [-1.7, .6, 1.75], [-2.4, .6, 1.6], [-2.4, .6, .05]], Vector3(0, .1, 0), true, .14)
	m.loft([[2.2, .02, .02, .74, 0], [1.3, .3, .26, .84, 0], [.2, .38, .34, .92, 0], [-1.4, .16, .14, .84, 0]], 1.0, [90, 25, 155], [2], 2.2, 2)
	m.plate([[-.7, .4, 2.35], [-2.1, 1.6, 2.6], [-2.9, 1.6, 2.6], [-2.5, .4, 2.4]], Vector3(0, 0, .045), true, .2)
	m.box(-2.75, -2.1, .22, .78, .12, 1.55, 3.0, 1)
	for z in [-1.25, -.45, .45, 1.25]: m.nozzle(-2.95, .5, z, .26)
	m.nav = [[-2.2, .4, -3.5, 'navR'], [-2.2, .4, 3.5, 'navG']]; m.strobe = [-2.8, 1.65, 2.6]
	return m.done()

## mina: esfera de metal escuro com cinta, espinhos de ponta acesa e um olho que pisca (23/12/2026: era um losango igual ao das caixas)
static var _MINA: Dictionary = {}
static func mina() -> Dictionary:
	if not _MINA.is_empty(): return _MINA
	var m := M3.new(); var LA := 10; var LO := 18; var R := 2.7
	var pt := func(i: int, j: int, r: float) -> Vector3:
		var a := PI * i / LA - PI / 2; var b := TAU * j / LO; return Vector3(cos(a) * cos(b), sin(a), cos(a) * sin(b)) * r
	for i in LA:
		for j in LO:
			var a: Vector3 = pt.call(i, j, R); var b: Vector3 = pt.call(i + 1, j, R); var c: Vector3 = pt.call(i + 1, j + 1, R); var d: Vector3 = pt.call(i, j + 1, R)
			m.tri(a, b, c, 0.0, a.normalized(), b.normalized(), c.normalized()); m.tri(a, c, d, 0.0, a.normalized(), c.normalized(), d.normalized())
	for j in 24:      # cinta parafusada no equador e as duas costuras do casco
		var a0 := TAU * j / 24; var a1 := TAU * (j + 1) / 24; var d0 := Vector3(cos(a0), 0, sin(a0)); var d1 := Vector3(cos(a1), 0, sin(a1)); var h := Vector3(0, .34, 0)
		m.quad(d0 * 2.95 - h, d1 * 2.95 - h, d1 * 2.95 + h, d0 * 2.95 + h, 3.0); m.quad(d0 * 2.95 + h, d1 * 2.95 + h, d1 * 2.5 + h, d0 * 2.5 + h, 3.0); m.quad(d0 * 2.95 - h, d1 * 2.95 - h, d1 * 2.5 - h, d0 * 2.5 - h, 3.0)
		m.line(d0 * 2.97 + h, d1 * 2.97 + h); m.line(d0 * 2.97 - h, d1 * 2.97 - h)
	# espinhos: base larga de metal, haste e ponta na cor de perigo
	var dirs := [Vector3.UP, Vector3.DOWN]
	for j in 6: dirs.append(Vector3(cos(j * TAU / 6), 0, sin(j * TAU / 6)))
	for j in 5:
		for s in [1.0, -1.0]: dirs.append(Vector3(cos(j * TAU / 5 + .3), s * .95, sin(j * TAU / 5 + .3)).normalized())
	for d in dirs:
		var u: Vector3 = d.cross(Vector3(.3, .5, .81)).normalized(); var v: Vector3 = d.cross(u)
		for q in 6:
			var e0 := u * cos(q * TAU / 6) + v * sin(q * TAU / 6); var e1 := u * cos((q + 1) * TAU / 6) + v * sin((q + 1) * TAU / 6)
			m.quad(d * 2.55 + e0 * .62, d * 2.55 + e1 * .62, d * 2.95 + e1 * .5, d * 2.95 + e0 * .5, 3.0)
			m.quad(d * 2.95 + e0 * .3, d * 2.95 + e1 * .3, d * 3.55 + e1 * .24, d * 3.55 + e0 * .24, 0.0)
			m.tri(d * 3.55 + e0 * .4, d * 3.55 + e1 * .4, d * 4.35, 2.0); m.tri(d * 3.55 + e0 * .4, d * 3.55 + e1 * .4, d * 3.45, 2.0)
	_MINA = m.done(); _MINA.dirs = dirs; return _MINA

const N := 10
const NAMES := ['Flecha', 'Catamarã', 'Agulha', 'Manta', 'Martelo', 'Falcão', 'Vespa', 'Tridente', 'Lua', 'Delta']
static var LIST: Array = []
static func models() -> Array:
	if LIST.is_empty(): LIST = [flecha(), catamara(), agulha(), manta(), martelo(), falcao(), vespa(), tridente(), lua(), delta()]
	return LIST
