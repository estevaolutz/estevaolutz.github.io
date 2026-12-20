extends RefCounted
## Arte das naves-mãe 2D — redesenho completo (20/12/2026, pedido do Estevão: "os chefes têm que ser
## naves mais elaboradas; vamos esquecer o que tínhamos antes e fazer novas naves bem caprichadas").
## SÓ VISUAL: raio/hitbox (e.r, e.ry), canhões (e.guns), ataques, vida e fúria continuam em game/bosses.gd.
## Usado por Boss via preload (sem class_name, para não depender do cache de classes do editor).
##
## Cada nave-mãe é um "projeto" (design) montado uma vez em coordenadas da nave (unidade = e.r):
##   hull   casco (cor da nave, traço grosso) — também vira e.sh (Fx: contorno agonizando e estilhaço)
##   fills  polígonos com miolo escuro (recorta a nave do fundo)
##   str    estrutura interna (nervuras, painéis; cor da nave, fraca)
##   acc    detalhes em cor de destaque (ponte, bocais, molduras)
##   plates pares de placas de blindagem: caem conforme a vida baixa (viram destroços que caem)
##   win    janelas (cor 3), apagam conforme a vida baixa
##   eng / tur / core / rings / lights / chase / vents / eyes + partes próprias de cada nave (kind)
## Tudo é desenhado com malhas neon gravadas uma vez (mesmo mecanismo do Neon.neon_sh, com chave por id
## em vez de hash da forma) e redesenhadas por quadro só com transformação/alfa: barato no celular.
## Morte: além das explosões do Fx, a nave se desmonta em pedaços (cortes de Voronoi do casco) que
## giram, queimam e somem.

# ======================================================================= cache de malhas
static var _nid := 0
static var _ops := {}
static var _style := 0
static var _sframe := -1
static var _lvl := 2
static var _R := 150.0
static var _rq := 150.0
static var _k := 1.0
static var _base := Transform2D.IDENTITY

## forma com id (para o cache)
static func _o(polys: Array) -> Dictionary:
	_nid += 1
	var out := []
	for p in polys:
		var pp := []
		for q in p: pp.append([float(q[0]), float(q[1])])
		out.append(pp)
	return {"id": _nid, "sh": out}

static func _upd_style() -> void:
	var f := Engine.get_process_frames()
	if f == _sframe: return
	_sframe = f
	_style = [G.cfg.line, G.cfg.glow, G.LEVE, Post.halo_scale(), Neon.gpu].hash()
	_lvl = Q.level()

static func _ops_for(o: Dictionary, c, w: float) -> Array:
	var key := [o.id, _rq, c, w, _style].hash()
	var ops = _ops.get(key)
	if ops == null:
		var oxf := Cx.xf; var oa := Cx.alpha
		Cx.xf = Transform2D.IDENTITY; Cx.alpha = 1.0
		Cx.rec_begin()
		var sh: Array = o.sh; var rq := _rq
		Neon.neon(c, w, func(): Neon.path_shape(sh, 0.0, 0.0, rq, 0.0), 1.0)
		ops = Cx.rec_end()
		Cx.xf = oxf; Cx.alpha = oa
		if _ops.size() > 1500: _ops.clear()
		_ops[key] = ops
	return ops

## desenha a forma o (coordenadas da nave) na posição (cx, cy) da nave, girada ang, escala (sx, sy)
static func _d(o, c, w: float, a := 1.0, cx := 0.0, cy := 0.0, ang := 0.0, sx := 1.0, sy := 1.0) -> void:
	if o == null or a <= 0.01: return
	if (o.sh as Array).is_empty(): return
	var ops := _ops_for(o, c, w)
	Cx.play(ops, _base * Transform2D(ang, Vector2(_k * sx, _k * sy), 0.0, Vector2(cx * _R, cy * _R)), Cx.alpha * minf(a, 1.0))

static func _set_frame(x: float, y: float, rot: float, R: float) -> void:
	_R = maxf(1.0, R)
	var st := maxf(0.5, _R * 0.04)
	_rq = maxf(1.0, round(_R / st) * st)
	_k = _R / _rq
	_base = Cx.xf * Transform2D(rot, Vector2(x, y))

# ======================================================================= preenchimentos
static var _idx := {}
static var _colc := {}
static func _tris(polys: Array) -> PackedVector2Array:
	var out := PackedVector2Array()
	for p in polys:
		if p.size() < 3: continue
		var pts := PackedVector2Array()
		for q in p: pts.append(Vector2(float(q[0]), float(q[1])))
		var id := Geometry2D.triangulate_polygon(pts)
		for i in id: out.append(pts[i])
	return out

static func _fill(t: PackedVector2Array, k: Color, cx := 0.0, cy := 0.0, ang := 0.0) -> void:
	var n := t.size()
	if n < 3 or k.a <= 0.01: return
	k.a *= Cx.alpha
	G.ci.draw_set_transform_matrix(_base * Transform2D(ang, Vector2(_R, _R), 0.0, Vector2(cx * _R, cy * _R)))
	var idx = _idx.get(n)
	if idx == null:
		idx = PackedInt32Array(); idx.resize(n)
		for i in n: idx[i] = i
		_idx[n] = idx
	var ck := [n, k]
	var cols = _colc.get(ck)
	if cols == null:
		cols = PackedColorArray(); cols.resize(n); cols.fill(k)
		if _colc.size() > 300: _colc.clear()
		_colc[ck] = cols
	RenderingServer.canvas_item_add_triangle_array(G.ci.get_canvas_item(), idx, t, cols)
	G.ci.draw_set_transform_matrix(Transform2D.IDENTITY)

# ======================================================================= geometria
static func _m(p: Array) -> Array:
	var out := []
	for q in p: out.append([-q[0], q[1]])
	return out
static func _both(p: Array) -> Array: return [p, _m(p)]
## meia silhueta (lado direito, de cima x=0 até embaixo x=0) -> polígono fechado simétrico
static func _sym(half: Array) -> Array:
	var out := half.duplicate()
	var mid := half.slice(1, half.size() - 1)
	mid.reverse()
	for q in mid: out.append([-q[0], q[1]])
	return out
static func _rect(cx: float, cy: float, w: float, h: float) -> Array:
	return [[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h]]
static func _ngon(n: int, r: float, cx := 0.0, cy := 0.0, o := 0.0, ry := -1.0) -> Array:
	var out := []
	var yy := r if ry < 0.0 else ry
	for i in n:
		var a := o + TAU * i / n
		out.append([cx + cos(a) * r, cy + sin(a) * yy])
	return out
static func _pol(r: float, a: float, cx := 0.0, cy := 0.0) -> Array: return [cx + cos(a) * r, cy + sin(a) * r]
## polilinha aberta -> segmentos de 2 pontos (o neon fecha cada polígono)
static func _segs(pl: Array) -> Array:
	var out := []
	for i in pl.size() - 1: out.append([pl[i], pl[i + 1]])
	return out
static func _sc(p: Array, s: float, cx := 0.0, cy := 0.0) -> Array:
	var out := []
	for q in p: out.append([cx + (q[0] - cx) * s, cy + (q[1] - cy) * s])
	return out
static func _off(p: Array, dx: float, dy: float) -> Array:
	var out := []
	for q in p: out.append([q[0] + dx, q[1] + dy])
	return out
static func _rot(p: Array, a: float) -> Array:
	var c := cos(a); var s := sin(a)
	var out := []
	for q in p: out.append([q[0] * c - q[1] * s, q[0] * s + q[1] * c])
	return out
## crescente (faixa de arco fechada) de raio r1..r2 entre a0 e a1
static func _cres(r1: float, r2: float, a0: float, a1: float, n := 6) -> Array:
	var out := []
	for i in n + 1: out.append(_pol(r2, a0 + (a1 - a0) * i / n))
	for i in n + 1: out.append(_pol(r1, a1 - (a1 - a0) * i / n))
	return out
static func _ring(r1: float, r2: float, n: int, frac: float, o := 0.0) -> Array:
	var out := []
	for i in n:
		var a := o + TAU * i / n
		var w := PI / n * frac
		out.append(_cres(r1, r2, a - w, a + w, 4))
	return out
static func _centroid(p: Array) -> Vector2:
	var s := Vector2.ZERO
	for q in p: s += Vector2(q[0], q[1])
	return s / maxf(1.0, p.size())
static func _pv(p: Array) -> PackedVector2Array:
	var out := PackedVector2Array()
	for q in p: out.append(Vector2(float(q[0]), float(q[1])))
	return out
static func _pa(p: PackedVector2Array) -> Array:
	var out := []
	for v in p: out.append([v.x, v.y])
	return out
static func _core_poly(f: String, r: float) -> Array:
	if f == "circ": return _ngon(16, r)
	var n := 3 if f == "tri" else (6 if f == "hex" else (10 if f == "star" else 4))
	var out := []
	for i in n:
		var a := TAU * i / n - PI / 2
		var rr := r * 0.45 if (f == "star" and i % 2) else r
		out.append([cos(a) * rr, sin(a) * rr])
	return out

## cor da fúria: puxa para o vermelho-brasa; naves já vermelhas/laranja vão para o branco-amarelado
static func _hot(c) -> String:
	var k0 := Cx.col(c)
	var k := k0.lerp(Color("#ff2a40"), 0.55).lightened(0.12)
	if k0.h < 0.1 or k0.h > 0.92: k = k0.lerp(Color("#fff2b0"), 0.6)
	return "#" + k.to_html(false)

# ======================================================================= projetos
static var _designs := {}

static func design_for(def: Dictionary, k: int) -> Dictionary:
	var key = def.get("sh") if def.get("sh") is String else "gen%d" % k
	if _designs.has(key): return _designs[key]
	var raw: Dictionary
	match key:
		"boss": raw = _cruzador()
		"colmeia": raw = _colmeia()
		"fortaleza": raw = _fortaleza()
		"arraia": raw = _arraia()
		"mineradora": raw = _mineradora()
		"hidra": raw = _hidra()
		_: raw = _generic(def)
	if not raw.has("col"): raw.col = def.col
	if not raw.has("col2"): raw.col2 = def.get("col2", "#ffffff")
	var d := _finish(raw)
	_designs[key] = d
	return d

# ---------------------------------------------------------------- Cruzador
## encouraçado de linha: casco em ponta de flecha, quilha central blindada, ponte de comando com radar
## girando, asas com nervuras em treliça, dois casulos de canhão, 5 motores, luzes correndo nas asas.
static func _cruzador() -> Dictionary:
	var half := [[0, -0.66], [0.12, -0.66], [0.17, -0.78], [0.33, -0.78], [0.37, -0.62], [0.52, -0.62], [0.55, -0.71], [0.67, -0.71],
		[0.70, -0.55], [0.95, -0.32], [1.0, -0.10], [0.93, 0.0], [0.86, 0.02], [0.86, 0.27], [0.80, 0.33], [0.66, 0.33], [0.62, 0.20],
		[0.46, 0.22], [0.36, 0.44], [0.22, 0.52], [0.15, 0.72], [0.07, 0.88], [0, 0.92]]
	var out := _sym(half)
	var keel := _sym([[0, -0.58], [0.1, -0.58], [0.16, -0.26], [0.15, 0.30], [0.09, 0.60], [0, 0.72]])
	var hull := [out, keel]
	var stru := [_sc(out, 0.88, 0.0, -0.02)]
	for s: float in [1.0, -1.0]:
		for l in [[[0.17, -0.46], [0.64, -0.48]], [[0.17, -0.30], [0.92, -0.28]], [[0.16, -0.12], [0.93, -0.12]],
				[[0.30, -0.47], [0.45, -0.29]], [[0.60, -0.48], [0.45, -0.29]], [[0.45, -0.29], [0.60, -0.12]], [[0.76, -0.28], [0.60, -0.12]],
				[[0.15, 0.30], [0.36, 0.44]], [[0.62, 0.20], [0.66, 0.06]]]:
			stru.append([[l[0][0] * s, l[0][1]], [l[1][0] * s, l[1][1]]])
	var acc := [
		[[-0.15, -0.50], [0.15, -0.50], [0.22, -0.36], [0.15, -0.22], [-0.15, -0.22], [-0.22, -0.36]],
		[[-0.09, -0.66], [0.09, -0.66], [0.11, -0.75], [-0.11, -0.75]],
		[[0, -0.02], [0.15, 0.17], [0, 0.40], [-0.15, 0.17]]]
	acc.append_array(_both([[0.19, -0.78], [0.31, -0.78], [0.33, -0.87], [0.17, -0.87]]))
	acc.append_array(_both([[0.56, -0.71], [0.66, -0.71], [0.68, -0.79], [0.54, -0.79]]))
	acc.append_array(_both([[0.67, 0.06], [0.82, 0.06], [0.82, 0.30], [0.67, 0.30]]))
	acc.append_array(_both([[0.70, 0.10], [0.79, 0.10]]))
	acc.append_array(_both([[0.70, 0.16], [0.79, 0.16]]))
	var plates := [
		_both([[0.40, -0.44], [0.62, -0.44], [0.82, -0.27], [0.82, -0.16], [0.44, -0.16]]),
		_both([[0.20, 0.03], [0.42, 0.06], [0.52, 0.19], [0.36, 0.37], [0.21, 0.31]]),
		_both([[0.39, -0.60], [0.51, -0.60], [0.50, -0.50], [0.39, -0.50]]),
		_both([[0.88, -0.27], [0.95, -0.20], [0.95, -0.12], [0.88, -0.12]])]
	var win := []
	for i in 5: win.append([-0.1 + i * 0.05, -0.27])
	for s: float in [1.0, -1.0]:
		for i in 6: win.append([s * (0.27 + i * 0.1), -0.205])
		for i in 3: win.append([s * 0.05, -0.12 + i * 0.07])
	var chase := []
	for s: float in [1.0, -1.0]:
		for i in 5:
			var u := i / 4.0
			chase.append([s * lerpf(0.70, 0.97, u), lerpf(-0.53, -0.16, u)])
	var vents := []
	for i in 4: vents.append(_rect(0, 0.47 + i * 0.065, 0.045 - i * 0.006, 0.011))
	var radar := [_ngon(10, 0.07), [[-0.07, 0], [0.07, 0]], [[0, 0], [0, -0.1]], [[-0.03, -0.1], [0.03, -0.1]]]
	return {"col3": "#9ff4ff", "flame": "#ff9a3c", "hull": hull, "fills": [out], "str": stru, "acc": acc, "plates": plates, "win": win,
		"eng": [[0, -0.75, 0.075, 1.3, 0.0], [0.25, -0.87, 0.06, 1.0, 0.0], [-0.25, -0.87, 0.06, 1.0, 0.0], [0.61, -0.79, 0.05, 0.8, 0.0], [-0.61, -0.79, 0.05, 0.8, 0.0]],
		"tur": [[0.73, 0.44, 0.075], [-0.73, 0.44, 0.075]], "core": [0, 0.17, 0.095, "dia"],
		"rings": [{"x": 0, "y": -0.40, "sh": radar, "sp": 2.2, "c": 2, "w": 1.4}],
		"lights": [[-1.0, -0.1], [1.0, -0.1], [0, 0.92]], "chase": chase, "vents": vents, "kind": "cruzador"}

# ---------------------------------------------------------------- Colmeia
## estação-colmeia: hexágono com seis casulos nas pontas (escotilhas que se abrem quando solta o enxame),
## favos internos, raios, anel externo de seis lâminas girando e coroa interna girando ao contrário.
static func _colmeia() -> Dictionary:
	var hexo := _ngon(6, 0.80, 0, 0, PI / 6)
	var pods := []
	for i in 6:
		var a := PI / 6 + TAU * i / 6
		pods.append(_ngon(6, 0.2, cos(a) * 0.82, sin(a) * 0.82, PI / 6))
	var uni := _pv(hexo)
	for p in pods:
		var m := Geometry2D.merge_polygons(uni, _pv(p))
		var best := uni; var ba := 0.0
		for q in m:
			var ar := absf(_area(q))
			if ar > ba: ba = ar; best = q
		uni = best
	var out := _pa(uni)
	var hull := [out, _ngon(6, 0.56, 0, 0, PI / 6)]
	var stru := []
	for i in 6:
		var a := PI / 6 + TAU * i / 6
		stru.append([_pol(0.27, a), _pol(0.56, a)])
		var b := a + PI / 6
		stru.append(_ngon(6, 0.09, cos(b) * 0.42, sin(b) * 0.42, PI / 6))
		stru.append(_ngon(6, 0.07, cos(b) * 0.68, sin(b) * 0.68, PI / 6))
		stru.append([_pol(0.56, a), _pol(0.80, a)])
	var acc := [_ngon(6, 0.25, 0, 0, PI / 6)]
	for i in 6:
		var a := PI / 6 + TAU * i / 6
		acc.append(_ngon(6, 0.13, cos(a) * 0.82, sin(a) * 0.82, PI / 6))
	var plates := []
	for i in 3:
		var pair := []
		for j: int in [i, i + 3]:
			var a0 := PI / 6 + TAU * j / 6 + 0.32
			var a1 := PI / 6 + TAU * (j + 1) / 6 - 0.32
			pair.append([_pol(0.60, a0), _pol(0.60, a1), _pol(0.74, a1), _pol(0.74, a0)])
		plates.append(pair)
	var win := []
	for i in 12: win.append(_pol(0.49, TAU * i / 12.0))
	var lights := []
	for i in 6: lights.append(_pol(1.04, PI / 6 + TAU * i / 6))
	var eng := []
	for i: int in [0, 2, 4]:
		var a := PI / 6 + TAU * i / 6 + PI / 6
		var p := _pol(0.74, a)
		eng.append([p[0], p[1], 0.05, 0.8, a + PI / 2])
	var crown := []
	for i in 6:
		var a := TAU * i / 6
		crown.append([_pol(0.34, a - 0.3), _pol(0.40, a), _pol(0.34, a + 0.3)])
	var blades := _ring(0.98, 1.06, 6, 0.45)
	for i in 6:
		var a := TAU * i / 6
		blades.append([_pol(1.06, a), _pol(1.13, a)])
	var vents := []
	for i in 6:
		var a := PI / 6 + TAU * i / 6 + PI / 6
		vents.append([_pol(0.6, a), _pol(0.76, a)])
	return {"col3": "#29f3ff", "flame": "#fff0a8", "hull": hull, "fills": [out], "str": stru, "acc": acc, "plates": plates, "win": win,
		"eng": eng, "tur": [], "core": [0, 0, 0.14, "hex"],
		"rings": [{"x": 0, "y": 0, "sh": blades, "sp": -0.7, "c": 2, "w": 2.0}, {"x": 0, "y": 0, "sh": crown, "sp": 1.3, "c": 1, "w": 1.5}],
		"lights": lights, "chase": [], "vents": vents, "kind": "colmeia"}

static func _area(p: PackedVector2Array) -> float:
	var s := 0.0
	for i in p.size():
		var a := p[i]; var b := p[(i + 1) % p.size()]
		s += a.x * b.y - b.x * a.y
	return s * 0.5

# ---------------------------------------------------------------- Fortaleza
## fortaleza voadora: muralha larga com ameias, torre central com a fenda do raio, dois bastiões
## com torres de canhão, 4 motores, painéis de blindagem, luzes de hangar e radares nos bastiões.
static func _fortaleza() -> Dictionary:
	var half := [[0, -0.5], [0.10, -0.5], [0.10, -0.58], [0.30, -0.58], [0.30, -0.5], [0.50, -0.5], [0.50, -0.58], [0.70, -0.58], [0.70, -0.5],
		[0.88, -0.5], [1.0, -0.38], [1.0, 0.12], [0.93, 0.20], [0.93, 0.34], [0.87, 0.40], [0.70, 0.40], [0.64, 0.34], [0.64, 0.22],
		[0.54, 0.22], [0.46, 0.32], [0.30, 0.34], [0.24, 0.48], [0.16, 0.54], [0.15, 0.70], [0.08, 0.76], [0, 0.76]]
	var out := _sym(half)
	var keep := _sym([[0, -0.40], [0.24, -0.40], [0.30, -0.32], [0.30, 0.12], [0.20, 0.22], [0, 0.22]])
	var hull := [out, keep]
	var stru := [_sc(keep, 0.8, 0, -0.1)]
	for s: float in [1.0, -1.0]:
		for l in [[[0.30, -0.20], [1.0, -0.20]], [[0.30, 0.05], [1.0, 0.05]], [[0.62, -0.5], [0.62, 0.22]], [[0.96, -0.42], [0.96, 0.16]],
				[[0.30, 0.22], [0.30, 0.34]], [[0.16, 0.54], [0.06, 0.40]], [[0.64, 0.30], [0.93, 0.30]]]:
			stru.append([[l[0][0] * s, l[0][1]], [l[1][0] * s, l[1][1]]])
	var acc := [_rect(0, -0.12, 0.24, 0.04), _ngon(16, 0.13, 0, 0.62)]
	for s: float in [1.0, -1.0]:
		for x in [0.36, 0.44, 0.78, 0.86]:
			acc.append(_rect(s * x, -0.45, 0.025, 0.022))
		acc.append([[s * 0.10, -0.58], [s * 0.30, -0.58], [s * 0.27, -0.63], [s * 0.13, -0.63]])
		acc.append([[s * 0.50, -0.58], [s * 0.70, -0.58], [s * 0.67, -0.62], [s * 0.53, -0.62]])
		acc.append([[s * 0.66, 0.24], [s * 0.91, 0.24], [s * 0.91, 0.32], [s * 0.66, 0.32]])
	acc.append_array(_segs([[-0.12, 0.22], [-0.12, 0.30], [0.12, 0.30], [0.12, 0.22]]))
	var plates := [
		_both([[0.35, -0.40], [0.58, -0.40], [0.58, -0.24], [0.35, -0.24]]),
		_both([[0.66, -0.40], [0.86, -0.40], [0.92, -0.33], [0.92, -0.24], [0.66, -0.24]]),
		_both([[0.35, -0.16], [0.58, -0.16], [0.58, 0.01], [0.35, 0.01]]),
		_both([[0.66, -0.16], [0.92, -0.16], [0.92, 0.01], [0.66, 0.01]])]
	var win := []
	for s: float in [1.0, -1.0]:
		for i in 8: win.append([s * (0.36 + i * 0.08), 0.13])
	for i in 4: win.append([0, -0.32 + i * 0.05])
	var vents := []
	for i in 3: vents.append(_rect(0, 0.36 + i * 0.05, 0.09, 0.01))
	var radar := [_ngon(8, 0.06), [[-0.06, 0], [0.09, 0]], [[0.09, -0.03], [0.09, 0.03]]]
	return {"col3": "#ff5ab4", "flame": "#9ff4ff", "hull": hull, "fills": [out], "str": stru, "acc": acc, "plates": plates, "win": win,
		"eng": [[0.2, -0.63, 0.07, 1.0, 0.0], [-0.2, -0.63, 0.07, 1.0, 0.0], [0.6, -0.62, 0.06, 0.8, 0.0], [-0.6, -0.62, 0.06, 0.8, 0.0]],
		"tur": [[0.785, 0.44, 0.08], [-0.785, 0.44, 0.08]], "core": [0, 0.62, 0.085, "circ"],
		"rings": [{"x": 0.785, "y": 0.1, "sh": radar, "sp": 1.6, "c": 2, "w": 1.3}, {"x": -0.785, "y": 0.1, "sh": radar, "sp": -1.6, "c": 2, "w": 1.3}],
		"lights": [[-1, -0.38], [1, -0.38], [-1, 0.12], [1, 0.12]], "chase": [], "vents": vents, "scan": [0, -0.12, 0.22], "kind": "fortaleza"}

# ---------------------------------------------------------------- Arraia
## arraia biomecânica: asas largas com costelas que ondulam, carapaça segmentada, olhos que seguem o
## jogador, guelras brilhando, glândulas de tiro nas asas, lóbulos na frente e cauda-chicote atrás.
static func _arraia() -> Dictionary:
	var half := [[0, -0.62], [0.20, -0.58], [0.40, -0.46], [0.62, -0.24], [0.84, -0.04], [1.0, 0.12], [0.88, 0.18], [0.68, 0.19],
		[0.48, 0.24], [0.30, 0.38], [0.18, 0.54], [0.10, 0.62], [0, 0.64]]
	var out := _sym(half)
	var body := _sym([[0, -0.54], [0.15, -0.49], [0.25, -0.32], [0.28, -0.02], [0.21, 0.30], [0.11, 0.48], [0, 0.53]])
	var lobe := [[0.07, 0.58], [0.16, 0.60], [0.19, 0.74], [0.13, 0.80], [0.10, 0.70]]
	var hull := [out, body, lobe, _m(lobe)]
	var stru := []
	for s: float in [1.0, -1.0]:
		var mem := [[0.30, -0.36], [0.58, -0.14], [0.86, 0.07], [0.64, 0.12], [0.42, 0.18], [0.28, 0.30]]
		for l in _segs(mem): stru.append([[l[0][0] * s, l[0][1]], [l[1][0] * s, l[1][1]]])
	stru.append_array(_segs([[0, -0.5], [0, -0.32]]))
	stru.append_array(_segs([[0, 0.36], [0, 0.5]]))
	var acc := []
	for s: float in [1.0, -1.0]:
		acc.append(_ngon(10, 0.11, s * 0.22, -0.1, 0.0, 0.08))
		acc.append(_ngon(8, 0.095, s * 0.6, 0.18))
	var plates := [
		_both([[0.04, -0.47], [0.13, -0.45], [0.18, -0.33], [0.04, -0.33]]),
		_both([[0.04, -0.29], [0.20, -0.29], [0.23, -0.20], [0.04, -0.20]]),
		_both([[0.50, -0.21], [0.66, -0.09], [0.60, -0.02], [0.44, -0.12]]),
		_both([[0.70, -0.01], [0.86, 0.09], [0.74, 0.125], [0.62, 0.07]])]
	var win := []
	for s: float in [1.0, -1.0]:
		for i in 7:
			var u := i / 6.0
			win.append([s * lerpf(0.36, 0.9, u), lerpf(-0.36, 0.08, u) + 0.05])
	var vents := []
	for s: float in [1.0, -1.0]:
		for i in 4: vents.append([[s * 0.09, 0.08 + i * 0.065], [s * 0.21, 0.05 + i * 0.065]])
	var ribs := []
	for r in [[0.26, -0.32, 0.52, -0.40], [0.28, -0.18, 0.72, -0.20], [0.28, -0.04, 0.92, 0.06], [0.27, 0.10, 0.72, 0.17], [0.24, 0.24, 0.46, 0.27]]:
		ribs.append(r)
	return {"col3": "#29f3ff", "flame": "#ff3df2", "hull": hull, "fills": [out, lobe, _m(lobe)], "str": stru, "acc": acc, "plates": plates, "win": win,
		"eng": [[0.12, -0.55, 0.05, 0.9, 0.0], [-0.12, -0.55, 0.05, 0.9, 0.0]],
		"tur": [[0.6, 0.18, 0.06], [-0.6, 0.18, 0.06]], "core": [0, 0.24, 0.08, "tri"],
		"rings": [], "lights": [[-1.0, 0.12], [1.0, 0.12]], "chase": [], "vents": vents,
		"eyes": [[-0.22, -0.1, 0.07], [0.22, -0.1, 0.07]], "ribs": ribs, "kind": "arraia"}

# ---------------------------------------------------------------- Mineradora
## mineradora industrial: casco atarracado, broca gigante girando na frente, dois braços de guindaste com
## garras (abrem para atirar), contêineres de minério, engrenagens girando, faixa de risco e chaminés.
static func _mineradora() -> Dictionary:
	var half := [[0, -0.64], [0.24, -0.64], [0.27, -0.73], [0.41, -0.73], [0.44, -0.64], [0.72, -0.62], [0.93, -0.42], [0.97, -0.08],
		[0.88, 0.10], [0.62, 0.20], [0.38, 0.25], [0.32, 0.32], [0, 0.32]]
	var out := _sym(half)
	var drill := [[-0.28, 0.32], [0.28, 0.32], [0.05, 0.93], [0, 0.99], [-0.05, 0.93]]
	var up := [[0.86, -0.18], [0.98, -0.24], [1.17, 0.18], [1.07, 0.25]]
	var fore := [[1.06, 0.20], [1.17, 0.22], [1.11, 0.50], [1.0, 0.48]]
	var hull := [out, drill, up, _m(up), fore, _m(fore)]
	var stru := [_sc(out, 0.86, 0, -0.18)]
	for s: float in [1.0, -1.0]:
		for l in [[[0.30, -0.5], [0.92, -0.42]], [[0.30, -0.06], [0.96, -0.06]], [[0.30, -0.64], [0.30, 0.25]], [[0.92, -0.2], [1.12, 0.21]], [[1.12, 0.21], [1.055, 0.49]]]:
			stru.append([[l[0][0] * s, l[0][1]], [l[1][0] * s, l[1][1]]])
	var acc := [_rect(0, -0.35, 0.24, 0.05), _rect(0, 0.32, 0.32, 0.03), [[-0.08, -0.64], [0.08, -0.64], [0.1, -0.7], [-0.1, -0.7]]]
	for s: float in [1.0, -1.0]:
		acc.append(_ngon(8, 0.045, s * 1.12, 0.21))
		acc.append(_ngon(8, 0.05, s * 0.93, -0.2))
		acc.append([[s * 0.29, -0.73], [s * 0.39, -0.73], [s * 0.38, -0.79], [s * 0.30, -0.79]])
		acc.append(_rect(s * 0.33, 0.13, 0.22, 0.045))
		for i in 4:
			var x := 0.14 + i * 0.1
			acc.append([[s * x, 0.175], [s * (x + 0.06), 0.085]])
	var plates := [
		_both([[0.42, -0.40], [0.68, -0.40], [0.68, -0.18], [0.42, -0.18]]),
		_both([[0.72, -0.44], [0.88, -0.40], [0.92, -0.14], [0.72, -0.14]]),
		_both([[0.06, -0.60], [0.22, -0.60], [0.22, -0.46], [0.06, -0.46]])]
	var win := []
	for s: float in [1.0, -1.0]:
		for i in 5: win.append([s * (0.48 + i * 0.09), -0.53])
	var vents := []
	for s: float in [1.0, -1.0]:
		for i in 3: vents.append(_rect(s * 0.13, -0.18 + i * 0.065, 0.06, 0.011))
	var gear := [_ngon(12, 0.1)]
	for i in 8:
		var a := TAU * i / 8
		gear.append([_pol(0.1, a - 0.15), _pol(0.135, a - 0.1), _pol(0.135, a + 0.1), _pol(0.1, a + 0.15)])
	gear.append([[-0.1, 0], [0.1, 0]])
	return {"col3": "#29f3ff", "flame": "#ffe14a", "hull": hull, "fills": [out, drill, up, _m(up), fore, _m(fore)], "str": stru, "acc": acc, "plates": plates, "win": win,
		"eng": [[0.34, -0.79, 0.055, 1.0, 0.0], [-0.34, -0.79, 0.055, 1.0, 0.0], [0, -0.7, 0.08, 1.2, 0.0]],
		"tur": [], "core": [0, -0.12, 0.08, "circ"],
		"rings": [{"x": 0.6, "y": 0.04, "sh": gear, "sp": 2.0, "c": 2, "w": 1.5}, {"x": -0.6, "y": 0.04, "sh": gear, "sp": -2.0, "c": 2, "w": 1.5}],
		"lights": [[-0.95, -0.3], [0.95, -0.3]], "chase": [], "vents": vents, "scan": [0, -0.35, 0.2], "kind": "mineradora"}

# ---------------------------------------------------------------- Hidra
## hidra: corpo-carapaça com crista de espinhos, anel rúnico girando em volta do núcleo-estrela, três
## pescoços de vértebras que ondulam e três cabeças com chifres, olhos que seguem e mandíbulas que abrem.
static func _hidra() -> Dictionary:
	var half := [[0, -0.80], [0.07, -0.64], [0.17, -0.72], [0.22, -0.60], [0.34, -0.64], [0.38, -0.50], [0.50, -0.44], [0.57, -0.30],
		[0.56, -0.14], [0.47, -0.02], [0.32, 0.08], [0.16, 0.14], [0, 0.16]]
	var out := _sym(half)
	var hull := [out]
	var fills := [out]
	var acc := [_ngon(6, 0.17, 0, -0.25, PI / 6)]
	var heads := [[-0.78, 0.47], [0.78, 0.47], [0.0, 0.70]]
	for h in heads:
		var cr := _sc([[0, -0.13], [0.09, -0.08], [0.115, 0.03], [0.07, 0.10], [-0.07, 0.10], [-0.115, 0.03], [-0.09, -0.08]], 1.3, 0, 0.1)
		var c := _off(cr, h[0], h[1])
		hull.append(c); fills.append(c)
		for s: float in [1.0, -1.0]:
			acc.append(_off([[s * 0.07, -0.09], [s * 0.15, -0.21], [s * 0.11, -0.06]], h[0], h[1]))
		acc.append(_off(_segs([[-0.05, 0.05], [0, 0.08], [0.05, 0.05]])[0], h[0], h[1]))
		acc.append(_off(_segs([[-0.05, 0.05], [0, 0.08], [0.05, 0.05]])[1], h[0], h[1]))
	var stru := [_sc(out, 0.78, 0, -0.32)]
	for s: float in [1.0, -1.0]:
		for l in [[[0.10, -0.50], [0.36, -0.44]], [[0.10, -0.36], [0.48, -0.30]], [[0.10, -0.12], [0.50, -0.14]], [[0.07, -0.64], [0.09, -0.52]]]:
			stru.append([[l[0][0] * s, l[0][1]], [l[1][0] * s, l[1][1]]])
	var plates := [
		_both([[0.12, -0.58], [0.26, -0.54], [0.30, -0.45], [0.14, -0.47]]),
		_both([[0.32, -0.40], [0.45, -0.38], [0.50, -0.22], [0.36, -0.24]]),
		_both([[0.18, -0.08], [0.34, -0.07], [0.30, 0.03], [0.16, 0.06]])]
	var rune := _ring(0.60, 0.65, 8, 0.6)
	for i in 8:
		var a := TAU * i / 8 + PI / 8
		rune.append([_pol(0.59, a), _pol(0.66, a)])
	var lights := []
	for h in heads:
		lights.append([h[0] + 0.15, h[1] - 0.21]); lights.append([h[0] - 0.15, h[1] - 0.21])
	var win := []
	for s: float in [1.0, -1.0]:
		for i in 4: win.append([s * (0.2 + i * 0.08), -0.34 + i * 0.02])
	return {"col3": "#ff3df2", "flame": "#7dfcff", "hull": hull, "fills": fills, "str": stru, "acc": acc, "plates": plates, "win": win,
		"eng": [[0.22, -0.62, 0.045, 0.8, 0.0], [-0.22, -0.62, 0.045, 0.8, 0.0], [0, -0.80, 0.04, 0.9, 0.0]],
		"tur": [], "core": [0, -0.25, 0.1, "star"],
		"rings": [{"x": 0, "y": -0.25, "sh": rune, "sp": 0.5, "c": 2, "w": 1.6}],
		"lights": lights, "chase": [], "vents": [],
		"eyes": [[-0.78, 0.47, 0.05], [0.78, 0.47, 0.05], [0, 0.70, 0.05]],
		"heads": heads, "necks": [[[-0.40, -0.02], [-0.78, 0.36]], [[0.40, -0.02], [0.78, 0.36]], [[0.0, 0.16], [0.0, 0.58]]], "kind": "hidra"}

# ---------------------------------------------------------------- geradas (k ≥ 7)
## a silhueta sorteada do genBoss vira casco em camadas: casco interno, nervuras da espinha até a borda,
## placas, bocais nos motores, torres de canhão, janelas ao longo da espinha e luzes.
static func _generic(def: Dictionary) -> Dictionary:
	var sh: Array = def.shape
	var body: Array = sh[0]
	var hull := [body]
	var fills := [body]
	var stru := []
	if sh.size() > 1: stru.append(sh[1])
	for i in range(2, sh.size()):
		var p: Array = sh[i]
		if p.size() >= 3:
			hull.append(p); fills.append(p)
		else: stru.append(p)
	stru.append(_sc(body, 0.8, 0, 0))
	var my := 0.0; var ty := 0.0
	for q in body:
		my = minf(my, q[1]); ty = maxf(ty, q[1])
	var plates := []
	var acc := []
	var win := []
	var rp := []
	for q in body:
		if q[0] > 0.18 and q[1] > my + 0.08 and q[1] < ty - 0.1: rp.append(q)
	for q in rp:
		stru.append([[0.05, q[1]], [q[0] * 0.78, q[1]]]); stru.append([[-0.05, q[1]], [-q[0] * 0.78, q[1]]])
	var np := 0
	for q in rp:
		if np >= 3: break
		var x: float = q[0]; var y: float = q[1]
		plates.append(_both([[x * 0.5, y - 0.07], [x * 0.74, y - 0.07], [x * 0.74, y + 0.07], [x * 0.5, y + 0.07]]))
		np += 1
	var eng := []
	var tur := []
	var core := []
	var rings := []
	var lights := []
	var eyes := []
	for dd in def.deco:
		match dd.t:
			"eng":
				var w: float = dd.get("w", 0.05)
				acc.append([[dd.x - w * 1.2, dd.y + 0.02], [dd.x + w * 1.2, dd.y + 0.02], [dd.x + w * 1.4, dd.y - 0.06], [dd.x - w * 1.4, dd.y - 0.06]])
				eng.append([dd.x, dd.y - 0.06, w * 1.2, dd.get("l", 1.0), 0.0])
			"gun": tur.append([dd.x, dd.y, 0.07])
			"core":
				core = [dd.x, dd.y, dd.r, dd.f]
				acc.append(_off(_core_poly(dd.f, dd.r * 1.7), dd.x, dd.y))
			"ring":
				var r: float = dd.r
				var n: int = dd.get("n", 6)
				var rs := _ring(r - 0.03, r + 0.03, n, 0.55)
				rings.append({"x": dd.get("x", 0.0), "y": dd.get("y", 0.0), "sh": rs, "sp": dd.get("sp", 0.6), "c": 2, "w": 1.8})
			"lights":
				for q in dd.p: lights.append(q)
	var span := ty - my
	for i in 6:
		var y := my + span * (0.18 + i * 0.1)
		win.append([0.07, y]); win.append([-0.07, y])
	acc.append(_rect(0, my + span * 0.2, 0.12, 0.05))
	var k := Cx.col(def.col)
	var c3 := Color.from_hsv(fposmod(k.h + 0.5, 1.0), 0.55, 1.0)
	return {"col3": "#" + c3.to_html(false), "flame": def.col2, "hull": hull, "fills": fills, "str": stru, "acc": acc, "plates": plates, "win": win,
		"eng": eng, "tur": tur, "core": core, "rings": rings, "lights": lights, "chase": [], "vents": [], "eyes": eyes, "kind": "gen"}

# ======================================================================= montagem
const PL_TH := [0.8, 0.62, 0.44, 0.28]
static var DOT: Dictionary = {}
static var SEG: Dictionary = {}
static var FIRE: Dictionary = {}
static var FLASH: Dictionary = {}

static func _finish(r: Dictionary) -> Dictionary:
	if DOT.is_empty():
		SEG = _o([[[0, 0], [1, 0]]])
		DOT = _o([[[0, -0.02], [0.02, 0], [0, 0.02], [-0.02, 0]]])
		FIRE = _o([[[-0.03, 0], [0, -0.09], [0.03, 0]], [[-0.012, 0], [0, -0.05], [0.012, 0]]])
		FLASH = _o([[[0, -0.1], [0.025, -0.025], [0.1, 0], [0.025, 0.025], [0, 0.1], [-0.025, 0.025], [-0.1, 0], [-0.025, -0.025]]])
	var d := {"kind": r.kind, "col": r.col, "col2": r.col2, "col3": r.col3, "flame": r.flame, "hot": _hot(r.col)}
	d.hull_sh = r.hull
	d.hull = _o(r.hull)
	d.fills = r.fills
	d.fill_t = _tris(r.fills)
	d.str = _o(r.str)
	d.acc = _o(r.acc)
	# placas por estágio (quantos pares já caíram)
	var pl: Array = r.plates
	d.np = pl.size()
	d.plates = pl
	d.pl_on = []; d.pl_off = []; d.pl_tint = []; d.pl_exp = []
	for s in pl.size() + 1:
		var on := []; var off := []
		for i in pl.size():
			if i < s: off.append_array(pl[i])
			else: on.append_array(pl[i])
		d.pl_on.append(_o(on)); d.pl_off.append(_o(off))
		d.pl_tint.append(_tris(on)); d.pl_exp.append(_tris(off))
	# janelas: 5 estágios (apagam numa ordem fixa)
	var wn: Array = r.win
	d.win = []
	for s in 5:
		var lit := []
		var keep := int(ceil(wn.size() * (1.0 - s * 0.22)))
		for i in wn.size():
			if (i * 7 + 3) % maxi(1, wn.size()) < keep:
				lit.append(_rect(wn[i][0], wn[i][1], 0.02, 0.011))
		d.win.append(_o(lit))
	# luzes
	var lp := []
	for q in r.lights: lp.append(_off([[0, -0.025], [0.025, 0], [0, 0.025], [-0.025, 0]], q[0], q[1]))
	d.lights = _o(lp)
	d.chase = r.get("chase", [])
	d.vents = _o(r.get("vents", []))
	# motores: chama (forma de comprimento 1×l, presa no bocal) — anima só a escala em y
	d.eng = []
	for e in r.eng:
		var w: float = e[2]; var L: float = 0.16 * e[3]
		var fl := _o([[[-w, 0], [0, -L], [w, 0]], [[-w * 0.45, 0], [0, -L * 0.6], [w * 0.45, 0]]])
		d.eng.append({"x": e[0], "y": e[1], "a": e[4], "o": fl})
	# torres
	d.tur = []
	for t in r.tur:
		var rr: float = t[2]
		d.tur.append({"x": t[0], "y": t[1], "r": rr,
			"base": _o([_ngon(8, rr, 0, 0, PI / 8), _ngon(8, rr * 0.55, 0, 0, PI / 8)]),
			"gun": _o([[[rr * 0.5, -rr * 0.24], [rr * 2.3, -rr * 0.18], [rr * 2.3, rr * 0.18], [rr * 0.5, rr * 0.24]], [[rr * 2.3, -rr * 0.3], [rr * 2.3, rr * 0.3]]]),
			"hatch": _o([[[-rr * 1.3, -rr * 1.25], [-rr * 0.1, -rr * 1.25], [-rr * 0.1, -rr * 0.95], [-rr * 1.3, -rr * 0.95]]])})
	# núcleo
	var cr: Array = r.core
	if cr.size():
		d.core = {"x": cr[0], "y": cr[1], "r": cr[2], "o": _o([_core_poly(cr[3], cr[2])]), "in": _o([_core_poly(cr[3], cr[2] * 0.5)]),
			"t": _tris([_core_poly(cr[3], cr[2])])}
	else: d.core = null
	d.rings = []
	for g in r.rings:
		d.rings.append({"x": g.x, "y": g.y, "sp": g.sp, "c": g.c, "w": g.w, "o": _o(g.sh)})
	d.eyes = r.get("eyes", [])
	d.eye_o = _o([_ngon(12, 1.0, 0, 0, 0, 0.7)])
	d.pupil = _o([_ngon(8, 1.0)])
	d.scan = r.get("scan", [])
	# partes próprias
	match r.kind:
		"arraia":
			d.ribs = []
			for rb in r.ribs:
				d.ribs.append({"x": rb[0], "y": rb[1], "o": _o([[[0, 0], [rb[2] - rb[0], rb[3] - rb[1]]], [[(rb[2] - rb[0]) * 0.55, (rb[3] - rb[1]) * 0.55 - 0.02], [(rb[2] - rb[0]) * 0.55, (rb[3] - rb[1]) * 0.55 + 0.02]]])})
			d.spine = _o([[[0, -0.035], [0.03, 0], [0, 0.035], [-0.03, 0]], [[0.03, 0], [0.07, 0.03]], [[-0.03, 0], [-0.07, 0.03]]])
		"mineradora":
			d.band = _o([[[-1, -0.03], [1, 0.04]]])
			d.claw_in = _o([[[0, 0], [-0.07, 0.06], [-0.055, 0.15], [-0.025, 0.09]]])
			d.claw_out = _o([[[0, 0], [0.06, 0.07], [0.02, 0.155], [0.015, 0.08]]])
		"colmeia":
			d.cell = _o([_ngon(6, 0.1, 0, 0, PI / 6), _ngon(6, 0.05, 0, 0, PI / 6)])
		"hidra":
			d.heads = r.heads; d.necks = r.necks
			d.tendon = _o([[[0, -0.03], [1, -0.03]], [[0, 0.03], [1, 0.03]]])
			d.vert = _o([_ngon(6, 0.045), [[-0.07, 0], [0.07, 0]]])
			d.jaw = _o([[[0, 0], [0.05, 0.06], [0.015, 0.11]]])
			d.jawm = _o([[[0, 0], [-0.05, 0.06], [-0.015, 0.11]]])
	# pedaços para a desmontagem (Voronoi)
	d.pieces = _pieces(r)
	# destroços de cada par de placas
	d.pl_deb = []
	for pair in pl:
		var arr := []
		for p in pair:
			var c := _centroid(p)
			var rel := _off(p, -c.x, -c.y)
			arr.append({"cx": c.x, "cy": c.y, "o": _o([rel]), "t": _tris([rel])})
		d.pl_deb.append(arr)
	return d

static func _clip_half(poly: Array, m: Vector2, n: Vector2) -> Array:
	var out := []
	var N := poly.size()
	for i in N:
		var a: Vector2 = poly[i]; var b: Vector2 = poly[(i + 1) % N]
		var da := (a - m).dot(n); var db := (b - m).dot(n)
		if da <= 0.0: out.append(a)
		if (da < 0.0 and db > 0.0) or (da > 0.0 and db < 0.0):
			out.append(a + (b - a) * (da / (da - db)))
	return out

static func _pieces(r: Dictionary) -> Array:
	var seeds := [Vector2(-0.6, -0.35), Vector2(0.6, -0.35), Vector2(-0.55, 0.3), Vector2(0.55, 0.3), Vector2(0, -0.55), Vector2(0, 0.55), Vector2(0, -0.05)]
	var cells := []
	for i in seeds.size():
		var poly := [Vector2(-3, -3), Vector2(3, -3), Vector2(3, 3), Vector2(-3, 3)]
		for j in seeds.size():
			if i == j: continue
			poly = _clip_half(poly, (seeds[i] + seeds[j]) * 0.5, seeds[j] - seeds[i])
		cells.append(PackedVector2Array(poly))
	var parts := []
	for i in seeds.size(): parts.append({"sh": [], "fill": []})
	for f in r.fills:
		var fp := _pv(f)
		for i in seeds.size():
			for q in Geometry2D.intersect_polygons(fp, cells[i]):
				if absf(_area(q)) < 0.002: continue
				parts[i].sh.append(_pa(q)); parts[i].fill.append(_pa(q))
	var det := []
	for p in r.hull:
		if not r.fills.has(p): det.append(p)
	det.append_array(r.acc); det.append_array(r.str)
	for pair in r.plates: det.append_array(pair)
	for p in det:
		var c := _centroid(p)
		var bi := 0; var bd := 1e9
		for i in seeds.size():
			var dd := c.distance_squared_to(seeds[i])
			if dd < bd: bd = dd; bi = i
		parts[bi].sh.append(p)
	var out := []
	for i in seeds.size():
		if parts[i].sh.is_empty(): continue
		var s: Vector2 = seeds[i]
		var rel := []
		for p in parts[i].sh: rel.append(_off(p, -s.x, -s.y))
		var relf := []
		for p in parts[i].fill: relf.append(_off(p, -s.x, -s.y))
		out.append({"cx": s.x, "cy": s.y, "o": _o(rel), "t": _tris(relf)})
	return out

# ======================================================================= desenho da nave viva
static func _aim(e: Dictionary, lx: float, ly: float) -> float:
	var p := Vector2(e.x, e.y) + Vector2(lx, ly).rotated(e.get("rot", 0.0)) * float(e.r)
	var tg = Core.nearestPl(p.x, p.y)
	if tg == null: return PI / 2
	return atan2(tg.y - p.y, tg.x - p.x)

static func _hp(e: Dictionary) -> float: return clampf(float(e.hp) / maxf(1.0, float(e.maxhp)), 0.0, 1.0)

## miolo escuro e placas tingidas (chamado pelo fundo, antes dos outros inimigos)
static func draw_back(e: Dictionary) -> void:
	var d = e.get("_ba")
	if d == null: return
	_upd_style()
	var va: float = 1.0 if e.get("vis") == null else float(e.vis)
	_set_frame(e.x, e.y, e.get("rot", 0.0), e.r)
	_fill(d.fill_t, Color(0, 0, 0, 0.86 * va))
	var s: int = e.get("_pd", 0)
	if true:   # todos os níveis (o leve também é colorido): placas tingidas e partes expostas
		_fill(d.pl_tint[s], Cx.with_alpha(d.col, 0.13 * va))
		if s > 0:
			var fl := 0.5 + 0.5 * sin(float(e.t) * 9.0)
			_fill(d.pl_exp[s], Cx.with_alpha(d.hot, (0.10 + 0.08 * fl) * va))
	if d.core:
		_fill(d.core.t, Cx.with_alpha(d.col2, 0.25 * va), d.core.x, d.core.y)

## corpo da nave (o Core chama, no laço de inimigos)
static func draw_front(e: Dictionary) -> void:
	var d = e.get("_ba")
	if d == null: return
	_upd_style()
	var t: float = e.t
	var hp := _hp(e)
	var fu: bool = e.get("fury", false)
	var fl: bool = e.get("flash", 0) > 0
	var va: float = 1.0 if e.get("vis") == null else float(e.vis)
	var rot: float = e.get("rot", 0.0)
	var sp := 1.8 if fu else 1.0
	if not e.get("dead"): e["_lp"] = [e.x, e.y, rot]
	_set_frame(e.x, e.y, rot, e.r)
	# queda de placas (vira destroço)
	var s := 0
	for th in PL_TH:
		if s < d.np and hp < th: s += 1
	var ps: int = e.get("_pd", 0)
	if s > ps:
		for i in range(ps, s): _drop_plates(e, d, i)
		e["_pd"] = s
	var entering: bool = e.y < e.ty - 1.0 and not e.get("dive") and t < 8.0
	var u := clampf((e.y + 260.0) / (float(e.ty) + 260.0), 0.0, 1.0) if entering else 1.0
	# aviso de ataque: painéis abrem e os canos carregam nos últimos 0,55 s antes do próximo padrão
	var tel := 0.0
	if not entering and not e.get("dive"):
		tel = clampf(1.0 - float(e.pt) / 0.55, 0.0, 1.0)
	var col = "#ffffff" if fl else (d.hot if fu else d.col)
	var c2 = d.col2
	var lv := _lvl
	var fine := lv >= 1 and _R >= 90.0         # estrutura fina: não no leve nem em tela estreita (vira ruído)
	# entrada: dois "fantasmas" do casco que convergem (materialização)
	if entering and u < 1.0:
		var off := (1.0 - u) * 0.45
		_d(d.hull, c2, 2.0, (1.0 - u) * 0.7 * va, -off, 0.0)
		_d(d.hull, d.col3, 2.0, (1.0 - u) * 0.7 * va, off, 0.0)
	# estrutura interna
	if fine:
		_d(d.str, d.col, 1.1, (0.38 if hp > 0.3 else 0.38 * (0.6 + 0.4 * randf())) * va)
	# anéis/partes giratórias
	for g in d.rings:
		var gc = d.col if g.c == 1 else (c2 if g.c == 2 else d.col3)
		_d(g.o, gc, g.w, (0.85 if g.c != 1 else 0.6) * va, g.x, g.y, t * g.sp * sp)
	# partes próprias atrás do casco
	match d.kind:
		"arraia": _arraia_back(e, d, t, sp, va, fu)
		"hidra": _hidra_necks(e, d, t, sp, va, col)
	# placas
	_d(d.pl_on[s], col, 1.6, 0.9 * va)
	if s > 0:
		_d(d.pl_off[s], d.hot, 1.0, (0.25 + 0.3 * randf()) * va)
	# casco
	var ha := va
	if hp < 0.3 and randf() < 0.12: ha *= 0.55
	_d(d.hull, col, 3.0, ha)
	_d(d.acc, c2, 1.7, 0.95 * va)
	# janelas e luzes (todos os níveis; em tela estreita somem, viram ruído)
	if _R >= 90.0:
		var ws := clampi(int((1.0 - hp) * 5.0), 0, 4)
		_d(d.win[ws], d.col3, 1.2, (0.75 + 0.25 * sin(t * 3.0)) * va)
	var on := int(floor(t * (2.0 + 2.0 * float(fu)))) % 2
	if hp > 0.2 or on:
		_d(d.lights, "#ffffff" if on else d.col, 1.8, (1.0 if on else 0.45) * va)
	if fine and d.chase.size():
		var n: int = d.chase.size() / 2
		var k := int(floor(t * 8.0 * sp)) % (n + 3)
		if k < n:
			_d(DOT, "#ffffff", 2.0, va, d.chase[k][0], d.chase[k][1], 0, 1.4, 1.4)
			_d(DOT, "#ffffff", 2.0, va, d.chase[k + n][0], d.chase[k + n][1], 0, 1.4, 1.4)
	# partes próprias por cima
	match d.kind:
		"colmeia": _colmeia_cells(e, d, t, sp, va, tel, fu)
		"mineradora": _mineradora_parts(e, d, t, sp, va, tel, fu)
		"hidra": _hidra_heads(e, d, t, va, tel, fu)
	if d.scan.size():
		var sc: Array = d.scan
		var su := 0.5 + 0.5 * sin(t * (2.2 + 3.0 * float(fu)))
		_d(DOT, "#ff3b4e", 3.0, va, sc[0] - sc[2] + 2.0 * sc[2] * su, sc[1], 0.0, 1.6, 1.0)
	for ey in d.eyes: _eye(e, d, ey, t, va, fu)
	# torres de canhão (miram o jogador) + escotilhas que abrem antes do ataque
	for tu in d.tur:
		var a := _aim(e, tu.x, tu.y) - rot
		if tel > 0.0:
			var o: float = tel * tu.r * 0.9
			_d(tu.hatch, c2, 1.3, va, tu.x - o, tu.y)
			_d(tu.hatch, c2, 1.3, va, tu.x + o + tu.r * 1.4, tu.y, 0.0)
		_d(tu.base, c2, 1.8, va, tu.x, tu.y, t * 0.5)
		_d(tu.gun, col, 1.8, va, tu.x, tu.y, a)
	# carga nos canos e clarão dos disparos
	var gl = e.get("guns")
	if gl == null or (gl as Array).is_empty(): gl = [[-0.62, 0.44], [0.62, 0.44]] if d.tur.size() == 0 and d.kind != "colmeia" else []
	if tel > 0.0 or int(e.get("burst", 0)) > 0:
		var fired: bool = int(e.get("burst", 0)) > 0 and float(e.get("bt", 0.0)) > 0.12
		for g in gl:
			if fired: _d(FLASH, "#ffffff", 2.0, va, g[0], g[1], randf() * PI, 1.2, 1.2)
			elif tel > 0.0: _d(DOT, d.hot, 2.5, tel * va, g[0], g[1], 0.0, 1.0 + 2.0 * tel, 1.0 + 2.0 * tel)
	# núcleo
	if d.core:
		var cc: Dictionary = d.core
		var pul := 0.82 + 0.18 * sin(t * (4.0 + 6.0 * float(fu)))
		_d(cc.o, "#ffffff" if fl else c2, 2.4, va, cc.x, cc.y, t * 0.6, pul, pul)
		var ci := 0.5 + 0.8 * hp
		_d(cc["in"], "#ff3b4e" if fu else "#ffffff", 1.6, 0.85 * va, cc.x, cc.y, -t * 2.0, ci * pul, ci * pul)
	# motores (chama mais longa na entrada e na fúria)
	var big := 1.0 + 2.2 * (1.0 - u) + 0.6 * float(fu)
	for en in d.eng:
		var L := (0.75 + 0.5 * randf()) * big
		if hp < 0.25 and randf() < 0.3: L *= 0.3
		_d(en.o, d.flame, 2.2, va, en.x, en.y, en.a, 1.0, L)
	# fúria: aberturas de ventilação em brasa
	if fu:
		_d(d.vents, d.hot, 2.0, (0.5 + 0.5 * sin(t * 12.0)) * va)
	elif d.kind == "arraia":
		_d(d.vents, c2, 1.4, (0.35 + 0.3 * sin(t * 3.0)) * va)
	# rachaduras e fogo
	_cracks(e, d, hp, fl, va, t)

static func _eye(e: Dictionary, d: Dictionary, ey: Array, t: float, va: float, fu: bool) -> void:
	var r: float = ey[2]
	var blink := fmod(t * 0.7 + ey[0] * 3.0 + 10.0, 3.0) < 0.12
	_d(d.eye_o, d.col2, 1.6, va, ey[0], ey[1], 0.0, r * 1.15, r * (0.15 if blink else 1.15))
	if blink: return
	var a := _aim(e, ey[0], ey[1]) - float(e.get("rot", 0.0))
	_d(d.pupil, "#ff3b4e" if fu else "#ffffff", 2.2, va, ey[0] + cos(a) * r * 0.45, ey[1] + sin(a) * r * 0.3, 0.0, r * 0.3, r * 0.3)

# ---------------------------------------------------------------- partes próprias
static func _arraia_back(e: Dictionary, d: Dictionary, t: float, sp: float, va: float, fu: bool) -> void:
	var i := 0
	for rb in d.ribs:
		var w := sin(t * 2.2 * sp + i * 0.7) * 0.07
		_d(rb.o, d.col, 1.4, 0.7 * va, rb.x, rb.y, w)
		_d(rb.o, d.col, 1.4, 0.7 * va, -rb.x, rb.y, PI - w, 1.0, -1.0)
		i += 1
	# cauda-chicote (atrás, para cima): 8 segmentos de uma forma só, girados/esticados (sem malha nova por quadro)
	var pts := []
	for j in 9:
		var q := j / 8.0
		pts.append(Vector2(sin(t * 2.4 * sp - q * 3.5) * 0.16 * q, -0.56 - q * 0.62))
	for j in 8:
		var dv: Vector2 = pts[j + 1] - pts[j]
		_d(SEG, d.col, 2.2, va, pts[j].x, pts[j].y, atan2(dv.y, dv.x), dv.length(), 1.0)
	if _lvl >= 1:
		for j: int in [2, 4, 6]:
			var dv: Vector2 = pts[j + 1] - pts[j - 1]
			_d(d.spine, d.col2, 1.3, 0.8 * va, pts[j].x, pts[j].y, atan2(dv.y, dv.x) + PI / 2, 1.0 - j * 0.08, 1.0 - j * 0.08)

static func _colmeia_cells(e: Dictionary, d: Dictionary, t: float, sp: float, va: float, tel: float, fu: bool) -> void:
	for i in 6:
		var a := PI / 6 + TAU * i / 6
		var ph := fmod(t * 0.8 * sp + i / 6.0, 1.0)
		var op := maxf(tel, clampf(1.0 - absf(ph - 0.5) * 4.0, 0.0, 1.0))
		_d(d.cell, d.hot if fu else d.col2, 1.5, (0.4 + 0.6 * op) * va, cos(a) * 0.82, sin(a) * 0.82, 0.0, 0.5 + 0.6 * op, 0.5 + 0.6 * op)

static func _mineradora_parts(e: Dictionary, d: Dictionary, t: float, sp: float, va: float, tel: float, fu: bool) -> void:
	# broca: faixas descendo pelo cone
	for k in 5:
		var q := fmod(k / 5.0 + t * (1.5 + 2.0 * float(fu)), 1.0)
		var y := 0.36 + q * 0.58
		var hw := 0.27 * (1.0 - (y - 0.32) / 0.67)
		_d(d.band, d.col2, 1.6, va * (0.4 + 0.6 * (1.0 - q)), 0.0, y, 0.0, hw, 1.0)
	# garras: abrem quando vai atacar
	var op := 0.15 + 0.5 * tel + 0.08 * sin(t * 3.0)
	for s: float in [1.0, -1.0]:
		var wx: float = 1.055 * s
		if s > 0:
			_d(d.claw_in, d.col, 2.0, va, wx, 0.49, op)
			_d(d.claw_out, d.col, 2.0, va, wx, 0.49, -op)
		else:
			_d(d.claw_in, d.col, 2.0, va, wx, 0.49, PI - op, 1.0, -1.0)
			_d(d.claw_out, d.col, 2.0, va, wx, 0.49, PI + op, 1.0, -1.0)
	# fumaça das chaminés (anéis que sobem)
	if _lvl >= 1:
		for s: float in [1.0, -1.0]:
			var q := fmod(t * 0.9 + (0.5 if s > 0 else 0.0), 1.0)
			_d(d.pupil, "#ffd9a8", 1.2, (1.0 - q) * 0.4 * va, 0.34 * s, -0.83 - q * 0.25, 0.0, 0.03 + q * 0.05, 0.03 + q * 0.05)

static func _hidra_necks(e: Dictionary, d: Dictionary, t: float, sp: float, va: float, col) -> void:
	var j := 0
	for nk in d.necks:
		var a := Vector2(nk[0][0], nk[0][1]); var b := Vector2(nk[1][0], nk[1][1])
		var dir := (b - a).normalized(); var nrm := Vector2(-dir.y, dir.x)
		var pts := []
		for i in 6:
			var q := i / 5.0
			pts.append(a.lerp(b, q) + nrm * sin(t * 2.0 * sp + q * 4.0 + j * 2.1) * 0.035 * sin(PI * q))
		for i in 5:
			var dv: Vector2 = pts[i + 1] - pts[i]
			_d(d.tendon, col, 2.2, va, pts[i].x, pts[i].y, atan2(dv.y, dv.x), dv.length(), 1.0)
		if _lvl >= 1:
			for i in range(1, 5):
				_d(d.vert, d.col2, 1.2, 0.55 * va, pts[i].x, pts[i].y, atan2(dir.y, dir.x) + PI / 2)
		j += 1

static func _hidra_heads(e: Dictionary, d: Dictionary, t: float, va: float, tel: float, fu: bool) -> void:
	var op := 0.1 + 0.55 * tel + (0.25 if fu else 0.0) * (0.5 + 0.5 * sin(t * 6.0))
	for h in d.heads:
		_d(d.jaw, d.col2, 1.8, va, h[0] + 0.05, h[1] + 0.08, -op)
		_d(d.jawm, d.col2, 1.8, va, h[0] - 0.05, h[1] + 0.08, op)

# ---------------------------------------------------------------- danos
static func _cracks(e: Dictionary, d: Dictionary, hp: float, fl: bool, va: float, t: float) -> void:
	if hp >= 0.78: return
	var ck = e.get("_ck")
	if ck == null:
		ck = []
		var acc := []
		for c in e.cracks:
			acc.append_array(_segs(c))
			ck.append(_o(acc.duplicate()))
		e["_ck"] = ck
	var n := mini(ck.size(), int(ceil((0.78 - hp) / 0.78 * ck.size())))
	if n <= 0: return
	_d(ck[n - 1], "#ffffff" if fl else d.col2, 1.3, (0.5 + 0.3 * randf()) * va)
	if hp < 0.5:
		var nf := mini(n, 2 if _lvl == 0 else 4)
		for i in nf:
			var p = e.cracks[i][0]
			_d(FIRE, d.flame if i % 2 else "#ff6a2a", 1.6, (0.6 + 0.4 * randf()) * va, p[0], p[1], 0.0, 0.8 + 0.6 * randf(), 0.7 + 0.9 * randf())

# ======================================================================= destroços e desmontagem
static var _deb := []     # placas soltas e pedaços: {o, t(tris), x, y, vx, vy, a, va, life, max, R, col, hot}
static var _wr := []      # naves em desmontagem: {d, x, y, R, rot, t}
static var _lt := -1.0

static func _drop_plates(e: Dictionary, d: Dictionary, i: int) -> void:
	if i >= d.pl_deb.size(): return
	var rot: float = e.get("rot", 0.0)
	for p in d.pl_deb[i]:
		var w := Vector2(p.cx, p.cy).rotated(rot) * float(e.r)
		var dir := Vector2(p.cx, p.cy + 0.2).normalized()
		_deb.append({"o": p.o, "t": p.t, "x": e.x + w.x, "y": e.y + w.y, "vx": dir.x * (110 + randf() * 90), "vy": 60.0 + dir.y * 60 + randf() * 80,
			"a": rot, "va": (randf() - 0.5) * 7.0, "life": 1.6, "max": 1.6, "R": float(e.r), "col": d.col, "hot": d.hot, "g": 260.0})
		Neon.spark(e.x + w.x, e.y + w.y, d.col2, 6)
	Snd.boom(0.35, e.x)

## chamado quando a nave-mãe morre
static func on_death(e: Dictionary) -> void:
	var d = e.get("_ba")
	if d == null: return
	# posição do último quadro desenhado (o Core ainda pode mexer na entidade morta antes de removê-la)
	var lp: Array = e.get("_lp", [e.x, e.y, e.get("rot", 0.0)])
	_wr.append({"d": d, "x": float(lp[0]), "y": float(lp[1]), "R": float(e.r), "rot": float(lp[2]), "t": 0.0, "split": false,
		"s": int(e.get("_pd", 0))})

static func _split(w: Dictionary) -> void:
	var d: Dictionary = w.d
	for p in d.pieces:
		var c := Vector2(p.cx, p.cy).rotated(w.rot)
		var dir := c.normalized() if c.length() > 0.05 else Vector2(randf() - 0.5, -0.6).normalized()
		var spd := 140.0 + randf() * 160.0
		_deb.append({"o": p.o, "t": p.t, "x": w.x + c.x * w.R, "y": w.y + c.y * w.R, "vx": dir.x * spd, "vy": dir.y * spd + 30.0,
			"a": w.rot, "va": (randf() - 0.5) * 3.2, "life": 2.4, "max": 2.4, "R": w.R, "col": d.col, "hot": d.hot, "g": 40.0, "fire": true})

## fundo: miolo escuro das naves vivas + naves em desmontagem + destroços (quando não há nave viva)
static func draw_layer_back(alive: Array) -> void:
	_upd_style()
	var dt := 0.0
	if _lt >= 0.0: dt = clampf(G.time - _lt, 0.0, 0.1)
	_lt = G.time
	if G.state == "menu":
		_deb.clear(); _wr.clear(); return
	for e in alive: draw_back(e)
	var k := _wr.size() - 1
	while k >= 0:
		var w: Dictionary = _wr[k]
		w.t += dt
		if w.t >= 1.35 and not w.split:
			w.split = true; _split(w)
		if w.t > 1.4: _wr.remove_at(k)
		else: _draw_dying(w)
		k -= 1
	_upd_deb(dt)
	if alive.is_empty(): draw_debris()

## nave agonizando (o Fx desenha o contorno piscando por cima): interior se apagando e núcleo instável
static func _draw_dying(w: Dictionary) -> void:
	var d: Dictionary = w.d
	var p: float = w.t / 1.35
	var j: float = 3.0 + p * 9.0
	_set_frame(w.x + (randf() - 0.5) * j, w.y + (randf() - 0.5) * j, w.rot, w.R)
	_fill(d.fill_t, Color(0, 0, 0, 0.86))
	_fill(d.pl_exp[w.s], Cx.with_alpha(d.hot, 0.25 * randf()))
	if _lvl >= 1: _d(d.str, d.hot, 1.1, 0.5 * randf())
	_d(d.pl_on[w.s], d.hot if randf() < 0.5 else d.col, 1.6, 0.9 - 0.5 * p)
	_d(d.acc, d.col2, 1.6, (1.0 - p) * (0.5 + 0.5 * randf()))
	_d(d.win[4], d.col3, 1.2, (1.0 - p) * randf())
	if d.core:
		var s := 1.0 + p * 2.5 + 0.4 * randf()
		_d(d.core.o, "#ffffff", 2.6, 1.0, d.core.x, d.core.y, randf() * TAU, s, s)

static func _upd_deb(dt: float) -> void:
	var k := _deb.size() - 1
	while k >= 0:
		var b: Dictionary = _deb[k]
		b.life -= dt
		if b.life <= 0.0:
			_deb.remove_at(k)
		else:
			b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.a += b.va * dt
			b.vx *= 1.0 - dt * 0.4
			if b.get("fire") and randf() < dt * 6.0 and _lvl >= 1: Neon.spark(b.x, b.y, b.hot, 1)
		k -= 1

static var _dd_frame := -1
static func draw_debris() -> void:
	var f := Engine.get_process_frames()
	if f == _dd_frame: return
	_dd_frame = f
	for b in _deb:
		var q: float = b.life / b.max
		_set_frame(b.x, b.y, b.a, b.R)
		_fill(b.t, Color(0, 0, 0, 0.8 * q))
		var c = b.hot if (randf() < 0.3 or q < 0.4) else b.col
		_d(b.o, c, 2.0, minf(1.0, q * 1.6))

static func clear() -> void:
	_deb.clear(); _wr.clear()
