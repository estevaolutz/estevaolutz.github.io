extends Node2D
## Laço principal (loop do original): lê controles, atualiza a corrida (ou o construtor) e desenha.

var _shot := ""
var _shot_frames := 120
var _nf := 0
var _test := ""

func _enter_tree() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--shot="): _shot = a.substr(7)
		elif a.begins_with("--frames="): _shot_frames = int(a.substr(9))
		elif a.begins_with("--test="): _test = a.substr(7)

func _ready() -> void:
	G.main = self
	G.ISTOUCH = DisplayServer.is_touchscreen_available()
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
		return clampf(DisplayServer.screen_get_dpi() / 160.0, 1.0, 4.0)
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

func _process(delta: float) -> void:
	_on_resize()
	var dt := minf(.05, delta); G.dt_ = dt if dt > 0 else 1.0 / 60; G.NOW = Time.get_ticks_msec() / 1000.0; Rd.NOW = G.NOW
	if _test != "": dt = 1.0 / 60; G.dt_ = dt
	Inp.pollPads()
	if G.mode == 'builder': Bld.drawBuilder()
	elif G.race != null:
		if not G.paused and G.mode != 'results':
			var d2 := dt
			if G.race.slowT > 0:
				G.race.slowT -= dt; d2 = dt * .28
			var n := 2 if d2 > 1.0 / 50 else 1
			for i in n:
				if G.race != null: Race.updRace(d2 / n)
		elif G.race.demo and G.mode != 'race': Race.updRace(dt)
		Race.drawRace()
	Scene.post.queue_redraw()
	if _test != "": Tests.tick()
	if _shot != "":
		_nf += 1
		if _nf == _shot_frames:
			await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png(_shot)
			get_tree().quit()

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST: get_tree().quit()
	elif what == NOTIFICATION_WM_GO_BACK_REQUEST: Ui.androidBack()
	elif what == NOTIFICATION_APPLICATION_FOCUS_OUT: Inp.blur()

func _unhandled_input(ev: InputEvent) -> void:
	if ev is InputEventKey: Inp.on_key(ev)
