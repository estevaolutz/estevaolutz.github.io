class_name Cx
## Emulação mínima do canvas 2D do navegador, para portar o código de desenho do original quase
## linha a linha. Tudo desenha em G.ci (o nó Stage), dentro do _draw dele.
##
##   JS                                  GDScript
##   ctx.save()/restore()                Cx.save() / Cx.restore()
##   ctx.translate(x,y) rotate(a) scale  Cx.translate(x,y) Cx.rotate(a) Cx.scale(sx,sy)
##   ctx.globalAlpha=a                   Cx.alpha = a      (multiplica as cores)
##   ctx.beginPath() moveTo lineTo       Cx.begin_path() Cx.move_to(x,y) Cx.line_to(x,y)
##   ctx.closePath() arc() rect()        Cx.close_path() Cx.arc(x,y,r,a0,a1) Cx.rect(x,y,w,h)
##   ctx.stroke() (com strokeStyle/lw)   Cx.stroke(col, largura)
##   ctx.fill()                          Cx.fill(col)
##   ctx.fillRect / strokeRect           Cx.fill_rect(x,y,w,h,col) / Cx.stroke_rect(...)
##   neon(col,w,build,a)                 Neon.neon(col, w, func(): ..., a)   (ver neon.gd)
##   glowText(t,x,y,size,col,align,out)  Neon.glow_text(t, x, y, size, col, align, outline)
## Cores: aceita String ("#29f3ff", "rgba(255,0,0,0.5)", "rgb(..)") ou Color.

static var xf := Transform2D.IDENTITY
static var alpha := 1.0
static var _stack: Array = []
static var _paths: Array = []        # Array de PackedVector2Array (em coordenadas do mundo, já transformadas)
static var _closed: Array = []       # bool por caminho
static var _cur := PackedVector2Array()
static var _cur_closed := false
static var _font: Font = null
static var _ccache := {}

static func reset() -> void:
	xf = Transform2D.IDENTITY
	alpha = 1.0
	_stack.clear()
	begin_path()

static func save() -> void: _stack.append([xf, alpha])
static func restore() -> void:
	if _stack.size():
		var s = _stack.pop_back()
		xf = s[0]; alpha = s[1]
static func translate(x: float, y: float) -> void: xf = xf * Transform2D(0.0, Vector2(x, y))
static func rotate(a: float) -> void: xf = xf * Transform2D(a, Vector2.ZERO)
static func scale(sx: float, sy = null) -> void: xf = xf * Transform2D.IDENTITY.scaled(Vector2(sx, sx if sy == null else float(sy)))
static func set_transform_identity() -> void: xf = Transform2D.IDENTITY

# ---------- cores ----------
static func col(c) -> Color:
	if c is Color: return c
	if _ccache.has(c): return _ccache[c]
	var s: String = str(c).strip_edges()
	var out := Color.WHITE
	if s.begins_with("#"):
		out = Color.html(s)
	elif s.begins_with("rgb"):
		var inner := s.substr(s.find("(") + 1).trim_suffix(")")
		var p := inner.split(",")
		out = Color(float(p[0]) / 255.0, float(p[1]) / 255.0, float(p[2]) / 255.0, float(p[3]) if p.size() > 3 else 1.0)
	elif s == "white": out = Color.WHITE
	elif s == "black": out = Color.BLACK
	else: out = Color.from_string(s, Color.WHITE)
	_ccache[c] = out
	return out

static func with_alpha(c, a: float) -> Color:
	var k := col(c)
	return Color(k.r, k.g, k.b, k.a * a * alpha)

# ---------- caminhos ----------
static func begin_path() -> void:
	_paths.clear(); _closed.clear(); _cur = PackedVector2Array(); _cur_closed = false

static func _flush() -> void:
	if _cur.size() > 0:
		_paths.append(_cur); _closed.append(_cur_closed)
	_cur = PackedVector2Array(); _cur_closed = false

static func move_to(x: float, y: float) -> void:
	_flush(); _cur.append(xf * Vector2(x, y))
static func line_to(x: float, y: float) -> void:
	if _cur.size() == 0: _cur.append(xf * Vector2(x, y))
	else: _cur.append(xf * Vector2(x, y))
static func close_path() -> void:
	if _cur.size() > 1:
		_cur_closed = true
		var first := _cur[0]
		_flush()
		_cur.append(first)   # como no canvas, o próximo lineTo continua do início
static func arc(x: float, y: float, r: float, a0: float, a1: float, ccw := false) -> void:
	var span := a1 - a0
	if ccw: span = -fmod(TAU - fmod(a0 - a1 + TAU * 4.0, TAU), TAU) if absf(span) < TAU else -TAU
	elif span < 0 and absf(span) < TAU: span = fmod(span + TAU * 4.0, TAU)
	var n := clampi(int(absf(span) * max(r, 2.0) / 6.0) + 6, 8, 96)
	for i in n + 1:
		var a := a0 + span * i / n
		var p := xf * Vector2(x + cos(a) * r, y + sin(a) * r)
		_cur.append(p)
static func rect(x: float, y: float, w: float, h: float) -> void:
	move_to(x, y); line_to(x + w, y); line_to(x + w, y + h); line_to(x, y + h); close_path()
static func ellipse(x: float, y: float, rx: float, ry: float, rot := 0.0) -> void:
	_flush()
	var n := 40
	for i in n + 1:
		var a := TAU * i / n
		var v := Vector2(cos(a) * rx, sin(a) * ry).rotated(rot) + Vector2(x, y)
		_cur.append(xf * v)
	_cur_closed = true; _flush()

static func _all() -> Array:
	var out := []
	for i in _paths.size():
		var p: PackedVector2Array = _paths[i]
		if _closed[i] and p.size() > 2 and p[0] != p[p.size() - 1]:
			p = p.duplicate(); p.append(p[0])
		out.append(p)
	if _cur.size() > 0:
		var c := _cur
		if _cur_closed and c.size() > 2: c = c.duplicate(); c.append(c[0])
		out.append(c)
	return out

## largura em unidades do mundo (como ctx.lineWidth); o traço acompanha a escala da transformação
static func stroke(c, width: float, hdr := 1.0) -> void:
	var k := with_alpha(c, 1.0)
	if k.a <= 0.003: return
	if hdr != 1.0: k = Color(k.r * hdr, k.g * hdr, k.b * hdr, k.a)
	var sw := width * xf.get_scale().x
	for p in _all():
		if p.size() >= 2:
			G.ci.draw_polyline(p, k, max(sw, 0.6), true)

static func fill(c, hdr := 1.0) -> void:
	var k := with_alpha(c, 1.0)
	if k.a <= 0.003: return
	if hdr != 1.0: k = Color(k.r * hdr, k.g * hdr, k.b * hdr, k.a)
	for p in _all():
		var q: PackedVector2Array = p
		if q.size() > 2 and q[0].is_equal_approx(q[q.size() - 1]): q = q.slice(0, q.size() - 1)
		if q.size() < 3: continue
		var idx := Geometry2D.triangulate_polygon(q)
		if idx.is_empty(): continue
		var cols := PackedColorArray(); cols.resize(q.size()); cols.fill(k)
		# desenha por triângulos (aceita polígonos côncavos)
		var tri := PackedVector2Array(); var tc := PackedColorArray()
		for i in idx:
			tri.append(q[i]); tc.append(k)
		RenderingServer.canvas_item_add_triangle_array(G.ci.get_canvas_item(), idx, q, cols)

static func fill_rect(x: float, y: float, w: float, h: float, c) -> void:
	begin_path(); rect(x, y, w, h); fill(c); begin_path()
static func stroke_rect(x: float, y: float, w: float, h: float, c, width := 1.0) -> void:
	begin_path(); rect(x, y, w, h); stroke(c, width); begin_path()
static func fill_circle(x: float, y: float, r: float, c, hdr := 1.0) -> void:
	var k := with_alpha(c, 1.0)
	if hdr != 1.0: k = Color(k.r * hdr, k.g * hdr, k.b * hdr, k.a)
	if xf == Transform2D.IDENTITY: G.ci.draw_circle(Vector2(x, y), r, k, true, -1.0, true)
	else: G.ci.draw_circle(xf * Vector2(x, y), r * xf.get_scale().x, k, true, -1.0, true)

# ---------- texto ----------
static func font() -> Font:
	if _font == null:
		if ResourceLoader.exists("res://assets/fonts/audiowide.woff2"):
			_font = load("res://assets/fonts/audiowide.woff2")
		else:
			_font = ThemeDB.fallback_font
	return _font

static func text_width(t: String, size: float) -> float:
	return font().get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(size)).x

## desenha texto com o meio vertical em y (textBaseline='middle'); align: left|center|right
static func text(t: String, x: float, y: float, size: float, c, align := "left", hdr := 1.0, outline := 0.0) -> void:
	var f := font()
	var k := with_alpha(c, 1.0)
	if hdr != 1.0: k = Color(k.r * hdr, k.g * hdr, k.b * hdr, k.a)
	var w := text_width(t, size)
	var dx := x
	if align == "center": dx = x - w / 2.0
	elif align == "right": dx = x - w
	var asc := f.get_ascent(int(size)); var desc := f.get_descent(int(size))
	var base := y + (asc - desc) / 2.0
	var p := xf * Vector2(dx, base)
	var sc := xf.get_scale().x
	if xf != Transform2D.IDENTITY:
		G.ci.draw_set_transform_matrix(xf)
		p = Vector2(dx, base)
	if outline > 0.0:
		G.ci.draw_string_outline(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(size), int(max(1.0, outline)), k)
	else:
		G.ci.draw_string(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(size), k)
	if xf != Transform2D.IDENTITY:
		G.ci.draw_set_transform_matrix(Transform2D.IDENTITY)
