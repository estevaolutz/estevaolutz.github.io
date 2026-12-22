extends Control
class_name Touch
## Controles de toque da corrida (#touch do original): ◀ ▶ (inclinar as asas), 90◀ ▶90 (giro de lado),
## FREIO, ITEM, TURBO, ACEL — botões redondos translúcidos com a borda colorida do original.
## Multitoque de verdade (cada dedo segura o seu botão). Novidade para o celular: arrastando o dedo entre ◀ e ▶
## a inclinação é proporcional (Touch.steer, de −1 a 1), como um analógico; tocar em cima do botão dá o máximo.

static var steer := 0.0
const BTN := [
	['tL', 'l', '◀', 22, 78, null], ['tR', 'r', '▶', 22, 78, null], ['tK1', 'k1', '90◀', 13, 60, null], ['tK2', 'k2', '▶90', 13, 60, null],
	['tB', 'b', 'FREIO', 14, 78, null], ['tI', 'i', 'ITEM', 15, 78, '#ffe14d'], ['tT', 't', 'TURBO', 13, 78, '#ffe14d'], ['tA', 'a', 'ACEL', 14, 78, '#5dff9a']]
var rects := {}       # id -> Rect2
var fingers := {}     # índice do dedo -> id do botão ('steer' para ◀▶)

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	visibility_changed.connect(func(): if not visible: _release_all())

func relayout() -> void:
	var W := G.W; var H := G.H; var pad := 14.0
	var k0 := clampf((W - 40) / 660, .6, 1)      # tela estreita: encolhe tudo junto, sem sobrepor
	var gap := 12.0 * k0; var big := 78 * k0; var y0 := H - pad - big
	var x := pad
	for k in 4:
		var b: Array = BTN[k]; var s: float = b[4] * k0
		rects[b[0]] = Rect2(x, y0 + big - s, s, s); x += s + gap
	x = W - pad
	for k in [7, 6, 5, 4]:
		var b: Array = BTN[k]; var s: float = b[4] * k0
		x -= s; rects[b[0]] = Rect2(x, y0, s, s); x -= gap
	queue_redraw()

func _steer_rect() -> Rect2: return rects.tL.merge(rects.tR).grow_individual(10, 20, 10, 14)

func _input(ev: InputEvent) -> void:
	if not visible or G.paused: return
	if ev is InputEventScreenTouch:
		if ev.pressed:
			var id := _hit(ev.position)
			if id != '':
				fingers[ev.index] = id; _apply(ev.index, ev.position); get_viewport().set_input_as_handled()
		elif fingers.has(ev.index):
			var id: String = fingers[ev.index]; fingers.erase(ev.index); _update_flags(); get_viewport().set_input_as_handled()
			if id == 'steer': steer = 0.0
	elif ev is InputEventScreenDrag and fingers.has(ev.index):
		_apply(ev.index, ev.position); get_viewport().set_input_as_handled()

func _hit(p: Vector2) -> String:
	if _steer_rect().has_point(p): return 'steer'
	for b in BTN:
		if b[0] == 'tL' or b[0] == 'tR': continue
		var r: Rect2 = rects.get(b[0], Rect2())
		if p.distance_to(r.get_center()) <= r.size.x / 2 + 6: return b[0]
	if rects.has('cam'): pass
	return ''

func _apply(idx: int, p: Vector2) -> void:
	var id: String = fingers[idx]
	if id == 'steer':
		var cx = (rects.tL.get_center().x + rects.tR.get_center().x) / 2; var half = (rects.tR.get_center().x - rects.tL.get_center().x) / 2
		var v := clampf((p.x - cx) / half, -1, 1)
		steer = 0.0 if absf(v) < .12 else v
	_update_flags()

func _update_flags() -> void:
	for k in Inp.TOUCH: Inp.TOUCH[k] = 0
	var hasSteer := false
	for i in fingers:
		var id: String = fingers[i]
		if id == 'steer': hasSteer = true; continue
		for b in BTN:
			if b[0] == id: Inp.TOUCH[b[1]] = 1
	if not hasSteer: steer = 0.0
	queue_redraw()

func _release_all() -> void:
	fingers.clear(); steer = 0.0
	for k in Inp.TOUCH: Inp.TOUCH[k] = 0

func _draw() -> void:
	var f := Cv.font_res(600)
	for b in BTN:
		var r: Rect2 = rects.get(b[0], Rect2())
		if r.size.x <= 0: continue
		var on: bool = Inp.TOUCH.get(b[1], 0) == 1
		if b[0] == 'tL': on = steer < -.05
		if b[0] == 'tR': on = steer > .05
		var c := r.get_center(); var rad := r.size.x / 2
		var bg := Color(30 / 255.0, 14 / 255.0, 70 / 255.0, .45 if not on else .85)
		draw_circle(c, rad, bg, true, -1, true)
		var bc := Color(138 / 255.0, 92 / 255.0, 1, .45) if b[5] == null else Color.html(b[5])
		if on: bc = Color.html('#ff3d7f')
		draw_arc(c, rad - .5, 0, TAU, 48, bc, 1.0, true)
		if on: draw_arc(c, rad + 2, 0, TAU, 48, Color(1, .24, .5, .35), 3.0, true)
		var s: int = b[3]; var tw := f.get_string_size(b[2], HORIZONTAL_ALIGNMENT_LEFT, -1, s).x
		draw_string(f, Vector2(c.x - tw / 2, c.y + (f.get_ascent(s) - f.get_descent(s)) / 2), b[2], HORIZONTAL_ALIGNMENT_LEFT, -1, s, Ui.INK)
	# régua da inclinação entre ◀ e ▶ quando o dedo está arrastando
	if absf(steer) > .01:
		var a: Vector2 = rects.tL.get_center(); var bb: Vector2 = rects.tR.get_center(); var m := (a + bb) / 2
		draw_line(m + Vector2(0, -50), m + Vector2(steer * (bb.x - a.x) / 2, -50), Color.html('#ff3d7f'), 3.0, true)
