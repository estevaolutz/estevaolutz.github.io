extends Node2D
## Laço principal. Chama Core.frame(dt) a cada quadro e pede o redesenho do Stage.

func _ready() -> void:
	G.ci = $Stage
	get_viewport().size_changed.connect(_on_resize)
	_on_resize()
	Core.boot(self)
	Post.setup(self)

func _on_resize() -> void:
	# altura do mundo sempre 900 e largura variável (como o W do original).
	# 20/12/2026: a base do stretch agora é FIXA e bem estreita (300x900). Com keep_height, qualquer tela real
	# é mais larga que isso, então a largura sempre se expande sozinha e a altura fica 900 — sem depender de
	# ler o tamanho da janela na hora de girar o celular (no Android esse valor chegava velho ao voltar para
	# em pé, e o jogo ficava deitado e espremido numa tela em pé).
	var r0 := get_viewport_rect().size
	var deitado := r0.y > 0 and r0.x / r0.y > 1.25
	# celular deitado: a tela é baixinha, então o mundo fica menos alto (680 em vez de 900) e tudo cresce ~32%.
	# Só com tela de toque: no projetor e no computador a tela é grande e continua em 900.
	var alt := 900.0
	if _alt > 0.0: alt = _alt
	elif deitado and DisplayServer.is_touchscreen_available(): alt = 680.0
	elif deitado: alt = 750.0     # 21/12/2026: computador/projetor deitado: tudo 20% maior (900 / 1,2)
	var base := Vector2i(300, int(alt))
	if get_window().content_scale_size != base: get_window().content_scale_size = base
	G.H = alt
	var r := get_viewport_rect().size
	if r.y > 0: G.W = r.x * (G.H / r.y)
	G.S = 1.0

var _ws_ant := Vector2i.ZERO
func _process(dt: float) -> void:
	# 20/12/2026: no Android, ao girar de deitado para em pé o aviso de tamanho pode chegar com o
	# tamanho antigo (ou não chegar); confere todo quadro e refaz a conta quando a janela muda
	var vr := Vector2i(get_viewport_rect().size)
	if vr != _ws_ant and vr.y > 0:
		_ws_ant = vr
		_on_resize()
		Ui.relayout()
	Core.frame(dt)
	Q.tick(dt)
	Post.update(dt)
	$Stage.queue_redraw()

func _unhandled_input(ev: InputEvent) -> void:
	Inp.on_event(ev)

# ---------- ferramenta de teste: godot -- --shot=/tmp/a.png --frames=60 [--cmd=...] ----------
var _alt := 0.0
var _shot := ""
var _shot_frames := 60
var _nf := 0
var _tela := ""
func _enter_tree() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--shot="): _shot = a.substr(7)
		elif a.begins_with("--alt="): _alt = float(a.substr(6))   # teste: altura do mundo
		elif a.begins_with("--frames="): _shot_frames = int(a.substr(9))
		elif a.begins_with("--tela="): _tela = a.substr(7)   # teste: --tela=ctl | pause
		elif a.begins_with("--cfgglow="): G.cfg.glow = float(a.substr(10))   # teste: brilho do Neon
		elif a.begins_with("--wav="):   # teste: grava o som do jogo (tools/audio/grava.gd)
			var g := Node.new(); g.name = "Grava"; g.set_script(load("res://tools/audio/grava.gd")); add_child.call_deferred(g)
		elif a == "--idiomas":   # teste: confere os textos em todas as telas
			var g := Node.new(); g.name = "Idiomas"; g.set_script(load("res://tools/idiomas.gd")); add_child.call_deferred(g)
		elif a == "--bot" or a.begins_with("--bot="):
			var b := Node.new(); b.name = "Bot"; b.set_script(load("res://tools/bot.gd")); add_child.call_deferred(b)
func _physics_process(_dt: float) -> void:
	if _shot == "": return
	_nf += 1
	if _tela == "ctl" and _nf == 60: Inp.abrirCtl()
	if _tela == "ctl2" and _nf == 60:
		Inp.abrirCtl(); Ui._ctlAdv = true; Ui._sync_ctl_adv()
	if _tela == "ajustes" and _nf == 60: Ui.open_sub("ajustes")
	if _tela == "pause" and _nf == 30: Core.newGame(1)
	if _tela == "pause" and _nf == 90: Core.setState("pause")
	if _nf == _shot_frames:
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(_shot)
		get_tree().quit()
