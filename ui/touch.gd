extends Control
class_name Touch
## Controles de toque da corrida. Padrão do celular (22/12/2026): inclinação do aparelho + acelerador automático, e na tela só
## 90◀ ▶90, TURBO e TIRO. Os demais aparecem quando se escolhe Setas ou se desliga o acelerador automático (Controles): ◀ ▶ (inclinar as asas), 90◀ ▶90 (giro de lado),
## FREIO, ITEM, TURBO, ACEL — botões redondos translúcidos com a borda colorida do original.
## Multitoque de verdade (cada dedo segura o seu botão). Novidade para o celular: arrastando o dedo entre ◀ e ▶
## a inclinação é proporcional (Touch.steer, de −1 a 1), como um analógico; tocar em cima do botão dá o máximo.

static var steer := 0.0
const BTN := [
	['tL', 'l', '◀', 22, 78, null], ['tR', 'r', '▶', 22, 78, null], ['tK1', 'k1', '90◀', 15, 60, null], ['tK2', 'k2', '▶90', 15, 60, null],
	['tB', 'b', 'FREIO', 14, 78, null], ['tI', 'i', 'TIRO', 17, 78, '#ffe14d'], ['tT', 't', 'TURBO', 13, 78, '#ffe14d'], ['tA', 'a', 'ACEL', 14, 78, '#5dff9a']]
var rects := {}       # id -> Rect2
var fingers := {}     # índice do dedo -> id do botão ('steer' para ◀▶)

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	visibility_changed.connect(func(): if not visible: _release_all())

## quais botões aparecem: com inclinação e acelerador automático (o padrão do celular) só os dois giros, TURBO e TIRO
func _process(_d: float) -> void:
	if visible: queue_redraw()
	if visible and _ck != _cock(): relayout()

func relayout() -> void:
	var tilt := Inp.tilting(); var auto := Inp.phoneAuto()
	var L := [['tK1', 72.0], ['tK2', 72.0]] if tilt else [['tL', 78.0], ['tR', 78.0], ['tK1', 60.0], ['tK2', 60.0]]
	var R := [['tI', 92.0], ['tT', 76.0]] if auto else [['tA', 86.0], ['tI', 78.0], ['tT', 72.0], ['tB', 72.0]]      # da borda para dentro
	var W := G.W - G.SL - G.SR; var pad := 14.0; var tot := 0.0
	for b in L + R: tot += b[1] + 12
	var k0 := clampf((W - pad * 2 - 12) / tot, .6, 1)      # tela estreita: encolhe tudo junto, sem sobrepor
	rects.clear()
	var x := G.SL + pad
	for b in L:
		var s: float = b[1] * k0; rects[b[0]] = Rect2(x, G.H - pad - s, s, s); x += s + 12 * k0
	x = G.W - G.SR - pad
	for b in R:
		var s: float = b[1] * k0; x -= s; rects[b[0]] = Rect2(x, G.H - pad - s, s, s); x -= 12 * k0
	# de dentro da cabine, com mais botões na tela, os menores sobem para uma segunda fileira e não tapam as telas do painel
	_ck = _cock()
	if _ck:
		var up := func(id: String, sobre: String) -> void:
			if rects.has(id) and rects.has(sobre): var a: Rect2 = rects[sobre]; var b: Rect2 = rects[id]; rects[id] = Rect2(a.get_center().x - b.size.x / 2, a.position.y - 24 - b.size.y, b.size.x, b.size.y)
		if not tilt: up.call('tK1', 'tL'); up.call('tK2', 'tR')
		if not auto: up.call('tT', 'tA'); up.call('tB', 'tI')
	_release_all(); queue_redraw()

var _ck := false
func _cock() -> bool: return Race.cockOf(0)

func _steer_rect() -> Rect2: return Rect2(-999, -999, 0, 0) if not rects.has('tL') else rects.tL.merge(rects.tR).grow_individual(10, 20, 10, 14)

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
	var f := Cv.font_res(600); var me = null
	if G.race != null:
		for q in G.race.racers: if q.human and q.pi == 0: me = q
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
		var off: bool = me != null and ((b[0] == 'tT' and not me.lt) or (b[0] == 'tI' and me.item == null))      # sem turbo ou sem item: apagado
		if off: bc.a = .3
		if on: bc = Color.html('#ff3d7f')
		draw_arc(c, rad - .5, 0, TAU, 48, bc, 1.0, true)
		if (b[0] == 'tK1' or b[0] == 'tK2') and me != null and me.lock >= 0 and me.lock <= Race.EVWIN[G.dif()] and me.shield <= 0:      # míssil chegando: os giros acendem
			var pk := .6 + .4 * sin(G.NOW * 18); draw_circle(c, rad, Color(1, .24, .37, .4 * pk), true, -1, true); draw_arc(c, rad + 3, 0, TAU, 48, Color(1, .24, .37, pk), 5.0, true)
		if on: draw_arc(c, rad + 2, 0, TAU, 48, Color(1, .24, .5, .35), 3.0, true)
		if b[0] == 'tI' and me != null and me.item != null:      # o item que a nave tem aparece dentro do próprio botão
			var it: String = Race.ITEMK[int(floor(G.race.time * 14)) % Race.ITEMK.size()] if me.roll > 0 else me.item; var old = Cv.ci
			Cv.ci = self; Hud.itemIcon(it, c.x, c.y - rad * .14, rad * .42, Race.ITEMS[it][1]); Cv.ci = old
			var n := Tx.t(Race.ITEMS[it][0]); var nw := f.get_string_size(n, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
			draw_string(f, Vector2(c.x - nw / 2, c.y + rad * .66), n, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color.html(Race.ITEMS[it][1])); continue
		var s: int = b[3]; var tx: String = Tx.t(b[2]) if b[2].length() > 3 else b[2]; var tw := f.get_string_size(tx, HORIZONTAL_ALIGNMENT_LEFT, -1, s).x
		draw_string(f, Vector2(c.x - tw / 2, c.y + (f.get_ascent(s) - f.get_descent(s)) / 2), tx, HORIZONTAL_ALIGNMENT_LEFT, -1, s, Color(Ui.INK, .45) if off else Ui.INK)
	# régua da inclinação entre ◀ e ▶ quando o dedo está arrastando
	if absf(steer) > .01 and rects.has('tL'):
		var a: Vector2 = rects.tL.get_center(); var bb: Vector2 = rects.tR.get_center(); var m := (a + bb) / 2
		draw_line(m + Vector2(0, -50), m + Vector2(steer * (bb.x - a.x) / 2, -50), Color.html('#ff3d7f'), 3.0, true)
