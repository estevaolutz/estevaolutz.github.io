class_name Cv
## Emulação enxuta do canvas 2D (ctx) para portar o desenho 2D do original (céu, HUD, cockpit, nomes, ícones).
## Desenha no CanvasItem `Cv.ci` (o nó cujo _draw está rodando). Coordenadas = px CSS do original (G.W x G.H).
##   JS                                   GDScript
##   ctx.save()/restore()                 Cv.save()/Cv.restore()   (alpha, transform, estilos, sombra, fonte, alinhamento)
##   ctx.globalAlpha=a                    Cv.alpha=a
##   ctx.strokeStyle/fillStyle=c          Cv.stroke_style=c / Cv.fill_style=c   (String do CSS ou Color)
##   ctx.lineWidth=w / lineCap            Cv.line_width=w / Cv.line_cap
##   ctx.shadowColor/shadowBlur           Cv.shadow_color / Cv.shadow_blur  (halo aproximado em camadas)
##   ctx.font='700 20px "Chakra Petch"'   Cv.font(700, 20)
##   ctx.textAlign / textBaseline         Cv.text_align ('left','center','right') / Cv.text_baseline ('alphabetic','top','middle')
##   beginPath/moveTo/lineTo/closePath    Cv.begin_path()/move_to/line_to/close_path
##   quadraticCurveTo/arc/ellipse/rect    Cv.quadratic_curve_to/arc/ellipse/rect
##   stroke()/fill()                      Cv.stroke()/Cv.fill()
##   fillRect/strokeRect/fillText         Cv.fill_rect/stroke_rect/fill_text ; measureText(t).width = Cv.measure(t)
##   translate/rotate/scale               Cv.translate/rotate/scale

static var ci: CanvasItem = null
static var alpha := 1.0
static var stroke_style = "#000"
static var fill_style = "#000"
static var line_width := 1.0
static var line_cap := "butt"
static var shadow_color = "rgba(0,0,0,0)"
static var shadow_blur := 0.0
static var text_align := "left"
static var text_baseline := "alphabetic"
static var xf := Transform2D.IDENTITY
static var _fw := 400
static var _fs := 10.0
static var _stack: Array = []
static var _paths: Array = []      # [PackedVector2Array, closed]
static var _cur := PackedVector2Array()
static var _fonts := {}
static var _ccache := {}

static func reset(c: CanvasItem) -> void:
	ci = c; alpha = 1.0; xf = Transform2D.IDENTITY; shadow_blur = 0.0; line_cap = "butt"; line_width = 1.0
	text_align = "left"; text_baseline = "alphabetic"; _stack.clear(); begin_path()

static func save() -> void:
	_stack.append([alpha, stroke_style, fill_style, line_width, line_cap, shadow_color, shadow_blur, text_align, text_baseline, xf, _fw, _fs])
static func restore() -> void:
	if _stack.is_empty(): return
	var s = _stack.pop_back()
	alpha = s[0]; stroke_style = s[1]; fill_style = s[2]; line_width = s[3]; line_cap = s[4]; shadow_color = s[5]; shadow_blur = s[6]
	text_align = s[7]; text_baseline = s[8]; xf = s[9]; _fw = s[10]; _fs = s[11]
static func translate(x: float, y: float) -> void: xf = xf * Transform2D(0.0, Vector2(x, y))
static func rotate(a: float) -> void: xf = xf * Transform2D(a, Vector2.ZERO)
static func scale(sx: float, sy := -1.0) -> void: xf = xf * Transform2D.IDENTITY.scaled(Vector2(sx, sx if sy < 0 else sy))

# ---------- cores ----------
static func col(c) -> Color:
	if c is Color: return c
	if _ccache.has(c): return _ccache[c]
	var s: String = str(c).strip_edges(); var out := Color.WHITE
	if s.begins_with("#"): out = Color.html(s)
	elif s.begins_with("rgb"):
		var p := s.substr(s.find("(") + 1).trim_suffix(")").split(",")
		out = Color(float(p[0]) / 255.0, float(p[1]) / 255.0, float(p[2]) / 255.0, float(p[3]) if p.size() > 3 else 1.0)
	else: out = Color.from_string(s, Color.WHITE)
	if _ccache.size() > 3000: _ccache.clear()
	_ccache[c] = out
	return out
static func _k(c) -> Color:
	var k := col(c); return Color(k.r, k.g, k.b, k.a * alpha)

# ---------- caminhos ----------
static func begin_path() -> void: _paths.clear(); _cur = PackedVector2Array()
static func move_to(x: float, y: float) -> void:
	if _cur.size() > 1: _paths.append([_cur, false])
	_cur = PackedVector2Array([xf * Vector2(x, y)])
static func line_to(x: float, y: float) -> void: _cur.append(xf * Vector2(x, y))
static func close_path() -> void:
	if _cur.size() > 1: _paths.append([_cur, true])
	var f := _cur[0] if _cur.size() else Vector2.ZERO
	_cur = PackedVector2Array([f])
static func _last() -> Vector2: return _cur[_cur.size() - 1] if _cur.size() else Vector2.ZERO
static func quadratic_curve_to(cx: float, cy: float, x: float, y: float) -> void:
	var p0 := _last(); var c := xf * Vector2(cx, cy); var p1 := xf * Vector2(x, y)
	if _cur.is_empty(): _cur.append(p0)
	for i in range(1, 17):
		var t := i / 16.0; var u := 1.0 - t
		_cur.append(p0 * u * u + c * 2.0 * u * t + p1 * t * t)
static func arc(x: float, y: float, r: float, a0: float, a1: float, ccw := false) -> void:
	var span := a1 - a0
	if not ccw:
		if span >= TAU: span = TAU
		else: span = fposmod(span, TAU)
	else:
		var e := a0 - a1
		span = -TAU if e >= TAU else -fposmod(e, TAU)
	var n := clampi(int(absf(span) * sqrt(maxf(r * xf.get_scale().x, 1.0)) * 1.6) + 4, 6, 96)
	for i in n + 1:
		var a := a0 + span * i / n
		_cur.append(xf * Vector2(x + cos(a) * r, y + sin(a) * r))
static func ellipse(x: float, y: float, rx: float, ry: float, rot := 0.0, a0 := 0.0, a1 := TAU) -> void:
	var n := 48; var c := cos(rot); var s := sin(rot)
	if _cur.size() > 1: _paths.append([_cur, false])
	_cur = PackedVector2Array()
	for i in n + 1:
		var a := a0 + (a1 - a0) * i / n; var ex := cos(a) * rx; var ey := sin(a) * ry
		_cur.append(xf * Vector2(x + ex * c - ey * s, y + ex * s + ey * c))
static func rect(x: float, y: float, w: float, h: float) -> void:
	move_to(x, y); line_to(x + w, y); line_to(x + w, y + h); line_to(x, y + h); close_path()

static func _all() -> Array:
	var a := _paths.duplicate()
	if _cur.size() > 1: a.append([_cur, false])
	return a

# halo do shadowBlur: camadas mais largas e transparentes na cor da sombra
static func _halo_poly(p: PackedVector2Array, closed: bool, w: float) -> void:
	if shadow_blur <= 0.0 or G.LEVE: return
	var sc := col(shadow_color)
	if sc.a <= 0.01: return
	var b := shadow_blur * xf.get_scale().x
	for L in [[0.55, 0.20], [1.1, 0.11], [1.9, 0.05]]:
		var k := Color(sc.r, sc.g, sc.b, sc.a * alpha * L[1])
		_poly(p, closed, k, w + b * L[0] * 2.0)

static func _poly(p: PackedVector2Array, closed: bool, k: Color, w: float) -> void:
	if p.size() < 2: return
	var q := p
	if closed and not q[0].is_equal_approx(q[q.size() - 1]):
		q = q.duplicate(); q.append(q[0])
	ci.draw_polyline(q, k, maxf(w, 0.5), true)

static func stroke() -> void:
	var k := _k(stroke_style)
	if k.a <= 0.003: return
	var w := line_width * xf.get_scale().x
	for e in _all():
		_halo_poly(e[0], e[1], w)
		_poly(e[0], e[1], k, w)
		if line_cap == "round" and w > 2.5 and not e[1]:
			var p: PackedVector2Array = e[0]
			ci.draw_circle(p[0], w / 2.0, k, true, -1.0, true); ci.draw_circle(p[p.size() - 1], w / 2.0, k, true, -1.0, true)

static func fill() -> void:
	var k := _k(fill_style)
	if k.a <= 0.003: return
	for e in _all():
		var p: PackedVector2Array = e[0]
		if p.size() > 2 and p[0].is_equal_approx(p[p.size() - 1]): p = p.slice(0, p.size() - 1)
		if p.size() < 3: continue
		if shadow_blur > 0.0 and not G.LEVE: _halo_poly(p, true, 0.0)
		var idx := Geometry2D.triangulate_polygon(p)
		if idx.is_empty(): continue
		var t := PackedVector2Array(); t.resize(idx.size())
		for i in idx.size(): t[i] = p[idx[i]]
		var cs := PackedColorArray(); cs.resize(t.size()); cs.fill(k)
		RenderingServer.canvas_item_add_triangle_array(ci.get_canvas_item(), PackedInt32Array(), t, cs)

static func fill_rect(x: float, y: float, w: float, h: float) -> void:
	var k := _k(fill_style)
	if k.a <= 0.003: return
	if xf == Transform2D.IDENTITY and shadow_blur <= 0.0:
		ci.draw_rect(Rect2(x, y, w, h).abs(), k, true); return
	var sp := _paths.duplicate(); var cu := _cur
	begin_path(); rect(x, y, w, h); fill()
	_paths = sp; _cur = cu

static func stroke_rect(x: float, y: float, w: float, h: float) -> void:
	var sp := _paths.duplicate(); var cu := _cur
	begin_path(); rect(x, y, w, h); stroke()
	_paths = sp; _cur = cu

# ---------- texto (Chakra Petch 400/600/700) ----------
static func font(weight: int, size: float) -> void: _fw = weight; _fs = size
static func _font() -> Font:
	var w := 700 if _fw >= 650 else (600 if _fw >= 500 else 400)
	if not _fonts.has(w):
		var p := "res://assets/fonts/chakra_%d.ttf" % w
		_fonts[w] = load(p) if ResourceLoader.exists(p) else ThemeDB.fallback_font
	return _fonts[w]
static func font_res(weight: int) -> Font:
	var o := _fw; _fw = weight; var f := _font(); _fw = o; return f
static func measure(t: String) -> float:
	return _font().get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(1, int(round(_fs)))).x

static var diario = null      # teste de idioma: tudo o que foi escrito na tela
const GRANDE := 128
## grossura do contorno; na letra grande anda de 4 em 4, porque cada grossura também é uma folha de letras
static func _borda(mn: int, px: float, z: float) -> int: return maxi(mn, int(px)) if z == 1.0 else maxi(4, roundi(px / z / 4.0) * 4)

static func fill_text(t: String, x: float, y: float) -> void:
	var k := _k(fill_style)
	if k.a <= 0.003 or t == "": return
	if diario != null: diario[t] = 1
	var f := _font(); var fs := maxi(1, int(round(_fs))); var w := measure(t)
	# letra grande: um desenho só (GRANDE) esticado. A Godot guarda uma folha de letras por tamanho, e a contagem da largada e o "VAI!" mudam de
	# tamanho a cada quadro: a memória subia à toa (medido em 23/12/2026: 127 MB a mais em 1600x900, 554 MB a mais sem janela). Não voltar a pedir um tamanho por quadro.
	var z := 1.0
	if fs > 64: z = _fs / GRANDE; fs = GRANDE; w = f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x * z
	var dx := x
	if text_align == "center": dx = x - w / 2.0
	elif text_align == "right" or text_align == "end": dx = x - w
	var dy := y
	if text_baseline == "top": dy = y + f.get_ascent(fs) * z
	elif text_baseline == "middle": dy = y + (f.get_ascent(fs) - f.get_descent(fs)) / 2.0 * z
	var p := Vector2(dx, dy)
	var tf := xf != Transform2D.IDENTITY or z != 1.0
	if z != 1.0: ci.draw_set_transform_matrix(xf * Transform2D(0.0, Vector2(z, z), 0.0, p)); p = Vector2.ZERO
	elif tf: ci.draw_set_transform_matrix(xf)
	if shadow_blur > 0.0 and not G.LEVE:
		var sc := col(shadow_color)
		if sc.a > 0.01:
			var sk := Color(sc.r, sc.g, sc.b, sc.a * alpha * 0.45)
			ci.draw_string_outline(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, _borda(2, shadow_blur * 0.8, z), sk)
			sk.a *= 0.5
			ci.draw_string_outline(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, _borda(3, shadow_blur * 1.6, z), sk)
	ci.draw_string(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, k)
	if tf: ci.draw_set_transform_matrix(Transform2D.IDENTITY)
