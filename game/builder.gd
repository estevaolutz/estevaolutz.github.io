class_name Bld
## "CONSTRUTOR" do original: B, bRebuild, bPush, bAdd, renderSeq, iconFor, paleta, openBuilder, drawBuilder,
## arrastar/pinçar/roda para girar e aproximar, Desfazer/Remover/Limpar/Vista de cima/Código, bSave, Correr.

static var B := {pieces=[], sel=-1, undo=[], T=null, yaw=-.9, pitch=.75, zoom=1.0, top=0, ctr=null, name='Minha pista', editing=-1, tc=Vector3.ZERO, tsz=120.0}
static var ui: Control = null
static var W := {}
static var _ptrs := {}

static func bRebuild() -> void:
	B.T = Trk.trackDecor(Trk.buildTrack(B.pieces)); var T: Trk.TrackT = B.T
	var c := Vector3((T.box[0] + T.box[1]) / 2, (T.minY + T.maxY) / 2, (T.box[2] + T.box[3]) / 2); B.tc = c
	B.tsz = maxf(maxf(T.box[1] - T.box[0], T.box[3] - T.box[2]), maxf(T.maxY - T.minY, 120))
	if B.ctr == null: B.ctr = c
	renderSeq()
	var m := roundi(T.L); var cn := roundi(T.connLen)
	var info := str(B.pieces.size()) + ' peças · ' + _milhar(m) + ' m de pista'
	if B.pieces.size(): info += '\n' + ('circuito fechado certinho' if T.closeDist < 2 else 'conexão automática (tracejada): ' + str(cn) + ' m')
	else: info += '\ntoque nas peças abaixo para montar'
	W.bInfo.text = info

static func _milhar(n: int) -> String:
	var s := str(absi(n)); var o := ''
	while s.length() > 3:
		o = '.' + s.right(3) + o; s = s.left(s.length() - 3)
	return ('-' if n < 0 else '') + s + o

static func bPush() -> void:
	B.undo.append(B.pieces.duplicate())
	if B.undo.size() > 80: B.undo.pop_front()

static func bAdd(id: String) -> void:
	bPush(); var at: int = B.pieces.size() if B.sel < 0 else B.sel + 1; B.pieces.insert(at, id); B.sel = -1 if B.sel < 0 else at; bRebuild(); Snd.sfx('click')
	(func():
		var seq: HBoxContainer = W.seq; var i: int = B.pieces.size() - 1 if B.sel < 0 else B.sel
		if i < seq.get_child_count(): W.seqScroll.ensure_control_visible(seq.get_child(i))).call_deferred()

static func renderSeq() -> void:
	var s: HBoxContainer = W.seq
	for c in s.get_children(): c.queue_free()
	for i in B.pieces.size():
		var b := Ui.btn(str(i + 1) + ' · ' + Trk._piece(B.pieces[i]).n, 'chip', 13, 34, func(): B.sel = -1 if B.sel == i else i; renderSeq())
		Ui.pad_btn(b, 10, 4); Ui.set_sel(b, i == B.sel); s.add_child(b)
	var e := Ui.btn('＋ no fim' if B.sel < 0 else '＋ inserir após ' + str(B.sel + 1), 'end', 13, 34, func(): B.sel = -1; renderSeq())
	Ui.pad_btn(e, 10, 4); e.add_theme_color_override("font_color", Ui.MUTED); Ui.set_sel(e, B.sel < 0); s.add_child(e)

## ícone da peça (iconFor): vista isométrica simples dos trilhos, com turbo amarelo e túnel verde-água
static func iconFor(id: String, cv: Control) -> void:
	var rp := Trk.rawPath([id]); var pts: Array = rp.raw; var w := cv.size.x * 2; var h := cv.size.y * 2
	var pr := func(p: Vector3) -> Vector2: return Vector2(p.z + p.x * .55, -p.x * .42 - p.y * .95)
	var mn := Vector2(1e9, 1e9); var mx := Vector2(-1e9, -1e9); var L := []; var Rr := []; var F := Vector3(1, 0, 0)
	for i in pts.size():
		var o: Dictionary = pts[i]
		if i < pts.size() - 1: F = Trk.vnorm(pts[i + 1].p - o.p)
		var R := Trk.vnorm(F.cross(o.U)); var a: Vector2 = pr.call(o.p - R * 7); var b: Vector2 = pr.call(o.p + R * 7)
		L.append(a); Rr.append(b)
		for q in [a, b]: mn = mn.min(q); mx = mx.max(q)
	var ext := mx - mn
	var sc := minf((w - 8) / (ext.x if ext.x else 1.0), (h - 8) / (ext.y if ext.y else 1.0)); var off := Vector2((w - ext.x * sc) / 2 - mn.x * sc, (h - ext.y * sc) / 2 - mn.y * sc)
	var k := .5
	for A in [L, Rr]:
		for i in range(1, A.size()):
			var o: Dictionary = pts[i]
			if o.gap and pts[i - 1].gap: continue
			var col := Color.html('#ffe14d') if o.boost else (Color.html('#2ff0c8') if o.tunnel else Color.html('#ff3d7f'))
			var p0: Vector2 = (A[i - 1] * sc + off) * k; var p1: Vector2 = (A[i] * sc + off) * k
			cv.draw_line(p0, p1, Color(col.r, col.g, col.b, .25), 3.0, true); cv.draw_line(p0, p1, col, .9, true)
	var i := 0
	while i < pts.size():
		if not pts[i].gap: cv.draw_line((L[i] * sc + off) * k, (Rr[i] * sc + off) * k, Color.html('#4b2f9e'), .6, true)
		i += 6

static func build_ui(root: Control) -> void:
	ui = Control.new(); ui.name = "Construtor"; ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); ui.mouse_filter = Control.MOUSE_FILTER_IGNORE; ui.visible = false
	root.add_child(ui)
	# área da vista (recebe arrastar/pinçar/roda)
	var area := Control.new(); area.mouse_filter = Control.MOUSE_FILTER_STOP; ui.add_child(area); W.area = area
	area.gui_input.connect(_area_input)
	# barra de cima
	var top := PanelContainer.new(); var ts := StyleBoxTexture.new(); var gt := GradientTexture2D.new(); var gr := Gradient.new()
	gr.set_color(0, Color(5 / 255.0, 3 / 255.0, 15 / 255.0, .95)); gr.set_color(1, Color(5 / 255.0, 3 / 255.0, 15 / 255.0, .6)); gt.gradient = gr; gt.fill_from = Vector2(0, 0); gt.fill_to = Vector2(0, 1); gt.width = 4; gt.height = 64
	ts.texture = gt; ts.content_margin_left = 10; ts.content_margin_right = 10; ts.content_margin_top = 10; ts.content_margin_bottom = 10; top.add_theme_stylebox_override("panel", ts)
	var tr := HFlowContainer.new(); tr.add_theme_constant_override("h_separation", 8); tr.add_theme_constant_override("v_separation", 8); top.add_child(tr)
	W.bBack = Ui.btn('◀ Menu', 'ghost', 15, 44, func(): hide(); Ui.goMenu()); tr.add_child(W.bBack)
	var nm := LineEdit.new(); nm.text = 'Minha pista'; nm.max_length = 40; nm.custom_minimum_size = Vector2(160, 40); nm.add_theme_font_override("font", Ui.font(400)); nm.add_theme_font_size_override("font_size", 16)
	var ns := StyleBoxFlat.new(); ns.bg_color = Color(5 / 255.0, 3 / 255.0, 15 / 255.0, .8); ns.border_color = Color(138 / 255.0, 92 / 255.0, 1, .45); ns.set_border_width_all(1); ns.set_corner_radius_all(8)
	ns.content_margin_left = 10; ns.content_margin_right = 10
	nm.add_theme_stylebox_override("normal", ns); nm.add_theme_stylebox_override("focus", ns); nm.text_changed.connect(func(t): B.name = t); W.bName = nm; tr.add_child(nm)
	tr.add_child(Ui.btn('Salvar', '', 15, 44, func(): bSave()))
	tr.add_child(Ui.btn('Correr ▶', 'main', 15, 44, func():
		if B.pieces.size() < 2: Ui.toast('Monte pelo menos 2 peças'); return
		hide(); G.raceDef = {name=(B.name if B.name.strip_edges() != '' else 'Minha pista').strip_edges(), pieces=B.pieces.duplicate()}; Race.startRace(G.raceDef, {from='builder'})))
	ui.add_child(top); W.bTop = top
	W.bInfo = Ui.lbl('', 13, Ui.SOFT); W.bInfo.add_theme_color_override("font_outline_color", Color(0, 0, 0, .7)); W.bInfo.add_theme_constant_override("outline_size", 4); W.bInfo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(W.bInfo)
	# painel de baixo
	var bot := PanelContainer.new(); var bs := StyleBoxFlat.new(); bs.bg_color = Color(8 / 255.0, 4 / 255.0, 24 / 255.0, .92); bs.border_color = Color(138 / 255.0, 92 / 255.0, 1, .45); bs.border_width_top = 1
	bs.content_margin_left = 10; bs.content_margin_right = 10; bs.content_margin_top = 8; bs.content_margin_bottom = 10; bot.add_theme_stylebox_override("panel", bs)
	var bv := Ui.vbox(8); bot.add_child(bv)
	var sq := ScrollContainer.new(); sq.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; sq.custom_minimum_size.y = 38; W.seqScroll = sq
	var seq := Ui.hbox(6); sq.add_child(seq); W.seq = seq; bv.add_child(sq)
	var ps := ScrollContainer.new(); ps.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; W.palScroll = ps
	var pal := Ui.hbox(8); ps.add_child(pal); bv.add_child(ps)
	var groups := {}; var order := []
	for p in Trk.PIECES:
		if not groups.has(p.g): groups[p.g] = []; order.append(p.g)
		groups[p.g].append(p)
	for g in order:
		var d := Ui.hbox(6)
		var gl = Control.new(); gl.custom_minimum_size = Vector2(16, 80)
		gl.draw.connect(func():
			var f := Ui.font(400); var tw := f.get_string_size(g, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
			gl.draw_set_transform(Vector2(12, gl.size.y / 2 + tw / 2), -PI / 2)
			gl.draw_string(f, Vector2.ZERO, g, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Ui.CY)
			gl.draw_set_transform(Vector2.ZERO))
		d.add_child(gl)
		for p in groups[g]:
			var id: String = p.id
			var b := Ui.btn('', 'pc', 12, 0, func(): bAdd(id))
			Ui.pad_btn(b, 4, 4); b.custom_minimum_size = Vector2(86, 84)
			var v := Ui.vbox(2); v.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); v.offset_left = 4; v.offset_right = -4; v.offset_top = 4; v.offset_bottom = -4
			var cn := Control.new(); cn.custom_minimum_size = Vector2(78, 52); cn.mouse_filter = Control.MOUSE_FILTER_IGNORE
			cn.draw.connect(func(): iconFor(id, cn)); v.add_child(cn)
			var l := Ui.lbl(p.n, 12, Ui.INK, 600, true); l.autowrap_mode = TextServer.AUTOWRAP_WORD; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.custom_minimum_size.x = 78; l.add_theme_constant_override("line_spacing", -3)
			v.add_child(l); b.add_child(v); d.add_child(b)
		pal.add_child(d)
	var act := HFlowContainer.new(); act.add_theme_constant_override("h_separation", 6); act.add_theme_constant_override("v_separation", 6)
	var mk := func(t: String, cb: Callable) -> Button:
		var b := Ui.btn(t, '', 14, 40, cb); Ui.pad_btn(b, 12, 8); act.add_child(b); return b
	mk.call('↶ Desfazer', func():
		if B.undo.is_empty(): Ui.toast('Nada para desfazer'); return
		B.pieces = B.undo.pop_back(); B.sel = mini(B.sel, B.pieces.size() - 1); bRebuild())
	mk.call('Remover peça', func():
		if B.pieces.is_empty(): return
		bPush(); var i: int = B.pieces.size() - 1 if B.sel < 0 else B.sel; B.pieces.remove_at(i); B.sel = -1 if B.sel < 0 else mini(i, B.pieces.size() - 1); bRebuild())
	mk.call('Limpar', func():
		if B.pieces.is_empty(): return
		bPush(); B.pieces = []; B.sel = -1; bRebuild(); Ui.toast('Pista limpa — Desfazer traz de volta'))
	W.bView = mk.call('Vista de cima', func(): B.top = 0 if B.top else 1; W.bView.text = 'Vista 3D' if B.top else 'Vista de cima')
	mk.call('Código da pista', func(): Ui.W.codeTx.text = enc(B.name, B.pieces); Ui.W.codeMsg.text = ''; Ui.showScreen('codeM'))
	bv.add_child(act)
	ui.add_child(bot); W.bBot = bot

static func relayout() -> void:
	if ui == null: return
	W.bTop.position = Vector2.ZERO; W.bTop.size = Vector2(G.W, 0); W.bTop.reset_size(); W.bTop.size.x = G.W
	W.bName.custom_minimum_size.x = clampf(G.W - 420, 110, 280)
	W.bBot.size = Vector2(G.W, 0); W.bBot.reset_size(); W.bBot.size.x = G.W; W.bBot.position = Vector2(0, G.H - W.bBot.size.y)
	var top: float = W.bTop.size.y; W.bInfo.position = Vector2(12, top + 6)
	W.area.position = Vector2(0, top); W.area.size = Vector2(G.W, maxf(100, W.bBot.position.y - top))

static func openBuilder(def = null, editing := -1) -> void:
	B.pieces = def.pieces.duplicate() if def != null else []; B.name = def.name if def != null else 'Minha pista'; B.editing = editing; B.sel = -1; B.undo = []; B.ctr = null; B.zoom = 1.05
	W.bName.text = B.name; bRebuild(); Snd.engineOff(); G.mode = 'builder'; Ui.showScreen(''); ui.visible = true; Ui.setTouch()
	relayout.call_deferred()
	Scene.set_views(1)

static func hide() -> void:
	if ui: ui.visible = false

static func drawBuilder() -> void:
	var T: Trk.TrackT = B.T
	relayout()
	var top: float = W.bTop.size.y; var bot: float = W.bBot.position.y; var vh := maxf(100, bot - top)
	B.ctr = (B.ctr as Vector3).lerp(B.tc, .08)
	var pitch: float = 1.45 if B.top else B.pitch; var dist: float = (B.tsz * 1.0 / B.zoom + 40) * maxf(1, vh / G.W * 1.1)
	var pos: Vector3 = B.ctr + Vector3(cos(pitch) * cos(B.yaw) * dist, sin(pitch) * dist, cos(pitch) * sin(B.yaw) * dist)
	var c := Rd.mkCam(pos, B.ctr, Vector3(0, 1, 0), 0, top, G.W, vh, .9); c.far = dist * 3 + 800; c.cy = top + vh / 2
	Scene.builder_static(T, B.sel, maxf(40, round(B.tsz / 12 / 20) * 20))
	var view = Scene.views[0]
	view.builder = true; view.data = {}
	view.set_rect(Rect2(0, top, G.W, vh)); view.set_cam(c); view.begin()
	Rd.drawObs(c, T, G.NOW)
	for s in T.items:
		var f := Trk.fr(T, s)
		for d in [-20, 0, 20]: Rd.drawOct(c, f.p + f.R * d + f.U * 2.2, f.F, f.U, f.R, Time.get_ticks_msec() / 500.0, 'item', 1)
	# seta da próxima peça
	var E: Dictionary
	if B.sel < 0: E = T.end
	else:
		var s: float = T.pieceS[B.sel + 1] if B.sel + 1 < T.pieceS.size() else T.L - T.connLen
		var f := Trk.fr(T, s - .01); E = {p=f.p, F=f.F, U=f.U, R=f.R}
	var p: Vector3 = E.p + E.U * 2; var R := Trk.vnorm(E.F.cross(E.U)); var t := Time.get_ticks_msec() / 300.0; var o := sin(t) * 2
	var tip: Vector3 = p + E.F * (10 + o)
	Rd.wseg(c, p + E.F * o, tip, 'end', 0); Rd.wseg(c, tip, p + E.F * (5 + o) + R * -4, 'end', 0); Rd.wseg(c, tip, p + E.F * (5 + o) + R * 4, 'end', 0)
	view.submit(); Scene.frame([c], c.far)

static func _area_input(ev: InputEvent) -> void:
	if ev is InputEventScreenTouch:
		if ev.pressed: _ptrs[ev.index] = ev.position
		else: _ptrs.erase(ev.index)
	elif ev is InputEventScreenDrag:
		if not _ptrs.has(ev.index): return
		var prev: Vector2 = _ptrs[ev.index]
		if _ptrs.size() == 2:
			var other: Vector2 = Vector2.ZERO
			for k in _ptrs:
				if k != ev.index: other = _ptrs[k]
			var d0 := prev.distance_to(other); var d1 = ev.position.distance_to(other)
			if d0 > 10: B.zoom = maxf(.3, minf(6, B.zoom * d1 / d0))
		else:
			B.yaw += (ev.position.x - prev.x) * .008; B.pitch = maxf(.08, minf(1.45, B.pitch + (ev.position.y - prev.y) * .006))
			if absf(ev.position.y - prev.y) > 1: B.top = 0
		_ptrs[ev.index] = ev.position
	elif ev is InputEventMouseButton and ev.pressed:
		if ev.button_index == MOUSE_BUTTON_WHEEL_UP: B.zoom = maxf(.3, minf(6, B.zoom * exp(120 * .0015)))
		elif ev.button_index == MOUSE_BUTTON_WHEEL_DOWN: B.zoom = maxf(.3, minf(6, B.zoom * exp(-120 * .0015)))
	elif ev is InputEventMagnifyGesture:
		B.zoom = maxf(.3, minf(6, B.zoom * ev.factor))

static func bSave() -> bool:
	var name: String = B.name.strip_edges()
	if name == '': name = 'Minha pista'
	if B.pieces.is_empty(): Ui.toast('Coloque algumas peças antes'); return false
	var def := {name=name, pieces=B.pieces.duplicate(), date=Time.get_unix_time_from_system() * 1000}
	if B.editing >= 0 and B.editing < G.saved.size(): G.saved[B.editing] = def
	else:
		var ex := -1
		for i in G.saved.size():
			if G.saved[i].name == name: ex = i
		if ex >= 0: G.saved[ex] = def
		else: G.saved.append(def)
		for i in G.saved.size():
			if G.saved[i].name == name: B.editing = i; break
	Save.set_v('cf_pistas', G.saved); Ui.toast('Pista "' + name + '" salva'); return true

## código da pista: 'CF1:' + base64(JSON {n, p}) — igual ao original (compatível nos dois sentidos)
static func enc(n: String, p: Array) -> String:
	return 'CF1:' + Marshalls.utf8_to_base64(JSON.stringify({n=n, p=p}))

static func loadCode(txt: String) -> void:
	var s := txt.strip_edges().trim_prefix('CF1:')
	var raw := Marshalls.base64_to_utf8(s)
	var o = JSON.parse_string(raw) if raw != '' else null
	if not (o is Dictionary):
		Ui.W.codeMsg.text = 'Código inválido.'; return
	var ps := []
	for id in o.get("p", []):
		if Trk._piece(id) != null: ps.append(id)
	if ps.is_empty():
		Ui.W.codeMsg.text = 'Código inválido.'; return
	bPush(); B.pieces = ps; B.name = str(o.get("n", 'Pista importada')).left(40); W.bName.text = B.name; B.sel = -1; B.editing = -1; bRebuild(); Ui.showScreen(''); Ui.toast('Pista carregada')
