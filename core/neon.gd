class_name Neon
## Desenho neon (traço com halo + núcleo branco) e utilidades visuais.
## O brilho de verdade vem do WorldEnvironment (glow HDR): cores com valor > 1 "acendem".
## Dono: agente de render. Funções do original: neon, neonSh, pathShape, shRad, glowText, glowText0,
## fitSize, shatter, spark, updateFx, crab, SH (formas), SHL (formas de perfil, usadas pelo Lat), C (cores).

const HDR := 1.7          # quanto o traço principal passa de 1 (alimenta o glow)

## neon(col, w, build, a): build é um Callable que monta o caminho com Cx.move_to/line_to/arc...
static func neon(c, w: float, build: Callable, a := 1.0) -> void:
	if a <= 0.0: return
	Cx.begin_path()
	build.call()
	var lw: float = w * float(G.cfg.line)
	var oa := Cx.alpha
	var g: float = float(G.cfg.glow)
	if g > 0.0 and not G.LEVE:
		Cx.alpha = oa * minf(1.0, 0.16 * g) * a
		Cx.stroke(c, lw * 4.5)
	Cx.alpha = oa * a
	Cx.stroke(c, lw * (1.35 if G.LEVE else 1.0), 1.0 + (HDR - 1.0) * g)
	Cx.alpha = oa * 0.6 * a
	Cx.stroke("#ffffff", lw * 0.35, 1.0 + 0.3 * g)
	Cx.alpha = oa
	Cx.begin_path()

## pathShape(sh, x, y, r, rot): sh = Array de polígonos, cada um Array de [x, y] (coordenadas unitárias)
static func path_shape(sh: Array, x: float, y: float, r: float, rot := 0.0) -> void:
	var c := cos(rot); var s := sin(rot)
	for p in sh:
		var i := 0
		for q in p:
			var X: float = x + (q[0] * c - q[1] * s) * r
			var Y: float = y + (q[0] * s + q[1] * c) * r
			if i == 0: Cx.move_to(X, Y)
			else: Cx.line_to(X, Y)
			i += 1
		Cx.close_path()

## neonSh(col, w, sh, x, y, r, rot, a)
static func neon_sh(c, w: float, sh: Array, x: float, y: float, r: float, rot := 0.0, a := 1.0) -> void:
	if a <= 0.0 or not (r > 0.0): return
	neon(c, w, func(): path_shape(sh, x, y, r, rot), minf(a, 1.0))

static var _shrad := {}
static func sh_rad(sh: Array) -> float:
	var k := sh.hash()
	if _shrad.has(k): return _shrad[k]
	var r := 0.0
	for p in sh:
		for q in p: r = maxf(r, Vector2(q[0], q[1]).length())
	_shrad[k] = r
	return r

## glowText(t, x, y, size, col, align, outline)
static func glow_text(t, x: float, y: float, size: float, c, align := "left", outline := false) -> void:
	var s := str(t)
	if s == "": return
	var g: float = float(G.cfg.glow)
	if outline:
		Cx.text(s, x, y, size, c, align, 1.0 + 0.6 * g, 2.0 * float(G.cfg.line))
	else:
		Cx.text(s, x, y, size, c, align, 1.0 + 0.6 * g)

static func fit_size(t: String, size: float, max_w: float) -> float:
	var w := Cx.text_width(t, size)
	return floorf(size * max_w / w) if w > max_w else size

# ===== STUBS gerados: o dono substitui cada um pela versão portada (mantendo nome e ordem dos parâmetros) =====
static func crab(up=null):
	push_warning('stub: Neon.crab')
	return null  # ORIGINAL linha 464

static var SH = null  # ORIGINAL linha 465

static var C = null  # ORIGINAL linha 498

static func shRad(sh=null):
	push_warning('stub: Neon.shRad')
	return null  # ORIGINAL linha 520

static func neonSh(col=null, w=null, sh=null, x=null, y=null, r=null, rot=null, a=null):
	push_warning('stub: Neon.neonSh')
	return null  # ORIGINAL linha 522

static func pathShape(sh=null, x=null, y=null, r=null, rot=null):
	push_warning('stub: Neon.pathShape')
	return null  # ORIGINAL linha 531

static func shatter(sh=null, x=null, y=null, r=null, rot=null, col=null, vx=null, vy=null):
	push_warning('stub: Neon.shatter')
	return null  # ORIGINAL linha 868

static func spark(x=null, y=null, col=null, n=null):
	push_warning('stub: Neon.spark')
	return null  # ORIGINAL linha 876

static func updateFx(dt=null):
	push_warning('stub: Neon.updateFx')
	return null  # ORIGINAL linha 1806

static func glowText(t=null, x=null, y=null, size=null, col=null, align=null, outline=null):
	push_warning('stub: Neon.glowText')
	return null  # ORIGINAL linha 1817

static func glowText0(t=null, x=null, y=null, size=null, col=null, align=null, outline=null):
	push_warning('stub: Neon.glowText0')
	return null  # ORIGINAL linha 1826

static func fitSize(t=null, size=null, maxW=null):
	push_warning('stub: Neon.fitSize')
	return null  # ORIGINAL linha 1832
