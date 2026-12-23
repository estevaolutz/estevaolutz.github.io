extends Control
## Título do menu (h1): letras só com contorno de 2 px (rosa "CIRCUITO", ciano "FANTASMA") e brilho em volta,
## como o -webkit-text-stroke + text-shadow do original.

var fs := 84.0

func update_size() -> void:
	custom_minimum_size = Vector2(0, fs * .95 * 2 + 6)
	queue_redraw()

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	update_size()

func _line(t: String, y: float, col: Color, glow: Color) -> void:
	var f := Cv.font_res(700); var s := int(fs)
	var sp := fs * .02
	var w := 0.0
	for ch in t: w += f.get_string_size(ch, HORIZONTAL_ALIGNMENT_LEFT, -1, s).x + sp
	w -= sp
	var x := size.x / 2 - w / 2
	var base := y + f.get_ascent(s) * .86
	for L in [[16, .05], [10, .08], [6, .12]]:
		if G.LEVE and L[0] > 10: continue
		var xx := x
		for ch in t:
			draw_string_outline(f, Vector2(xx, base), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, s, L[0], Color(glow.r, glow.g, glow.b, L[1]))
			xx += f.get_string_size(ch, HORIZONTAL_ALIGNMENT_LEFT, -1, s).x + sp
	var xx := x
	for ch in t:
		draw_string_outline(f, Vector2(xx, base), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, s, 5, col)
		draw_string(f, Vector2(xx, base), ch, HORIZONTAL_ALIGNMENT_LEFT, -1, s, Color(.03, .015, .07).lerp(col, .10))
		xx += f.get_string_size(ch, HORIZONTAL_ALIGNMENT_LEFT, -1, s).x + sp

func _draw() -> void:
	_line(Tx.TITULO[0], 0, Color.html('#ff3d7f'), Color(1, 61 / 255.0, 127 / 255.0, 1))
	_line(Tx.TITULO[1], fs * .95, Color.html('#2ff0c8'), Color(47 / 255.0, 240 / 255.0, 200 / 255.0, 1))
