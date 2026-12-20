extends Node2D
## Tela do jogo: todo o desenho do original (função draw) acontece aqui.

var last_us := 0   # tempo de CPU do último _draw (µs) — usado pelo --bench do tools/bot.gd

func _draw() -> void:
	var t0 := Time.get_ticks_usec()
	Cx.reset()
	Core.draw()
	last_us = Time.get_ticks_usec() - t0
