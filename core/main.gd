extends Node2D
## Laço principal (loop do original): lê controles, atualiza a corrida (ou o construtor) e desenha.

var _shot := ""
var _shot_frames := 120
var _nf := 0
var _test := ""
var _fast := false
var us_upd := 0
var us_draw := 0
var nb := 0
var _fl0 := 0.0

func _enter_tree() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--shot="): _shot = a.substr(7)
		elif a.begins_with("--frames="): _shot_frames = int(a.substr(9))
		elif a.begins_with("--test="): _test = a.substr(7)
		elif a == "--rapido": _fast = true

func _ready() -> void:
	G.main = self
	G.ISTOUCH = OS.has_feature("mobile") or OS.get_cmdline_user_args().has("--touch")
	if OS.has_feature("web"): G.ISTOUCH = bool(JavaScriptBridge.eval("matchMedia('(pointer:coarse)').matches", true))      # celular ou tablet no navegador
	# o motor também move o foco com direcional, analógico e setas: junto com o Ui.navMove cada toque andava duas vezes (22/12/2026)
	for a in ["ui_left", "ui_right", "ui_up", "ui_down", "ui_accept", "ui_select"]: InputMap.action_erase_events(a)
	get_tree().set_auto_accept_quit(false)
	get_tree().set_quit_on_go_back(false)
	G.load_all(); Inp.load_pad()
	_on_resize()
	Scene.setup(self)
	Ui.setup(self)
	Race.startRace(Trk.PRESETS[G.demoI], {demo=1})
	if _test != "": Tests.start(_test)

## "px CSS" como no navegador: tela física / devicePixelRatio (densidade/160 no Android, escala da tela no PC)
func _dpr() -> float:
	if OS.has_feature("mobile"):
		# a tela lógica do celular nunca é menor que 860 × 430: tudo foi arrumado para caber nesse tamanho
		var ws := DisplayServer.window_get_size()
		return maxf(.5, minf(clampf(DisplayServer.screen_get_dpi() / 160.0, 1.0, 4.0), minf(ws.x / 860.0, ws.y / 430.0)))
	if OS.has_feature("web"):      # no navegador a janela pode ser pequena (celular, painel ao lado da conversa): vale o mesmo mínimo
		var wz := DisplayServer.window_get_size()
		return maxf(.4, minf(maxf(1.0, DisplayServer.screen_get_scale()), minf(wz.x / 860.0, wz.y / 430.0)))
	return maxf(1.0, DisplayServer.screen_get_scale())

var _ws := Vector2i.ZERO
func _on_resize() -> void:
	var ws := DisplayServer.window_get_size()
	if ws == _ws or ws.y <= 0: return
	_ws = ws
	var d := _dpr()
	var cs := Vector2i(maxi(1, roundi(ws.x / d)), maxi(1, roundi(ws.y / d)))
	get_window().content_scale_size = cs
	G.W = cs.x; G.H = cs.y

## recorte da câmera (furo ou entalhe): muda de lado quando o celular é virado, sem mudar o tamanho da janela
var _sn := 0
func _safe() -> void:
	_sn -= 1
	if _sn > 0: return
	_sn = 30; var l := 0.0; var r := 0.0
	for a in OS.get_cmdline_user_args(): if a.begins_with("--recorte="): l = float(a.substr(10))
	if OS.has_feature("mobile") and _ws.x > 0:
		var s := DisplayServer.get_display_safe_area(); var k := G.W / _ws.x
		if s.size.x > 0: l = clampf(s.position.x * k, 0, 80); r = clampf((_ws.x - s.end.x) * k, 0, 80)
	if absf(l - G.SL) > .5 or absf(r - G.SR) > .5: G.SL = l; G.SR = r; Ui.relayout()

func _process(delta: float) -> void:
	_on_resize(); _safe()
	var dt := minf(.05, delta); G.dt_ = dt if dt > 0 else 1.0 / 60; G.NOW = Time.get_ticks_msec() / 1000.0; Rd.NOW = G.NOW
	if _test != "": dt = 1.0 / 60; G.dt_ = dt
	Inp.pollPads(); Inp.pollTilt(G.dt_)
	if G.mode == 'builder': Bld.drawBuilder()
	elif G.race != null:
		if not G.paused and G.mode != 'results':
			var d2 := dt
			if G.race.slowT > 0:
				G.race.slowT -= dt; d2 = dt * .28
			var n := 2 if d2 > 1.0 / 50 else 1
			var t0 := Time.get_ticks_usec()
			for i in n:
				if G.race != null: Race.updRace(d2 / n)
			us_upd += Time.get_ticks_usec() - t0
		elif G.race.demo and G.mode != 'race':
			var t0 := Time.get_ticks_usec(); Race.updRace(dt); us_upd += Time.get_ticks_usec() - t0
		var t1 := Time.get_ticks_usec(); Race.drawRace(); us_draw += Time.get_ticks_usec() - t1
		nb += 1
		if nb % 300 == 0 and OS.get_cmdline_user_args().has("--bench"):
			print("bench: atualizar %.2f ms, desenhar %.2f ms, traços %d" % [us_upd / 300000.0, us_draw / 300000.0, Scene.views[0].buf.n]); us_upd = 0; us_draw = 0
			print(Race.PROF); for k in Race.PROF: Race.PROF[k] = 0
	Q.tick(delta)
	var one = Scene.views[0].cam if (G.mode != 'builder' and not Scene.views[1].visible) else null
	var bo := 0.0
	if one != null and G.race != null and G.mode == 'race' and not G.paused:
		var r: Dictionary = Scene.views[0].data.r
		if r.boost > 0 and r.fall <= 0: bo = 1.0
		if r.flash > _fl0 + .05: Post.aberr(1.1); Post.flash(Color(1, .28, .42), .16)
		_fl0 = r.flash
	Post.update(dt if not G.paused else 0.0, one, bo)
	Scene.post.queue_redraw()
	if _test != "": Tests.tick()
	if _shot != "":
		_nf += 1
		if _fast:       # captura rápida: só desenha os últimos quadros
			RenderingServer.render_loop_enabled = _nf >= _shot_frames - 3
		if _nf == _shot_frames:
			await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png(_shot)
			get_tree().quit()

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST: get_tree().quit()
	elif what == NOTIFICATION_WM_GO_BACK_REQUEST: Ui.androidBack()
	elif what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_APPLICATION_PAUSED:
		Inp.blur()
		if _test == "" and G.mode == 'race' and G.race != null and not G.paused: Ui.pause(true)      # saiu do app ou da janela

func _unhandled_input(ev: InputEvent) -> void:
	if ev is InputEventKey: Inp.on_key(ev)
