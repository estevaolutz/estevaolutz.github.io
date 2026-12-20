extends Node2D
## Camada de cima de tudo (CanvasLayer próprio, acima dos menus): abertura e cortinas do Trans.
## Desenha com o Cx apontando temporariamente para este nó.

func _process(_dt: float) -> void:
	# 20/12/2026: os traços neon dependem do shader do Stage; sem ele a abertura virava um borrão grosso
	if material == null and Post._smat != null: material = Post._smat
	if Trans.top_active() or _was:
		queue_redraw()
	_was = Trans.top_active()
var _was := false

func _draw() -> void:
	if not Trans.top_active(): return
	var old := G.ci
	G.ci = self
	Cx.reset()
	Trans.draw_top()
	Cx.reset()
	G.ci = old

func _input(ev: InputEvent) -> void:
	if Trans.splash < 0.0 or not Trans._splash_ok: return
	var hit: bool = (ev is InputEventKey and ev.pressed and not ev.echo) or (ev is InputEventMouseButton and ev.pressed) \
		or (ev is InputEventScreenTouch and ev.pressed) or (ev is InputEventJoypadButton and ev.pressed)
	if hit:
		if ev is InputEventKey and ev.physical_keycode == KEY_F: return   # F continua sendo tela cheia
		Trans.skip_splash()
		get_viewport().set_input_as_handled()
