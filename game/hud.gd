class_name Hud
## hud, cockpit, itemIcon e fmt do original (desenho 2D com Cv = ctx).

static func fmt(t: float) -> String:
	t = maxf(0, t); var m := int(floor(t / 60)); var s := t - m * 60
	return str(m) + ':' + ('0' if s < 10 else '') + ("%.2f" % s)

## placa de vidro escuro atrás dos números (o fundo agora é cheio de luz)
static var _sb := {}
static func plate(x: float, y: float, w: float, h: float, rad := 14.0, a := .5) -> void:
	var key := "%d|%d" % [int(rad), int(a * 100)]
	if not _sb.has(key):
		var b := StyleBoxFlat.new(); b.bg_color = Color(.022, .014, .06, a); b.border_color = Color(.72, .66, 1, .16); b.set_border_width_all(1); b.set_corner_radius_all(int(rad)); b.corner_detail = 10; _sb[key] = b
	Cv.ci.draw_style_box(_sb[key], Rect2(x, y, w, h))

## instrumentos dentro das telas da cabine (a cabine em si é 3D: render/cabine.gd)
static func telas(r: Dictionary, view) -> void:
	var col: String = r.col; var NOW := G.NOW; var R: Dictionary = G.race
	Cv.save(); Cv.text_baseline = 'middle'; Cv.shadow_blur = 0
	# manche: velocidade, fileira de luzes e faixa do motor
	var e: Array = view.tela('vol'); var w: float = e[1]; var h: float = e[2]; Cv.xf = e[0]
	var bo: bool = r.boost > 0; var fv := clampf(r.v / 134.0, 0, 1); var nl := 14; var sw := w * .92 / nl
	for q in nl:
		var on := q < roundi(fv * nl); var c: String = '#ffe14d' if bo else ('#ff4d6d' if q >= 12 else ('#ffb347' if q >= 9 else col))
		Cv.alpha = 1.0 if on else .16; Cv.fill_style = c; Cv.fill_rect(-w * .46 + q * sw + sw * .12, -h * .43, sw * .76, h * .13)
	Cv.alpha = 1; Cv.text_align = 'center'; Cv.font(700, h * .52); Cv.fill_style = '#ffe14d' if bo else '#ffffff'; Cv.shadow_color = col; Cv.shadow_blur = h * .05; Cv.fill_text(str(roundi(r.v * 3.6)), 0, h * .03); Cv.shadow_blur = 0
	Cv.font(600, h * .15); Cv.fill_style = '#b9a8e6'; Cv.fill_text('km/h', 0, h * .38)
	for q in [-1, 1]:      # motor dos dois lados do número
		Cv.fill_style = 'rgba(138,92,255,.25)'; Cv.fill_rect(q * w * .44 - w * .018, -h * .2, w * .036, h * .62)
		var t := clampf(r.thrL / 1.4, 0, 1) * h * .62; Cv.fill_style = '#ffe14d' if bo else '#5dff9a'; Cv.fill_rect(q * w * .44 - w * .018, h * .42 - t, w * .036, t)
	# esquerda: horizonte, energia e turbo da volta
	e = view.tela('esq'); w = e[1]; h = e[2]; Cv.xf = e[0]
	var rd := h * .38; var hx := -w * .5 + rd + h * .12; var b: float = -r.bank
	Cv.fill_style = 'rgba(89,184,255,.16)'; Cv.begin_path(); Cv.arc(hx, 0, rd, b + PI, b + TAU); Cv.fill()
	Cv.fill_style = 'rgba(255,140,60,.13)'; Cv.begin_path(); Cv.arc(hx, 0, rd, b, b + PI); Cv.fill()
	Cv.stroke_style = col; Cv.line_width = maxf(1.2, h * .02); Cv.begin_path(); Cv.arc(hx, 0, rd, 0, 7); Cv.stroke()
	Cv.stroke_style = '#ffffff'; Cv.begin_path(); Cv.move_to(hx - cos(b) * rd * .92, -sin(b) * rd * .92); Cv.line_to(hx + cos(b) * rd * .92, sin(b) * rd * .92); Cv.stroke()
	Cv.stroke_style = '#ffe14d'; Cv.line_width = maxf(1.5, h * .035); Cv.begin_path(); Cv.move_to(hx - rd * .5, 0); Cv.line_to(hx - rd * .18, 0); Cv.line_to(hx, rd * .2); Cv.line_to(hx + rd * .18, 0); Cv.line_to(hx + rd * .5, 0); Cv.stroke()
	var ex := hx + rd + h * .14; var ew := w * .5 - h * .1 - ex; var en: float = maxf(0, r.en) / Race.EMAX; var low: bool = r.en < 45 and sin(NOW * 12) > 0
	Cv.text_align = 'left'; Cv.font(600, h * .17); Cv.fill_style = '#ff4d6d' if low else '#b9a8e6'; Cv.fill_text(Tx.t('ENERGIA'), ex, h * .06)
	var ec := '#5dff9a' if r.en > 90 else ('#ffe14d' if r.en > 45 else '#ff4d6d'); var ns := 12; var es := ew / ns
	for q in ns:
		var f := clampf(en * ns - q, 0, 1); Cv.fill_style = 'rgba(138,92,255,.25)'; Cv.fill_rect(ex + q * es, h * .2, es * .8, h * .2)
		if f > 0: Cv.fill_style = ec; Cv.fill_rect(ex + q * es, h * .2, es * .8 * f, h * .2)
	var tc := '#ffe14d' if r.lt else 'rgba(150,130,200,.4)'; var tr := h * .16; var tx := ex + tr
	if r.lt: Cv.fill_style = Color(1, .84, .2, .18 + .14 * sin(NOW * 5)); Cv.begin_path(); Cv.arc(tx, -h * .24, tr, 0, 7); Cv.fill()
	Cv.stroke_style = tc; Cv.line_width = maxf(1.2, h * .025); Cv.begin_path(); Cv.arc(tx, -h * .24, tr, 0, 7); Cv.stroke(); itemIcon('turbo', tx, -h * .24, tr * .5, tc)
	if r.drift:
		var lv := 3 if r.dc > 3.4 else (2 if r.dc > 2 else (1 if r.dc > .9 else 0)); Cv.fill_style = ['#fff2a8', '#4db8ff', '#ff9a2e', '#d36bff'][lv]
		for q in 3:
			Cv.alpha = 1.0 if q < lv else .3; Cv.begin_path(); Cv.arc(tx + tr * 2.0 + q * h * .17, -h * .24, h * .055, 0, 7); Cv.fill()
		Cv.alpha = 1
	# direita: item guardado e proteções ligadas
	e = view.tela('dir'); w = e[1]; h = e[2]; Cv.xf = e[0]
	var bx := -w * .5 + h * .5
	if r.item != null:
		var k: String = Race.ITEMK[int(floor(R.time * 14)) % Race.ITEMK.size()] if r.roll > 0 else r.item; var it: Array = Race.ITEMS[k]
		Cv.fill_style = Color(Color.html(it[1]), .12 + (.06 * sin(NOW * 6) if r.roll <= 0 else 0.0)); Cv.fill_rect(-w * .5 + h * .08, -h * .42, h * .84, h * .84)
		itemIcon(k, bx, 0, h * .27, it[1]); Cv.font(700, h * .25); Cv.fill_style = it[1]; Cv.fill_text(Tx.t(it[0]), bx + h * .56, -h * .17 if (r.shield > 0 or r.fase > 0) else 0.0)
	else:
		Cv.stroke_style = 'rgba(150,130,200,.35)'; Cv.line_width = maxf(1.0, h * .02); Cv.begin_path()
		for q in 4:      # cantos do visor vazio
			var sx := -1 if q % 2 == 0 else 1; var sy := -1 if q < 2 else 1; var g := h * .36
			Cv.move_to(bx + sx * g, sy * (g - h * .14)); Cv.line_to(bx + sx * g, sy * g); Cv.line_to(bx + sx * (g - h * .14), sy * g)
		Cv.stroke(); Cv.font(600, h * .17); Cv.fill_style = 'rgba(185,168,230,.55)'; Cv.fill_text(Tx.t('sem item'), bx + h * .56, 0)
	var ln: Array = []
	if r.shield > 0: ln.append([Tx.f('escudo %ss', [int(ceil(r.shield))]), '#7df9ff'])
	if r.fase > 0: ln.append([Tx.f('fase %ss', [int(ceil(r.fase))]), '#cfe4ff'])
	for q in ln.size(): Cv.font(600, h * .19); Cv.fill_style = ln[q][1]; Cv.fill_text(ln[q][0], bx + h * .56, h * (.12 + q * .22) if r.item != null else h * (.22 + q * .2))
	Cv.restore()
	# mira
	var c: Rd.Cam = view.cam; var mx := c.cx; var my := c.cy
	Cv.alpha = .55; Cv.stroke_style = col; Cv.line_width = 1.2
	Cv.begin_path(); Cv.move_to(mx - 14, my); Cv.line_to(mx - 5, my); Cv.move_to(mx + 5, my); Cv.line_to(mx + 14, my); Cv.move_to(mx, my + 5); Cv.line_to(mx, my + 11); Cv.stroke(); Cv.alpha = 1; Cv.text_baseline = 'alphabetic'; Cv.text_align = 'left'

static func hud(r: Dictionary, v: Dictionary, ck := false) -> void:
	if G.SL + G.SR > 0 and G.race.humans < 2: v = {r=v.r, x=v.x + G.SL, y=v.y, w=v.w - G.SL - G.SR, h=v.h, i=v.i}      # fora do recorte da câmera
	var R: Dictionary = G.race; var T: Trk.TrackT = R.T; var sc := maxf(.62, minf(1.25, minf(v.w / 900, v.h / 520)))
	var F := func(w: int, px: float) -> void: Cv.font(w, round(px * sc))
	var NOW := G.NOW
	var touchy: bool = Inp.phone() and r.pi == 0
	Cv.text_baseline = 'top'; Cv.shadow_color = 'rgba(0,0,0,.8)'; Cv.shadow_blur = 6
	var x0: float = v.x + 16 * sc; var y0: float = v.y + 14 * sc
	var full: bool = v.h > 380; var pad := 9 * sc
	plate(x0 - pad, y0 - pad, 168 * sc, 140 * sc + pad * 1.4, 14 * sc)
	Cv.fill_style = r.col; F.call(700, 54); Cv.fill_text(Tx.pos(r.rank), x0, y0); var pw := Cv.measure(Tx.pos(r.rank))
	F.call(600, 20); Cv.fill_style = '#d6c8ff'; Cv.fill_text('/' + str(R.racers.size()), x0 + pw + 4, y0 + 28 * sc)
	F.call(600, 18); Cv.fill_style = '#fff'
	var vt := ''
	if R.gm == 'elim': vt = Tx.f('ELIMINAÇÃO · restam %s', [R.racers.filter(func(o): return not o.out).size()])
	elif R.gm == 'battle': vt = Tx.f('BATALHA · %s', [fmt(maxf(0, 180 - R.time)).left(-3)])
	else: vt = Tx.f('VOLTA %s/%s', [maxi(1, mini(r.lap + 1, R.laps)), R.laps])
	Cv.fill_text(vt, x0, y0 + 62 * sc)
	Cv.fill_style = '#b9a8e6'; F.call(400, 15); Cv.fill_text(fmt(r.ft if r.fin else R.time), x0, y0 + 86 * sc)
	if r.best: Cv.fill_text(Tx.f('melhor %s', [fmt(r.best)]), x0, y0 + 106 * sc)
	# barra da volta
	Cv.shadow_blur = 0; Cv.fill_style = 'rgba(138,92,255,.3)'; Cv.fill_rect(x0, y0 + 128 * sc, 130 * sc, 4 * sc); Cv.fill_style = r.col; Cv.fill_rect(x0, y0 + 128 * sc, 130 * sc * (0.0 if r.lap < 0 else r.s / T.L), 4 * sc)
	if not ck: _veloc(r, v, sc, touchy)      # na cabine, isto está nas telas do painel
	# fantasma, relógio, vidas
	Cv.text_align = 'center'
	if R.gm == 'tt' and not r.dnf:
		F.call(700, 34); Cv.fill_style = '#ff4d6d' if (r.tl < 8 and sin(NOW * 10) > 0) else '#ffe14d'; Cv.fill_text(("%.1f" % r.tl) + ' s', v.x + v.w / 2, v.y + 64 * sc)
		if R.ghost != null and R.ghost.has('md'): F.call(600, 15); Cv.fill_style = Metas.COR[R.ghost.md]; Cv.fill_text(Tx.t(Metas.NOMES[R.ghost.md]) + ' ' + fmt(R.ghost.t), v.x + v.w / 2, v.y + 100 * sc)
	if R.gm == 'battle':
		F.call(700, 24); Cv.fill_style = '#ff4d6d'; Cv.fill_text('◆'.repeat(maxi(0, r.lives)) + '◇'.repeat(maxi(0, 3 - r.lives)), v.x + v.w / 2, v.y + 60 * sc)
	if r.out:
		F.call(700, 48); Cv.fill_style = '#ff4d6d'; Cv.fill_text(Tx.t('FORA'), v.x + v.w / 2, v.y + v.h * .45)
	Cv.text_align = 'left'
	if not ck: _item(R, r, v, sc, touchy)
	# minimapa
	var ms := minf(130 * sc, v.h * .3); var mx: float = v.x + v.w - ms / 2 - 16 * sc; var my: float = v.y + ms / 2 + 14 * sc
	plate(mx - ms / 2 - pad, my - ms / 2 - pad, ms + pad * 2, ms + pad * 2, 16 * sc, .42)
	Cv.stroke_style = Tema.c('rail'); Cv.line_width = 2; Cv.shadow_color = Tema.c('rail'); Cv.shadow_blur = 7; Cv.begin_path()
	for i in T.mini.size():
		var p := T.mini[i]
		if i: Cv.line_to(mx + p.x * ms, my + p.y * ms)
		else: Cv.move_to(mx + p.x * ms, my + p.y * ms)
	Cv.close_path(); Cv.stroke()
	Cv.shadow_blur = 0
	for o in R.racers:
		if o.out: continue
		var fp: Vector3 = o.fp if o.fall > 0 else Trk.fr(T, o.s).p
		var x: float = mx + ((fp.x - T.box[0]) * T.msc - (T.box[1] - T.box[0]) * T.msc / 2) * ms; var y: float = my + ((fp.z - T.box[2]) * T.msc - (T.box[3] - T.box[2]) * T.msc / 2) * ms
		Cv.fill_style = o.col; Cv.begin_path(); Cv.arc(x, y, 4.5 if o == r else 3.0, 0, 7); Cv.fill()
	_arrival(R, r, v, F)
	_lock(R, r, v, sc, ck)
	# contagem
	Cv.text_align = 'center'; Cv.shadow_blur = 10; Cv.shadow_color = 'rgba(0,0,0,.8)'
	if R.time < 0:
		_intro(R, v, sc)
		var fr: float = -R.time - floor(-R.time); var pop := 1.0 + .5 * pow(clampf(fr * 1.6 - .6, 0, 1), 2)
		var y: float = v.y + v.h * .34; Cv.alpha = clampf(.35 + fr * 2.2, 0, 1); Cv.shadow_color = '#ffe14d'; Cv.shadow_blur = 16
		F.call(700, 104 * pop); Cv.fill_style = '#fff6c8'; Cv.fill_text(str(int(ceil(-R.time))), v.x + v.w / 2, y - 52 * sc * (pop - 1)); Cv.alpha = 1
	elif R.time < .9:
		Cv.alpha = clampf((.9 - R.time) * 3, 0, 1); Cv.shadow_color = '#2ff0c8'; Cv.shadow_blur = 18
		F.call(700, 104 + 70 * R.time); Cv.fill_style = '#d8fff6'; Cv.fill_text(Tx.t('VAI!'), v.x + v.w / 2, v.y + v.h * .30); Cv.alpha = 1
	Cv.shadow_color = 'rgba(0,0,0,.85)'; Cv.shadow_blur = 10
	Cv.text_align = 'left'; Cv.shadow_blur = 0

static func _veloc(r: Dictionary, v: Dictionary, sc: float, touchy: bool) -> void:
	var F := func(w: int, px: float) -> void: Cv.font(w, round(px * sc))
	var NOW := G.NOW; var pad := 9 * sc
	# velocímetro
	var RR := 62 * sc; var ox: float = v.x + 24 * sc + RR; var oy: float = v.y + v.h - (100.0 if touchy else 22 * sc) - RR * .45; var a0 := PI * .8; var a1 := PI * 2.2; var fv := minf(1, r.v / 134)
	plate(ox - RR - pad, oy - RR - pad, RR * 2 + 186 * sc + pad, RR * 1.62 + pad * 2, 20 * sc)
	Cv.line_cap = 'round'; Cv.line_width = 7 * sc; Cv.stroke_style = 'rgba(138,92,255,.25)'; Cv.begin_path(); Cv.arc(ox, oy, RR, a0, a1); Cv.stroke()
	var vc: String = '#ffe14d' if r.boost > 0 else r.col; Cv.stroke_style = vc; Cv.shadow_color = vc; Cv.shadow_blur = 14; Cv.begin_path(); Cv.arc(ox, oy, RR, a0, a0 + (a1 - a0) * fv); Cv.stroke(); Cv.shadow_blur = 0
	Cv.line_width = 1.5; Cv.stroke_style = 'rgba(214,200,255,.6)'; Cv.begin_path()
	for k in 13:
		var a := a0 + (a1 - a0) * k / 12.0; var r1 := RR - 9 * sc; var r2 := RR - (13 if k % 3 else 17) * sc
		Cv.move_to(ox + cos(a) * r1, oy + sin(a) * r1); Cv.line_to(ox + cos(a) * r2, oy + sin(a) * r2)
	Cv.stroke()
	Cv.text_align = 'center'; F.call(700, 26); Cv.fill_style = '#fff'; Cv.fill_text(str(roundi(r.v * 3.6)), ox, oy - 14 * sc); F.call(400, 12); Cv.fill_style = '#b9a8e6'; Cv.fill_text('km/h', ox, oy + 14 * sc); Cv.text_align = 'left'; Cv.line_cap = 'butt'
	# energia
	var ex := ox + RR + 18 * sc; var ey := oy + RR * .55; var ew := 150 * sc; F.call(600, 12)
	Cv.fill_style = '#ff4d6d' if (r.en < 45 and sin(NOW * 12) > 0) else '#b9a8e6'; Cv.fill_text(Tx.t('ENERGIA'), ex, ey - 30 * sc)
	Cv.fill_style = 'rgba(138,92,255,.25)'; Cv.fill_rect(ex, ey - 12 * sc, ew, 9 * sc); Cv.fill_style = '#5dff9a' if r.en > 90 else ('#ffe14d' if r.en > 45 else '#ff4d6d'); Cv.fill_rect(ex, ey - 12 * sc, ew * maxf(0, r.en) / Race.EMAX, 9 * sc)
	# turbo da volta: medalhão encostado no velocímetro, aceso quando há um guardado e apagado quando já foi usado
	var tx := ex + 20 * sc; var ty := oy - RR * .62; var tr := 19 * sc; var pl := .5 + .5 * sin(NOW * 5)
	Cv.fill_style = Color(1, .84, .2, .22 + .14 * pl) if r.lt else Color(.35, .28, .6, .16); Cv.begin_path(); Cv.arc(tx, ty, tr, 0, 7); Cv.fill()
	Cv.stroke_style = '#ffe14d' if r.lt else 'rgba(138,92,255,.45)'; Cv.line_width = (3.5 if r.lt else 1.5) * sc
	if r.lt: Cv.shadow_color = '#ffe14d'; Cv.shadow_blur = 8 + 10 * pl
	Cv.begin_path(); Cv.arc(tx, ty, tr, 0, 7); Cv.stroke(); Cv.shadow_blur = 0
	itemIcon('turbo', tx, ty, 9 * sc, '#ffe14d' if r.lt else 'rgba(150,130,200,.45)')
	# drift
	if r.drift:
		var lv := 3 if r.dc > 3.4 else (2 if r.dc > 2 else (1 if r.dc > .9 else 0))
		Cv.fill_style = ['#fff2a8', '#4db8ff', '#ff9a2e', '#d36bff'][lv]; F.call(700, 16); Cv.fill_text('●'.repeat(lv) + '○'.repeat(3 - lv), ex, ey - 52 * sc)

static func _item(R: Dictionary, r: Dictionary, v: Dictionary, sc: float, touchy: bool) -> void:
	var F := func(w: int, px: float) -> void: Cv.font(w, round(px * sc))
	var NOW := G.NOW
	# item
	var s := 64 * sc; var ix: float = v.x + v.w - s - 16 * sc; var iy: float = v.y + v.h - s - (120.0 if touchy else 20 * sc)
	Cv.shadow_blur = 0
	if not touchy: plate(ix, iy, s, s, 14 * sc, .58)      # no celular o item aparece dentro do botão TIRO
	if r.item != null and r.roll <= 0 and not touchy:
		var gl := StyleBoxFlat.new(); gl.draw_center = false; gl.set_corner_radius_all(int(14 * sc)); gl.set_border_width_all(2); gl.border_color = Color.html(Race.ITEMS[r.item][1]); gl.shadow_color = Color(gl.border_color, .35 + .15 * sin(NOW * 6)); gl.shadow_size = int(9 * sc); Cv.ci.draw_style_box(gl, Rect2(ix, iy, s, s))
	if r.item != null and not touchy:
		var k: String = Race.ITEMK[int(floor(R.time * 14)) % Race.ITEMK.size()] if r.roll > 0 else r.item; var it: Array = Race.ITEMS[k]
		itemIcon(k, ix + s / 2, iy + s / 2, s * .34, it[1]); F.call(600, 14); Cv.fill_style = it[1]; Cv.text_align = 'center'; Cv.fill_text(Tx.t(it[0]), ix + s / 2, iy + s + 4 * sc); Cv.text_align = 'left'
	if r.fase > 0:
		F.call(600, 14); Cv.fill_style = '#cfe4ff'; Cv.text_align = 'right'; Cv.fill_text(Tx.f('fase %ss', [int(ceil(r.fase))]), ix + s, iy + (s - 40 * sc if touchy else -38 * sc)); Cv.text_align = 'left'
	if r.shield > 0:
		F.call(600, 14); Cv.fill_style = '#7df9ff'; Cv.text_align = 'right'; Cv.fill_text(Tx.f('escudo %ss', [int(ceil(r.shield))]), ix + s, iy + (s - 20 * sc if touchy else -20 * sc)); Cv.text_align = 'left'

## mensagens da chegada (as únicas durante a corrida; pedido de 23/12/2026)
static func _arrival(R: Dictionary, r: Dictionary, v: Dictionary, F: Callable) -> void:
	var t := ''; var sub := ''; var col := '#ffffff'
	if r.dnf: t = Tx.t('Tempo esgotado!'); col = '#ff4d6d'
	elif r.fin:
		if R.gm == 'tt': t = Tx.t('Chegou a tempo!'); col = '#5dff9a'
		else:
			var p: int = R.order.find(r) + 1; t = Tx.t('Vitória!') if p == 1 else Tx.f('%s lugar!', [Tx.pos(p)]); col = ['#ffe14d', '#dfe6ff', '#ffb27a'][p - 1] if p <= 3 else '#ffffff'
		sub = fmt(r.ft)
	elif R.end and not r.out and (R.gm == 'elim' or R.gm == 'battle') and R.racers.filter(func(o): return not o.out).size() == 1: t = Tx.t('Vitória!'); col = '#ffe14d'
	if t == '': return
	var foto: bool = R.time - R.photo < 2.2
	if foto: sub = Tx.t('FOTO-CHEGADA!')
	Cv.text_align = 'center'; Cv.shadow_blur = 14; Cv.shadow_color = 'rgba(0,0,0,.85)'
	F.call(700, 64); Cv.fill_style = col; Cv.fill_text(t, v.x + v.w / 2, v.y + v.h * .24)
	if sub != '': F.call(600, 24); Cv.fill_style = '#ffe14d' if foto else '#d6c8ff'; Cv.fill_text(sub, v.x + v.w / 2, v.y + v.h * .24 + 72 * maxf(.62, minf(1.25, minf(v.w / 900, v.h / 520))))
	Cv.shadow_blur = 0

## aviso de míssil: anel que se fecha até o impacto. Amarelo = vem vindo; vermelho com as setas = aperte o giro de 90° agora
static func _lock(R: Dictionary, r: Dictionary, v: Dictionary, sc: float, ck := false) -> void:
	var cx: float = v.x + v.w / 2; var cy: float = v.y + v.h * (.64 if ck else (.80 if not Inp.phone() else .70))
	var ok: float = R.time - r.evOk
	if r.evOk > 0 and ok < .6:      # escapou: o anel se abre em verde
		Cv.alpha = 1 - ok / .6; Cv.stroke_style = '#5dff9a'; Cv.shadow_color = '#5dff9a'; Cv.shadow_blur = 12; Cv.line_width = 4 * sc; Cv.begin_path(); Cv.arc(cx, cy, (30 + 90 * ok) * sc, 0, 7); Cv.stroke(); Cv.alpha = 1; Cv.shadow_blur = 0
	if r.lock < 0 or r.fin or r.out or r.fall > 0: return
	var win: bool = r.lock <= Race.EVWIN[G.dif()] and r.shield <= 0; var blink := .55 + .45 * sin(G.NOW * (18 if win else 11)); var col := '#ff3d5f' if win else ('#7df9ff' if r.shield > 0 else '#ffe14d')
	# borda de baixo acesa: o perigo vem de trás
	for k in 4:
		Cv.alpha = (.16 - k * .035) * blink; Cv.fill_style = col; Cv.fill_rect(v.x, v.y + v.h - (k + 1) * 9 * sc, v.w, 9 * sc)
	Cv.alpha = 1; Cv.shadow_color = col; Cv.shadow_blur = 12
	var rad := (30 + 46 * clampf(r.lock / 3.0, 0, 1)) * sc
	Cv.stroke_style = col; Cv.line_width = 4 * sc
	for k in 4:
		var a: float = k * PI / 2 + PI / 4 + r.lock * 1.2; Cv.begin_path(); Cv.arc(cx, cy, rad, a - .5, a + .5); Cv.stroke()
	Cv.alpha = blink; itemIcon('missil', cx, cy, 17 * sc, col); Cv.alpha = 1
	if win:
		Cv.stroke_style = col; Cv.fill_style = col; Cv.line_width = 5 * sc
		for q in [-1, 1]:      # setas curvas dos dois lados, com o botão que faz o giro
			var x0: float = cx + q * 74 * sc; Cv.begin_path()
			if q > 0: Cv.arc(x0, cy, 20 * sc, -2.4, .4)
			else: Cv.arc(x0, cy, 20 * sc, PI - .4, PI + 2.4)
			Cv.stroke()
			var tx: float = x0 + q * 20 * sc * cos(.4); var ty: float = cy + 20 * sc * sin(.4)
			Cv.begin_path(); Cv.move_to(tx - 9 * sc, ty - 3 * sc); Cv.line_to(tx + 9 * sc, ty - 3 * sc); Cv.line_to(tx, ty + 10 * sc); Cv.close_path(); Cv.fill()
			var nm := Inp.knName(r.pi, q)
			if nm != '': Cv.font(700, round(18 * sc)); Cv.text_align = 'center'; Cv.fill_text(nm, x0 + q * 46 * sc, cy - 9 * sc)
	Cv.shadow_blur = 0

## letreiro de abertura (como o "ZONA 1" do Patrulha Neon): nome da pista e do lugar, com o traço que se abre
static func _intro(R: Dictionary, v: Dictionary, sc: float) -> void:
	var t: float = R.time + 3.6; var a := clampf(t * 3, 0, 1) * clampf((2.6 - t) * 2.5, 0, 1)
	if a <= 0: return
	var cx: float = v.x + v.w / 2; var y: float = v.y + maxf(54.0, v.h * .10); var k := 1 - pow(1 - clampf(t * 1.4, 0, 1), 3); var col := Tema.c('arch')
	Cv.alpha = a; Cv.shadow_color = col; Cv.shadow_blur = 14
	Cv.font(700, round(40 * sc)); Cv.fill_style = '#ffffff'; Cv.fill_text(Tx.t(str(R.def.name)).to_upper(), cx, y)
	var w := minf(v.w * .34, 330 * sc) * k; Cv.stroke_style = col; Cv.line_width = 2.5; Cv.begin_path(); Cv.move_to(cx - w, y + 52 * sc); Cv.line_to(cx + w, y + 52 * sc); Cv.stroke()
	Cv.font(600, round(18 * sc)); Cv.fill_style = col; Cv.shadow_blur = 6; Cv.shadow_color = 'rgba(0,0,0,.8)'
	Cv.fill_text(Tx.t(Tema.MUNDOS[Tema.cur / 5] if Tema.cur >= 5 else Tema.t.nome) + '  ·  ' + Tx.dec("%.1f" % (R.T.L / 1000.0)) + ' km', cx, y + 62 * sc); Cv.alpha = 1

static func itemIcon(k: String, x: float, y: float, s: float, c: String) -> void:
	Cv.save(); Cv.stroke_style = c; Cv.fill_style = c; Cv.line_width = 2.5; Cv.shadow_color = c; Cv.shadow_blur = 10; Cv.begin_path()
	if k == 'missil':
		Cv.move_to(x - s, y + s * .3); Cv.line_to(x + s * .6, y + s * .3); Cv.line_to(x + s, y); Cv.line_to(x + s * .6, y - s * .3); Cv.line_to(x - s, y - s * .3); Cv.close_path()
		Cv.move_to(x - s, y - s * .3); Cv.line_to(x - s * 1.1, y - s * .7); Cv.move_to(x - s, y + s * .3); Cv.line_to(x - s * 1.1, y + s * .7)
	elif k == 'mina':
		Cv.arc(x, y, s * .6, 0, 7)
		for i in 8:
			var a := i / 8.0 * 7; Cv.move_to(x + cos(a) * s * .6, y + sin(a) * s * .6); Cv.line_to(x + cos(a) * s, y + sin(a) * s)
	elif k == 'escudo':
		Cv.move_to(x, y - s); Cv.line_to(x + s * .85, y - s * .55); Cv.line_to(x + s * .7, y + s * .4); Cv.line_to(x, y + s); Cv.line_to(x - s * .7, y + s * .4); Cv.line_to(x - s * .85, y - s * .55); Cv.close_path()
	elif k == 'turbo':
		for i in 3:
			var o := (i - 1) * s * .6; Cv.move_to(x - s * .5 + o, y - s * .7); Cv.line_to(x + o + s * .1, y); Cv.line_to(x - s * .5 + o, y + s * .7)
	elif k == 'fase':      # fantasminha
		Cv.move_to(x - s * .7, y + s); Cv.line_to(x - s * .7, y - s * .1); Cv.quadratic_curve_to(x - s * .7, y - s, x, y - s); Cv.quadratic_curve_to(x + s * .7, y - s, x + s * .7, y - s * .1); Cv.line_to(x + s * .7, y + s)
		Cv.line_to(x + s * .35, y + s * .65); Cv.line_to(x, y + s); Cv.line_to(x - s * .35, y + s * .65); Cv.close_path()
		Cv.move_to(x - s * .28, y - s * .25); Cv.line_to(x - s * .28, y + s * .05); Cv.move_to(x + s * .28, y - s * .25); Cv.line_to(x + s * .28, y + s * .05)
	elif k == 'laser':
		Cv.move_to(x - s, y + s * .6); Cv.line_to(x + s, y - s * .6); Cv.move_to(x - s, y - s * .1); Cv.line_to(x - s * .4, y + s * .9); Cv.move_to(x + s, y - s * .6); Cv.line_to(x + s * .4, y - s)
	Cv.stroke(); Cv.restore()
