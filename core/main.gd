extends Node2D
## Laço principal. Chama Core.frame(dt) a cada quadro e pede o redesenho do Stage.

func _ready() -> void:
	G.ci = $Stage
	get_viewport().size_changed.connect(_on_resize)
	_on_resize()
	Core.boot(self)
	Post.setup(self)

func _on_resize() -> void:
	# altura do mundo sempre 900 e largura variável (como o W do original): ajusta o tamanho-base do stretch à janela
	var ws := DisplayServer.window_get_size()
	if ws.y <= 0: ws = get_window().size
	if ws.y > 0:
		var want := Vector2i(int(round(900.0 * ws.x / ws.y)), 900)
		if get_window().content_scale_size != want: get_window().content_scale_size = want
	var r := get_viewport_rect().size
	G.W = r.x * (G.H / r.y)
	G.S = 1.0

var _ws_ant := Vector2i.ZERO
func _process(dt: float) -> void:
	# 20/12/2026: no Android, ao girar de deitado para em pé o aviso de tamanho pode chegar com o
	# tamanho antigo (ou não chegar); confere todo quadro e refaz a conta quando a janela muda
	var ws := DisplayServer.window_get_size()
	if ws != _ws_ant and ws.y > 0:
		_ws_ant = ws
		_on_resize()
		Ui.relayout()
	Core.frame(dt)
	Q.tick(dt)
	Post.update(dt)
	$Stage.queue_redraw()

func _unhandled_input(ev: InputEvent) -> void:
	Inp.on_event(ev)

# ---------- ferramenta de teste: godot -- --shot=/tmp/a.png --frames=60 [--cmd=...] ----------
var _shot := ""
var _shot_frames := 60
var _nf := 0
var _tela := ""
func _enter_tree() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--shot="): _shot = a.substr(7)
		elif a.begins_with("--frames="): _shot_frames = int(a.substr(9))
		elif a.begins_with("--tela="): _tela = a.substr(7)   # teste: --tela=ctl | pause
		elif a.begins_with("--cfgglow="): G.cfg.glow = float(a.substr(10))   # teste: brilho do Neon
		elif a == "--bot" or a.begins_with("--bot="):
			var b := Node.new(); b.name = "Bot"; b.set_script(load("res://tools/bot.gd")); add_child.call_deferred(b)
func _physics_process(_dt: float) -> void:
	if _shot == "": return
	_nf += 1
	if _tela == "ctl" and _nf == 60: Inp.abrirCtl()
	if _tela == "pause" and _nf == 30: Core.newGame(1)
	if _tela == "pause" and _nf == 90: Core.setState("pause")
	if _nf == _shot_frames:
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(_shot)
		get_tree().quit()
