extends Control
## Fundo dos botões no estilo do CSS do original (fica atrás do botão: show_behind_parent).
## kind: '' (padrão), 'main' (degradê rosa), 'ghost', 'on' (segmento escolhido), 'tc' (cartão de pista),
## 'chip', 'end' (chip tracejado), 'cap' (capturando botão), 'touch' (botão redondo do toque), 'vb', 'pc' (peça).

var kind := ""
var sel := false
var border_col = null    # borda especial (botões do toque: TURBO/ACEL/ITEM)
var radius := 10.0       # 21/12/2026: botões comuns em pílula de vidro escuro (como no Patrulha Neon); brilho só no foco

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	show_behind_parent = true
	var b := get_parent() as BaseButton
	if b:
		for s in ["mouse_entered", "mouse_exited", "focus_entered", "focus_exited", "button_down", "button_up", "toggled"]:
			if b.has_signal(s): b.connect(s, func(_a = null): queue_redraw())

static func sbox(bg: Color, border: Color, bw: float, r: float) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = bg; s.border_color = border
	s.set_border_width_all(int(ceil(bw))); s.set_corner_radius_all(int(r)); s.anti_aliasing = true; s.corner_detail = 8
	return s

func _draw() -> void:
	var b := get_parent() as BaseButton
	var hov := b != null and (b.is_hovered() and not G.ISTOUCH)
	var foc := b != null and b.has_focus() and Ui.gpf
	var down := b != null and b.is_pressed() and b.action_mode == BaseButton.ACTION_MODE_BUTTON_RELEASE and kind == 'touch'
	var r := Rect2(Vector2.ZERO, size)
	var rad := radius
	if kind == 'touch' or ((kind == '' or kind == 'main' or kind == 'ghost' or kind == 'vb') and size.y <= 60): rad = minf(size.x, size.y) / 2
	elif kind == 'chip' or kind == 'end' or kind == 'on' or kind == 'cap': rad = 8 if kind != 'on' else radius
	var pink := Color.html('#ff3d7f')
	var line := Color(138 / 255.0, 92 / 255.0, 1, .45)
	var bg := Color(.035, .025, .09, .66)
	var bc := line
	match kind:
		'ghost': bg = Color(0, 0, 0, 0)
		'tc': bg = Color(.035, .025, .09, .6)
		'chip': bg = Color(40 / 255.0, 20 / 255.0, 90 / 255.0, .7)
		'end': bg = Color(40 / 255.0, 20 / 255.0, 90 / 255.0, .7)
		'touch': bg = Color(30 / 255.0, 14 / 255.0, 70 / 255.0, .45 if not down else .8)
		'cap': bg = pink; bc = Color.html('#ffb3cb')
	if sel:
		if kind == 'tc': bc = pink
		elif kind == 'chip' or kind == 'end': bg = pink; bc = Color.html('#ffb3cb')
		else: bg = pink; bc = Color.html('#ff8ab0')
	if border_col != null: bc = border_col
	if hov or foc: bc = pink
	if foc:
		var g := sbox(Color(0, 0, 0, 0), Color(1, 61 / 255.0, 127 / 255.0, .65), 3, rad + 3)
		g.shadow_color = Color(1, 61 / 255.0, 127 / 255.0, .55); g.shadow_size = 18
		g.draw_center = false
		draw_style_box(g, r.grow(3))
	elif hov:
		var g := sbox(Color(0, 0, 0, 0), Color(1, 61 / 255.0, 127 / 255.0, .35), 2, rad + 2)
		g.shadow_color = Color(1, 61 / 255.0, 127 / 255.0, .3); g.shadow_size = 14; g.draw_center = false
		draw_style_box(g, r.grow(2))
	if sel and kind == 'tc':
		draw_style_box(sbox(Color(0, 0, 0, 0), Color(1, 61 / 255.0, 127 / 255.0, .5), 2, rad + 2), r.grow(2))
	if kind == 'main' or down and kind == 'main':
		_grad(r, rad, Color.html('#ff3d7f'), Color.html('#c21d6a'))
		var s := sbox(Color(0, 0, 0, 0), Color.html('#ff7fab') if not (hov or foc) else pink, 1, rad); s.draw_center = false
		draw_style_box(s, r)
		return
	if kind == 'end':
		draw_style_box(sbox(bg, Color(0, 0, 0, 0), 0, rad), r)
		_dashed(r, rad, bc)
		return
	draw_style_box(sbox(bg, bc, 1, rad), r)

## retângulo arredondado com degradê vertical (linear-gradient(180deg,a,b))
func _grad(r: Rect2, rad: float, a: Color, b: Color) -> void:
	if r.size.x < 2 or r.size.y < 2: return
	rad = clampf(rad, 1.0, minf(r.size.x, r.size.y) / 2 - .5)
	var pts := PackedVector2Array(); var cols := PackedColorArray()
	var cs := [[r.position + Vector2(r.size.x - rad, rad), -PI / 2], [r.position + Vector2(r.size.x - rad, r.size.y - rad), 0.0], [r.position + Vector2(rad, r.size.y - rad), PI / 2], [r.position + Vector2(rad, rad), PI]]
	for c in cs:
		for i in 9:
			var an: float = c[1] + i / 8.0 * PI / 2
			var p: Vector2 = c[0] + Vector2(cos(an), sin(an)) * rad
			if i == 0 and pts.size() and pts[pts.size() - 1].distance_to(p) < .01: continue
			pts.append(p); cols.append(a.lerp(b, clampf((p.y - r.position.y) / r.size.y, 0, 1)))
	draw_polygon(pts, cols)

func _dashed(r: Rect2, rad: float, c: Color) -> void:
	var p := [r.position + Vector2(rad, 0), r.position + Vector2(r.size.x - rad, 0)]
	var segs := [[r.position + Vector2(rad, 0.5), r.position + Vector2(r.size.x - rad, 0.5)], [r.position + Vector2(rad, r.size.y - .5), r.position + Vector2(r.size.x - rad, r.size.y - .5)],
		[r.position + Vector2(.5, rad), r.position + Vector2(.5, r.size.y - rad)], [r.position + Vector2(r.size.x - .5, rad), r.position + Vector2(r.size.x - .5, r.size.y - rad)]]
	for s in segs: draw_dashed_line(s[0], s[1], c, 1.0, 4.0)
	for k in 4:
		var ctr := [r.position + Vector2(rad, rad), r.position + Vector2(r.size.x - rad, rad), r.position + Vector2(r.size.x - rad, r.size.y - rad), r.position + Vector2(rad, r.size.y - rad)][k] as Vector2
		draw_arc(ctr, rad - .5, PI + k * PI / 2, PI + (k + 1) * PI / 2, 6, c, 1.0, true)
	var _u = p
