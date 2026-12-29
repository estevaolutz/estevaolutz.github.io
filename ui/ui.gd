class_name Ui
## "TELAS" do original (HTML/CSS) refeitas com nós Control, no mesmo visual: menu, escolha de pista (select),
## pausa, resultado, controles do joystick (ctl), código da pista (codeM), aviso (toast),
## dica do controle (gpHint), botões de pausa/câmera e os controles de toque (ui/touch.gd).
## Tamanhos em px CSS (G.W x G.H). Navegação pelo controle/teclado = navMove/navOk/navBack (espacial, como no JS).

const SKIN := preload("res://ui/skin.gd")
const INK := Color(0.953, 0.925, 1.0)
const MUTED := Color(0.725, 0.659, 0.902)       # #b9a8e6
const SOFT := Color(0.839, 0.784, 1.0)          # #d6c8ff
const CY := Color(0.184, 0.941, 0.784)          # #2ff0c8
const YEL := Color(1.0, 0.882, 0.302)           # #ffe14d
const PINK := Color(1.0, 0.239, 0.498)          # #ff3d7f

static var CT := {open=0, pi=0, cap=null, from='menu'}
static var layer: CanvasLayer
static var root: Control
static var screens := {}
static var cur := ''
static var gpf := false        # foco visível (navegação por controle/teclado), como a classe .gpf do original
static var toast_lbl: PanelContainer
static var toast_t := 0.0
static var hint: PanelContainer
static var pauseBtn: Button
static var camBtn: Button
static var touch: Control
static var W := {}             # widgets por id (como os $('id') do original)

# ---------- fábrica de widgets ----------
static func font(w: int) -> Font: return Cv.font_res(w)

static func btn(text: String, kind := "", fs := 15, minh := 44.0, cb = null) -> Button:
	var b := Button.new(); b.text = Tx.t(text); b.focus_mode = Control.FOCUS_ALL
	b.add_theme_font_override("font", font(600)); b.add_theme_font_size_override("font_size", fs)
	var c := Color.WHITE if kind == 'main' else INK
	for k in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]: b.add_theme_color_override(k, c)
	b.add_theme_color_override("font_disabled_color", MUTED)
	var e := StyleBoxEmpty.new(); e.content_margin_left = 16; e.content_margin_right = 16; e.content_margin_top = 10; e.content_margin_bottom = 10
	for k in ["normal", "hover", "pressed", "focus", "disabled", "hover_pressed"]: b.add_theme_stylebox_override(k, e)
	b.custom_minimum_size.y = minh
	var s = SKIN.new(); s.kind = kind; b.add_child(s); b.set_meta("skin", s)
	if cb != null: b.pressed.connect(func(): gpf_from_pointer(); cb.call())
	b.pressed.connect(func(): Snd.sfx('uiOk'))
	b.mouse_entered.connect(func(): pass)
	return b

static func pad_btn(b: Button, l: float, t: float, r := -1.0, bt := -1.0) -> void:
	var e := StyleBoxEmpty.new(); e.content_margin_left = l; e.content_margin_right = l if r < 0 else r; e.content_margin_top = t; e.content_margin_bottom = t if bt < 0 else bt
	for k in ["normal", "hover", "pressed", "focus", "disabled", "hover_pressed"]: b.add_theme_stylebox_override(k, e)

static func skin(b: Control): return b.get_meta("skin") if b.has_meta("skin") else null
static func set_sel(b: Control, on: bool) -> void:
	var s = skin(b)
	if s: s.sel = on; s.queue_redraw()

static func lbl(text: String, fs := 16, col := INK, w := 400, wrap := false) -> Label:
	var l := Label.new(); l.text = Tx.t(text)
	l.add_theme_font_override("font", font(w)); l.add_theme_font_size_override("font_size", fs); l.add_theme_color_override("font_color", col)
	if wrap: l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l

## texto que não cabe na largura encolhe em vez de ser cortado
static func autofs(c: Control, mx: int, pad := 0.0) -> Control:
	c.clip_text = true; c.set_meta('mx', mx)
	c.resized.connect(func(): _autofs(c, pad)); return c
static func _autofs(c: Control, pad := 0.0) -> void:
	var f := c.get_theme_font('font'); var s: int = c.get_meta('mx')
	while s > 8 and f.get_string_size(c.text, HORIZONTAL_ALIGNMENT_LEFT, -1, s).x > c.size.x - pad: s -= 1
	if c.get_theme_font_size('font_size') != s: c.add_theme_font_size_override('font_size', s)

static func panel_box(maxw: float, pad := 22.0) -> PanelContainer:
	var p := PanelContainer.new()
	var s := StyleBoxFlat.new(); s.bg_color = Color(.028, .018, .075, .80); s.border_color = Color(.65, .55, 1, .28)
	s.set_border_width_all(1); s.set_corner_radius_all(22); s.corner_detail = 12; s.shadow_color = Color(0, 0, 0, .5); s.shadow_size = 34; s.anti_aliasing = true
	s.content_margin_left = pad; s.content_margin_right = pad; s.content_margin_top = pad; s.content_margin_bottom = pad
	p.add_theme_stylebox_override("panel", s)
	p.custom_minimum_size.x = 0; p.set_meta("maxw", maxw)
	return p

static func vbox(gap := 10) -> VBoxContainer:
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", gap); return v
static func hbox(gap := 10) -> HBoxContainer:
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", gap); return h

## tela cheia por cima de tudo, com o conteúdo centralizado (.screen do CSS: padding 16)
static func screen(id: String, content: Control, pad := 16.0) -> Control:
	var s := Control.new(); s.name = id; s.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); s.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := MarginContainer.new(); m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); m.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for k in ["margin_left", "margin_right", "margin_top", "margin_bottom"]: m.add_theme_constant_override(k, int(pad))
	s.add_child(m)
	var c := CenterContainer.new(); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; m.add_child(c)
	c.add_child(content)
	s.visible = false; root.add_child(s); screens[id] = s
	s.set_meta("content", content); s.set_meta("pad", pad)
	return s

# ---------- montagem ----------
static func setup(parent: Node) -> void:
	layer = CanvasLayer.new(); layer.layer = 10; parent.add_child(layer)
	root = Control.new(); root.name = "UI"; root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var th := Theme.new(); th.default_font = font(400); th.default_font_size = 16; root.theme = th
	for sb in ["HScrollBar", "VScrollBar"]:
		var g := StyleBoxFlat.new(); g.bg_color = Color(138 / 255.0, 92 / 255.0, 1, .45); g.set_corner_radius_all(3)
		var gh := StyleBoxFlat.new(); gh.bg_color = Color(1, 61 / 255.0, 127 / 255.0, .7); gh.set_corner_radius_all(3)
		var bgs := StyleBoxFlat.new(); bgs.bg_color = Color(0, 0, 0, 0)
		if sb == "HScrollBar": bgs.content_margin_top = 3; bgs.content_margin_bottom = 3
		else: bgs.content_margin_left = 3; bgs.content_margin_right = 3
		th.set_stylebox("grabber", sb, g); th.set_stylebox("grabber_highlight", sb, gh); th.set_stylebox("grabber_pressed", sb, gh); th.set_stylebox("scroll", sb, bgs); th.set_stylebox("scroll_focus", sb, bgs)
	layer.add_child(root)
	touch = (load("res://ui/touch.gd") as GDScript).new(); root.add_child(touch)
	_menu(); _champ(); _des(); _select(); _pause(); _results(); _ctl()
	# botões de pausa e câmera (#pauseBtn, #camBtn)
	pauseBtn = btn('II', '', 15, 36, func(): pause(not G.paused)); pad_btn(pauseBtn, 14, 4); root.add_child(pauseBtn); pauseBtn.visible = false
	skin(pauseBtn).modulate.a = .62
	camBtn = btn('CAM', '', 13, 36, func(): Race.toggleCock(0)); pad_btn(camBtn, 12, 4); root.add_child(camBtn); camBtn.visible = false
	skin(camBtn).modulate.a = .62
	# dica do controle e aviso
	hint = PanelContainer.new(); var hs := StyleBoxFlat.new(); hs.bg_color = Color(12 / 255.0, 6 / 255.0, 32 / 255.0, .75); hs.border_color = Color(138 / 255.0, 92 / 255.0, 1, .45); hs.set_border_width_all(1); hs.set_corner_radius_all(999)
	hs.content_margin_left = 14; hs.content_margin_right = 14; hs.content_margin_top = 4; hs.content_margin_bottom = 4; hint.add_theme_stylebox_override("panel", hs)
	var hr := RichTextLabel.new(); hr.bbcode_enabled = true; hr.fit_content = true; hr.autowrap_mode = TextServer.AUTOWRAP_OFF; hr.scroll_active = false
	hr.add_theme_font_override("normal_font", font(400)); hr.add_theme_font_override("bold_font", font(700)); hr.add_theme_font_size_override("normal_font_size", 13); hr.add_theme_font_size_override("bold_font_size", 13)
	hr.add_theme_color_override("default_color", SOFT)
	hr.text = Tx.t('Controle: direcional navega · [b][color=#ff6bff]X[/color][/b] confirma · [b][color=#7df9ff]Triângulo[/color][/b] volta')
	hr.mouse_filter = Control.MOUSE_FILTER_IGNORE; hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hint.add_child(hr); root.add_child(hint); hint.visible = false
	toast_lbl = PanelContainer.new(); var ts := StyleBoxFlat.new(); ts.bg_color = Color(12 / 255.0, 6 / 255.0, 32 / 255.0, .86); ts.border_color = PINK; ts.set_border_width_all(1); ts.set_corner_radius_all(10)
	ts.content_margin_left = 16; ts.content_margin_right = 16; ts.content_margin_top = 8; ts.content_margin_bottom = 8; toast_lbl.add_theme_stylebox_override("panel", ts)
	toast_lbl.add_child(lbl('', 16)); root.add_child(toast_lbl); toast_lbl.visible = false; toast_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.resized.connect(relayout)
	root.get_viewport().gui_focus_changed.connect(func(_c): pass)
	showScreen('menu'); relayout()
	var t := Timer.new(); t.wait_time = .05; t.autostart = true; root.add_child(t); t.timeout.connect(_tick)

static func _tick() -> void:
	if toast_t > 0:
		toast_t -= .05
		if toast_t <= 0: toast_lbl.visible = false
	_place_fixed(); _fit()
	if cur == 'select' and W.has("shipPrev"): W.shipPrev.queue_redraw()

static func _place_fixed() -> void:
	pauseBtn.position = Vector2(G.W / 2 - pauseBtn.size.x / 2, 10)
	camBtn.position = Vector2(G.W / 2 + 46, 10)
	hint.position = Vector2(G.W / 2 - hint.size.x / 2, G.H - hint.size.y - 10)
	toast_lbl.position = Vector2(G.W / 2 - toast_lbl.size.x / 2, 18)

static func toast(t: String) -> void:
	(toast_lbl.get_child(0) as Label).text = Tx.t(t); toast_lbl.reset_size(); toast_lbl.visible = true; toast_t = 2.2; _place_fixed()

# ---------- menu ----------
static func _menu() -> void:
	var box := vbox(0); box.custom_minimum_size.x = 0
	var title = (load("res://ui/title.gd") as GDScript).new(); W.title = title; box.add_child(title)
	var p := lbl('Vinte e cinco pistas em cinco mundos, com loopings, saltos e saca-rolhas. Corra de nave contra o computador ou contra alguém do seu lado.', 16, SOFT, 400, true)
	p.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; p.custom_minimum_size.x = 420; W.menuP = p
	var pm := MarginContainer.new(); pm.add_theme_constant_override("margin_top", 12); pm.add_theme_constant_override("margin_bottom", 24); pm.add_child(p); W.menuPM = pm
	var pc := CenterContainer.new(); pc.add_child(pm); box.add_child(pc)
	var all := vbox(12); all.custom_minimum_size.x = 320; W.menuAll = all
	var col := GridContainer.new(); W.menuCol = col
	var bs := [btn('Correr', 'main', 18, 52, func(): champW = -1; G.mode = 'select'; renderSelect(); showScreen('select')),
		btn('Campeonato', '', 18, 52, func(): showScreen('champ')),
		btn('Desafio da semana', '', 18, 52, func(): openDes()),
		btn('Controles', '', 18, 52, func(): openCtl('menu'))]
	var tg := GridContainer.new(); W.menuTop = tg      # par de botões: no celular Correr | Desafio; no computador Campeonato | Desafio
	all.add_child(bs[0]); all.add_child(tg); all.add_child(col); tg.add_child(bs[2]); col.add_child(bs[1]); col.add_child(bs[3])
	W.menuBtns = bs
	W.fsBtn = btn('Tela cheia', '', 18, 52, func(): toggleFs()); col.add_child(W.fsBtn)
	W.sndBtn = btn('Som: ligado', '', 18, 52, func(): _toggle_snd()); col.add_child(W.sndBtn)
	W.gfxBtn = btn('', '', 18, 52, func(): _toggle_gfx()); col.add_child(W.gfxBtn)
	W.menuBtns.append_array([W.fsBtn, W.sndBtn, W.gfxBtn]); W.fsBtn.visible = not OS.has_feature("mobile") and not G.ISTOUCH
	var par: Button = bs[1] if W.fsBtn.visible else bs[0]; par.get_parent().remove_child(par); tg.add_child(par); tg.move_child(par, 0)
	col.add_child(vol_row('m')); col.add_child(vol_row('f'))
	W.langBtn = btn('', '', 18, 52, func(): _toggle_lang()); W.langBtn.text = ('Language: ' if Tx.en() else 'Idioma: ') + Tx.NOMES[Tx.lang()]; col.add_child(W.langBtn)
	W.menuBtns.append(W.langBtn)
	for b in W.menuBtns: b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var cc := CenterContainer.new(); cc.add_child(all); box.add_child(cc)
	screen('menu', box)
	_labels()

static func _labels() -> void:
	W.sndBtn.text = Tx.t('Som: ligado' if G.sound else 'Som: desligado')
	var p: String = str(G.cfg.get("perf", "auto"))
	W.gfxBtn.text = Tx.f('Gráficos: %s', [Tx.t({auto='automático', leve='leve', medio='médio', completo='completo'}.get(p, 'automático')) + ((' (' + Tx.t(Q.nome()) + ')') if p == 'auto' else '')])
	fsLabel()

static func _toggle_snd() -> void:
	G.sound = 0 if G.sound else 1; Save.set_v('cf_snd', G.sound); _labels()
	if not G.sound: Snd.engineOff()
	Snd.musicLevel()

static func _toggle_gfx() -> void:
	var order := ['auto', 'completo', 'medio', 'leve']; var p: String = str(G.cfg.get("perf", "auto"))
	G.cfg.perf = order[(order.find(p) + 1) % 4]; Save.set_v('cf_cfg', G.cfg); G._apply_perf(); _labels()
	if W.has("pGfx"): W.pGfx.text = W.gfxBtn.text

## troca o idioma: guarda e monta as telas de novo, com o foco no mesmo botão
static func _toggle_lang() -> void:
	Tx.troca(); remonta.call_deferred()
static func remonta() -> void:
	var pai := layer.get_parent(); pai.remove_child(layer); layer.queue_free()
	W = {}; screens = {}; _pv = {}; _dots = {}
	setup(pai); setTouch(); focusEl(W.langBtn, gpf)

## .vol: "Música − ▮▮▮▮▮▮▮▯▯▯ +"
static func vol_row(k: String) -> Control:
	var row := hbox(8); row.alignment = BoxContainer.ALIGNMENT_CENTER
	var l := lbl('Música' if k == 'm' else 'Efeitos', 14, SOFT); l.custom_minimum_size.x = 64; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; row.add_child(l)
	var bar = Control.new(); bar.custom_minimum_size = Vector2(9 * 10 + 3 * 9, 18)
	var dec := btn('−', 'vb', 18, 36, func(): _vol(k, -1)); pad_btn(dec, 10, 2); dec.custom_minimum_size.x = 40
	var inc := btn('+', 'vb', 18, 36, func(): _vol(k, 1)); pad_btn(inc, 10, 2); inc.custom_minimum_size.x = 40
	bar.draw.connect(func():
		var val := G.volM if k == 'm' else G.volF
		for i in 10:
			var r := Rect2(i * 12, 0, 9, 18)
			if i < val:
				bar.draw_rect(r.grow(2), Color(CY.r, CY.g, CY.b, .25)); bar.draw_rect(r, CY)
			else:
				var sb := StyleBoxFlat.new(); sb.bg_color = Color(0, 0, 0, 0); sb.border_color = Color.html('#8a5cff'); sb.set_border_width_all(1); sb.set_corner_radius_all(2); bar.draw_style_box(sb, r))
	row.add_child(dec); row.add_child(bar); row.add_child(inc)
	if not W.has("volbars"): W.volbars = []
	W.volbars.append(bar)
	return row

static func _vol(k: String, dv: int) -> void:
	if k == 'm':
		G.volM = clampi(G.volM + dv, 0, 10); G.music = G.volM > 0; Save.set_v('cf_vm', G.volM)
	else:
		G.volF = clampi(G.volF + dv, 0, 10); Save.set_v('cf_vf', G.volF); Snd.setFx()
		Snd.sfx('click')
	Snd.musicLevel()
	for b in W.volbars: b.queue_redraw()

# ---------- escolha de pista ----------
const SEGS := {gm=[['race', 'Corrida'], ['elim', 'Eliminação'], ['tt', 'Relógio'], ['battle', 'Batalha']], players=[[1, '1'], [2, '2']], ai=[[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7']],
	laps=[[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7'], [8, '8'], [9, '9']], diff=[[0, 'Fácil'], [1, 'Normal'], [2, 'Difícil']], auto=[[1, 'Sim'], [0, 'Não']],
	tauto=[[1, 'Sim'], [0, 'Não']], dir=[['tilt', 'Inclinação'], ['setas', 'Setas na tela']], sens=[[0, 'Baixa'], [1, 'Média'], [2, 'Alta']],
	ship1=[], ship2=[], col1=[], col2=[]}      # naves e cores vêm de Ships.NAMES e Race.CORES

static func seg(k: String, wrap := true) -> Container:
	var s: Container
	if wrap:
		s = HFlowContainer.new(); s.add_theme_constant_override("h_separation", 4); s.add_theme_constant_override("v_separation", 4)
	else:
		s = HBoxContainer.new(); s.add_theme_constant_override("separation", 4)
	s.set_meta("k", k)
	if not W.has("segs"): W.segs = []
	W.segs.append(s)
	return s

static func _cfg_row(text: String, k: String, full: bool) -> Control:
	var s := seg(k, full)
	if full:
		var v := vbox(4); v.add_child(lbl(text, 14)); v.add_child(s); return v
	var h := hbox(8); var l := lbl(text, 14); l.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(l); h.add_child(s)
	s.size_flags_horizontal = Control.SIZE_SHRINK_END
	return h

# ---------- cartões da escolha: um clique passa para o próximo valor (pedido de 23/12/2026) ----------
static func _card_grid() -> GridContainer:
	var g := GridContainer.new(); g.columns = 2
	for k in ["h_separation", "v_separation"]: g.add_theme_constant_override(k, 8)
	g.size_flags_horizontal = Control.SIZE_EXPAND_FILL; return g
static func _opts(k: String) -> Array:
	if k.begins_with('ship'): return range(Ships.N).map(func(i): return [i, Ships.NAMES[i]])
	if k.begins_with('col'): return range(Race.CORES.size()).map(func(i): return [i, Race.CORES[i][0]])
	return SEGS[k]
static func _card(text: String, k: String) -> Button:
	var b := btn('', '', 14, 0, func(): _next(k)); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var v := vbox(0); v.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.alignment = BoxContainer.ALIGNMENT_CENTER; v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); b.add_child(v)
	var a := lbl(text, 12, MUTED); a.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; autofs(a, 12); v.add_child(a)
	var c := lbl('', 22, INK, 700); c.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; autofs(c, 22); v.add_child(c)
	var sk = skin(b); sk.radius = 12
	if not W.has("cards"): W.cards = {}
	W.cards[k] = [b, c]; return b
## próximo valor, dando a volta; os dois jogadores nunca ficam com a mesma nave nem com a mesma cor
static func _next(k: String) -> void:
	var o := _opts(k); var i := 0
	for q in o.size(): if str(o[q][0]) == str(G.cfg.get(k)): i = q
	for q in o.size():
		i = (i + 1) % o.size()
		if not _taken_by_other(k, o[i][0]): break
	G.cfg[k] = o[i][0]; _uniq(k); Save.set_v('cf_cfg', G.cfg); renderCfg()
static func _taken_by_other(k: String, v) -> bool:
	if int(G.cfg.players) < 2 or not (k.begins_with('ship') or k.begins_with('col')): return false
	return int(G.cfg.get(k.left(-1) + ('2' if k.ends_with('1') else '1'), -1)) == int(v)
static func _uniq(_k: String) -> void:
	if int(G.cfg.players) < 2: return
	for p in ['ship', 'col']:
		if int(G.cfg[p + '1']) == int(G.cfg[p + '2']): G.cfg[p + '2'] = (int(G.cfg[p + '2']) + 1) % _opts(p + '2').size()

## campeonato: um cartão por mundo
static func _champ() -> void:
	var p := panel_box(560); var v := vbox(12); p.add_child(v)
	v.add_child(lbl('Campeonato', 26, INK, 700)); v.add_child(lbl('Escolha o mundo: as 5 pistas dele em sequência, com pontos.', 15, MUTED, 400, true))
	for w in Tema.MUNDOS.size():
		var ts := Race.champTracks(w)
		if ts.is_empty(): continue
		var b := btn(Tema.MUNDOS[w], '', 18, 50, func(): champW = w; G.mode = 'select'; renderCfg(); showScreen('select')); b.add_theme_color_override("font_color", Color.html(Tema.MUNDO_COR[w])); v.add_child(b); W.champBtns = W.get('champBtns', []) + [b]
	v.add_child(btn('Voltar', 'ghost', 15, 42, func(): goMenu()))
	screen('champ', p)

## desafio da semana: pista, nave e regra sorteadas pela data
static func _des() -> void:
	var p := panel_box(620, 18); var v := vbox(8); p.add_child(v)
	var h := hbox(12); v.add_child(h); var a := vbox(0); a.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(a)
	a.add_child(lbl('Desafio da semana', 26, INK, 700)); W.desSem = lbl('', 14, MUTED); a.add_child(W.desSem)
	var md := Control.new(); md.custom_minimum_size = Vector2(56, 60); md.draw.connect(func(): Metas.desenha(md, Vector2(28, 38), 17, Desafio.medalha(int(Desafio.feito().l)) if Desafio.feito() != null else 0)); h.add_child(md); W.desMd = md
	var g := hbox(14); v.add_child(g)
	var mp := Control.new(); mp.custom_minimum_size = Vector2(190, 120); mp.draw.connect(func(): _des_map(mp)); g.add_child(mp); W.desMap = mp
	var t := vbox(4); t.size_flags_horizontal = Control.SIZE_EXPAND_FILL; t.alignment = BoxContainer.ALIGNMENT_CENTER; g.add_child(t)
	W.desPista = lbl('', 22, INK, 700); W.desNave = lbl('', 15, SOFT); W.desRg = lbl('', 18, YEL, 700); W.desRt = lbl('', 14, SOFT, 400, true)
	for l in [W.desPista, W.desNave, W.desRg, W.desRt]: t.add_child(l)
	W.desRes = lbl('', 15, CY, 400, true); v.add_child(W.desRes)
	var row := hbox(8); v.add_child(row)
	var b := btn('Largar!', 'main', 18, 46, func(): Desafio.largar()); var c := btn('Voltar', 'ghost', 15, 46, func(): navBack())
	for q in [b, c]: q.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(q)
	screen('des', p)
static func openDes() -> void:
	var d := Desafio.dados(); var p: Dictionary = Trk.PRESETS[d.pista]; var f := Desafio.faltam(); var o = Desafio.feito(); var sg := Desafio.seguidas(); var n := Desafio.voltas(d); var w := Tema.mundo(p)
	W.desSem.text = (Tx.t('Último dia') if f == 1 else Tx.f('Faltam %s dias', [f])) + (' · ' + Tx.f('%s semanas seguidas com medalha', [sg]) if sg > 1 else '')
	W.desPista.text = Tx.t(p.name); W.desPista.add_theme_color_override("font_color", Color.html(Tema.MUNDO_COR[w])); W.desNave.text = Tx.f('%s · nave %s · %s volta' if n == 1 else '%s · nave %s · %s voltas', [Tx.t(Tema.MUNDOS[w]), Tx.t(Ships.NAMES[d.nave]), n])
	W.desRg.text = Tx.t(Desafio.REGRAS[d.rg][0]); W.desRt.text = Tx.t(Desafio.REGRAS[d.rg][1])
	W.desRes.text = Tx.t('Chegue entre os três primeiros para ganhar a medalha.') if o == null else Tx.f('Seu melhor: %s lugar, %s · %s tentativa' if int(o.n) == 1 else 'Seu melhor: %s lugar, %s · %s tentativas', [Tx.pos(int(o.l)), Hud.fmt(o.t), int(o.n)])
	W.desMd.queue_redraw(); W.desMap.queue_redraw(); showScreen('des')
static func _des_map(cn: Control) -> void:
	var t: Dictionary = Trk.PRESETS[Desafio.dados().pista]; var key: String = t.name + '|' + ",".join(t.pieces)
	if not _minis.has(key): var T := Trk.trackDecor(Trk.buildTrack(t.pieces)); _minis[key] = [T.mini, T.L]
	var hi := Vector2(.01, .01); var pts := PackedVector2Array(); var wc := Color.html(Tema.MUNDO_COR[Tema.mundo(t)])
	for p in _minis[key][0]: hi = hi.max(p.abs())
	var ms := minf((cn.size.x - 14) / 2 / hi.x, (cn.size.y - 14) / 2 / hi.y)
	for p in _minis[key][0]: pts.append(cn.size / 2 + p * ms)
	pts.append(pts[0]); cn.draw_polyline(pts, Color(wc, .22), 8, true); cn.draw_polyline(pts, wc, 2.2, true); cn.draw_circle(pts[0], 4, Color.WHITE, true, -1, true)

## mundo do campeonato que vai começar: a tela de escolha mostra só a nave e as opções (23/12/2026). -1 = corrida avulsa
static var champW := -1
static func _select() -> void:
	var p := panel_box(1280, 14); W.selPanel = p
	var grid := GridContainer.new(); grid.columns = 3; grid.add_theme_constant_override("h_separation", 18); grid.add_theme_constant_override("v_separation", 10); p.add_child(grid); W.selGrid = grid
	# pistas
	var tr := vbox(8); W.selTr = tr
	W.h2tr = lbl('Escolha a pista', 20, INK, 700); tr.add_child(W.h2tr)
	W.worlds = HFlowContainer.new(); W.worlds.add_theme_constant_override("h_separation", 6); W.worlds.add_theme_constant_override("v_separation", 6); tr.add_child(W.worlds)
	var tl := GridContainer.new(); tl.add_theme_constant_override("h_separation", 8); tl.add_theme_constant_override("v_separation", 8); tl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tr.add_child(tl); W.tl = tl
	W.selInfo = lbl('', 13, MUTED, 400, true); tr.add_child(W.selInfo)
	# nave
	var sh := vbox(7); W.selSh = sh
	W.h2sh = lbl('Nave', 20, INK, 700); sh.add_child(W.h2sh)
	var prev = Control.new(); prev.custom_minimum_size = Vector2(0, 140); prev.draw.connect(func(): _drawShipPrev(prev)); sh.add_child(prev); W.shipPrev = prev
	var sg := _card_grid(); sh.add_child(sg)
	for q in [['Nave', 'ship1'], ['Cor', 'col1'], ['Nave J2', 'ship2'], ['Cor J2', 'col2']]: sg.add_child(_card(q[0], q[1]))
	# corrida
	var cf := vbox(7); W.selCf = cf
	W.h2cf = lbl('Corrida', 20, INK, 700); cf.add_child(W.h2cf)
	var cg := _card_grid(); cf.add_child(cg)
	for q in [['Voltas', 'laps'], ['Adversários', 'ai'], ['Modo', 'gm'], ['Dificuldade', 'diff'], ['Jogadores', 'players'], ['Acelerar sozinho', 'auto'], ['Acelerar sozinho', 'tauto']]: cg.add_child(_card(q[0], q[1]))
	W.goRace = btn('Largar!', 'main', 18, 44, func():
		if champW >= 0: Race.startChamp(champW); return
		var t: Dictionary = G.allTracks()[G.selIdx]; G.raceDef = {name=t.name, pieces=t.pieces}; Race.startRace(G.raceDef, {from='select'}))
	W.goRace.size_flags_horizontal = Control.SIZE_EXPAND_FILL; cf.add_child(W.goRace)
	var row := hbox(8)
	var back := btn('Voltar', 'ghost', 15, 40, func(): navBack())
	for b in [back]:
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; pad_btn(b, 12, 8); row.add_child(b)
	cf.add_child(row)
	grid.add_child(tr); grid.add_child(sh); grid.add_child(cf)
	for z in [tr, sh, cf]: z.set_meta("navz", 1)
	screen('select', p, 10)

static var _minis := {}
## mundo da pista escolhida
static func world_of(t: Dictionary) -> int: return Tema.mundo(t)

static func _render_worlds(all: Array, cw: int) -> void:
	var fo := root.get_viewport().gui_get_focus_owner(); var had: bool = fo != null and W.worlds.is_ancestor_of(fo)
	for c in W.worlds.get_children(): W.worlds.remove_child(c); c.queue_free()
	var names: Array = Tema.MUNDOS.duplicate(); var cnt := []; cnt.resize(names.size()); cnt.fill(0)
	for t in all: cnt[world_of(t)] += 1
	for k in names.size():
		if cnt[k] == 0: continue
		var b := btn(names[k], '', 13 if not _short() else 12, 34 if not _short() else 28, func():
			for i in all.size():
				if world_of(all[i]) == k: G.selIdx = i; break
			renderSelect(); _show_behind())
		pad_btn(b, 13 if not _short() else 9, 4); set_sel(b, k == cw)
		if k != cw and k < Tema.MUNDO_COR.size(): b.add_theme_color_override("font_color", Color.html(Tema.MUNDO_COR[k]))
		W.worlds.add_child(b)
		if had and k == cw: focusEl(b, gpf)

## o lugar da pista escolhida aparece correndo atrás do painel (com um respiro, para não travar enquanto se navega)
static var _sb_n := 0
static func _show_behind() -> void:
	_sb_n += 1; var n := _sb_n
	await root.get_tree().create_timer(.45).timeout
	if n != _sb_n or cur != 'select': return
	var t: Dictionary = G.allTracks()[G.selIdx]
	if G.race != null and G.race.demo and G.race.def.name == t.name: return
	Race.startRace({name=t.name, pieces=t.pieces}, {demo=1}); G.mode = 'select'

static func renderSelect() -> void:
	var all := G.allTracks()
	if G.selIdx >= all.size(): G.selIdx = 0
	var tl: GridContainer = W.tl; var cw := world_of(all[G.selIdx])
	var fo := root.get_viewport().gui_get_focus_owner(); var had: bool = fo != null and tl.is_ancestor_of(fo)
	_render_worlds(all, cw)
	for c in tl.get_children(): tl.remove_child(c); c.queue_free()
	for i in all.size():
		var t: Dictionary = all[i]
		if world_of(t) != cw: continue
		var key: String = t.name + '|' + ",".join(t.pieces)
		if not _minis.has(key):
			var T := Trk.trackDecor(Trk.buildTrack(t.pieces)); _minis[key] = [T.mini, T.L]
		var mini: PackedVector2Array = _minis[key][0]; var L: float = _minis[key][1]
		var b := btn('', 'tc', 14, 0, func(): G.selIdx = i; renderSelect(); _show_behind())
		pad_btn(b, 6, 6)
		var v := vbox(2); v.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); v.offset_left = 6; v.offset_top = 6; v.offset_right = -6; v.offset_bottom = -6
		var cn := Control.new(); cn.custom_minimum_size.y = _card_h(); cn.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var seli := i == G.selIdx; var md := Metas.ganha(t)
		cn.draw.connect(func():
			var hi := Vector2(.01, .01)
			for p in mini: hi = hi.max(p.abs())
			var ms := minf((cn.size.x - 10) / 2 / hi.x, (cn.size.y - 8) / 2 / hi.y); var c0 := cn.size / 2      # cabe inteira no cartão
			var pts := PackedVector2Array()
			for p in mini: pts.append(c0 + p * ms)
			if pts.size(): pts.append(pts[0])
			var wc: Color = Color.html(Tema.MUNDO_COR[cw]) if cw < Tema.MUNDO_COR.size() else PINK; var col := wc if seli else wc.darkened(.38)
			cn.draw_polyline(pts, Color(wc, .25), 5, true); cn.draw_polyline(pts, col, 1.6, true)
			if mini.size(): cn.draw_circle(c0 + mini[0] * ms, 2.5, Color.WHITE, true, -1, true)
			var q := 6.5 if _short() else 9.0; Metas.desenha(cn, Vector2(cn.size.x - q * 1.4, q * 1.4), q, md, false))
		v.add_child(cn)
		var nm := lbl(t.name, 14 if not _short() else 12, INK, 700); autofs(nm, 14 if not _short() else 12); v.add_child(nm)
		var sm := lbl(str(roundi(L)) + ' m', 12 if not _short() else 11, MUTED); v.add_child(sm)
		b.add_child(v)
		b.custom_minimum_size = Vector2(0, _card_h() + (40 if not _short() else 34) + 12)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		set_sel(b, seli)
		tl.add_child(b)
		if seli and had: focusEl(b, gpf)
	renderCfg(); relayout()

## descrição e recorde da pista escolhida, para o número de voltas marcado
static func _sel_info() -> void:
	var all := G.allTracks(); var t: Dictionary = all[clampi(G.selIdx, 0, all.size() - 1)]; var rec = G.rec_get(t, 'race', int(G.cfg.laps))
	if G.cfg.gm == 'tt' and Metas.tempo(t, 3) > 0:      # no Relógio, as metas da pista (valem pela melhor volta)
		var mv := Metas.melhor(t); W.selInfo.text = Tx.f('Medalhas pela melhor volta: ouro %s, prata %s, bronze %s.', [Hud.fmt(Metas.tempo(t, 3)), Hud.fmt(Metas.tempo(t, 2)), Hud.fmt(Metas.tempo(t, 1))]) + (Tx.f(' A sua: %s.', [Hud.fmt(mv)]) if mv > 0 else ''); return
	W.selInfo.text = Tx.t(str(t.get("desc", ''))) + (Tx.f(' Recorde: %s (%s, %s volta).' if int(rec.laps) == 1 else ' Recorde: %s (%s, %s voltas).', [Hud.fmt(rec.t), Tx.t(rec.who), rec.laps]) if rec != null else '')

static func renderCfg() -> void:
	var ph := Inp.phone()      # celular sem joystick: um jogador só, com o acelerador automático dele
	if ph: G.cfg.players = 1
	_uniq('')
	for k in W.cards:
		var b: Button = W.cards[k][0]; var c: Label = W.cards[k][1]; b.custom_minimum_size.y = 50 if _short() else 64
		for e in _opts(k): if str(e[0]) == str(G.cfg.get(k)): c.text = Tx.t(e[1])
		c.set_meta('mx', 17 if _short() else 22)
		if c.size.x > 0: _autofs(c)
		c.add_theme_color_override("font_color", Color.html(Race.CORES[int(G.cfg[k]) % Race.CORES.size()][1]) if k.begins_with('col') else INK)
	W.cards.players[0].visible = not ph; W.cards.auto[0].visible = not ph; W.cards.tauto[0].visible = ph
	for k in ['ship2', 'col2']: W.cards[k][0].visible = int(G.cfg.players) > 1
	W.selTr.visible = champW < 0; W.cards.gm[0].visible = champW < 0; W.h2cf.text = Tx.t('Corrida') if champW < 0 else Tx.f('Campeonato: %s', [Tx.t(Tema.MUNDOS[champW])])
	_sel_info()
	for s in W.segs:
		var k: String = s.get_meta("k")
		for c in s.get_children(): c.queue_free()
		for e in SEGS[k]:
			var v = e[0]
			var b := btn(e[1], 'on', 14 if not _short() else 12, 34 if not _short() else 30, func():
				G.cfg[k] = v; Save.set_v('cf_cfg', G.cfg); renderCfg()
				if k in ['dir', 'sens', 'tauto']: controls_changed.call_deferred())
			pad_btn(b, 9 if not _short() else 6, 5 if not _short() else 3); b.custom_minimum_size.x = 34 if not _short() else 28
			var sk = skin(b); sk.radius = 8; sk.kind = ''; sk.sel = str(G.cfg.get(k)) == str(v)
			s.add_child(b)

## vitrine das naves: a própria malha da corrida girando num mundo 3D separado
static var _pv := {}
static func _drawShipPrev(cv: Control) -> void:
	if cur != 'select': return
	if _pv.is_empty():
		var sv := SubViewport.new(); sv.own_world_3d = true; sv.transparent_bg = true; sv.msaa_3d = Viewport.MSAA_4X; cv.add_child(sv)
		var c3 := Camera3D.new(); sv.add_child(c3); c3.fov = 30; c3.look_at_from_position(Vector3(0, 5.2, 15), Vector3(0, .1, 0)); c3.current = true
		var sh := []
		for p in 2:
			var mi := MeshInstance3D.new(); mi.material_override = Solid._mat("ship"); sv.add_child(mi)
			mi.material_override.set_shader_parameter("key_dir", Vector3(.4, .8, .6)); mi.material_override.set_shader_parameter("key_col", Color(1, .75, .85)); mi.material_override.set_shader_parameter("sky_col", Color.html('#4a1470'))
			var lm := MeshInstance3D.new(); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color.html(Race.hcol(p)); lm.material_override = m; mi.add_child(lm); sh.append(mi)
		_pv = {sv=sv, sh=sh}
		var tr := TextureRect.new(); tr.texture = sv.get_texture(); tr.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_SCALE; tr.mouse_filter = Control.MOUSE_FILTER_IGNORE; tr.show_behind_parent = true; cv.add_child(tr)
	var w := cv.size.x; var h := cv.size.y; var n := int(G.cfg.players)
	var k := float(cv.get_window().size.y) / maxf(1, G.H); var sz := Vector2i(maxi(16, int(w * k)), maxi(16, int(h * k)))
	if _pv.sv.size != sz: _pv.sv.size = sz
	_pv.sv.render_target_update_mode = SubViewport.UPDATE_ONCE
	var half := tan(deg_to_rad(15)) * 15.9 * w / maxf(1, h)
	for p in 2:
		var mi: MeshInstance3D = _pv.sh[p]; mi.visible = p < n
		if p >= n: continue
		var idx := int(G.cfg.get('ship' + str(p + 1), 0)) % Ships.N; var M: Dictionary = Rd.models()[idx]
		if mi.mesh != M.mesh:
			mi.mesh = M.mesh; var V := PackedVector3Array()
			for l in M.L:
				if l[2] != 1: V.append(l[0]); V.append(l[1])
			var ar := []; ar.resize(Mesh.ARRAY_MAX); ar[Mesh.ARRAY_VERTEX] = V; var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_LINES, ar); (mi.get_child(0) as MeshInstance3D).mesh = am
		mi.material_override.set_shader_parameter("col", Color.html(Race.hcol(p))); ((mi.get_child(0) as MeshInstance3D).material_override as StandardMaterial3D).albedo_color = Color.html(Race.hcol(p))
		var x := 0.0 if n == 1 else (half * .5 if p else -half * .5); var s := minf(1.0, half / n / 5.4)
		mi.transform = Transform3D(Basis(Vector3.UP, Time.get_ticks_msec() / 1700.0 + p * 1.3).scaled(Vector3.ONE * s), Vector3(x, .5, 0))
		var t := Tx.f('J%s · %s', [p + 1, Tx.t(Rd.MNAMES[idx])]) if n > 1 else Tx.t(Rd.MNAMES[idx])
		var f := font(600); var tw := f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x; var cx := w * (.5 if n == 1 else (.75 if p else .25))
		cv.draw_string(f, Vector2(cx - tw / 2, h - 5), t, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color.html(Race.hcol(p)))

static func _short() -> bool: return G.H <= 640
static func _narrow() -> bool: return G.W <= 700
static func _card_h() -> float:
	if _narrow(): return 44.0
	if _short(): return 34.0
	return 76.0

# ---------- pausa ----------
static func _pause() -> void:
	var p := panel_box(340)
	var v := vbox(10); v.custom_minimum_size.x = 296; p.add_child(v); W.pauseV = v
	var g := GridContainer.new(); W.pauseG = g
	for k in ["h_separation", "v_separation"]: g.add_theme_constant_override(k, 10)
	var h := lbl('Pausa', 26, INK, 700); h.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(h)
	v.add_child(btn('Continuar', 'main', 15, 44, func(): pause(false)))
	v.add_child(g)
	g.add_child(btn('Reiniciar corrida', '', 15, 44, func(): Race.startRace(G.raceDef, {from=G.race.from})))
	g.add_child(btn('Controles', '', 15, 44, func(): openCtl('pause')))
	W.pCam = btn('Câmera: externa', '', 15, 44, func(): Race.toggleCock(0)); g.add_child(W.pCam)
	W.pFs = btn('Tela cheia', '', 15, 44, func(): toggleFs()); g.add_child(W.pFs); W.pFs.visible = W.fsBtn.visible
	W.pGfx = btn(W.gfxBtn.text, '', 15, 44, func(): _toggle_gfx()); g.add_child(vol_row('m')); g.add_child(vol_row('f')); g.add_child(W.pGfx)
	for c in g.get_children(): c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_child(btn('Sair da corrida', '', 15, 44, func():
		G.paused = false
		if G.champ != null:
			G.champ = null; goMenu(); return
		leaveRace()))
	screen('pause', p)
	camLabel()

static func camLabel() -> void:
	if W.has("pCam"): W.pCam.text = Tx.t('Câmera: cockpit' if Race.cockOf(0) else 'Câmera: externa')

# ---------- resultado ----------
static func _results() -> void:
	var p := panel_box(520); W.resPanel = p
	var v := vbox(6); p.add_child(v)
	var ht := hbox(10); v.add_child(ht); W.resT = lbl('Resultado', 26, INK, 700); W.resT.size_flags_horizontal = Control.SIZE_EXPAND_FILL; ht.add_child(W.resT)
	var md := Control.new(); md.custom_minimum_size = Vector2(44, 44); md.draw.connect(func(): Metas.desenha(md, Vector2(22, 28), 13, int(md.get_meta('m', 0)))); ht.add_child(md); W.resMd = md
	W.resRec = lbl('', 14, MUTED, 400, true); v.add_child(W.resRec)
	W.resTab = hbox(24); v.add_child(W.resTab)
	var row := hbox(10)
	W.rAgain = btn('Correr de novo', 'main', 15, 44, func():
		if G.champ != null:
			if G.champ.done: Race.startChamp(G.champ.w); return
			G.champ.i += 1; G.raceDef = Race.champTracks()[G.champ.i]; Race.startRace(G.raceDef, {from='champ'}); return
		Race.startRace(G.raceDef, {from=G.race.from}))
	W.rBack = btn('Voltar', '', 15, 44, func():
		if G.champ != null:
			G.champ = null; goMenu(); return
		leaveRace())
	row.add_child(W.rAgain); row.add_child(W.rBack); v.add_child(row)
	screen('results', p)

static func showResults() -> void:
	G.mode = 'results'; Snd.engineOff(); Snd.TEMPO = 128; Snd.musicLevel(); var R: Dictionary = G.race
	var all: Array
	if R.gm == 'elim':
		all = R.racers.filter(func(o): return not o.out); var e: Array = R.elim.duplicate(); e.reverse(); all.append_array(e)
	elif R.gm == 'battle':
		all = R.racers.duplicate()
		all.sort_custom(func(a, b):
			var x: float = a.out - b.out
			if x: return x < 0
			if a.out and b.out and b.outT != a.outT: return b.outT - a.outT < 0
			if b.lives != a.lives: return b.lives - a.lives < 0
			return Race.prog(b) - Race.prog(a) < 0)
	else:
		var fin: Array = R.order.filter(func(r): return not r.dnf); var rest: Array = R.racers.filter(func(r): return not fin.has(r))
		rest.sort_custom(func(a, b):
			if a.dnf != b.dnf: return a.dnf < b.dnf
			return Race.prog(b) < Race.prog(a))
		all = fin + rest
	var key := G.rec_key(R.def, R.gm, R.laps); var recMsg := ''
	var bh: Array = R.order.filter(func(r): return r.human and not r.dnf); bh.sort_custom(func(a, b): return a.ft < b.ft)
	var bestH = bh[0] if bh.size() else null
	var old = G.rec_get(R.def, R.gm, R.laps)
	if (R.gm == 'race' or R.gm == 'tt') and R.des == null and bestH != null and (old == null or bestH.ft < old.t):
		G.records[key] = {t=bestH.ft, laps=R.laps, who=bestH.name}; Save.set_v('cf_rec', G.records); recMsg = Tx.f('Novo recorde da pista: %s (%s)', [Hud.fmt(bestH.ft), Tx.t(bestH.name)])
	elif old != null and R.des == null and (R.gm == 'race' or R.gm == 'tt'): recMsg = Tx.f('Recorde da pista: %s — %s', [Hud.fmt(old.t), Tx.t(old.who)])
	var hm: Array = R.racers.filter(func(r): return r.human)
	var gmn := Tx.t({race='Corrida', elim='Eliminação', tt='Contra o relógio', battle='Batalha'}[R.gm])
	if R.gm == 'tt': W.resT.text = Tx.t('Chegou a tempo!' if hm.any(func(h): return not h.dnf) else 'Tempo esgotado')
	elif hm.size() == 1: W.resT.text = Tx.t('Vitória!') if all.find(hm[0]) == 0 else Tx.f('%s lugar', [Tx.pos(all.find(hm[0]) + 1)])
	else: W.resT.text = Tx.t('Resultado')
	var rows := []
	for i in all.size():
		var r: Dictionary = all[i]
		var c4 := ''
		if R.gm == 'elim': c4 = Tx.t('eliminado' if r.out else 'vencedor')
		elif R.gm == 'battle': c4 = Tx.t('fora') if r.out else '◆'.repeat(maxi(0, r.lives))
		else: c4 = Tx.t('sem tempo') if r.dnf else (Hud.fmt(r.ft) if r.fin else '—')
		rows.append([Tx.pos(i + 1), r.col, Tx.t(r.name), Tx.f('melhor %s', [Hud.fmt(r.best)]) if r.best else '', c4, r.human])
	var champRows := []
	if G.champ != null:
		for i in all.size():
			var r: Dictionary = all[i]; var k: String = r.name
			if not G.champ.pts.has(k): G.champ.pts[k] = {p=0, c=r.col, h=r.human}
			G.champ.pts[k].p += Race.PTS[i] if i < Race.PTS.size() else 0
		var st: Array = []
		for n in G.champ.pts: st.append([n, G.champ.pts[n]])
		st.sort_custom(func(a, b): return a[1].p > b[1].p)
		recMsg = Tx.f('Campeonato %s — corrida %s de %s · %s', [Tx.t(Tema.MUNDOS[G.champ.w]), G.champ.i + 1, Race.champTracks().size(), Tx.t(R.def.name)])
		champRows.append(null)
		for i in st.size(): champRows.append([Tx.pos(i + 1), st[i][1].c, Tx.t(st[i][0]), '', Tx.f('%s pts', [st[i][1].p]), st[i][1].h])
		if G.champ.i >= Race.champTracks().size() - 1:
			G.champ.done = 1; W.resT.text = Tx.f('Campeão: %s', [Tx.t(st[0][0])])
			var pod := []
			for i in mini(3, st.size()): pod.append(Tx.pos(i + 1) + ' ' + Tx.t(st[i][0]) + ' (' + Tx.f('%s pts', [st[i][1].p]) + ')')
			recMsg = Tx.f('Pódio: %s', [' · '.join(pod)])
	else: recMsg = ((gmn + (' · ' if recMsg != '' else '')) if R.gm != 'race' else '') + recMsg
	W.resMd.visible = false
	if R.gm == 'tt' and R.humans == 1 and Metas.tempo(R.def, 3) > 0:
		var mv := float(R.own.t) if R.own != null else 0.0; var m := Metas.medalha(R.def, mv); W.resMd.visible = true; W.resMd.set_meta('m', m)
		if m > R.md0: W.resT.text = Tx.t(['', 'Medalha de bronze!', 'Medalha de prata!', 'Medalha de ouro!'][m])
		recMsg = (Tx.f('Sua melhor volta: %s. ', [Hud.fmt(mv)]) if mv > 0 else '') + (Tx.t('Você tem o ouro desta pista.') if m == 3 else Tx.f(['Falta para o bronze: %s.', 'Falta para a prata: %s.', 'Falta para o ouro: %s.'][m], [Hud.fmt(Metas.tempo(R.def, m + 1)) if mv <= 0 else Tx.dec("%.2f" % (mv - Metas.tempo(R.def, m + 1))) + ' s']))
	elif R.des != null:
		var h0: Dictionary = hm[0]; var lg := all.find(h0) + 1; W.resMd.visible = true; W.resMd.set_meta('m', Desafio.medalha(lg)); var nv := Desafio.guarda(R.des, lg, h0.ft); var o: Dictionary = Desafio.feito(R.des.sem)
		var rgn := Tx.t(Desafio.REGRAS[R.des.rg][0]); recMsg = Tx.f('Desafio da semana · %s. Seu melhor até agora!', [rgn]) if nv else Tx.f('Desafio da semana · %s. Seu melhor: %s lugar, %s', [rgn, Tx.pos(int(o.l)), Hud.fmt(o.t)])
	W.resMd.queue_redraw(); W.resRec.text = recMsg
	for c in W.resTab.get_children(): c.queue_free()
	var tab := vbox(0); tab.size_flags_horizontal = Control.SIZE_EXPAND_FILL; W.resTab.add_child(tab)
	W.resPanel.set_meta('maxw', 940 if champRows.size() else 520); relayout()
	if champRows.size(): rows.push_front(['Esta corrida'])
	for rr in rows + champRows:
		if rr != null and rr.size() == 1:
			var l0 := lbl(rr[0], 16, CY); var m0 := MarginContainer.new(); m0.add_theme_constant_override('margin_left', 8); m0.add_child(l0); tab.add_child(m0); continue
		if rr == null:
			tab = vbox(0); tab.size_flags_horizontal = Control.SIZE_EXPAND_FILL; W.resTab.add_child(tab)
			var l := lbl('Classificação do campeonato', 16, CY); var m := MarginContainer.new(); m.add_theme_constant_override("margin_left", 8); m.add_child(l)
			tab.add_child(m); continue
		var col := YEL if rr[5] else INK
		var nm := RichTextLabel.new(); nm.bbcode_enabled = true; nm.fit_content = true; nm.scroll_active = false; nm.autowrap_mode = TextServer.AUTOWRAP_OFF
		nm.add_theme_font_override("normal_font", font(400)); nm.add_theme_font_size_override("normal_font_size", 16); nm.add_theme_color_override("default_color", col)
		nm.text = "[color=" + rr[1] + "]■[/color] " + str(rr[2]).replace("[", "(")
		var l4 := lbl(rr[4], 16, col); l4.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		tab.add_child(trow([lbl(rr[0], 16, col), nm, lbl(rr[3], 16, col), l4], [34, -1, 0, 90], Vector2(8, 3 if _short() else 7)))
	W.rAgain.text = Tx.t(('Novo campeonato' if G.champ.done else 'Próxima pista ▶') if G.champ != null else 'Correr de novo')
	W.rBack.text = Tx.t(('Menu' if G.champ.done else 'Abandonar campeonato') if G.champ != null else ('Voltar ao desafio' if R.des != null else 'Escolher pista'))
	if G.champ != null and G.champ.done: Snd.sfx('finish')
	showScreen('results'); setTouch()

# ---------- controles do joystick ----------
static func _ctl() -> void:
	var p := panel_box(1040, 18); W.ctlPanel = p
	var v := vbox(8); p.add_child(v)
	var ph := vbox(8); W.ctlPhone = ph; v.add_child(ph)
	ph.add_child(lbl('Controles do celular', 26, INK, 700))
	var dr := _cfg_row('Direção', 'dir', false); dr.visible = not Inp.WEB; ph.add_child(dr); W.sensR = _cfg_row('Sensibilidade da inclinação', 'sens', false); ph.add_child(W.sensR)
	var tb := Control.new(); tb.custom_minimum_size.y = 26; tb.draw.connect(func():      # mostra ao vivo quanto o aparelho está inclinado
		var w := tb.size.x; var x := Inp.tilt()
		tb.draw_rect(Rect2(0, 10, w, 6), Color(.54, .36, 1, .3)); tb.draw_rect(Rect2(w / 2 - 1, 5, 2, 16), SOFT); tb.draw_circle(Vector2(w / 2 + x * (w / 2 - 10), 13), 10, CY, true, -1, true))
	ph.add_child(tb); W.tiltBar = tb
	ph.add_child(_cfg_row('Acelerar sozinho', 'tauto', false))
	ph.add_child(lbl('No navegador a direção é pelas setas na tela. No automático a nave também freia sozinha nas curvas fechadas. Com um joystick ligado, os controles dele aparecem aqui.' if Inp.WEB else 'Segure o celular deitado e gire como um volante. No automático a nave também freia sozinha nas curvas fechadas. Com um joystick ligado, os controles dele aparecem aqui.', 14, MUTED, 400, true))
	var outer := v; v = vbox(8); W.ctlJoy = v; outer.add_child(v)
	var row := hbox(10); row.add_child(lbl('Controles do joystick', 22, INK, 700)); W.ctlP = seg('_ctlP', false); W.segs.erase(W.ctlP); row.add_child(W.ctlP)
	W.ctlPad = OptionButton.new(); W.ctlPad.size_flags_horizontal = Control.SIZE_EXPAND_FILL; W.ctlPad.add_theme_font_override("font", font(400)); W.ctlPad.add_theme_font_size_override("font_size", 15)
	_style_input(W.ctlPad)
	W.ctlPad.item_selected.connect(func(i): padCfg_pc().pad = W.ctlPad.get_item_id(i) - 1; Inp.savePad())
	row.add_child(W.ctlPad); v.add_child(row)
	W.ctlMsg = lbl('', 14, YEL, 400, true); v.add_child(W.ctlMsg)
	W.ctlTab = GridContainer.new(); W.ctlTab.columns = 2; W.ctlTab.add_theme_constant_override('h_separation', 18); W.ctlTab.add_theme_constant_override('v_separation', 0); v.add_child(W.ctlTab)
	var dzr := hbox(10); W.ctlDzR = dzr; dzr.size_flags_horizontal = Control.SIZE_EXPAND_FILL; dzr.add_child(lbl('Zona morta', 15)); W.ctlDz = seg('_dz', false); W.segs.erase(W.ctlDz); dzr.add_child(W.ctlDz)
	v.add_child(lbl('Escolha um quadro e aperte o botão que quer usar. Esc cancela, Backspace apaga.', 13, MUTED, 400, true))
	var r2 := hbox(10); r2.add_child(dzr)
	W.ctlDef = btn('Restaurar padrão', '', 15, 44, func(): var pc := padCfg_pc(); Inp.padCfg.p[CT.pi] = {pad=pc.pad, dz=.2, map=Inp.DEFMAP()}; Inp.savePad(); CT.cap = null; renderCtl()); r2.add_child(W.ctlDef)
	r2.add_child(btn('Pronto', 'main', 15, 44, func(): closeCtl()))
	outer.add_child(r2)
	screen('ctl', p)

static func padCfg_pc() -> Dictionary: return Inp.padCfg.p[CT.pi]
## celular sem joystick mostra só os controles do celular; os botões da corrida acompanham o que foi escolhido
static func controls_changed() -> void:
	if not W.has("ctlPhone"): return
	var ph := Inp.phone()
	W.ctlPhone.visible = ph; W.ctlJoy.visible = not ph; W.ctlDef.visible = not ph; W.ctlDzR.visible = not ph; W.ctlPanel.set_meta('maxw', 720 if ph else 1040); W.sensR.visible = Inp.tilting(); W.tiltBar.visible = Inp.tilting()
	if cur == 'select' or cur == 'ctl': renderCfg()
	relayout()
static func openCtl(from: String) -> void:
	renderCfg(); controls_changed()
	CT.open = 1; CT.from = from; CT.cap = null; renderCtl(); showScreen('ctl')
static func closeCtl() -> void:
	CT.open = 0; CT.cap = null
	showScreen('pause' if CT.from == 'pause' else 'menu')

static var _dots := {}
static func renderCtl() -> void:
	var pc := padCfg_pc()
	for c in W.ctlP.get_children(): c.queue_free()
	for i in 2:
		var b := btn(['Jogador 1', 'Jogador 2'][i], '', 14, 34, func(): CT.pi = i; CT.cap = null; renderCtl())
		pad_btn(b, 9, 5); set_sel(b, CT.pi == i); W.ctlP.add_child(b)
	var op: OptionButton = W.ctlPad; op.clear()
	op.add_item(Tx.f('Automático (%sº controle conectado)', [CT.pi + 1]), 0)
	var all := Inp.pads()
	for g in all: op.add_item(Tx.f('Controle %s: %s', [g + 1, Input.get_joy_name(g).left(46)]), g + 1)
	if pc.pad >= 0 and not all.has(int(pc.pad)): op.add_item(Tx.f('Controle %s (desconectado)', [pc.pad + 1]), pc.pad + 1)
	op.select(op.get_item_index(int(pc.pad) + 1))
	var tb: GridContainer = W.ctlTab
	var fo := root.get_viewport().gui_get_focus_owner(); var fk = fo.get_meta('ck') if fo != null and fo.has_meta('ck') else null      # o foco continua no quadro que acabou de mudar
	for c in tb.get_children(): tb.remove_child(c); c.queue_free()
	_dots.clear()
	var half := ceili(Inp.ACTS.size() / 2.0); var acts := []      # lê de cima para baixo, em duas colunas
	for i in half:
		acts.append(Inp.ACTS[i])
		if i + half < Inp.ACTS.size(): acts.append(Inp.ACTS[i + half])
	for a in acts:
		var k: String = a[0]
		var h := hbox(8); var dot = Control.new(); dot.custom_minimum_size = Vector2(16, 16); dot.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		dot.draw.connect(func():
			var on: bool = dot.get_meta("on", false)
			if on: dot.draw_circle(Vector2(8, 8), 12, Color(CY.r, CY.g, CY.b, .25)); dot.draw_circle(Vector2(8, 8), 8, CY)
			else: dot.draw_arc(Vector2(8, 8), 7.5, 0, TAU, 24, Color(138 / 255.0, 92 / 255.0, 1, .45), 1, true))
		_dots[k] = dot; h.add_child(dot); var nl := lbl(a[1], 15); nl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(nl)
		var cells: Array = [h]
		for sl in 2:
			var cap = CT.cap != null and CT.cap.act == k and CT.cap.slot == sl
			var b := btn('aperte…' if cap else Inp.bLabel(pc.map[k][sl]), 'cap' if cap else '', 13, 32 if _short() else 38, func(): startCap(k, sl))
			pad_btn(b, 6, 4); autofs(b, 13, 13); b.set_meta('ck', k + str(sl)); cells.append(b)
			if fk == k + str(sl): (func(): if is_instance_valid(b) and b.is_inside_tree(): focusEl(b, gpf)).call_deferred()
		var cw := (minf(1040, G.W - G.SL - G.SR - 32) - 54) / 2 * .305
		var rw := trow(cells, [-1, cw, cw], Vector2(4, 3)); rw.size_flags_horizontal = Control.SIZE_EXPAND_FILL; tb.add_child(rw)
	for c in W.ctlDz.get_children(): c.queue_free()
	for dz in [.1, .2, .3, .4]:
		var b := btn(str(roundi(dz * 100)) + '%', '', 14, 34, func(): pc.dz = dz; Inp.savePad(); renderCtl())
		pad_btn(b, 9, 5); set_sel(b, is_equal_approx(float(pc.dz), dz)); W.ctlDz.add_child(b)
	W.ctlMsg.text = Tx.t('Aperte um botão ou mova o analógico no controle…') if CT.cap != null else (Tx.f('%s controle(s) conectado(s). As bolinhas acendem quando a ação é acionada.', [all.size()]) if all.size() else Tx.t('Nenhum controle detectado — aperte qualquer botão do controle para ele aparecer.'))

static func startCap(act: String, slot: int) -> void:
	var base := {}
	for g in Inp.pads():
		var bs := []
		for i in 17: bs.append(Inp.pressed(g, i))
		var ax := []
		for i in 4: ax.append(Inp.axis(g, i))
		base[g] = {b=bs, a=ax}
	CT.cap = {act=act, slot=slot, base=base, t=Time.get_ticks_msec()}; renderCtl()

static func capPoll() -> void:
	if CT.cap == null or Time.get_ticks_msec() - CT.cap.t < 250: return
	var pc := padCfg_pc()
	for g in Inp.pads():
		if pc.pad >= 0 and g != pc.pad: continue
		var bs: Dictionary = CT.cap.base.get(g, {b=[], a=[]}); var got := ''
		for i in 17:
			if got == '' and Inp.pressed(g, i) and not (i < bs.b.size() and bs.b[i]): got = 'b' + str(i)
		if got == '':
			for i in 4:
				var v := Inp.axis(g, i)
				if got == '' and absf(v) > .6 and absf(v - (bs.a[i] if i < bs.a.size() else 0.0)) > .5: got = 'a' + str(i) + ('+' if v > 0 else '-')
		if got != '':
			pc.map[CT.cap.act][CT.cap.slot] = got; CT.cap = null; Inp.savePad(); Snd.sfx('click'); renderCtl(); return

static func ctlLive() -> void:
	if W.tiltBar.is_visible_in_tree(): W.tiltBar.queue_redraw(); return
	var pc := padCfg_pc(); var gp := Inp.padFor(CT.pi)
	for k in _dots:
		var on := Inp.aVal(gp, k, pc) > .3
		if _dots[k].get_meta("on", false) != on:
			_dots[k].set_meta("on", on); _dots[k].queue_redraw()

static func _style_input(c: Control) -> void:
	var ns := StyleBoxFlat.new(); ns.bg_color = Color(5 / 255.0, 3 / 255.0, 15 / 255.0, .8); ns.border_color = Color(138 / 255.0, 92 / 255.0, 1, .45); ns.set_border_width_all(1); ns.set_corner_radius_all(8)
	ns.content_margin_left = 10; ns.content_margin_right = 10; ns.content_margin_top = 8; ns.content_margin_bottom = 8
	var fs: StyleBoxFlat = ns.duplicate(); fs.border_color = PINK
	for k in ["normal", "pressed", "disabled"]: c.add_theme_stylebox_override(k, ns)
	for k in ["hover", "focus", "hover_pressed"]: c.add_theme_stylebox_override(k, fs)
	c.add_theme_color_override("font_color", INK); c.add_theme_color_override("font_hover_color", INK); c.add_theme_color_override("font_focus_color", INK); c.add_theme_color_override("font_pressed_color", INK)
	c.custom_minimum_size.y = 40

## linha de tabela com a borda de baixo do CSS (td{border-bottom:1px solid rgba(138,92,255,.25)})
static func trow(cells: Array, widths: Array, pad := Vector2(8, 7)) -> PanelContainer:
	var p := PanelContainer.new(); var s := StyleBoxFlat.new(); s.bg_color = Color(0, 0, 0, 0); s.border_color = Color(138 / 255.0, 92 / 255.0, 1, .25); s.border_width_bottom = 1
	s.content_margin_left = pad.x; s.content_margin_right = pad.x; s.content_margin_top = pad.y; s.content_margin_bottom = pad.y; p.add_theme_stylebox_override("panel", s)
	var h := hbox(int(pad.x * 2)); p.add_child(h)
	for i in cells.size():
		var c: Control = cells[i]
		if widths[i] > 0: c.custom_minimum_size.x = widths[i]
		else: c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		h.add_child(c)
	return p

static func typing() -> bool:
	var f := root.get_viewport().gui_get_focus_owner() if root else null
	return f is LineEdit or f is TextEdit

# ---------- telas ----------
static func showScreen(id: String) -> void:
	cur = id
	for k in screens: screens[k].visible = k == id
	if id == 'select': W.shipPrev.queue_redraw()
	relayout()
	if id != '':
		var c: Control = screens[id]
		var first = _find_btn(c, true)
		if first == null: first = _find_btn(c, false)
		if first != null and (not G.ISTOUCH or Inp.pads().size()):
			focusEl(first, gpf)
	else:
		var f := root.get_viewport().gui_get_focus_owner()
		if f: f.release_focus()

static func _find_btn(n: Node, main: bool):
	for c in n.get_children():
		if c is Button and c.is_visible_in_tree() and (not main or (skin(c) != null and skin(c).kind == 'main')): return c
		var r = _find_btn(c, main)
		if r != null: return r
	return null

static func goMenu() -> void:
	Snd.engineOff(); G.mode = 'menu'; showScreen('menu')
	if G.race == null or not G.race.demo: Race.startRace(Trk.PRESETS[G.demoI], {demo=1})
	setTouch()

static func leaveRace() -> void:
	Snd.engineOff()
	if G.race != null and G.race.get('des') != null: goMenu(); openDes(); return
	champW = -1; G.mode = 'select'; renderSelect(); showScreen('select'); Race.startRace(Trk.PRESETS[G.demoI], {demo=1}); G.mode = 'select'
	setTouch()

static func pause(on: bool) -> void:
	if G.mode != 'race' or G.race.demo: return
	G.paused = on; setTouch(); camLabel(); showScreen('pause' if on else ''); Snd.pauseEngines(on); Snd.musicLevel()

static func setTouch() -> void:
	var on: bool = G.mode == 'race' and G.race != null and not G.race.demo
	touch.visible = on and G.ISTOUCH and not G.paused      # esconder solta todos os dedos
	pauseBtn.visible = on and not G.paused; camBtn.visible = on and G.ISTOUCH and not G.paused
	if Inp.WEB: JavaScriptBridge.eval("document.body.classList.toggle('playing',%s)" % str(on and not G.paused).to_lower(), true)      # no site, a página esconde o botão Voltar durante a corrida

## botão Voltar do Android: pausa na corrida; nos menus volta uma tela
static func androidBack() -> void:
	if G.mode == 'race' and G.race != null and not G.race.demo and not G.paused and not CT.open:
		pause(true); return
	navBack()

static func gpHint(on: bool) -> void:
	if hint.visible != on: hint.visible = on

static func isFs() -> bool:
	var m := DisplayServer.window_get_mode()
	return m == DisplayServer.WINDOW_MODE_FULLSCREEN or m == DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN
static func fsLabel() -> void:
	var t := Tx.t('Sair da tela cheia' if isFs() else 'Tela cheia')
	if W.has("fsBtn"): W.fsBtn.text = t
	if W.has("pFs"): W.pFs.text = t
static func toggleFs() -> void:
	if OS.has_feature("mobile"):
		toast('No celular o jogo já ocupa a tela inteira'); return
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if isFs() else DisplayServer.WINDOW_MODE_FULLSCREEN)
	fsLabel()

# ---------- navegação por controle/teclado (navMove espacial do original) ----------
static func gpf_from_pointer() -> void: pass

static func navTargets() -> Array:
	var rootc: Control = screens.get(cur) if cur != '' else null
	if rootc == null: return []
	var out := []
	_collect(rootc, out)
	return out
static func _collect(n: Node, out: Array) -> void:
	for c in n.get_children():
		if (c is Button or c is OptionButton) and c.is_visible_in_tree() and not c.disabled and c.focus_mode != Control.FOCUS_NONE: out.append(c)
		_collect(c, out)

static func focusEl(e: Control, show := true) -> void:
	gpf = show
	e.grab_focus()
	var p := e.get_parent()
	while p != null:
		if p is ScrollContainer: (p as ScrollContainer).ensure_control_visible(e); break
		p = p.get_parent()
	for b in navTargets():
		var s = skin(b)
		if s: s.queue_redraw()

## coluna de um botão (meta "navz"): na escolha de pista há três, e para cima/baixo não se sai da coluna
static func _zone(e: Node):
	while e != null and e != root:
		if e.has_meta("navz"): return e
		e = e.get_parent()
	return null
static func _gap(a0: float, a1: float, b0: float, b1: float) -> float: return maxf(0, maxf(b0 - a1, a0 - b1))

## Direcional nos menus (refeito em 22/12/2026). Cima/baixo: sempre a linha seguinte da mesma coluna, e nela o botão mais próximo.
## Esquerda/direita: o vizinho da mesma linha; no fim da linha, a coluna ao lado.
static func navMove(dx: int, dy: int) -> void:
	var els := navTargets()
	if els.is_empty(): return
	var curf := root.get_viewport().gui_get_focus_owner()
	if not els.has(curf): focusEl(els[0]); return
	if not gpf: focusEl(curf); return
	var a := curf.get_global_rect(); var ac := a.get_center(); var za = _zone(curf); var c := []; var near := 1e9
	for e in els:
		if e == curf or e.is_queued_for_deletion(): continue
		var r: Rect2 = e.get_global_rect(); var rc := r.get_center(); var same: bool = _zone(e) == za
		if dy != 0:
			if not same or (rc.y - ac.y) * dy <= 4: continue
			if _gap(a.position.y, a.end.y, r.position.y, r.end.y) == 0 and absf(rc.y - ac.y) < minf(a.size.y, r.size.y) * .5: continue      # mesma linha
			var g := _gap(a.position.y, a.end.y, r.position.y, r.end.y)
			near = minf(near, g); c.append([e, g, _gap(a.position.x, a.end.x, r.position.x, r.end.x) + absf(rc.x - ac.x) * .3])
		else:
			if (rc.x - ac.x) * dx <= 4: continue
			var pv := _gap(a.position.y, a.end.y, r.position.y, r.end.y)
			if same and pv > 0: continue
			var g := _gap(a.position.x, a.end.x, r.position.x, r.end.x) + (0.0 if same else 1e4)      # outra coluna só no fim da linha
			if same: near = minf(near, g); c.append([e, g, absf(rc.y - ac.y)])
			else:
				var z: Rect2 = _zone(e).get_global_rect() if _zone(e) != null else r
				g = 1e4 + _gap(a.position.x, a.end.x, z.position.x, z.end.x); near = minf(near, g)
				c.append([e, g, (pv + absf(rc.y - ac.y) * .3) * 4 + _gap(a.position.x, a.end.x, r.position.x, r.end.x)])
	var best = null; var bs := 1e9
	for q in c:
		if q[1] <= near + 12 and q[2] < bs: bs = q[2]; best = q[0]
	if best == null: return
	# entre os mundos e as pistas: desce para a pista escolhida e sobe para o mundo dela
	if dy != 0 and cur == 'select':
		if W.worlds.is_ancestor_of(curf) and W.tl.is_ancestor_of(best): best = _sel_child(W.tl, best)
		elif W.tl.is_ancestor_of(curf) and W.worlds.is_ancestor_of(best): best = _sel_child(W.worlds, best)
	focusEl(best); Snd.sfx('uiMove')
static func _sel_child(box: Node, other):
	for b in box.get_children():
		var s = skin(b)
		if s and s.sel: return b
	return other

static func navFix() -> void:
	var t := navTargets(); var f := root.get_viewport().gui_get_focus_owner()
	if t.size() and not t.has(f): focusEl(t[0])

static func navOk() -> void:
	var e := root.get_viewport().gui_get_focus_owner(); var t := navTargets()
	if not t.has(e):
		if t.size(): focusEl(t[0])
		return
	gpf = true
	if e is OptionButton:
		var o := e as OptionButton; o.select((o.selected + 1) % o.item_count); o.item_selected.emit(o.selected); Snd.sfx('uiOk')
	elif e is Button: (e as Button).pressed.emit()
	(func(): navFix()).call_deferred()

static func navBack() -> void:
	Snd.sfx('uiBack')
	if CT.open: closeCtl()
	elif cur == 'pause': pause(false); return
	elif cur == 'results': W.rBack.pressed.emit()
	elif cur == 'select' and champW >= 0: champW = -1; showScreen('champ')
	elif cur in ['select', 'champ', 'des']: goMenu()
	navFix()

# ---------- disposição responsiva (os @media do CSS) ----------
static func relayout() -> void:
	if root == null: return
	var w := G.W - G.SL - G.SR; var h := G.H
	for id in screens:
		var c: Control = screens[id].get_meta("content"); var pd: float = screens[id].get_meta("pad"); var mc: Control = screens[id].get_child(0)
		mc.add_theme_constant_override("margin_left", int(pd + G.SL)); mc.add_theme_constant_override("margin_right", int(pd + G.SR))
		if c.has_meta("maxw"): c.custom_minimum_size.x = minf(c.get_meta("maxw"), w - 32)
	# menu: @media(max-height:760px)
	for b in W.get('champBtns', []): b.custom_minimum_size.y = 36 if h <= 480 else 50
	if W.has("title"):
		var small := h <= 760
		W.title.fs = clampf(h * .07, 34, 60) if small else clampf(w * .09, 40, 84)
		W.title.update_size()
		W.menuPM.add_theme_constant_override("margin_top", 8 if small else 12); W.menuPM.add_theme_constant_override("margin_bottom", 14 if small else 24)
		var low := h <= 700      # celular deitado: duas colunas, sem o texto de apresentação, tudo cabe sem rolar
		W.menuTop.columns = 2 if low else 1; W.menuCol.columns = 2 if low else 1; W.menuAll.custom_minimum_size.x = 560 if low else 320; W.menuPM.visible = not low
		for k in ["h_separation", "v_separation"]: W.menuCol.add_theme_constant_override(k, 8 if small else 12); W.menuTop.add_theme_constant_override(k, 8 if small else 12)
		W.menuAll.add_theme_constant_override("separation", 8 if small else 12); W.title.get_parent().add_theme_constant_override("separation", 10 if low else 0)
		for b in W.menuBtns:
			b.custom_minimum_size.y = 44 if small else 52; b.add_theme_font_size_override("font_size", 16 if small else 18)
		W.menuP.custom_minimum_size.x = minf(420, w - 40)
		if W.has("pauseV"): W.pauseG.columns = 2 if low else 1; W.pauseV.custom_minimum_size.x = 560 if low else 296
	# escolha de pista
	if W.has("selGrid"):
		var g: GridContainer = W.selGrid; var p: PanelContainer = W.selPanel
		var narrow := w <= 700; var short := (h <= 640 or w <= 1050) and not narrow
		var ch := champW >= 0; var avail := minf(820 if ch else 1280, w - 20) - 28
		if narrow:
			g.columns = 1
		else: g.columns = 2 if ch else 3
		for n in [W.h2sh, W.h2cf]: n.visible = not narrow
		W.h2tr.add_theme_font_size_override("font_size", 17 if narrow else (16 if short else 20))
		var r1 := 1.3; var r2 := .85; var r3 := 1.0
		if short: r1 = 1.32; r2 = .78; r3 = .98
		var tot := r1 + r2 + r3
		var cw1 := avail; var cw2 := avail; var cw3 := avail
		if g.columns == 3:
			cw1 = (avail - 36) * r1 / tot; cw2 = (avail - 36) * r2 / tot; cw3 = (avail - 36) * r3 / tot
		g.move_child(W.selTr, 0); g.move_child(W.selSh, 1); g.move_child(W.selCf, 2)
		if ch and not narrow: cw2 = (avail - 18) * .46; cw3 = (avail - 18) * .54
		W.selTr.custom_minimum_size.x = cw1; W.selSh.custom_minimum_size.x = cw2; W.selCf.custom_minimum_size.x = cw3
		var tl: GridContainer = W.tl
		tl.columns = 3
		W.selCf.add_theme_constant_override("separation", 4 if short else 7)
		W.shipPrev.custom_minimum_size.y = 72 if narrow else (90 if short else 140)
		p.custom_minimum_size.x = minf(820 if ch else 1280, w - 20)
	if touch: touch.relayout()
	_place_fixed(); _fit()

## Nenhum menu rola (pedido de 23/12/2026): se o conteúdo não couber na janela, a tela inteira encolhe até caber.
static func _fit() -> void:
	if cur == '' or not screens.has(cur): return
	var s: Control = screens[cur]; var m: Control = s.get_child(0); var need := m.get_combined_minimum_size(); var have := Vector2(G.W, G.H)
	var k := minf(1.0, minf(have.x / maxf(need.x, 1), have.y / maxf(need.y, 1)))
	if absf(m.scale.x - k) > .002 or not m.size.is_equal_approx(have / k):
		m.set_anchors_preset(Control.PRESET_TOP_LEFT); m.position = Vector2.ZERO; m.scale = Vector2(k, k); m.size = have / k
