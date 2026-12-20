extends Node2D
## Tela do jogo: todo o desenho do original (função draw) acontece aqui.

func _draw() -> void:
	Cx.reset()
	Core.draw()
