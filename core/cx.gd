class_name Cx
## Emulação do canvas 2D do navegador, para portar o código de desenho do original quase linha a linha.
## Tudo desenha em G.ci (o nó Stage), dentro do _draw dele (Stage chama Cx.reset() antes de Core.draw()).
## Coordenadas = coordenadas do mundo do JS (altura 900). A transformação atual (xf) é aplicada nos pontos
## na hora em que o caminho é montado, como no canvas.
##
## Todas as chamadas ctx.* usadas no original e o equivalente aqui:
##   JS                                        GDScript
##   ctx.save() / ctx.restore()                Cx.save() / Cx.restore()   (guardam xf, alpha, clip, shadow, line_cap)
##   ctx.translate(x,y) rotate(a) scale(s)     Cx.translate(x,y) / Cx.rotate(a) / Cx.scale(sx, sy=sx)
##   ctx.setTransform(a,b,c,d,e,f)             Cx.set_transform(a,b,c,d,e,f)   (setTransform(1,0,0,1,0,0) = Cx.set_transform_identity())
##   ctx.globalAlpha = a                       Cx.alpha = a   (multiplica a alfa de tudo que se desenha)
##   ctx.beginPath()                           Cx.begin_path()
##   ctx.moveTo(x,y) / ctx.lineTo(x,y)         Cx.move_to(x,y) / Cx.line_to(x,y)
##   ctx.closePath()                           Cx.close_path()
##   ctx.arc(x,y,r,a0,a1,ccw)                  Cx.arc(x,y,r,a0,a1,ccw=false)       (mesma regra de ângulos do canvas)
##   ctx.ellipse(x,y,rx,ry,rot,a0,a1,ccw)      Cx.ellipse(x,y,rx,ry,rot=0,a0=0,a1=TAU,ccw=false)
##   ctx.rect(x,y,w,h)                         Cx.rect(x,y,w,h)
##   ctx.quadraticCurveTo(cx,cy,x,y)           Cx.quadratic_curve_to(cx,cy,x,y)
##   ctx.bezierCurveTo(c1x,c1y,c2x,c2y,x,y)    Cx.bezier_curve_to(c1x,c1y,c2x,c2y,x,y)
##   ctx.strokeStyle=c; ctx.lineWidth=w;
##     ctx.stroke()                            Cx.stroke(c, w, hdr=1)
##   ctx.fillStyle=c; ctx.fill()               Cx.fill(c, hdr=1)
##   ctx.fillRect(x,y,w,h)                     Cx.fill_rect(x,y,w,h,c)       (tela inteira: Cx.fill_screen(c))
##   ctx.strokeRect(x,y,w,h)                   Cx.stroke_rect(x,y,w,h,c,w=1)
##   ctx.clip()                                Cx.clip()   (recorta pelo 1º caminho fechado atual; desfeito no restore)
##   ctx.shadowColor / ctx.shadowBlur = b      Cx.shadow_blur = b   (vale para fill/fill_rect/fill_circle: faixa gaussiana
##                                             em volta, na cor do próprio preenchimento; shadow_color é ignorada; nada no
##                                             modo leve, como no original). Traços neon: use Neon.neon (já tem a sombra).
##   ctx.lineCap / ctx.lineJoin = 'round'      Cx.line_cap = "round"|"butt" (padrão round, como o jogo deixa após o 1º neon);
##                                             juntas: traços > 3,5 px (e todo neon) têm junta e ponta redondas de verdade;
##                                             traços finos usam draw_polyline (esquina em ponta, imperceptível nessa largura)
##   ctx.font=`${size}px Audiowide`;           tamanho é parâmetro de cada chamada:
##   ctx.fillText(t,x,y) (baseline middle)     Cx.text(t, x, y, size, c, align="left", hdr=1, outline=0)
##   ctx.strokeText(t,x,y)                     Cx.text(t, x, y, size, c, align, hdr, largura_do_contorno)
##   ctx.measureText(t).width                  Cx.text_width(t, size)   (= Cx.measure_text)
##   ctx.drawImage / getImageData              não portados (o cache de imagens do original não existe aqui)
##   neon(col,w,build,a)                       Neon.neon(col, w, func(): ..., a)       (ver neon.gd)
##   glowText(t,x,y,size,col,align,out)        Neon.glow_text(t, x, y, size, col, align, outline)
## Extras: Cx.fill_circle(x,y,r,c,hdr=1), Cx.stroke_polyline(pts, c, w, hdr=1, closed=false) (pts no mundo, sem xf),
##         Cx.fill_screen(c) (tela toda, ignora xf), Cx.col(c) -> Color, Cx.with_alpha(c, a) -> Color,
##         Cx.stroke_profile(c, meia_largura, textura) (traço cujo perfil de alfa vem de uma textura 1D — usado pelo Neon),
##         Cx.rec_begin() / Cx.rec_end() -> ops / Cx.play(ops, transform, alfa) (grava e redesenha geometria: cache do Neon).
## Malhas grossas não se sobrepõem dentro de um traço (alfa uniforme, como o canvas); clip() recorta inclusive halos.
## Cores: aceita String ("#29f3ff", "#fff", "rgba(255,0,0,0.5)", "rgb(..)", "hsl(h,s%,l%)", "white") ou Color.
## hdr: multiplica r,g,b (valores > 1 acendem o glow).

static var xf := Transform2D.IDENTITY
static var alpha := 1.0
static var shadow_blur := 0.0
static var shadow_color = null       # só por compatibilidade
static var line_cap := "round"
static var _clip := PackedVector2Array()   # polígono de recorte (mundo) ou vazio
static var _stack: Array = []
static var _paths: Array = []        # subcaminhos terminados: PackedVector2Array (já transformados)
static var _closed: Array = []       # bool por subcaminho
static var _cur := PackedVector2Array()
static var _start := Vector2.ZERO    # início do subcaminho (para close_path)
static var _has_start := false       # depois de close_path, o próximo line_to parte do início
static var _font: Font = null
static var _ccache := {}

static func reset() -> void:
	xf = Transform2D.IDENTITY
	alpha = 1.0
	shadow_blur = 0.0
	line_cap = "round"
	_clip = PackedVector2Array()
	_stack.clear()
	begin_path()

static func save() -> void: _stack.append([xf, alpha, _clip, shadow_blur, line_cap])
static func restore() -> void:
	if _stack.size():
		var s = _stack.pop_back()
		xf = s[0]; alpha = s[1]; _clip = s[2]; shadow_blur = s[3]; line_cap = s[4]
static func translate(x: float, y: float) -> void: xf = xf * Transform2D(0.0, Vector2(x, y))
static func rotate(a: float) -> void: xf = xf * Transform2D(a, Vector2.ZERO)
static func scale(sx: float, sy = null) -> void: xf = xf * Transform2D.IDENTITY.scaled(Vector2(sx, sx if sy == null else float(sy)))
static func set_transform(a: float, b: float, c: float, d: float, e: float, f: float) -> void:
	xf = Transform2D(Vector2(a, b), Vector2(c, d), Vector2(e, f))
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
		var p := s.substr(s.find("(") + 1).trim_suffix(")").split(",")
		out = Color(float(p[0]) / 255.0, float(p[1]) / 255.0, float(p[2]) / 255.0, float(p[3]) if p.size() > 3 else 1.0)
	elif s.begins_with("hsl"):
		var p := s.substr(s.find("(") + 1).trim_suffix(")").replace("%", "").split(",")
		out = _hsl(float(p[0]), float(p[1]) / 100.0, float(p[2]) / 100.0)
		if p.size() > 3: out.a = float(p[3])
	elif s == "white": out = Color.WHITE
	elif s == "black": out = Color.BLACK
	else: out = Color.from_string(s, Color.WHITE)
	if _ccache.size() > 4000: _ccache.clear()   # cores geradas por quadro (rgba(...)) não acumulam para sempre
	_ccache[c] = out
	return out

static func _hsl(h: float, s: float, l: float) -> Color:
	h = fposmod(h, 360.0) / 360.0
	var q := l * (1.0 + s) if l < 0.5 else l + s - l * s
	var p := 2.0 * l - q
	return Color(_hue(p, q, h + 1.0 / 3.0), _hue(p, q, h), _hue(p, q, h - 1.0 / 3.0))

static func _hue(p: float, q: float, t: float) -> float:
	t = fposmod(t, 1.0)
	if t < 1.0 / 6.0: return p + (q - p) * 6.0 * t
	if t < 0.5: return q
	if t < 2.0 / 3.0: return p + (q - p) * (2.0 / 3.0 - t) * 6.0
	return p

static func with_alpha(c, a: float) -> Color:
	var k := col(c)
	return Color(k.r, k.g, k.b, k.a * a * alpha)

static func _paint(c, hdr: float) -> Color:
	var k := col(c)
	return Color(k.r * hdr, k.g * hdr, k.b * hdr, k.a * alpha)

## sombra difusa (ctx.shadowBlur) em volta de preenchimentos: faixa gaussiana para fora da borda
static var _shtex: ImageTexture = null
static func _shadow_of(p: PackedVector2Array, k: Color) -> void:
	if shadow_blur <= 0.0 or G.LEVE: return
	if _shtex == null:
		var img := Image.create(64, 1, false, Image.FORMAT_RGBA8)
		for i in 64:
			var d := (i + 0.5) / 64.0 * 2.6   # em σ
			img.set_pixel(i, 0, Color(1, 1, 1, 0.5 * exp(-0.5 * d * d)))
		img.set_pixel(63, 0, Color(1, 1, 1, 0))
		_shtex = ImageTexture.create_from_image(img)
	_thick(p, true, shadow_blur * 0.5 * 2.6, k, _shtex)

# ---------- caminhos ----------
static func begin_path() -> void:
	_paths.clear(); _closed.clear(); _cur = PackedVector2Array(); _has_start = false
	if not _circ.is_empty(): _circ.clear()

static func _flush(closed: bool) -> void:
	if _cur.size() > 0:
		_paths.append(_cur); _closed.append(closed)
	_cur = PackedVector2Array()

static func _push(p: Vector2) -> void:
	if _cur.size() == 0:
		if _has_start and not p.is_equal_approx(_start): _cur.append(_start)
		_start = p
	_cur.append(p)

static func move_to(x: float, y: float) -> void:
	_flush(false); _has_start = false
	var p := xf * Vector2(x, y)
	_cur.append(p); _start = p
static func line_to(x: float, y: float) -> void:
	_push(xf * Vector2(x, y))
static func close_path() -> void:
	if _cur.size() > 0:
		var first := _cur[0]
		_flush(true)
		_start = first; _has_start = true   # como no canvas, o próximo lineTo continua do início
static func _last() -> Vector2:
	if _cur.size(): return _cur[_cur.size() - 1]
	return _start

static func quadratic_curve_to(cpx: float, cpy: float, x: float, y: float) -> void:
	var p0 := _last()
	if _cur.size() == 0: _push(p0)
	var c := xf * Vector2(cpx, cpy); var p1 := xf * Vector2(x, y)
	var n := clampi(int((p0.distance_to(c) + c.distance_to(p1)) / 8.0) + 4, 6, 40)
	for i in range(1, n + 1):
		var t := float(i) / n; var u := 1.0 - t
		_cur.append(p0 * u * u + c * 2.0 * u * t + p1 * t * t)

static func bezier_curve_to(c1x: float, c1y: float, c2x: float, c2y: float, x: float, y: float) -> void:
	var p0 := _last()
	if _cur.size() == 0: _push(p0)
	var c1 := xf * Vector2(c1x, c1y); var c2 := xf * Vector2(c2x, c2y); var p1 := xf * Vector2(x, y)
	var n := clampi(int((p0.distance_to(c1) + c1.distance_to(c2) + c2.distance_to(p1)) / 8.0) + 4, 6, 48)
	for i in range(1, n + 1):
		_cur.append(p0.bezier_interpolate(c1, c2, p1, float(i) / n))

## varredura do canvas: sem ccw vai de a0 para a1 no sentido horário da tela (ângulo crescente);
## volta completa se |a1-a0| >= 2π
static func _span(a0: float, a1: float, ccw: bool) -> float:
	if not ccw:
		var d := a1 - a0
		if d >= TAU: return TAU
		return fposmod(d, TAU)
	var e := a0 - a1
	if e >= TAU: return -TAU
	return -fposmod(e, TAU)

static func _seg_count(span: float, r: float) -> int:
	var px := r * xf.get_scale().x
	return clampi(int(absf(span) * sqrt(maxf(px, 1.0)) * 1.6) + 4, 6, 128)

## círculos completos: além dos pontos, o subcaminho fica marcado como círculo (centro e raio no mundo)
## para o traço neon desenhá-lo como anel calculado no shader (bem mais barato que a malha com juntas)
static var _circ := {}    # índice do subcaminho -> [centro, raio, nº de pontos]
static func arc(x: float, y: float, r: float, a0: float, a1: float, ccw := false) -> void:
	var span := _span(a0, a1, ccw)
	var n := _seg_count(span, r)
	var full := absf(span) >= TAU - 1e-5 and _cur.size() <= 1
	var p0 := xf * Vector2(x + cos(a0) * r, y + sin(a0) * r)
	if full and _cur.size() == 1 and _cur[0].distance_squared_to(p0) > 0.01: full = false
	for i in n + 1:
		var a := a0 + span * i / n
		_push(xf * Vector2(x + cos(a) * r, y + sin(a) * r))
	if full:
		var sx := xf.x.length(); var sy := xf.y.length()
		if absf(sx - sy) < 1e-3 * sx and absf(xf.x.dot(xf.y)) < 1e-3 * sx * sy:
			_circ[_paths.size()] = [xf * Vector2(x, y), r * sx, _cur.size()]

static func ellipse(x: float, y: float, rx: float, ry: float, rot := 0.0, a0 := 0.0, a1 := TAU, ccw := false) -> void:
	var span := _span(a0, a1, ccw)
	var n := _seg_count(span, maxf(rx, ry))
	var c := cos(rot); var s := sin(rot)
	for i in n + 1:
		var a := a0 + span * i / n
		var ex := cos(a) * rx; var ey := sin(a) * ry
		_push(xf * Vector2(x + ex * c - ey * s, y + ex * s + ey * c))

static func rect(x: float, y: float, w: float, h: float) -> void:
	move_to(x, y); line_to(x + w, y); line_to(x + w, y + h); line_to(x, y + h); close_path()

## corta o caminho atual como recorte (usa o 1º subcaminho com 3+ pontos)
static func clip() -> void:
	var src := _paths.duplicate()
	if _cur.size() > 2: src.append(_cur)
	for p in src:
		if p.size() > 2:
			var poly: PackedVector2Array = p
			if _clip.size() > 2:
				var r := Geometry2D.intersect_polygons(poly, _clip)
				poly = r[0] if r.size() else PackedVector2Array()
			_clip = poly
			return

# ---------- traço ----------
## largura em unidades do mundo (como ctx.lineWidth); o traço acompanha a escala da transformação
static func stroke(c, width: float, hdr := 1.0) -> void:
	var k := _paint(c, hdr)
	if k.a <= 0.003: return
	var sw := maxf(width * xf.get_scale().x, 0.6)
	for i in _paths.size():
		_stroke_one(_paths[i], _closed[i], k, sw, null)
	if _cur.size() > 0: _stroke_one(_cur, false, k, sw, null)

## traço "com perfil": malha de meia-largura hw (mundo) em que a textura tex (1D, u = distância do
## centro / hw, 0..1) dá a alfa através do traço; usado pelo Neon para halo + sombra + traço numa passada só.
static func stroke_profile(c, hw: float, tex: Texture2D) -> void:
	var k := _paint(c, 1.0)
	if k.a <= 0.003: return
	for i in _paths.size():
		_stroke_one(_paths[i], _closed[i], k, hw * 2.0, tex)
	if _cur.size() > 0: _stroke_one(_cur, false, k, hw * 2.0, tex)

## traço neon calculado no shader do Stage (shaders/neon_stage.gdshader): malha de meia-largura ht
## (mundo); cf = meia-largura do traço sólido / ht; s2 = σ do halo largo / ht (0 = sem halo).
## Os parâmetros vão codificados na UV de cada vértice (ver o shader). Todas as malhas usam a mesma
## textura branca 1×1, então o Godot pode agrupá-las.
static var _UZ := Vector2.ZERO
static var _UR := Vector2.RIGHT
static var _white: ImageTexture = null
static func white_tex() -> ImageTexture:
	if _white == null:
		var img := Image.create(1, 1, false, Image.FORMAT_RGBA8); img.fill(Color.WHITE)
		_white = ImageTexture.create_from_image(img)
	return _white
static func stroke_neon(c, ht: float, cf: float, s2: float) -> void:
	var k := _paint(c, 1.0)
	if k.a <= 0.003: return
	var m := float(clampi(int(round(s2 * 1000.0)), 0, 999))
	_UZ = Vector2(2.0 * m, 2.0 + clampf(cf, 0.001, 0.999)); _UR = _UZ + Vector2.RIGHT
	var t := white_tex()
	var cc := not _circ.is_empty() and _clip.size() <= 2
	for i in _paths.size():
		if cc and _ring_ok(i, _paths[i]): _ring(i, k, ht, cf, s2)
		else: _stroke_one(_paths[i], _closed[i], k, ht * 2.0, t)
	if _cur.size() > 0:
		if cc and _ring_ok(_paths.size(), _cur): _ring(_paths.size(), k, ht, cf, s2)
		else: _stroke_one(_cur, false, k, ht * 2.0, t)
	_UZ = Vector2.ZERO; _UR = Vector2.RIGHT

static func _ring_ok(i: int, p: PackedVector2Array) -> bool:
	var c = _circ.get(i)
	return c != null and c[2] == p.size()

## anel neon: malha fixa (quadrado ou coroa de N lados) em coordenadas locais, guardada em cache por
## parâmetros quantizados; a distância ao círculo é calculada por pixel no shader (modo círculo).
static var _rings := {}
static func _ring(i: int, k: Color, ht: float, cf: float, s2: float) -> void:
	var c: Array = _circ[i]
	var ctr: Vector2 = c[0]
	var R: float = c[1]
	var Ro := R + ht
	if Ro <= 0.01: return
	var rho := clampf(R / Ro, 0.0, 0.999)
	var A := clampi(int(round(s2 * 1000.0)), 0, 999)
	var cq := clampi(int(round(cf * 99.0)), 1, 99)
	var rq := clampi(int(round(rho * 999.0)), 0, 999)
	var N := 0 if Ro < 40.0 else clampi(int(Ro * 0.2), 16, 64)
	if N > 0: N = (N / 8) * 8
	var key := Vector4i(A, cq, rq, N)
	var m = _rings.get(key)
	if m == null:
		m = _ring_mesh(A, cq * 1000 + rq, float(rq) / 999.0, float(cq) / 99.0, N)
		if _rings.size() > 3000: _rings.clear()
		_rings[key] = m
	var verts: PackedVector2Array = m[0]
	if _rec != null:
		var tv := PackedVector2Array(); tv.resize(verts.size())
		for j in verts.size(): tv[j] = ctr + verts[j] * Ro
		_rec.append(["tri", tv, m[1].duplicate(), k, white_tex()]); return
	var cols := PackedColorArray(); cols.resize(verts.size()); cols.fill(k)
	G.ci.draw_set_transform_matrix(Transform2D(0.0, Vector2(Ro, Ro), 0.0, ctr))
	RenderingServer.canvas_item_add_triangle_array(G.ci.get_canvas_item(), m[2], verts, cols, m[1],
		PackedInt32Array(), PackedFloat32Array(), white_tex().get_rid())
	G.ci.draw_set_transform_matrix(Transform2D.IDENTITY)

static func _ring_mesh(A: int, B: int, rho: float, cf: float, N: int) -> Array:
	var v := PackedVector2Array()
	if N == 0:
		v = PackedVector2Array([Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, -1), Vector2(1, 1), Vector2(-1, 1)])
	else:
		# coroa: só a faixa onde o traço/halo existe (raio interno ri, externo 1, polígono que cobre o círculo)
		var ri := maxf(0.0, rho - (1.0 - rho)) * cos(PI / N)
		var ro := 1.0 / cos(PI / N)
		for j in N:
			var a0 := TAU * j / N; var a1 := TAU * (j + 1) / N
			var d0 := Vector2(cos(a0), sin(a0)); var d1 := Vector2(cos(a1), sin(a1))
			v.append(d0 * ri); v.append(d0 * ro); v.append(d1 * ro)
			v.append(d0 * ri); v.append(d1 * ro); v.append(d1 * ri)
	var uv := PackedVector2Array(); uv.resize(v.size())
	for j in v.size():
		uv[j] = Vector2(4.0 * A + v[j].x + 1.5, 16.0 + 4.0 * B + v[j].y + 1.5)
	var idx := PackedInt32Array(); idx.resize(v.size())
	for j in idx.size(): idx[j] = j
	return [v, uv, idx]

static func _stroke_one(p: PackedVector2Array, closed: bool, k: Color, sw: float, tex) -> void:
	var n := p.size()
	if n == 0: return
	if n == 1 or (n == 2 and p[0].is_equal_approx(p[1])):
		if line_cap == "round" and not closed:
			if tex != null: _thick(PackedVector2Array([p[0]]), false, sw * 0.5, k, tex)
			else: _dot(p[0], sw * 0.5, k)
		return
	if _clip.size() > 2 and tex == null and sw <= THICK:
		# linha fina: recorta a própria linha (a malha grossa é recortada triângulo a triângulo em _emit_tris)
		if closed and not p[0].is_equal_approx(p[n - 1]):
			p = p.duplicate(); p.append(p[0])
		for q in Geometry2D.intersect_polyline_with_polygon(p, _clip):
			if q.size() >= 2: _stroke_raw(q, false, k, sw, tex)
		return
	_stroke_raw(p, closed, k, sw, tex)

## finos: draw_polyline com antialias; grossos (> THICK px) ou com perfil: malha própria com juntas e
## pontas redondas sem sobreposição (alfa uniforme, como lineJoin/lineCap 'round' do canvas)
const THICK := 3.5
static func _stroke_raw(p: PackedVector2Array, closed: bool, k: Color, sw: float, tex) -> void:
	if tex != null or sw > THICK:
		_thick(p, closed, sw * 0.5, k, tex)
		return
	if closed and not p[0].is_equal_approx(p[p.size() - 1]):
		p = p.duplicate(); p.append(p[0])
	_emit_line(p, k, sw)
	if not closed and line_cap == "round" and sw >= 2.0:
		_cap(p[0], p[1], sw * 0.5, k)
		_cap(p[p.size() - 1], p[p.size() - 2], sw * 0.5, k)

static func _arc_steps(ang: float, h: float) -> int:
	return clampi(int(absf(ang) * sqrt(maxf(h, 1.0)) * 0.9) + 1, 1, 18)

## malha de traço grosso. Cada segmento vira 2 quads (lado esquerdo e direito, com o eixo no meio, u=0
## no eixo e u=1 na borda); juntas: do lado de dentro os quads se encontram no ponto de esquadro, do
## lado de fora um leque redondo em volta do vértice; pontas: meio disco.
static var _tv := PackedVector2Array()
static var _tu := PackedVector2Array()
static func _thick(src: PackedVector2Array, closed: bool, h: float, k: Color, tex) -> void:
	var p := PackedVector2Array()
	for v in src:
		if p.is_empty() or p[p.size() - 1].distance_squared_to(v) > 1e-6: p.append(v)
	if closed and p.size() > 2 and p[0].distance_squared_to(p[p.size() - 1]) <= 1e-6: p.resize(p.size() - 1)
	var m := p.size()
	if m == 0: return
	var t := _tv; t.clear()
	var u := _tu; u.clear()
	if m == 1:   # ponto com ponta redonda = disco
		if line_cap != "round": return
		var st := _arc_steps(TAU, h) + 6
		for i in st:
			var a0 := TAU * i / st; var a1 := TAU * (i + 1) / st
			t.append(p[0]); t.append(p[0] + Vector2(cos(a0), sin(a0)) * h); t.append(p[0] + Vector2(cos(a1), sin(a1)) * h)
			u.append(_UZ); u.append(_UR); u.append(_UR)
		_emit_tris(t, u, k, tex)
		return
	if m == 2:
		_capsule(p[0], p[1], h, k, tex, t, u)
		return
	var ns := m if closed else m - 1
	var dirs := PackedVector2Array(); dirs.resize(ns)
	var lens := PackedFloat32Array(); lens.resize(ns)
	for i in ns:
		var d := p[(i + 1) % m] - p[i]
		lens[i] = d.length(); dirs[i] = d / lens[i]
	# lados esquerdo (+n) e direito (-n) na chegada (in) e na saída (out) de cada vértice
	var lin := PackedVector2Array(); lin.resize(m)
	var rin := PackedVector2Array(); rin.resize(m)
	var lout := PackedVector2Array(); lout.resize(m)
	var rout := PackedVector2Array(); rout.resize(m)
	var lu := PackedFloat32Array(); lu.resize(m); lu.fill(1.0)   # u dos pontos esquerdo/direito
	var ru := PackedFloat32Array(); ru.resize(m); ru.fill(1.0)
	for j in m:
		var v := p[j]
		var has_in := closed or j > 0
		var has_out := closed or j < m - 1
		if not has_in or not has_out:
			var d: Vector2 = dirs[j] if has_out else dirs[j - 1]
			var nn := Vector2(-d.y, d.x) * h
			lin[j] = v + nn; lout[j] = v + nn; rin[j] = v - nn; rout[j] = v - nn
			if line_cap == "round":   # meio disco para fora
				var a0 := nn.angle()
				var sg := 1.0 if has_out else -1.0   # nn girado +90° aponta para -d (ponta de início)
				var st := _arc_steps(PI, h) + 1
				var prev := v + nn
				for i in range(1, st + 1):
					var ang := a0 + sg * PI * i / st
					var cur := v + Vector2(cos(ang), sin(ang)) * h
					t.append(v); t.append(prev); t.append(cur)
					u.append(_UZ); u.append(_UR); u.append(_UR)
					prev = cur
			continue
		var di := dirs[(j - 1 + ns) % ns]; var dn := dirs[j % ns]
		var ni := Vector2(-di.y, di.x); var no := Vector2(-dn.y, dn.x)
		var cr := di.cross(dn)
		if absf(cr) < 1e-4 and di.dot(dn) > 0.0:
			lin[j] = v + ni * h; lout[j] = lin[j]; rin[j] = v - ni * h; rout[j] = rin[j]
			continue
		var s := 1.0 if cr >= 0.0 else -1.0          # lado de dentro da curva: +n (s=1) ou -n
		var bis := ni + no
		# lado de dentro:
		#  - esquadro cabe nos segmentos → os quads se encontram no ponto de esquadro (sem sobreposição);
		#  - curva suave (arco, giro pequeno por vértice) → ponto na bissetriz limitado ao centro de curvatura
		#    (raio ≈ L / (2·sen(θ/2))), com u = distância real / h: sem dobras nem listras;
		#  - canto fechado em forma pequena → cada quad vai até a sua normal e eles se sobrepõem um pouco
		#    (fica um tico mais claro por dentro, como a união do canvas).
		var mode := 2
		var inner := v
		var iu := 1.0
		if bis.length_squared() > 1e-8:
			bis = bis.normalized()
			var cb := maxf(bis.dot(ni), 0.02)
			var ml := h / cb
			var lmin := minf(lens[(j - 1 + ns) % ns], lens[j % ns])
			if ml * sqrt(maxf(0.0, 1.0 - cb * cb)) <= 0.5 * lmin:
				mode = 0; inner = v + bis * s * ml
			else:
				var half_turn := acos(clampf(di.dot(dn), -1.0, 1.0)) * 0.5
				if half_turn < 0.22:
					var rc := lmin / (2.0 * maxf(sin(half_turn), 1e-3))
					var il := minf(ml, rc)
					mode = 1; inner = v + bis * s * il; iu = il * cb / h
		var oi := v - ni * s * h; var oo := v - no * s * h
		# leque redondo do lado de fora, em volta do vértice
		var a0 := (oi - v).angle()
		var da := (oi - v).angle_to(oo - v)
		var st := _arc_steps(da, h)
		var prev := oi
		for i in range(1, st + 1):
			var cur := oo if i == st else v + Vector2(cos(a0 + da * i / st), sin(a0 + da * i / st)) * h
			t.append(v); t.append(prev); t.append(cur)
			u.append(_UZ); u.append(_UR); u.append(_UR)
			prev = cur
		var ii := inner if mode < 2 else v + ni * s * h
		var io := inner if mode < 2 else v + no * s * h
		if s > 0.0:
			lin[j] = ii; lout[j] = io; rin[j] = oi; rout[j] = oo; lu[j] = iu
		else:
			rin[j] = ii; rout[j] = io; lin[j] = oi; lout[j] = oo; ru[j] = iu
	for i in ns:
		var a := i; var b := (i + 1) % m
		var ca := p[a]; var cb := p[b]
		# metade esquerda
		t.append(ca); t.append(lout[a]); t.append(lin[b])
		t.append(ca); t.append(lin[b]); t.append(cb)
		# metade direita
		t.append(ca); t.append(rin[b]); t.append(rout[a])
		t.append(ca); t.append(cb); t.append(rin[b])
		var la := Vector2(lu[a] + _UZ.x, _UZ.y); var lb := Vector2(lu[b] + _UZ.x, _UZ.y); var ra := Vector2(ru[a] + _UZ.x, _UZ.y); var rb := Vector2(ru[b] + _UZ.x, _UZ.y)
		u.append(_UZ); u.append(la); u.append(lb)
		u.append(_UZ); u.append(lb); u.append(_UZ)
		u.append(_UZ); u.append(rb); u.append(ra)
		u.append(_UZ); u.append(_UZ); u.append(rb)
	_emit_tris(t, u, k, tex)

## caminho de um segmento só (tiros, faíscas): retângulo + duas pontas redondas, direto
static func _capsule(a: Vector2, b: Vector2, h: float, k: Color, tex, t: PackedVector2Array, u: PackedVector2Array) -> void:
	var d := (b - a).normalized()
	var nn := Vector2(-d.y, d.x) * h
	var Z := _UZ; var R := _UR
	t.append(a); t.append(a + nn); t.append(b + nn); t.append(a); t.append(b + nn); t.append(b)
	t.append(a); t.append(b); t.append(b - nn); t.append(a); t.append(b - nn); t.append(a - nn)
	u.append(Z); u.append(R); u.append(R); u.append(Z); u.append(R); u.append(Z)
	u.append(Z); u.append(Z); u.append(R); u.append(Z); u.append(R); u.append(R)
	if line_cap == "round":
		var st := _arc_steps(PI, h) + 1
		var a0 := nn.angle()
		for e in 2:
			var c := a if e == 0 else b
			var sg := 1.0 if e == 0 else -1.0
			var prev := c + nn
			for i in range(1, st + 1):
				var ang := a0 + sg * PI * i / st
				var cur := c + Vector2(cos(ang), sin(ang)) * h
				t.append(c); t.append(prev); t.append(cur)
				u.append(Z); u.append(R); u.append(R)
				prev = cur
	_emit_tris(t, u, k, tex)

## ponta redonda de traço fino: meio disco além da ponta (não se sobrepõe ao traço)
static func _cap(e: Vector2, prev: Vector2, r: float, k: Color) -> void:
	var d := e - prev
	if d.length_squared() < 1e-8: return
	var base := d.angle()
	var m := clampi(int(r * 0.6) + 4, 4, 14)
	var t := PackedVector2Array()
	for i in m:
		var a0 := base - PI / 2.0 + PI * i / m; var a1 := base - PI / 2.0 + PI * (i + 1) / m
		t.append(e); t.append(e + Vector2(cos(a0), sin(a0)) * r); t.append(e + Vector2(cos(a1), sin(a1)) * r)
	_emit_tris(t, PackedVector2Array(), k, null)

static func _dot(p: Vector2, r: float, k: Color) -> void:
	if _clip.size() > 2 and not Geometry2D.is_point_in_polygon(p, _clip): return
	if _rec != null:
		_rec.append(["dot", p, maxf(r, 0.5), k]); return
	G.ci.draw_circle(p, maxf(r, 0.5), k, true, -1.0, true)

## traço de uma lista de pontos já no mundo (sem xf, sem caminho)
static func stroke_polyline(pts: PackedVector2Array, c, w: float, hdr := 1.0, closed := false) -> void:
	var k := _paint(c, hdr)
	if k.a <= 0.003: return
	_stroke_one(pts, closed, k, maxf(w, 0.6), null)

# ---------- saída (desenho direto ou gravação para cache) ----------
## Gravação: entre rec_begin() e rec_end() nada é desenhado; as primitivas viram uma lista de
## operações (coordenadas do mundo do momento) que play() redesenha depois com outra transformação
## e outra alfa — é o "sprite" do original em versão GPU (Neon.neon_sh usa para as formas).
static var _rec = null
static func rec_begin() -> void: _rec = []
## fecha a gravação e junta as operações: triângulos da mesma cor/textura numa malha só e linhas finas
## (núcleo branco) num draw_multiline só — 2 ou 3 chamadas de desenho por forma.
static func rec_end() -> Array:
	var src: Array = _rec if _rec != null else []
	_rec = null
	var out := []
	var tris := {}    # [cor, textura] -> op
	var lines := {}   # [cor, largura] -> op
	for op in src:
		match op[0]:
			"tri":
				var key := [op[3], op[4]]
				var o = tris.get(key)
				if o == null:
					o = ["tri", PackedVector2Array(), PackedVector2Array(), op[3], op[4], {}, PackedInt32Array()]
					tris[key] = o; out.append(o)
				o[1].append_array(op[1]); o[2].append_array(op[2])
			"line":
				if op[3] <= 1.5:
					var key := [op[2], op[3]]
					var o = lines.get(key)
					if o == null:
						o = ["multi", PackedVector2Array(), op[2], op[3]]
						lines[key] = o; out.append(o)
					var pts: PackedVector2Array = op[1]
					for i in pts.size() - 1:
						o[1].append(pts[i]); o[1].append(pts[i + 1])
				else:
					out.append(op)
			_:
				out.append(op)
	for o in out:
		if o[0] == "tri":
			var idx := PackedInt32Array(); idx.resize(o[1].size())
			for i in idx.size(): idx[i] = i
			o[6] = idx
	return out

static func _emit_line(p: PackedVector2Array, k: Color, w: float) -> void:
	if _rec != null:
		_rec.append(["line", p.duplicate(), k, w]); return
	G.ci.draw_polyline(p, k, w, true)

static func _emit_tris(t: PackedVector2Array, u: PackedVector2Array, k: Color, tex) -> void:
	if t.is_empty(): return
	if _clip.size() > 2:
		var cl := _clip_tris(t, u if tex != null else PackedVector2Array())
		t = cl[0]; u = cl[1]
		if t.is_empty(): return
	if _rec != null:
		_rec.append(["tri", t.duplicate(), u.duplicate() if tex != null else PackedVector2Array(), k, tex]); return
	_add_tris(t, u if tex != null else PackedVector2Array(), _cols(t.size(), k), tex)

## recorta uma lista de triângulos pelo polígono de recorte (u interpolado por baricêntricas)
static func _clip_tris(t: PackedVector2Array, u: PackedVector2Array) -> Array:
	var ot := PackedVector2Array(); var ou := PackedVector2Array()
	var hasu := u.size() == t.size()
	var i := 0
	while i + 2 < t.size():
		var a := t[i]; var b := t[i + 1]; var c := t[i + 2]
		var tri := PackedVector2Array([a, b, c])
		var area := (b - a).cross(c - a)
		if absf(area) > 1e-9:
			for poly in Geometry2D.intersect_polygons(tri, _clip):
				for j in range(1, poly.size() - 1):
					for q: Vector2 in [poly[0], poly[j], poly[j + 1]]:
						ot.append(q)
						if hasu:
							var wa := (b - q).cross(c - q) / area
							var wb := (c - q).cross(a - q) / area
							ou.append(u[i] * wa + u[i + 1] * wb + u[i + 2] * (1.0 - wa - wb))
		i += 3
	return [ot, ou]

static var _idxs := {}   # tamanho -> índices 0..n-1 (reaproveitados)
static func _add_tris(t: PackedVector2Array, u: PackedVector2Array, cols: PackedColorArray, tex, idx = null) -> void:
	if idx == null:
		var n := t.size()
		idx = _idxs.get(n)
		if idx == null:
			var ar := PackedInt32Array(); ar.resize(n)
			for i in n: ar[i] = i
			if _idxs.size() > 256: _idxs.clear()
			_idxs[n] = ar; idx = ar
	RenderingServer.canvas_item_add_triangle_array(G.ci.get_canvas_item(), idx, t, cols, u,
		PackedInt32Array(), PackedFloat32Array(), tex.get_rid() if tex != null else RID())

static func _cols(n: int, k: Color) -> PackedColorArray:
	var cols := PackedColorArray(); cols.resize(n); cols.fill(k)
	return cols

## redesenha operações gravadas com a transformação tf (mundo) e alfa extra a
static func play(ops: Array, tf: Transform2D, a: float) -> void:
	if a <= 0.003: return
	G.ci.draw_set_transform_matrix(tf)
	var aq := int(round(a * 32.0))
	for op in ops:
		match op[0]:
			"tri":
				var cache: Dictionary = op[5]
				var cols = cache.get(aq)
				if cols == null:
					var k: Color = op[3]
					cols = _cols(op[1].size(), Color(k.r, k.g, k.b, k.a * aq / 32.0))
					if cache.size() > 40: cache.clear()
					cache[aq] = cols
				_add_tris(op[1], op[2], cols, op[4], op[6])
			"multi":
				var k: Color = op[2]
				G.ci.draw_multiline(op[1], Color(k.r, k.g, k.b, k.a * a), op[3], true)
			"line":
				var k: Color = op[2]
				G.ci.draw_polyline(op[1], Color(k.r, k.g, k.b, k.a * a), op[3], true)
			"dot":
				var k: Color = op[3]
				G.ci.draw_circle(op[1], op[2], Color(k.r, k.g, k.b, k.a * a), true, -1.0, true)
	G.ci.draw_set_transform_matrix(Transform2D.IDENTITY)

# ---------- preenchimento ----------
static func fill(c, hdr := 1.0) -> void:
	var k := _paint(c, hdr)
	if k.a <= 0.003: return
	for p in _paths: _fill_one(p, k)
	if _cur.size() > 2: _fill_one(_cur, k)

static func _fill_one(p: PackedVector2Array, k: Color) -> void:
	var q := p
	if q.size() > 2 and q[0].is_equal_approx(q[q.size() - 1]): q = q.slice(0, q.size() - 1)
	if q.size() < 3: return
	if _clip.size() > 2:
		for r in Geometry2D.intersect_polygons(q, _clip):
			_shadow_of(r, k); _tri(r, k)
		return
	_shadow_of(q, k)
	_tri(q, k)

static func _tri(q: PackedVector2Array, k: Color) -> void:
	if q.size() < 3: return
	var idx := Geometry2D.triangulate_polygon(q)
	if idx.is_empty(): return   # polígono que se cruza: o canvas usaria nonzero; aqui fica sem preencher
	var t := PackedVector2Array(); t.resize(idx.size())
	for i in idx.size(): t[i] = q[idx[i]]
	_emit_tris(t, PackedVector2Array(), k, null)

static func fill_rect(x: float, y: float, w: float, h: float, c) -> void:
	var k := _paint(c, 1.0)
	if k.a <= 0.003: return
	if _clip.size() == 0 and shadow_blur <= 0.0 and _rec == null and is_equal_approx(xf.x.y, 0.0) and is_equal_approx(xf.y.x, 0.0):
		var a := xf * Vector2(x, y); var b := xf * Vector2(x + w, y + h)
		G.ci.draw_rect(Rect2(a, b - a).abs(), k, true)
		return
	var sp := _paths.duplicate(); var sc := _closed.duplicate(); var cu := _cur
	begin_path(); rect(x, y, w, h); fill(k)
	_paths = sp; _closed = sc; _cur = cu

## ctx.setTransform(1,0,0,1,0,0); ctx.fillRect(0,0,cv.width,cv.height)
static func fill_screen(c) -> void:
	var k := _paint(c, 1.0)
	if k.a <= 0.003: return
	G.ci.draw_rect(Rect2(-50.0, -50.0, G.W + 100.0, G.H + 100.0), k, true)

static func stroke_rect(x: float, y: float, w: float, h: float, c, width := 1.0) -> void:
	var sp := _paths.duplicate(); var sc := _closed.duplicate(); var cu := _cur
	begin_path(); rect(x, y, w, h); stroke(c, width)
	_paths = sp; _closed = sc; _cur = cu

static func fill_circle(x: float, y: float, r: float, c, hdr := 1.0) -> void:
	var k := _paint(c, hdr)
	if k.a <= 0.003: return
	var p := xf * Vector2(x, y)
	if shadow_blur > 0.0 and not G.LEVE:
		var sp := _paths.duplicate(); var sc := _closed.duplicate(); var cu := _cur
		begin_path(); arc(x, y, r, 0, TAU); close_path(); _shadow_of(_paths[0], k)
		_paths = sp; _closed = sc; _cur = cu
	if _rec != null: _rec.append(["dot", p, r * xf.get_scale().x, k]); return
	G.ci.draw_circle(p, r * xf.get_scale().x, k, true, -1.0, true)

# ---------- texto ----------
static func font() -> Font:
	if _font == null:
		if ResourceLoader.exists("res://assets/fonts/audiowide.woff2"):
			_font = load("res://assets/fonts/audiowide.woff2")
		if _font == null:
			_font = ThemeDB.fallback_font
	return _font

static func text_width(t: String, size: float) -> float:
	return font().get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, maxi(1, int(round(size)))).x
static func measure_text(t: String, size: float) -> float: return text_width(t, size)

## texto com o meio vertical em y (textBaseline='middle'); align: left|center|right|start|end.
## outline > 0 = strokeText com essa largura (só o contorno, como no canvas).
static func text(t: String, x: float, y: float, size: float, c, align := "left", hdr := 1.0, outline := 0.0) -> void:
	var k := _paint(c, hdr)
	if k.a <= 0.003 or t == "": return
	var f := font()
	var fs := maxi(1, int(round(size)))
	var w := text_width(t, size)
	var dx := x
	if align == "center": dx = x - w / 2.0
	elif align == "right" or align == "end": dx = x - w
	var asc := f.get_ascent(fs); var desc := f.get_descent(fs)
	var p := Vector2(dx, y + (asc - desc) / 2.0 - size * 0.06)   # 'middle' do canvas (meio do quadrado em)
	var tf := xf != Transform2D.IDENTITY
	if tf: G.ci.draw_set_transform_matrix(xf)
	if outline > 0.0:
		G.ci.draw_string_outline(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, maxi(1, int(round(outline))), k)
	else:
		G.ci.draw_string(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, k)
	if tf: G.ci.draw_set_transform_matrix(Transform2D.IDENTITY)
