class_name Ui
## Menus, pausa, ajustes, recordes, continuar e tela Controle — port das <section> do HTML original
## (#menu, #ctl, #pause, #over, #cont, #rank, #pb, #tb) e das funções da linha 1950 em diante.
## Tudo é feito com nós Control dentro do CanvasLayer "UI" (Ui.build(layer), chamado pelo Core).
## Visual igual ao CSS: preto, Audiowide, contornos neon (ciano #29f3ff, amarelo #ffe14a, magenta #ff3df2).
## Dono: agente UI.

const CY := Color("#29f3ff")
const YE := Color("#ffe14a")
const MG := Color("#ff3df2")
const LI := Color("#6cff5a")
const TX := Color("#dffcff")
const SUBC := Color("#9ffcff")

static var layer: CanvasLayer
static var root: Control
static var helper: Control
static var font: Font
static var N := {}                 # nós por id, como o $() do original
static var sections := {}          # id -> ScrollContainer da tela
static var panels := {}            # id -> PanelContainer (a <section>)
static var touch := false          # body.touch (já houve toque: mostra o botão Bomba)
static var lastPoll := -10
static var _learnBtn: Button = null
static var _vivoB := []            # [PanelContainer, Label] por botão
static var _vivoA := []            # [Panel, ColorRect] por eixo
static var _dots := {}             # ação -> Panel (bolinha verde)
static var _bindLbl := {}          # ação -> Label
static var _widgets := []          # [Control, tipo] para refazer tamanhos no relayout
static var sub := ""               # sub-tela do menu aberta ("ajustes", "ajuda") — G.state continua "menu"
static var h1_size := 100.0        # tamanho do logo (o Trans desenha o PATRULHA NEON nesse tamanho)
static var dimmer: ColorRect       # fundo escurecido/desfocado de pausa, continuar, fim e sub-telas
static var _dimMat: ShaderMaterial
static var _dimTw: Tween
static var _ctlAdv := false         # 20/12/2026: Controle simples no celular; "Configurar joystick" abre o resto
static var _subFrom := ""          # botão que abriu a sub-tela (volta o foco para ele)
const SUBS := ["ajustes", "ajuda"]
const _DIM_SHADER := """
shader_type canvas_item;
uniform sampler2D scr : hint_screen_texture, filter_linear_mipmap;
uniform float amt = 1.0;
uniform float dim = 0.5;
void fragment() {
	vec2 px = SCREEN_PIXEL_SIZE * 6.0;
	vec3 c = textureLod(scr, SCREEN_UV, 2.5 * amt).rgb * 0.36;
	c += textureLod(scr, SCREEN_UV + vec2(px.x, px.y), 3.0 * amt).rgb * 0.16;
	c += textureLod(scr, SCREEN_UV + vec2(-px.x, px.y), 3.0 * amt).rgb * 0.16;
	c += textureLod(scr, SCREEN_UV + vec2(px.x, -px.y), 3.0 * amt).rgb * 0.16;
	c += textureLod(scr, SCREEN_UV + vec2(-px.x, -px.y), 3.0 * amt).rgb * 0.16;
	float v = distance(SCREEN_UV, vec2(0.5)) * 1.1;
	c *= (1.0 - dim * amt) * (1.0 - 0.5 * v * amt);
	COLOR = vec4(c, 1.0);
}
"""

# ===================================================================== estado do placar (linha 1950)
static var rank = _load_rank()
static var rankNew = null

static func _load_rank() -> Array:
	var r = Save.get_v("rank", [])
	return r if r is Array else []

static func esc(t) -> String: return str(t)   # (no HTML escapava; Label não interpreta marcação)

static func rankName(r) -> String:
	if r.get("m") == "2J": return (r.get("n1", "") if r.get("n1", "") else Tx.t("J1")) + " & " + (r.get("n2", "") if r.get("n2", "") else Tx.t("J2"))
	return r.get("n1", "") if r.get("n1", "") else Tx.t("J1")

# ===================================================================== estilos
static func _sb(col: Color, bg_a := 0.0, sh_a := 0.4, sh := 10, rad := 10, bw := 2, center := true) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	# fundo: preto com um toque da cor (opaco, para o brilho de fora não "encher" o botão)
	s.bg_color = Color(Color.BLACK.lerp(Color(col.r, col.g, col.b), bg_a), 1.0 if bg_a > 0.0 else 0.0)
	s.draw_center = center
	s.border_color = col
	s.set_border_width_all(bw)
	s.set_corner_radius_all(rad)
	s.shadow_color = Color(col, sh_a)
	s.shadow_size = sh
	s.anti_aliasing = true
	return s

static func _pad(s: StyleBox, x: float, y: float) -> StyleBox:
	s.content_margin_left = x; s.content_margin_right = x
	s.content_margin_top = y; s.content_margin_bottom = y
	return s

## cor de um botão (normal / em foco / apertado), com o brilho do CSS (box-shadow)
## 21/12/2026: estilo novo dos botões — "vidro escuro" translúcido em forma de pílula, contorno fino,
## sem brilho parado (o brilho só aparece no botão em foco/sob o mouse). Menos "bloco", menos verde.
const BTN_BG := Color(0.035, 0.03, 0.09, 0.62)
static func _bsb(bg: Color, border: Color, bw: int, glow: Color, gs: int, center := true) -> StyleBoxFlat:
	var st := StyleBoxFlat.new()
	st.bg_color = bg; st.draw_center = center
	st.border_color = border; st.set_border_width_all(bw)
	st.set_corner_radius_all(30); st.corner_detail = 12
	st.shadow_color = glow; st.shadow_size = gs
	st.anti_aliasing = true; st.anti_aliasing_size = 1.2
	return st

static func _style_btn(b: Button, col: Color, fs: int, px: float, py: float) -> void:
	px += 8.0
	var tint := BTN_BG.lerp(Color(col, 0.62), 0.16)
	b.add_theme_stylebox_override("normal", _pad(_bsb(BTN_BG, Color(col, 0.5), 2, Color(0, 0, 0, 0), 0), px, py))
	b.add_theme_stylebox_override("hover", _pad(_bsb(tint, Color(col, 0.95), 2, Color(col, 0.28), 10), px, py))
	b.add_theme_stylebox_override("pressed", _pad(_bsb(BTN_BG.lerp(Color(col, 0.8), 0.35), col.lerp(Color.WHITE, 0.5), 2, Color(col, 0.45), 14), px, py))
	b.add_theme_stylebox_override("disabled", _pad(_bsb(Color(BTN_BG, 0.3), Color(col, 0.18), 2, Color(0, 0, 0, 0), 0), px, py))
	# foco (joystick/teclado): por cima do normal — contorno claro e halo na cor do botão
	b.add_theme_stylebox_override("focus", _bsb(Color(0, 0, 0, 0), col.lerp(Color.WHITE, 0.35), 3, Color(col, 0.55), 18, false))
	b.add_theme_color_override("font_color", col.lerp(Color.WHITE, 0.3))
	b.add_theme_color_override("font_hover_color", Color.WHITE)
	b.add_theme_color_override("font_focus_color", Color.WHITE)
	b.add_theme_color_override("font_pressed_color", Color.WHITE)
	b.add_theme_color_override("font_hover_pressed_color", Color.WHITE)
	b.add_theme_color_override("font_outline_color", Color(col, 0.45))
	b.add_theme_constant_override("outline_size", 3)
	b.add_theme_font_size_override("font_size", fs)

static func _circle_tex(d: int, col: Color, fill: bool) -> ImageTexture:
	var img := Image.create(d, d, false, Image.FORMAT_RGBA8)
	var r := d / 2.0
	for y in d:
		for x in d:
			var dist := Vector2(x + 0.5 - r, y + 0.5 - r).length()
			var a := clampf(r - dist, 0.0, 1.0)
			if not fill: a = minf(a, clampf(dist - (r - 3.0), 0.0, 1.0))
			img.set_pixel(x, y, Color(col, a))
	return ImageTexture.create_from_image(img)

static func _box_tex(d: int, col: Color, fill: bool) -> ImageTexture:
	var img := Image.create(d, d, false, Image.FORMAT_RGBA8)
	for y in d:
		for x in d:
			var edge := x < 2 or y < 2 or x >= d - 2 or y >= d - 2
			var inner := x >= 6 and y >= 6 and x < d - 6 and y < d - 6
			img.set_pixel(x, y, col if edge or (fill and inner) else Color(0, 0, 0, 0))
	return ImageTexture.create_from_image(img)

static func _make_theme() -> Theme:
	var t := Theme.new()
	t.default_font = font
	t.default_font_size = 16
	t.set_color("font_color", "Label", TX)
	# barra deslizante (input[type=range] com accent-color magenta)
	var track := StyleBoxFlat.new()
	track.bg_color = Color(CY, 0.25); track.set_corner_radius_all(3)
	track.content_margin_top = 3; track.content_margin_bottom = 3
	t.set_stylebox("slider", "HSlider", track)
	var area := StyleBoxFlat.new()
	area.bg_color = MG; area.set_corner_radius_all(3)
	area.content_margin_top = 3; area.content_margin_bottom = 3
	t.set_stylebox("grabber_area", "HSlider", area)
	t.set_stylebox("grabber_area_highlight", "HSlider", area)
	t.set_icon("grabber", "HSlider", _circle_tex(26, MG, true))
	t.set_icon("grabber_highlight", "HSlider", _circle_tex(26, Color("#ff9cf8"), true))
	t.set_stylebox("focus", "HSlider", _sb(Color.WHITE, 0.0, 0.7, 12, 8, 2, false))
	# caixas de marcar
	for k in ["checked", "radio_checked"]: t.set_icon(k, "CheckBox", _box_tex(26, CY, true))
	for k in ["unchecked", "radio_unchecked"]: t.set_icon(k, "CheckBox", _box_tex(26, CY, false))
	for k in ["normal", "pressed", "hover", "hover_pressed"]: t.set_stylebox(k, "CheckBox", _pad(StyleBoxEmpty.new(), 6, 4))
	t.set_stylebox("focus", "CheckBox", _sb(Color.WHITE, 0.0, 0.7, 12, 8, 2, false))
	t.set_color("font_color", "CheckBox", SUBC)
	t.set_color("font_hover_color", "CheckBox", Color.WHITE)
	t.set_color("font_focus_color", "CheckBox", Color.WHITE)
	t.set_color("font_pressed_color", "CheckBox", SUBC)
	t.set_color("font_hover_pressed_color", "CheckBox", Color.WHITE)
	t.set_constant("h_separation", "CheckBox", 10)
	# campo de texto (nomes do placar)
	var le := _pad(_sb(MG, 0.0, 0.4, 10), 12, 8)
	(le as StyleBoxFlat).bg_color = Color.BLACK; (le as StyleBoxFlat).draw_center = true
	t.set_stylebox("normal", "LineEdit", le)
	var lef: StyleBoxFlat = le.duplicate()
	lef.shadow_color = Color(MG, 0.85); lef.shadow_size = 18
	t.set_stylebox("focus", "LineEdit", lef)
	t.set_color("font_color", "LineEdit", YE)
	t.set_color("caret_color", "LineEdit", YE)
	t.set_color("selection_color", "LineEdit", Color(MG, 0.45))
	t.set_font_size("font_size", "LineEdit", 22)
	# listas (select dos eixos)
	var pop := StyleBoxFlat.new()
	pop.bg_color = Color.BLACK; pop.border_color = CY; pop.set_border_width_all(2); pop.set_corner_radius_all(8)
	_pad(pop, 6, 6)
	t.set_stylebox("panel", "PopupMenu", pop)
	t.set_color("font_color", "PopupMenu", CY)
	t.set_color("font_hover_color", "PopupMenu", Color.WHITE)
	var ph := StyleBoxFlat.new(); ph.bg_color = Color(CY, 0.25); ph.set_corner_radius_all(4)
	t.set_stylebox("hover", "PopupMenu", ph)
	t.set_font_size("font_size", "PopupMenu", 18)
	t.set_constant("v_separation", "PopupMenu", 14)
	# rolagem discreta
	var sg := StyleBoxFlat.new(); sg.bg_color = Color(CY, 0.35); sg.set_corner_radius_all(3)
	sg.content_margin_left = 3; sg.content_margin_right = 3
	t.set_stylebox("grabber", "VScrollBar", sg)
	t.set_stylebox("grabber_highlight", "VScrollBar", sg)
	t.set_stylebox("grabber_pressed", "VScrollBar", sg)
	t.set_stylebox("scroll", "VScrollBar", StyleBoxEmpty.new())
	return t

# ===================================================================== fábricas de nós
## texto fixo: guarda o português no nó, para trocar de idioma sem refazer as telas
static func _tx(c: Control, s: String) -> void:
	c.set_meta("pt", s); c.set("text", Tx.t(s))
static func _toggle_lang() -> void:
	Tx.troca()
	_retraduz(root)
	N["pb"].tooltip_text = Tx.t("Pausar (P)")
	N["hi1"].text = Tx.f("Recorde: %s", [G.hi])
	syncUI(); syncFs(); _sync_ctl_adv(); relayout()
static func _retraduz(n: Node) -> void:
	if n.has_meta("pt"): n.set("text", Tx.t(n.get_meta("pt")))
	for c in n.get_children(): _retraduz(c)

static func _lbl(text: String, fs := 16, col := TX, glow := 0.0) -> Label:
	var l := Label.new()
	_tx(l, text)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", col)
	if glow > 0.0:
		l.add_theme_color_override("font_outline_color", Color(col, glow * 0.6))
		l.add_theme_constant_override("outline_size", 3 if fs < 30 else 6)
	return l

## título vazado (color:transparent; -webkit-text-stroke + text-shadow borrado).
## O brilho do WorldEnvironment não chega na camada da UI, então o halo é feito com várias cópias
## do texto atrás, com contorno largo e pouca opacidade (imita o blur do text-shadow).
static func _stroke_lbl(text: String, col: Color, stroke: int, h := "") -> Control:
	var box := MarginContainer.new()
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var layers := [[stroke * 14, 0.07], [stroke * 9, 0.11], [stroke * 6, 0.17], [stroke * 4, 0.28]]
	for ly in layers:
		box.add_child(_title_layer(text, Color(0, 0, 0, 0), Color(col, ly[1]), ly[0], h))
	box.add_child(_title_layer(text, Color(col, 0.10), col.lerp(Color.WHITE, 0.2), stroke * 2 + 1, h))
	return box

static func _title_layer(text: String, fill: Color, line: Color, size: int, h: String) -> Label:
	var l := Label.new()
	_tx(l, text)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_color_override("font_color", fill)
	l.add_theme_color_override("font_outline_color", line)
	l.add_theme_constant_override("outline_size", size)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if h != "":
		l.set_meta("h", h); _widgets.append(l)
	return l

static func _btn(id: String, text: String, kind := "", cb = null) -> Button:
	var b := Button.new()
	_tx(b, text)
	b.focus_mode = Control.FOCUS_ALL
	b.mouse_filter = Control.MOUSE_FILTER_STOP
	b.set_meta("kind", kind)
	if cb != null: b.pressed.connect(cb)
	if id != "": N[id] = b
	_widgets.append(b)
	_restyle(b)
	_anim_btn(b)
	return b

## animação de foco/aperto: cresce um pouco em foco, encolhe ao apertar (o brilho pulsante fica no ui_node)
static func _anim_btn(b: Control) -> void:
	b.resized.connect(func(): b.pivot_offset = b.size / 2.0)
	var to := func(sc: float, d: float):
		if not b.is_inside_tree():
			b.scale = Vector2(sc, sc)
			return
		var tw: Tween = b.get_meta("tw") if b.has_meta("tw") else null
		if tw and tw.is_valid(): tw.kill()
		tw = b.create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tw.tween_property(b, "scale", Vector2(sc, sc), d)
		b.set_meta("tw", tw)
	b.focus_entered.connect(func(): to.call(1.07, 0.18))
	b.focus_exited.connect(func(): to.call(1.0, 0.15); b.modulate = Color.WHITE)
	b.mouse_entered.connect(func():
		if not b.has_focus(): to.call(1.04, 0.15))
	b.mouse_exited.connect(func():
		if not b.has_focus(): to.call(1.0, 0.15))
	if b is BaseButton:
		b.button_down.connect(func(): to.call(0.93, 0.07))
		b.button_up.connect(func(): to.call(1.07 if b.has_focus() else 1.0, 0.16))

## tamanhos dos botões conforme a largura (os @media do CSS)
static func _restyle(b: Button) -> void:
	var w := _vw() * 100.0
	var k: String = b.get_meta("kind", "")
	match k:
		"main":
			var fs := 24 if w <= 600 else 30
			_style_btn(b, YE, 22 if w <= 600 else 24, 24, 8)
			b.custom_minimum_size = Vector2(minf(240.0, w * 0.62), 56)
		"mainS":   # 1P / 2P: compactos, lado a lado
			_style_btn(b, YE, 26 if w <= 600 else 28, 18, 8)
			b.custom_minimum_size = Vector2(110 if w <= 600 else 130, 60)
		"row":
			_style_btn(b, CY, 15, 12, 6); b.custom_minimum_size = Vector2(minf(170.0, w * 0.36), 46)
		"small":
			_style_btn(b, CY, 14, 12, 6); b.custom_minimum_size = Vector2(0, 48)
		"learn":
			_style_btn(b, MG, 14, 12, 6); b.custom_minimum_size = Vector2(0, 48)
		_:
			_style_btn(b, CY, 20, 26, 10); b.custom_minimum_size = Vector2(0, 52)

static func _flow(sep := 24) -> HFlowContainer:
	var f := HFlowContainer.new()
	f.alignment = FlowContainer.ALIGNMENT_CENTER
	f.add_theme_constant_override("h_separation", sep)
	f.add_theme_constant_override("v_separation", sep)
	return f

## 20/12/2026: botões espalhados — principais empilhados (um embaixo do outro), secundários em grade de 2 colunas
static func _stack(sep := 26) -> VBoxContainer:
	var v := VBoxContainer.new()
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", sep)
	return v

static func _grid2(sep := 16) -> GridContainer:
	var g := GridContainer.new()
	g.columns = 2
	g.add_theme_constant_override("h_separation", sep)
	g.add_theme_constant_override("v_separation", sep)
	return g

static func _center(c: Control) -> CenterContainer:
	var cc := CenterContainer.new()
	cc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cc.add_child(c)
	return cc

static func _gap(h: float) -> Control:
	var c := Control.new(); c.custom_minimum_size = Vector2(0, h)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return c

## uma <section> centralizada, com rolagem quando não cabe (overflow:auto)
static func _section(id: String, dim: bool) -> VBoxContainer:
	var sc := ScrollContainer.new()
	sc.set_anchors_preset(Control.PRESET_FULL_RECT)
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.follow_focus = true
	sc.visible = false
	sc.mouse_filter = Control.MOUSE_FILTER_PASS
	root.add_child(sc)
	var cc := CenterContainer.new()
	cc.name = "cc"
	sc.add_child(cc)
	var pc := PanelContainer.new()
	var st := StyleBoxFlat.new()
	if dim:
		st.bg_color = Color(0.025, 0.02, 0.07, 0.68)
		st.border_color = Color(MG.lerp(CY, 0.5), 0.35); st.set_border_width_all(1)
		st.shadow_color = Color(0, 0, 0, 0.55); st.shadow_size = 40
		st.anti_aliasing = true
	else:
		st.bg_color = Color(0, 0, 0, 0)
	st.set_corner_radius_all(22); st.corner_detail = 12
	_pad(st, 36, 30)
	pc.add_theme_stylebox_override("panel", st)
	cc.add_child(pc)
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 22)
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	pc.add_child(vb)
	sections[id] = sc
	panels[id] = pc
	return vb

static func _h2(text: String) -> Control:
	return _stroke_lbl(text, MG, 2, "h2")

# ===================================================================== construção
static func build(lyr = null) -> void:
	layer = lyr
	N.clear(); sections.clear(); panels.clear(); _widgets.clear()
	if ResourceLoader.exists("res://assets/fonts/audiowide.woff2"):
		font = load("res://assets/fonts/audiowide.woff2")
	else:
		font = ThemeDB.fallback_font
	root = Control.new()
	root.name = "UiRoot"
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.theme = _make_theme()
	layer.add_child(root)
	helper = preload("res://ui/ui_node.gd").new()
	helper.name = "UiHelper"
	helper.mouse_filter = Control.MOUSE_FILTER_IGNORE
	helper.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_child(helper)
	# fundo de pausa: escurece e desfoca o jogo (no nível leve só escurece)
	dimmer = ColorRect.new()
	dimmer.name = "Dim"
	dimmer.set_anchors_preset(Control.PRESET_FULL_RECT)
	dimmer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	dimmer.color = Color(0, 0, 0, 0.7)
	dimmer.visible = false
	var sh := Shader.new(); sh.code = _DIM_SHADER
	_dimMat = ShaderMaterial.new(); _dimMat.shader = sh
	root.add_child(dimmer)
	# camada de cima de tudo: abertura e cortinas (Trans.draw_top)
	if layer.get_parent() and not layer.get_parent().has_node("TransTop"):
		var top := CanvasLayer.new()
		top.name = "TransTop"
		top.layer = maxi(layer.layer + 10, 50)
		var ov := Node2D.new()
		ov.set_script(load("res://ui/overlay.gd"))
		top.add_child(ov)
		layer.get_parent().add_child(top)
	_build_menu()
	_build_ctl()
	_build_pause()
	_build_over()
	_build_cont()
	_build_rank()
	_build_play_buttons()
	relayout()
	syncUI(); syncFs(); _sync_vib()
	on_state(G.state)

static func _build_menu() -> void:
	var v := _section("menu", false)
	# espaço do logo: PATRULHA / NEON é desenhado pelo Trans (traçado letra a letra, brilho pulsando)
	var tb := Control.new()
	tb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tb.custom_minimum_size = Vector2(10, 220)
	N["titulo"] = tb
	v.add_child(tb)
	var sub := _lbl("Defenda o setor. Destrua as naves inimigas.", 18, Color(SUBC, 0.85))
	N["subtit"] = sub
	v.add_child(sub)
	v.add_child(_gap(18))
	var mains := HBoxContainer.new()
	mains.add_theme_constant_override("separation", 26)
	mains.add_child(_btn("play", "1P", "mainS", func(): _audio(); Core.newGame(1)))
	mains.add_child(_btn("play2", "2P", "mainS", func(): _audio(); Core.newGame(2)))
	v.add_child(_center(mains))
	v.add_child(_gap(16))
	var row := _grid2(24)
	row.columns = 1      # 20/12/2026: sem o "Como jogar": empilhados em pé, lado a lado deitado (relayout)
	N["menuRow"] = row
	row.add_child(_btn("ajBtn", "Ajustes", "row", func(): open_sub("ajustes")))
	row.add_child(_btn("ctlBtn", "Controle", "row", func(): Inp.abrirCtl()))
	row.add_child(_btn("rankBtn", "Recordes", "row", openRank))
	v.add_child(_center(row))
	v.add_child(_gap(16))
	var hi := _lbl("", 16, YE, 0.5)
	N["hi1"] = hi; hi.text = Tx.f("Recorde: %s", [0])
	v.add_child(hi)
	_build_ajustes()
	_build_ajuda()

## tela Ajustes (sub-tela do menu: G.state continua "menu")
static func _build_ajustes() -> void:
	var v := _section("ajustes", true)
	v.add_child(_h2("Ajustes"))
	var row := _flow(24)
	row.add_child(_btn("mus", "Música: ligada", "row", func(): _audio(); toggleMusic()))
	row.add_child(_btn("snd", "Efeitos: ligados", "row", func(): _audio(); toggleSound()))
	row.add_child(_btn("vib", "Vibração: ligada", "row", _vib_click))
	row.add_child(_btn("dif", "Dificuldade: normal", "row", func(): G.cfg.easy = not G.cfg.easy; saveCfg(); syncUI()))
	v.add_child(row)
	var di := _lbl("Fácil: 5 vidas cada · 2 jogadores dividem os poderes · 3 continues", 13, LI)
	N["difInfo"] = di
	v.add_child(di)
	var row2 := _flow(24)
	row2.add_child(_btn("perf", "Qualidade gráfica: automática", "row", _perf_click))
	row2.add_child(_btn("fs", "Tela cheia", "row", fullscreen))
	row2.add_child(_btn("lang", "", "row", _toggle_lang))
	v.add_child(row2)
	var qi := _lbl("", 13, Color(SUBC, 0.6))
	N["perfInfo"] = qi
	v.add_child(qi)
	var vol := _flow(24)
	vol.add_child(_slider_row("Volume da música", "volM", 0.0, 1.0, 0.05, func(x): G.cfg.volM = x; Snd.vol_changed(); saveCfg()))
	vol.add_child(_slider_row("Volume dos efeitos", "volS", 0.0, 1.0, 0.05, func(x): G.cfg.volS = x; Snd.vol_changed(); saveCfg(); Snd.ui("move")))
	v.add_child(vol)
	var sl := _flow(24)
	sl.add_child(_slider_row("Brilho", "gl", 0.0, 2.0, 0.1, func(x): G.cfg.glow = x; saveCfg()))
	sl.add_child(_slider_row("Espessura do traço", "lw", 0.6, 2.6, 0.1, func(x): G.cfg.line = x; saveCfg()))
	v.add_child(sl)
	v.add_child(_gap(6))
	var m := _flow()
	m.add_child(_btn("ajOk", "Voltar", "main", close_sub))
	v.add_child(m)

## tela Como jogar (sub-tela do menu): comandos e bônus
static func _build_ajuda() -> void:
	var v := _section("ajuda", true)
	v.add_child(_h2("Como jogar"))
	var tq := _lbl("Toque e arraste para mover a nave — enquanto o dedo está na tela, ela atira · dois toques rápidos = bomba", 16, Color(SUBC, 0.85))
	N["toqueInfo"] = tq
	v.add_child(tq)
	var keys := _lbl("Setas ou WASD movem · Espaço atira · B bomba · P pausa · F tela cheia · N música · M efeitos\n2 jogadores: J1 WASD · Espaço · Q (bomba) — J2 setas · Enter · ponto (bomba) — cada joystick é um jogador\nJoystick: esquiva para a esquerda (LB) e para a direita (RB), sem limite · as armas só gastam quando você atira · configure os botões em \"Controle\" — ou arraste o dedo/mouse", 14, Color(SUBC, 0.73))
	N["keys"] = keys
	v.add_child(keys)
	v.add_child(_gap(6))
	v.add_child(_lbl("Bônus", 20, MG, 0.5))
	var pw := _flow(16)
	pw.add_theme_constant_override("v_separation", 8)
	for it in [["T", "Tiro triplo", "#29f3ff"], ["R", "Tiro rápido", "#ffe14a"], ["L", "Laser", "#ff3df2"], ["M", "Mísseis", "#ff8a2a"], ["O", "Onda", "#00ffb3"], ["E", "Escudo", "#6cff5a"], ["D", "Drones", "#4d8bff"], ["Z", "Refletor", "#fff0a8"], ["B", "Bomba", "#ffffff"], ["V", "Vida", "#ff6b6b"]]:
		pw.add_child(_pw_item(it[0], it[1], Color(it[2])))
	N["pw"] = pw
	v.add_child(pw)
	v.add_child(_gap(6))
	var m := _flow()
	m.add_child(_btn("hlpOk", "Voltar", "main", close_sub))
	v.add_child(m)

static func _pw_item(letter: String, name: String, col: Color) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 5)
	var c := PanelContainer.new()
	var s := _sb(col, 0.0, 0.5, 5, 12, 2)
	c.add_theme_stylebox_override("panel", s)
	c.custom_minimum_size = Vector2(24, 24)
	var l := _lbl("", 12, col); l.text = Tx.letra(letter); l.autowrap_mode = TextServer.AUTOWRAP_OFF
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	c.add_child(l)
	h.add_child(c)
	var n := _lbl(name, 13, Color("#cfefff")); n.autowrap_mode = TextServer.AUTOWRAP_OFF
	n.add_theme_color_override("font_color", col)
	h.add_child(n)
	return h

static func _slider_row(text: String, id: String, mn: float, mx: float, step: float, cb: Callable) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	var l := _lbl(text, 15, SUBC); l.autowrap_mode = TextServer.AUTOWRAP_OFF
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	h.add_child(l)
	var s := HSlider.new()
	s.min_value = mn; s.max_value = mx; s.step = step
	s.custom_minimum_size = Vector2(160, 48)
	s.focus_mode = Control.FOCUS_ALL
	s.value_changed.connect(cb)
	N[id] = s
	h.add_child(s)
	return h

const PERF_ORDEM := ["auto", "leve", "medio", "completo"]
static func _perf_click() -> void:
	var i := PERF_ORDEM.find(str(G.cfg.perf))
	G.cfg.perf = PERF_ORDEM[(i + 1) % PERF_ORDEM.size()]
	G.LEVE = G.cfg.perf == "leve"
	Q.apply()
	Core.resize()
	saveCfg(); syncUI()

## 20/12/2026: escolha rápida na pausa — automático → pesado (tudo) → leve
const PERF_PAUSA := ["auto", "completo", "leve"]
static func _perf_pause() -> void:
	var i := PERF_PAUSA.find(str(G.cfg.perf))
	G.cfg.perf = PERF_PAUSA[(i + 1) % PERF_PAUSA.size()]
	G.LEVE = G.cfg.perf == "leve"
	Q.apply()
	Core.resize()
	saveCfg(); syncUI()

static func _vib_click() -> void:
	G.cfg.vibrar = not bool(G.cfg.get("vibrar", true))
	_sync_vib()
	if G.cfg.vibrar and OS.has_feature("mobile"): Input.vibrate_handheld(40)
	saveCfg(); syncUI()

## repassa a escolha ao agente de FX (Fx.vibrar), se a variável existir
static func _sync_vib() -> void:
	var fx: Script = load("res://core/fx.gd")
	if fx and fx.get("vibrar") != null: fx.set("vibrar", bool(G.cfg.get("vibrar", true)))

static func _build_ctl() -> void:
	var v0 := _section("ctl", true)
	v0.add_child(_h2("Controle"))
	var simples := _lbl("", 17, TX)
	simples.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	N["ctlSimples"] = simples
	v0.add_child(simples)
	var abrir := _btn("ctlAdvBtn", "Trocar botões do joystick", "row", func():
		_ctlAdv = not _ctlAdv; _sync_ctl_adv())
	N["ctlAdvRow"] = _center(abrir)
	v0.add_child(N["ctlAdvRow"])
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	N["ctlAdv"] = v
	v0.add_child(v)
	var nome := _lbl("Nenhum controle encontrado — ligue o joystick e aperte qualquer botão", 18, Color(SUBC, 0.85))
	N["padNome"] = nome
	v.add_child(nome)
	var vivo := _flow(6)
	N["padVivo"] = vivo
	v.add_child(vivo)
	vivo.visible = false      # 20/12/2026: tela Controle enxuta
	var g := GridContainer.new()
	g.columns = 3
	g.add_theme_constant_override("h_separation", 14)
	g.add_theme_constant_override("v_separation", 14)
	N["acoes"] = g
	v.add_child(g)
	var sl := _flow(24)
	var st := CheckBox.new(); _tx(st, "Alavanca analógica"); N["pstick"] = st
	st.toggled.connect(func(on): Inp.pad.stick = on; Inp.savePad())
	sl.add_child(st)
	sl.add_child(_opt_row("Eixo horizontal", "pax", func(i): Inp.pad.ax = i; Inp.savePad()))
	sl.add_child(_opt_row("Eixo vertical", "pay", func(i): Inp.pad.ay = i; Inp.savePad()))
	var ix := CheckBox.new(); _tx(ix, "Inverter ↔"); N["pinvx"] = ix
	ix.toggled.connect(func(on): Inp.pad.invX = on; Inp.savePad())
	sl.add_child(ix)
	var iy := CheckBox.new(); _tx(iy, "Inverter ↕"); N["pinvy"] = iy
	iy.toggled.connect(func(on): Inp.pad.invY = on; Inp.savePad())
	sl.add_child(iy)
	sl.add_child(_slider_row("Zona morta", "pdz", 0.05, 0.6, 0.05, func(x): Inp.pad.dz = x; Inp.savePad()))
	for c in [st, ix, iy]:
		c.custom_minimum_size = Vector2(0, 48)
		c.add_theme_font_size_override("font_size", 15)
	v.add_child(sl)
	sl.visible = false        # alavanca/eixos/zona morta: fora da tela (valores padrão servem)
	var av := _lbl("", 16, YE, 0.5)
	av.custom_minimum_size = Vector2(0, 26)
	N["aviso"] = av
	v.add_child(av)
	var row := _flow(24)
	row.add_child(_btn("padReset", "Voltar ao padrão", "row", func(): Inp.padReset()))
	v.add_child(row)
	v0.add_child(_gap(6))
	v0.add_child(_center(_btn("ctlOk", "Pronto", "main", func(): Inp.fecharCtl())))

## celular / tela estreita: só o resumo; o resto (joystick) abre no botão
static func _ctl_compacto() -> bool: return true     # 20/12/2026: sempre começa pelo resumo

static func _sync_ctl_adv() -> void:
	if not N.has("ctlAdv"): return
	N["ctlAdv"].visible = _ctlAdv
	N["ctlAdvRow"].visible = true
	N["ctlSimples"].visible = not _ctlAdv
	_tx(N["ctlAdvBtn"], "Esconder botões" if _ctlAdv else "Trocar botões do joystick")
	var t := ""
	if DisplayServer.is_touchscreen_available():
		t += Tx.t("Toque: arraste o dedo para andar e atirar · dois toques rápidos soltam a bomba\n\n")
	else:
		t += Tx.t("Teclado: setas ou WASD movem · Espaço atira · B bomba · P pausa · F tela cheia\n\n")
	t += Tx.t("Joystick: direcional ou alavanca movem · X atira · Quadrado bomba\nLB e RB esquivam · Start pausa")
	N["ctlSimples"].text = t

static func _opt_row(text: String, id: String, cb: Callable) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 8)
	var l := _lbl(text, 15, SUBC); l.autowrap_mode = TextServer.AUTOWRAP_OFF
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	h.add_child(l)
	var o := OptionButton.new()
	_style_btn(o, CY, 14, 10, 6)
	o.custom_minimum_size = Vector2(0, 48)
	o.item_selected.connect(cb)
	N[id] = o
	h.add_child(o)
	return h

static func _build_pause() -> void:
	var v := _section("pause", true)
	v.add_child(_h2("Pausa"))
	v.add_child(_gap(10))
	var m := _stack()
	m.add_child(_btn("resume", "Continuar", "main", func(): Core.setState("play")))
	v.add_child(_center(m))
	v.add_child(_gap(18))
	var row := _stack(24)
	row.add_child(_btn("fs2", "Tela cheia", "row", fullscreen))
	row.add_child(_btn("ctlBtn2", "Controle", "row", func(): Inp.abrirCtl()))
	row.add_child(_btn("perfP", "Gráfico: automático", "row", _perf_pause))
	row.add_child(_btn("quit", "Voltar ao menu", "row", func():
		Save.set_v("hi", G.hi); Core.setState("menu"); Snd.music_start()))
	v.add_child(_center(row))

static func _build_over() -> void:
	var v := _section("over", true)
	v.add_child(_h2("Fim de jogo"))
	var fin := _lbl("0", 72, YE, 0.5); fin.set_meta("h", "big"); _widgets.append(fin)
	N["fin"] = fin; v.add_child(fin)
	var rec := _lbl("", 16, YE, 0.5); N["rec"] = rec; v.add_child(rec)
	var nomes := VBoxContainer.new(); N["nomes"] = nomes
	nomes.add_child(_lbl("Novo recorde no placar! Escreva o nome de quem fez:", 18, Color(SUBC, 0.85)))
	var nf := _flow(22)
	for k in [1, 2]:
		var h := HBoxContainer.new()
		h.add_theme_constant_override("separation", 10)
		var l := _lbl("Nome" if k == 1 else "J2", 16, TX); l.autowrap_mode = TextServer.AUTOWRAP_OFF
		l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		h.add_child(l)
		var e := LineEdit.new()
		e.max_length = 14
		e.custom_minimum_size = Vector2(230, 52)
		e.context_menu_enabled = false
		e.virtual_keyboard_type = LineEdit.KEYBOARD_TYPE_DEFAULT
		e.text_changed.connect(func(_t): nameInput())
		e.text_submitted.connect(func(_t): _name_enter(k))
		h.add_child(e)
		N["nm" + str(k)] = e
		N["nm%dt" % k] = l
		if k == 2: N["nm2l"] = h
		nf.add_child(h)
	nomes.add_child(nf)
	v.add_child(nomes)
	var rt := _table(); N["rankOver"] = rt; v.add_child(rt)
	v.add_child(_gap(10))
	var m := _stack()
	m.add_child(_btn("again", "Jogar de novo", "main", func(): _audio(); Core.newGame(G.NP)))
	v.add_child(_center(m))
	v.add_child(_gap(14))
	var row := _stack(24)
	row.add_child(_btn("menu2", "Voltar ao menu", "row", func(): Core.setState("menu")))
	v.add_child(_center(row))

static func _name_enter(k: int) -> void:
	if k == 1 and G.NP == 2: N["nm2"].grab_focus()
	else: N["again"].grab_focus()

static func _build_cont() -> void:
	var v := _section("cont", true)
	v.add_child(_h2("Continuar?"))
	var p := _lbl("0", 72, YE, 0.5); p.set_meta("h", "big"); _widgets.append(p)
	N["contPts"] = p; v.add_child(p)
	var t := _lbl("", 18, Color(SUBC, 0.85)); N["contTxt"] = t; v.add_child(t)
	v.add_child(_gap(10))
	var m := _stack()
	m.add_child(_btn("contSim", "Continuar", "main", func(): _audio(); Core.doContinue()))
	v.add_child(_center(m))
	v.add_child(_gap(14))
	var row := _stack(24)
	row.add_child(_btn("contNao", "Encerrar o jogo", "row", func(): G.conts = 0; finalOver()))
	v.add_child(_center(row))

static func _build_rank() -> void:
	var v := _section("rank", true)
	v.add_child(_h2("Recordes"))
	var rt := _table(); N["rankTab"] = rt; v.add_child(rt)
	var h3 := _lbl("Melhor de cada um", 20, MG, 0.5)
	v.add_child(_gap(8)); v.add_child(h3)
	var bt := _table(); N["bestTab"] = bt; v.add_child(bt)
	var row := _flow()
	row.add_child(_btn("rankOk", "Voltar", "main", func(): Core.setState("menu")))
	v.add_child(row)

## botão de pausa redondo (#pb) e botão Bomba de toque (#tb)
static func _build_play_buttons() -> void:
	var pb := Button.new()
	pb.focus_mode = Control.FOCUS_NONE
	pb.tooltip_text = Tx.t("Pausar (P)")
	pb.custom_minimum_size = Vector2(56, 56)
	pb.size = Vector2(56, 56)
	pb.anchor_left = 1; pb.anchor_right = 1
	pb.offset_left = -18 - 56; pb.offset_right = -18
	pb.offset_top = 0.09 * 900 + 6; pb.offset_bottom = pb.offset_top + 56
	var s := _sb(CY, 0.0, 0.4, 9, 28)
	s.bg_color = Color(0, 0, 0, 0.35); s.draw_center = true
	for k in ["normal", "hover", "pressed", "focus"]: pb.add_theme_stylebox_override(k, s)
	pb.modulate = Color(1, 1, 1, 0.55)
	for i in 2:
		var bar := ColorRect.new()
		bar.color = CY
		bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
		bar.position = Vector2(28 - 3 - 6.5 + i * 13 - 3 + 3, 18)
		bar.position = Vector2(18.5 + i * 13, 18)
		bar.size = Vector2(6, 20)
		pb.add_child(bar)
	pb.button_down.connect(func():
		_audio()
		if G.state == "play": Core.setState("pause"))
	pb.visible = false
	root.add_child(pb)
	N["pb"] = pb
	var tb := Button.new()
	_tx(tb, "Bomba")
	tb.focus_mode = Control.FOCUS_NONE
	_style_btn(tb, Color.WHITE, 16, 26, 10)
	var tn := _sb(Color.WHITE, 0.0, 0.45, 10); tn.bg_color = Color(0, 0, 0, 0.4); tn.draw_center = true
	_pad(tn, 26, 10)
	tb.add_theme_stylebox_override("normal", tn)
	tb.custom_minimum_size = Vector2(110, 56)
	tb.anchor_left = 1; tb.anchor_right = 1; tb.anchor_top = 1; tb.anchor_bottom = 1
	tb.offset_left = -18 - 110; tb.offset_right = -18
	tb.offset_top = -18 - 56; tb.offset_bottom = -18
	tb.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	tb.grow_vertical = Control.GROW_DIRECTION_BEGIN
	tb.button_down.connect(func(): G.want[0].bomb = true)
	tb.visible = false
	root.add_child(tb)
	N["tbomb"] = tb

# ===================================================================== tabelas (<table class="rank">)
static func _table() -> GridContainer:
	var g := GridContainer.new()
	g.add_theme_constant_override("h_separation", 0)
	g.add_theme_constant_override("v_separation", 0)
	g.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	return g

static func _cell(t: String, kind := "", hl := false) -> Label:
	var fs := 13 if _narrow() else 15
	var col := TX
	if kind == "th": fs = 12; col = Color(SUBC, 0.6)
	elif kind == "pts": col = YE
	elif kind == "mo": fs = 12; col = Color(SUBC, 0.73)
	if hl: col = YE
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", col)
	if kind == "pts" or hl:
		l.add_theme_color_override("font_outline_color", Color(YE, 0.3))
		l.add_theme_constant_override("outline_size", 4)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT if kind == "pts" else HORIZONTAL_ALIGNMENT_LEFT
	var px := 5 if _narrow() else 10
	var s := StyleBoxFlat.new()
	s.bg_color = Color(YE, 0.08) if hl else Color(0, 0, 0, 0)
	if kind != "th":
		s.border_color = Color(CY, 0.13); s.border_width_top = 1
	_pad(s, px, 5 if kind != "th" else 4)
	l.add_theme_stylebox_override("normal", s)
	return l

static func _fill(el: GridContainer, rows: Array, cols: int) -> void:
	for c in el.get_children():
		el.remove_child(c); c.queue_free()
	el.columns = cols
	for r in rows:
		for c in r: el.add_child(c)

static func rankTable(el = null, hl = null):
	var mo := not _narrow()      # @media(max-width:600px): some Modo e Data
	var cols := 6 if mo else 4
	var head := [_cell("#", "th"), _cell(Tx.t("Nome"), "th"), _cell(Tx.t("Pontos"), "th"), _cell(Tx.t("Onda"), "th")]
	if mo: head += [_cell(Tx.t("Modo"), "th"), _cell(Tx.t("Data"), "th")]
	var rows := [head]
	if rank.size():
		var i := 0
		for r in rank.slice(0, 10):
			var h: bool = hl != null and is_same(r, hl)
			var row := [_cell(str(i + 1), "", h), _cell(rankName(r), "", h), _cell(str(r.get("s", 0)), "pts", h), _cell(str(r.get("w", 0)), "", h)]
			if mo:
				var md := Tx.t("2 jog." if r.get("m") == "2J" else "1 jog.") + (Tx.t(" · fácil") if r.get("e") else "") + (Tx.f(" · %s cont.", [r.get("c")]) if r.get("c") else "")
				row += [_cell(md, "mo", h), _cell(Tx.data(str(r.get("t", ""))), "mo", h)]
			rows.append(row)
			i += 1
	else:
		var row := [_cell(""), _cell(Tx.t("Nenhum recorde ainda"))]
		for k in cols - 2: row.append(_cell(""))
		rows.append(row)
	_fill(el, rows, cols)

static func bestTable(el = null):
	var m := {}
	for r in rank:
		var ns: Array = [r.get("n1", "") if r.get("n1", "") else Tx.t("J1"), r.get("n2", "") if r.get("n2", "") else Tx.t("J2")] if r.get("m") == "2J" else [r.get("n1", "") if r.get("n1", "") else Tx.t("J1")]
		for n in ns:
			var k: String = str(n).strip_edges().to_lower()
			var b = m.get(k)
			if b == null or r.s > b.s: m[k] = {"n": str(n).strip_edges(), "s": r.s, "w": r.w}
	var l: Array = m.values()
	l.sort_custom(func(a, b): return a.s > b.s)
	var rows := [[_cell("#", "th"), _cell(Tx.t("Nome"), "th"), _cell(Tx.t("Melhor"), "th"), _cell(Tx.t("Onda"), "th")]]
	if l.size():
		var i := 0
		for b in l:
			rows.append([_cell(str(i + 1)), _cell(b.n), _cell(str(b.s), "pts"), _cell(str(b.w))])
			i += 1
	else:
		rows.append([_cell(""), _cell("—"), _cell(""), _cell("")])
	_fill(el, rows, 4)

static func saveRank():
	rank.sort_custom(func(a, b): return a.s > b.s)
	rank = rank.slice(0, 10)
	Save.set_v("rank", rank)

static func finalOver():
	var rec: bool = G.score >= int(Save.get_v("hi", 0)) and G.score > 0
	Save.set_v("hi", G.hi)
	N["fin"].text = str(G.score)
	N["rec"].text = Tx.t("Novo recorde!") if rec else Tx.f("Recorde: %s", [G.hi])
	rankNew = null
	var nm = Save.get_v("names", ["", ""])
	if not (nm is Array) or nm.size() < 2: nm = ["", ""]
	if G.score > 0 and (rank.size() < 10 or G.score > rank[rank.size() - 1].s):
		var d := Time.get_date_dict_from_system()
		rankNew = {"s": G.score, "w": G.wave, "m": "2J" if G.NP == 2 else "1J", "e": bool(G.cfg.easy), "c": G.contUsed,
			"t": "%02d/%02d/%02d" % [d.day, d.month, d.year % 100], "n1": nm[0] if nm[0] else ""}
		if G.NP == 2: rankNew.n2 = nm[1] if nm[1] else ""
		rank.append(rankNew); saveRank()
	N["nomes"].visible = rankNew != null
	N["nm2l"].visible = G.NP == 2
	N["nm1t"].text = Tx.t("J1" if G.NP == 2 else "Nome")
	N["nm1"].text = str(nm[0]) if nm[0] else ""
	N["nm2"].text = str(nm[1]) if nm[1] else ""
	rankTable(N["rankOver"], rankNew)
	Core.setState("over")
	if G.state != "over": on_state("over")
	# no celular o teclado virtual cobriria a tela: o foco vai para "Jogar de novo" e o nome se toca para editar
	if rankNew != null and not _mobile():
		N["nm1"].grab_focus(); N["nm1"].select_all()
	else: N["again"].grab_focus()

static func nameInput():
	if rankNew == null: return
	rankNew.n1 = N["nm1"].text.strip_edges()
	if G.NP == 2: rankNew.n2 = N["nm2"].text.strip_edges()
	Save.set_v("rank", rank)
	var old = Save.get_v("names", ["", ""])
	Save.set_v("names", [N["nm1"].text.strip_edges(), N["nm2"].text.strip_edges() if G.NP == 2 else (old[1] if old is Array and old.size() > 1 else "")])
	rankTable(N["rankOver"], rankNew)

static func openRank():
	rankTable(N["rankTab"]); bestTable(N["bestTab"])
	Core.setState("rank")
	if G.state != "rank": on_state("rank")   # (Core ainda stub)
	N["rankOk"].grab_focus()

static func saveCfg():
	Save.set_v("cfg", G.cfg)

static func _snd_cfg() -> void:
	if Snd.has_method("cfg_changed"): Snd.call("cfg_changed")

static func toggleSound():
	G.cfg.sound = not G.cfg.sound
	if not G.cfg.sound: Snd.set_laser(false)
	saveCfg(); _snd_cfg(); syncUI()

static func toggleMusic():
	G.cfg.music = not G.cfg.music
	saveCfg(); _snd_cfg(); syncUI()

static func fullscreen():
	var w := DisplayServer.window_get_mode()
	if w == DisplayServer.WINDOW_MODE_FULLSCREEN or w == DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	else:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
	syncFs()

static func syncUI():
	if N.is_empty(): return
	var pf: String = G.cfg.perf
	var nomes := ["leve", "média", "alta"]
	N["perf"].text = Tx.t({"leve": "Qualidade gráfica: leve", "medio": "Qualidade gráfica: média", "completo": "Qualidade gráfica: alta"}[pf]) if pf in ["leve", "medio", "completo"] else Tx.f("Qualidade gráfica: automática (%s)", [Tx.t(nomes[clampi(Q.level(), 0, 2)])])
	N["lang"].text = ("Language: " if Tx.en() else "Idioma: ") + Tx.NOMES[Tx.lang()]
	N["perfInfo"].text = Tx.t({"leve": "Para aparelhos simples: sem brilho extra nem efeitos caros", "medio": "Equilíbrio entre beleza e desempenho", "completo": "Todos os efeitos (aparelhos mais rápidos)"}.get(pf, "Ajusta sozinha conforme o desempenho do aparelho"))
	if N.has("perfP"): N["perfP"].text = Tx.t({"leve": "Gráfico: leve", "medio": "Gráfico: médio", "completo": "Gráfico: pesado"}.get(pf, "Gráfico: automático"))
	N["vib"].text = Tx.t("Vibração: ligada" if G.cfg.get("vibrar", true) else "Vibração: desligada")
	N["snd"].text = Tx.t("Efeitos: ligados" if G.cfg.sound else "Efeitos: desligados")
	N["mus"].text = Tx.t("Música: ligada" if G.cfg.music else "Música: desligada")
	N["dif"].text = Tx.t("Dificuldade: fácil" if G.cfg.easy else "Dificuldade: normal")
	N["difInfo"].visible = bool(G.cfg.easy)
	Snd.vol_changed()
	N["volM"].set_value_no_signal(float(G.cfg.get("volM", 0.8)))
	N["volS"].set_value_no_signal(float(G.cfg.get("volS", 0.8)))
	N["gl"].set_value_no_signal(float(G.cfg.glow))
	N["lw"].set_value_no_signal(float(G.cfg.line))

static func syncFs():
	if N.is_empty(): return
	var w := DisplayServer.window_get_mode()
	var t := Tx.t("Sair da tela cheia" if (w == DisplayServer.WINDOW_MODE_FULLSCREEN or w == DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN) else "Tela cheia")
	N["fs"].text = t; N["fs2"].text = t

# ===================================================================== telas e estado
const _DEFAULT := {"menu": "play", "pause": "resume", "over": "again", "cont": "contSim", "rank": "rankOk", "ctl": "ctlOk", "ajustes": "ajOk", "ajuda": "hlpOk"}

## chamado pelo Core.setState(s) — mostra a tela certa (o que o setState do original fazia no DOM)
static func on_state(s = null) -> void:
	if N.is_empty(): return
	s = str(s)
	if Inp.cfgOpen:
		Inp.learn = null; Inp.cfgOpen = false; set_learn_btn(null)
	if s != "menu": sub = ""
	var shown: String = sub if (s == "menu" and sub != "") else s
	for id in sections: sections[id].visible = id == shown
	_animate_in(shown)
	_dim_for(shown)
	Trans.on_state(s)
	var playing: bool = s == "play"
	N["pb"].visible = playing
	N["tbomb"].visible = false   # 20/12/2026: sem botão Bomba — bomba = dois toques rápidos
	if not _mobile():
		Input.mouse_mode = Input.MOUSE_MODE_HIDDEN if playing else Input.MOUSE_MODE_VISIBLE
	if s == "menu": N["hi1"].text = Tx.f("Recorde: %s", [G.hi]); syncUI(); syncFs()
	if s == "pause": syncFs()
	if playing:
		Inp.up()
		var f := focused()
		if f: f.release_focus()
	elif _DEFAULT.has(shown) and s != "over":
		_focus_later(_DEFAULT[shown])
	if sections.has(shown): sections[shown].scroll_vertical = 0

# ===================================================================== animações das telas
## a tela que aparece entra com um leve deslize/zoom e esmaece de 0 a 1
static func _animate_in(id: String) -> void:
	var pc: Control = panels.get(id)
	if pc == null or not pc.is_inside_tree(): return
	if Trans.splash >= 0.0 and Trans._splash_ok and id == "menu":
		pc.modulate.a = 0.0      # o menu espera a abertura terminar (Ui.intro)
		return
	var tw: Tween = pc.get_meta("tw") if pc.has_meta("tw") else null
	if tw and tw.is_valid(): tw.kill()
	pc.pivot_offset = pc.size / 2.0
	var dim: bool = id != "menu"
	pc.modulate.a = 0.0
	pc.scale = Vector2(0.94, 0.94) if dim else Vector2.ONE
	pc.position.y += 0.0 if dim else 0.0
	tw = pc.create_tween().set_parallel(true).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tw.tween_property(pc, "modulate:a", 1.0, 0.22 if dim else 0.45)
	if dim: tw.tween_property(pc, "scale", Vector2.ONE, 0.26).set_trans(Tween.TRANS_BACK)
	pc.set_meta("tw", tw)

## chamado pelo Trans quando a abertura termina: o menu aparece subindo
static func intro() -> void:
	var pc: Control = panels.get("menu")
	if pc == null or not pc.is_inside_tree(): return
	var tw := pc.create_tween().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tw.tween_property(pc, "modulate:a", 1.0, 0.6).set_delay(0.25)
	pc.set_meta("tw", tw)

## escurecido/desfocado atrás das telas por cima do jogo
static func _dim_for(id: String) -> void:
	if dimmer == null: return
	var want := 0.0
	if id in ["pause", "cont", "over"]: want = 1.0
	elif id in SUBS or id == "rank" or id == "ctl": want = 0.75
	if _dimTw and _dimTw.is_valid(): _dimTw.kill()
	if want <= 0.0:
		dimmer.visible = false
		return
	var blur := Q.level() > 0 and id in ["pause", "cont", "over"]
	dimmer.material = _dimMat if blur else null
	dimmer.color = Color(0, 0, 0, 0.72 if want >= 1.0 else 0.55)
	dimmer.visible = true
	if not dimmer.is_inside_tree(): return
	dimmer.modulate.a = 0.0
	_dimTw = dimmer.create_tween().set_parallel(true)
	_dimTw.tween_property(dimmer, "modulate:a", 1.0, 0.2)
	if blur:
		_dimMat.set_shader_parameter("amt", 0.0)
		_dimTw.tween_method(func(x): _dimMat.set_shader_parameter("amt", x), 0.0, 1.0, 0.3)

## sub-telas do menu (Ajustes, Como jogar)
static func open_sub(id: String) -> void:
	if G.state != "menu": return
	var f := focused()
	_subFrom = ""
	for k in N:
		if N[k] == f: _subFrom = k
	sub = id
	on_state("menu")

static func close_sub() -> void:
	if sub == "": return
	sub = ""
	on_state("menu")
	if _subFrom != "": _focus_later(_subFrom)

static func _focus_later(id: String) -> void:
	var n: Control = N.get(id)
	if n and n.is_inside_tree(): n.call_deferred("grab_focus")

## tela "Continuar?" (showCont do original; o Core chama daqui)
static func show_cont() -> void:
	N["contPts"].text = str(G.score)
	if G.conts == 1: N["contTxt"].text = Tx.f("Volte na onda %s com %s vidas cada — resta 1 continue" if G.SPLIT() else "Volte na onda %s com %s vidas — resta 1 continue", [G.wave, G.VIDAS_F])
	else: N["contTxt"].text = Tx.f("Volte na onda %s com %s vidas cada — restam %s continues" if G.SPLIT() else "Volte na onda %s com %s vidas — restam %s continues", [G.wave, G.VIDAS_F, G.conts])
	Core.setState("cont")
	if G.state != "cont": on_state("cont")
	N["contSim"].grab_focus()

## botão Voltar do Android / controle remoto / Esc nos menus (window.voltarApp do original)
static func voltarApp(pode_sair := true) -> bool:
	var antes := G.state
	var r := _voltar(pode_sair)
	if r and antes != "play": Snd.ui("back")
	return r

static func _voltar(pode_sair := true) -> bool:
	if Inp.cfgOpen:
		if Inp.learn != null:
			Inp.learn = null; set_learn_btn(null); aviso("")
		else: Inp.fecharCtl()
		return true
	if G.state == "menu" and sub != "":
		close_sub(); return true
	match G.state:
		"play": Core.setState("pause"); return true
		"cont": G.conts = 0; finalOver(); return true
		"rank": Core.setState("menu"); return true
		"pause", "over": Core.setState("menu"); return true
	# no menu principal: sai do app (como o WebView do projetor fazia)
	if pode_sair and OS.has_feature("android") and root and root.is_inside_tree():
		root.get_tree().quit()
	return false

## app perdeu o foco / foi para o fundo (window.pausarApp + blur do original)
static func pausarApp() -> void:
	if G.state == "play": Core.setState("pause")
	Snd.music_stop()

static func set_touch(v: bool) -> void:
	touch = v
	if N.has("tbomb"): N["tbomb"].visible = false

static func focused() -> Control:
	if root == null or not root.is_inside_tree(): return null
	return root.get_viewport().gui_get_focus_owner()

static func typing() -> bool:
	return focused() is LineEdit

static func focus_default() -> void:
	var s: String = "ctl" if Inp.cfgOpen else (sub if G.state == "menu" and sub != "" else G.state)
	if _DEFAULT.has(s): _focus_later(_DEFAULT[s])

static func focus_node(id: String) -> void:
	_focus_later(id)

static func _audio() -> void:
	if Snd.has_method("audio"): Snd.call("audio")

# ===================================================================== tela Controle (chamadas pelo Inp)
static func show_ctl(on: bool, from := "menu") -> void:
	sections["ctl"].visible = on
	sections["menu"].visible = not on and from == "menu" and G.state == "menu"
	sections["pause"].visible = not on and from == "pause" and G.state == "pause"
	if on:
		_ctlAdv = false; _sync_ctl_adv()
		sections["menu"].visible = false; sections["pause"].visible = false
		aviso("")
		_animate_in("ctl"); _dim_for("ctl")
	else:
		_animate_in(from if from == "pause" else "menu"); _dim_for(from if from == "pause" else "menu")
		_focus_later("resume" if from == "pause" else "ctlBtn")

static func build_acoes() -> void:
	var g: GridContainer = N["acoes"]
	for c in g.get_children():
		g.remove_child(c); c.queue_free()
	_dots.clear(); _bindLbl.clear()
	_learnBtn = null
	var estreito := _vw() * 100.0 <= 700
	g.columns = 2 if estreito else 3
	for a in Inp.ACOES:
		if a[0] in ["up", "down", "left", "right"]: continue     # direções: ficam no padrão
		var nm := HBoxContainer.new()
		nm.add_theme_constant_override("separation", 8)
		var dot := Panel.new()
		dot.custom_minimum_size = Vector2(12, 12)
		dot.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		dot.add_theme_stylebox_override("panel", _sb(Color(CY, 0.4), 0.0, 0.0, 0, 6, 2))
		nm.add_child(dot)
		var l := _lbl(a[1], 15, TX); l.autowrap_mode = TextServer.AUTOWRAP_OFF
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
		nm.add_child(l)
		_dots[a[0]] = dot
		var bd := _lbl("", 14, YE)
		bd.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
		bd.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bd.custom_minimum_size = Vector2(150, 0)
		if estreito:      # celular em pé: nome em cima, botões atuais embaixo, "Trocar" ao lado
			var cel := VBoxContainer.new()
			cel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			cel.size_flags_vertical = Control.SIZE_SHRINK_CENTER
			cel.add_child(nm); cel.add_child(bd)
			g.add_child(cel)
		else:
			g.add_child(nm); g.add_child(bd)
		_bindLbl[a[0]] = bd
		var bs := HBoxContainer.new()
		bs.add_theme_constant_override("separation", 4)
		for m in [["trocar", "Trocar"]]:
			var b := _btn("", m[1], "small")
			var act: String = a[0]; var mm: String = m[0]
			b.pressed.connect(func(): Inp.acaoClick(act, mm, b))
			bs.add_child(b)
		g.add_child(bs)

static func set_bind(a: String, t: String) -> void:
	var l: Label = _bindLbl.get(a)
	if l == null: return
	l.text = t if t != "" else Tx.t("nenhum")
	l.add_theme_color_override("font_color", YE if t != "" else Color(SUBC, 0.47))

static func set_learn_btn(b) -> void:
	if _learnBtn and is_instance_valid(_learnBtn):
		_learnBtn.set_meta("kind", "small"); _restyle(_learnBtn)
	_learnBtn = b
	if b:
		b.set_meta("kind", "learn"); _restyle(b)

static func aviso(t: String) -> void:
	if N.has("aviso"): N["aviso"].text = t

static func sync_pad_ui() -> void:
	N["pstick"].set_pressed_no_signal(bool(Inp.pad.stick))
	N["pinvx"].set_pressed_no_signal(bool(Inp.pad.invX))
	N["pinvy"].set_pressed_no_signal(bool(Inp.pad.invY))
	N["pdz"].set_value_no_signal(float(Inp.pad.dz))

## refaz o joystick ao vivo (#padVivo) e as listas de eixos quando o controle muda
static func pad_vivo(nome: String, nb: int, na: int, nopts: int) -> void:
	N["padNome"].text = nome
	var v: HFlowContainer = N["padVivo"]
	for c in v.get_children():
		v.remove_child(c); c.queue_free()
	_vivoB.clear(); _vivoA.clear()
	for i in nb:
		var p := PanelContainer.new()
		p.custom_minimum_size = Vector2(34, 30)
		p.add_theme_stylebox_override("panel", _sb(Color(CY, 0.33), 0.0, 0.0, 0, 6, 2))
		var l := _lbl(str(i + 1), 13, Color(SUBC, 0.6)); l.autowrap_mode = TextServer.AUTOWRAP_OFF
		l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		p.add_child(l)
		v.add_child(p)
		_vivoB.append([p, l, false])
	for i in na:
		var p := Panel.new()
		p.custom_minimum_size = Vector2(110, 30)
		p.add_theme_stylebox_override("panel", _sb(Color(CY, 0.33), 0.0, 0.0, 0, 6, 2))
		var l := _lbl(Tx.f("Eixo %s", [i + 1]), 12, Color(SUBC, 0.73)); l.autowrap_mode = TextServer.AUTOWRAP_OFF
		l.set_anchors_preset(Control.PRESET_FULL_RECT)
		l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		p.add_child(l)
		var bar := ColorRect.new()
		bar.color = MG
		bar.size = Vector2(4, 24); bar.position = Vector2(55 - 2, 3)
		p.add_child(bar)
		v.add_child(p)
		_vivoA.append([p, bar])
	for id in ["pax", "pay"]:
		var o: OptionButton = N[id]
		o.clear()
		for i in nopts: o.add_item(Tx.f("Eixo %s", [i + 1]), i)
	N["pax"].select(clampi(int(Inp.pad.ax), 0, nopts - 1))
	N["pay"].select(clampi(int(Inp.pad.ay), 0, nopts - 1))

static func pad_vivo_update(bs: Array, axs: Array, on: Dictionary) -> void:
	for i in mini(bs.size(), _vivoB.size()):
		var it: Array = _vivoB[i]
		if it[2] == bs[i]: continue
		it[2] = bs[i]
		if bs[i]:
			it[0].add_theme_stylebox_override("panel", _sb(YE, 1.0, 0.8, 10, 6, 2))
			it[1].add_theme_color_override("font_color", Color.BLACK)
		else:
			it[0].add_theme_stylebox_override("panel", _sb(Color(CY, 0.33), 0.0, 0.0, 0, 6, 2))
			it[1].add_theme_color_override("font_color", Color(SUBC, 0.6))
	for i in mini(axs.size(), _vivoA.size()):
		_vivoA[i][1].position.x = (0.5 + float(axs[i]) * 0.46) * 110.0 - 2.0
	for a in on:
		var d: Panel = _dots.get(a)
		if d == null: continue
		var lit: bool = on[a]
		if d.get_meta("on", false) == lit: continue
		d.set_meta("on", lit)
		d.add_theme_stylebox_override("panel", _sb(LI, 1.0, 0.8, 8, 6, 2) if lit else _sb(Color(CY, 0.4), 0.0, 0.0, 0, 6, 2))

# ===================================================================== tamanhos (clamp/vw do CSS e @media)
static func _vsize() -> Vector2:
	if root and root.is_inside_tree(): return root.get_viewport().get_visible_rect().size
	return Vector2(G.W, G.H)

static func _vw() -> float: return _vsize().x / 100.0
static func _narrow() -> bool: return _vsize().x <= 600
static func _mobile() -> bool: return OS.has_feature("mobile")

static func relayout() -> void:
	if N.has("menuRow"): N["menuRow"].columns = 3 if G.W > 700.0 else 1
	if root == null: return
	var sz := _vsize()
	var vw := sz.x / 100.0
	for id in sections:
		var sc: ScrollContainer = sections[id]
		var cc: CenterContainer = sc.get_node("cc")
		cc.custom_minimum_size = Vector2(sz.x - 8, sz.y)
		var maxw := 980.0 if id == "ctl" else 860.0
		panels[id].custom_minimum_size = Vector2(minf(maxw, sz.x - 16), 0)
		var st: StyleBoxFlat = panels[id].get_theme_stylebox("panel")
		_pad(st, 24 if sz.x > 600 else 14, 24 if sz.y > 700 else 16)
	for w in _widgets:
		if not is_instance_valid(w): continue
		if w is Button: _restyle(w); continue
		match w.get_meta("h", ""):
			"h1": w.add_theme_font_size_override("font_size", int(clampf(10 * vw, 48, minf(120, sz.y * 0.13))))
			"h2": w.add_theme_font_size_override("font_size", int(clampf(6 * vw, 36, 64)))
			"big": w.add_theme_font_size_override("font_size", int(clampf(7 * vw, 40, 72)))
	var ww: float = Trans._word(Tx.TITULO[0]).w
	h1_size = minf(clampf(10 * vw, 52, minf(118, sz.y * 0.125)), sz.x * 0.86 * 100.0 / maxf(ww, 1.0))
	if sz.x <= 600: h1_size = minf(sz.x * 0.86 * 100.0 / maxf(ww, 1.0), 80.0)
	N["titulo"].custom_minimum_size = Vector2(10, h1_size * 1.98)
	N["subtit"].add_theme_font_size_override("font_size", 16 if sz.x <= 600 else 19)
	N["fs"].visible = not _mobile(); N["fs2"].visible = not _mobile()
	N["toqueInfo"].visible = _mobile() or sz.x <= 600
	# a ajuda do teclado não serve no celular nem em tela estreita
	N["keys"].visible = not _mobile() and sz.x > 600
	N["keys"].add_theme_font_size_override("font_size", 13 if sz.x <= 600 else 14)
	_sync_ctl_adv()
	if Inp.cfgOpen: Inp.renderAcoes()
	if sections["rank"].visible: rankTable(N["rankTab"]); bestTable(N["bestTab"])
	if sections["over"].visible: rankTable(N["rankOver"], rankNew)

# ===================================================================== STUBS de variáveis do original (sem uso no Godot)
static var instEv = null   # botão "Instalar app" (PWA) — não existe no app
