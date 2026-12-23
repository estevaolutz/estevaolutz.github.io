class_name Trans
## Transições e apresentação (dono: agente APRESENTAÇÃO). Ganchos chamados pelo Core.
##  - abertura (splash) curta e pulável, desenhada na camada de cima (ui/overlay.gd → draw_top)
##  - fundo vivo do menu (demonstração: naves neon, grade em perspectiva) e o logo traçado letra a letra
##  - cartões de onda / zona / nave-mãe (substituem o banner antigo do HUD; mesmos textos: G.banner*)
##  - cortinas entre telas (menu → jogo, jogo → menu)
## Tudo respeita Q.level(): no 0 as animações ficam simples (sem traçado, menos naves).

const CY := Color("#29f3ff")
const MG := Color("#ff3df2")
const YE := Color("#ffe14a")

static var t := 0.0                  # relógio próprio (segundos)
const SPLASH_DUR := 1.7
static var splash := 0.0             # tempo da abertura; < 0 = terminou
static var _splash_ok := false       # a abertura só vale se o app começou no menu
static var logo_t := -1.0            # tempo desde o início do traçado do logo (-1 = ainda não)
static var wipe := 0.0               # cortina: 1 → 0
static var wipe_dur := 0.4
static var wipe_kind := ""
static var _last_state := ""
static var _frames := 0

# ---------------------------------------------------------------- ganchos do Core
static var _wave_n := 0
static func on_wave(n: int, _nova_zona: bool) -> void:
	_wave_n = n

static func update(dt: float) -> void:
	t += dt
	_frames += 1
	if splash >= 0.0:
		if _frames == 1: _splash_ok = G.state == "menu" and not _arg("nosplash")
		if not _splash_ok or G.state != "menu":
			_end_splash()
		else:
			splash += dt
			if splash >= SPLASH_DUR: _end_splash()
	if logo_t >= 0.0: logo_t += dt
	if wipe > 0.0: wipe = maxf(0.0, wipe - dt / wipe_dur)
	if G.state == "menu" or G.state == "rank": _demo_update(dt)
	if _frames == 4 and G.state == "play": _test_card()
	_banner_update()

## teste visual: --cartao=onda|boss refaz o banner da onda atual sem a entrada de zona
static func _test_card() -> void:
	for a in OS.get_cmdline_user_args():
		if not a.begins_with("--cartao="): continue
		var k := a.substr(9)
		G.bannerSub = ""
		if k == "boss" and G.wave % 5 == 0:
			var bi = Boss.bossInfo(G.wave)
			G.bannerTxt = Tx.nave(str(bi.def.nome)).to_upper(); G.bannerCol = bi.def.col; G.banner = 2.4
		else:
			G.bannerTxt = Tx.f("ONDA %s", [G.wave]); G.bannerCol = "#ff3df2"; G.banner = 2.4

static func draw() -> void:
	# chamado no fim do Core.draw (camada do jogo, por baixo dos menus)
	if G.state == "menu" or G.state == "rank":
		_demo_draw()
		if G.state == "menu" and Ui.sub == "" and not Inp.cfgOpen: _logo_draw()
	elif not G.V3.get("on"):
		_banner_draw()

## camada de cima de tudo (CanvasLayer próprio): abertura e cortinas
static func draw_top() -> void:
	if splash >= 0.0 and _splash_ok: _splash_draw()
	if wipe > 0.0: _wipe_draw()

static func top_active() -> bool:
	return (splash >= 0.0 and _splash_ok) or wipe > 0.0

## chamado pelo Ui.on_state a cada troca de tela
static func on_state(s: String) -> void:
	var old := _last_state
	_last_state = s
	if old == s: return
	if s == "play" and (old == "menu" or old == "over" or old == "cont"):
		_start_wipe("in", 0.55)
		_bTxt = ""          # o cartão da primeira onda começa do zero
	elif s == "menu" and (old == "pause" or old == "over" or old == "play"):
		_start_wipe("fade", 0.4)
		_demo_reset()
		logo_t = 0.0

static func _start_wipe(k: String, d: float) -> void:
	if splash >= 0.0 and _splash_ok: return
	wipe_kind = k; wipe_dur = d; wipe = 1.0

static func skip_splash() -> void:
	if splash >= 0.0 and splash < SPLASH_DUR - 0.25: splash = SPLASH_DUR - 0.25

static func _end_splash() -> void:
	var was := _splash_ok
	splash = -1.0
	_splash_ok = false
	if logo_t < 0.0: logo_t = 0.0
	if was: Ui.intro()

static func _arg(k: String) -> bool:
	for a in OS.get_cmdline_user_args():
		if a == "--" + k: return true
	return false

static func _ease(x: float) -> float:
	x = clampf(x, 0.0, 1.0)
	return 1.0 - pow(1.0 - x, 3.0)

# ================================================================ abertura
static func _splash_draw() -> void:
	var W := G.W; var H := G.H
	var s := splash
	var out := clampf((s - (SPLASH_DUR - 0.35)) / 0.35, 0.0, 1.0)     # sumindo no fim
	Cx.alpha = 1.0
	Cx.fill_rect(-50, -50, W + 100, H + 100, Color(0, 0, 0, 1.0 - out))
	var a := 1.0 - out
	if a <= 0.0: return
	var cx := W / 2.0; var cy := H * 0.44
	var R := minf(78.0, W * 0.16)
	var f := _ease(s / 0.75)
	# anel que se fecha em volta
	Neon.neon(MG, 2, func(): Cx.arc(cx, cy, R * 1.75, -PI / 2, -PI / 2 + TAU * f), a * 0.8)
	# nave do jogador desenhada em traço
	_trace_shape(Neon.SH.player, cx, cy, R, f, CY, 3.0, a)
	if s > 0.75:
		var k := clampf((s - 0.75) / 0.12, 0.0, 1.0)
		# lampejo quando acende
		Cx.alpha = a * (1.0 - k) * 0.5
		Cx.fill_circle(cx, cy, R * 2.2 * (0.6 + k), Color(CY, 0.5))
		Cx.alpha = 1.0
	if s > 0.8:
		var ta := clampf((s - 0.8) / 0.3, 0.0, 1.0) * a
		var title := " ".join(Tx.TITULO)
		var fs := Neon.fit_size(title, 34, W * 0.8)
		# letras espaçadas que se aproximam
		var sp := lerpf(fs * 0.9, fs * 0.28, _ease((s - 0.8) / 0.6))
		_spaced(title, cx, cy + R * 2.3, fs, sp, CY.lerp(Color.WHITE, 0.3), ta)
	Cx.alpha = 1.0

## texto com espaçamento entre letras, centrado
static func _spaced(txt: String, cx: float, y: float, fs: float, sp: float, col: Color, a: float, outline := false) -> void:
	var tw := 0.0
	var ws := []
	for ch in txt:
		var w := Cx.text_width(ch, fs)
		ws.append(w); tw += w
	tw += sp * (txt.length() - 1)
	var x := cx - tw / 2.0
	var oa := Cx.alpha
	Cx.alpha = oa * a
	var i := 0
	for ch in txt:
		if ch != " ": Neon.glow_text(ch, x, y, fs, col, "left", outline)
		x += ws[i] + sp
		i += 1
	Cx.alpha = oa

## contorno de uma forma (SH) desenhado até a fração f do perímetro, com uma "cabeça" brilhante
static func _trace_shape(sh, x: float, y: float, r: float, f: float, col, w: float, a: float) -> void:
	if f >= 1.0:
		Neon.neon_sh(col, w, sh, x, y, r, 0.0, a)
		return
	var polys := []
	for p in sh:
		var q := PackedVector2Array()
		for v in p: q.append(Vector2(x + v[0] * r, y + v[1] * r))
		if q.size() > 2: q.append(q[0])
		polys.append(q)
	var heads := _partial(polys, f, col, w, a)
	if Q.level() > 0:
		for h in heads: Cx.fill_circle(h.x, h.y, w * 1.6, Color(1, 1, 1, a))

## desenha as polilinhas até a fração f do comprimento de cada uma; devolve as pontas
static func _partial(polys: Array, f: float, col = CY, w := 3.0, a := 1.0) -> Array:
	var heads := []
	Neon.neon(col, w, func():
		for q in polys:
			var L := 0.0
			for i in range(1, q.size()): L += q[i - 1].distance_to(q[i])
			var want := L * f
			var acc := 0.0
			Cx.move_to(q[0].x, q[0].y)
			for i in range(1, q.size()):
				var d: float = q[i - 1].distance_to(q[i])
				if acc + d >= want:
					var p: Vector2 = q[i - 1].lerp(q[i], (want - acc) / maxf(d, 0.001))
					Cx.line_to(p.x, p.y); heads.append(p)
					break
				Cx.line_to(q[i].x, q[i].y)
				acc += d, a)
	return heads

# ================================================================ cortinas
static func _wipe_draw() -> void:
	var W := G.W; var H := G.H
	var k := wipe            # 1 → 0
	if wipe_kind == "in":
		# "liga a tela": faixa clara que abre do meio para fora, depois o preto some
		var open := _ease((1.0 - k) / 0.55)
		var gap := H * 0.5 * open
		var top := H / 2.0 - gap; var bot := H / 2.0 + gap
		var fade := clampf(k / 0.5, 0.0, 1.0)
		Cx.fill_rect(-50, -50, W + 100, top + 50, Color(0, 0, 0, 1))
		Cx.fill_rect(-50, bot, W + 100, H - bot + 50, Color(0, 0, 0, 1))
		Cx.fill_rect(-50, top, W + 100, bot - top, Color(0, 0, 0, fade * 0.85))
		var la := clampf(k * 2.0, 0.0, 1.0)
		var lw := W * minf(1.0, (1.0 - k) * 3.0)
		Neon.neon(CY, 2.5, func(): Cx.move_to(W / 2 - lw / 2, top); Cx.line_to(W / 2 + lw / 2, top), la)
		Neon.neon(MG, 2.5, func(): Cx.move_to(W / 2 - lw / 2, bot); Cx.line_to(W / 2 + lw / 2, bot), la)
	else:
		Cx.fill_rect(-50, -50, W + 100, H + 100, Color(0, 0, 0, k))

# ================================================================ fundo vivo do menu
static var _en: Array = []       # naves inimigas da demonstração
static var _sb: Array = []       # tiros
static var _pt: Array = []       # estilhaços
static var _rg: Array = []       # anéis
static var _pl := {"x": 0.0, "y": 0.0, "tx": 0.0, "cd": 0.0, "rot": 0.0}
static var _spawn := 0.5
const _KINDS := [["diver", "diver"], ["zig", "zig"], ["gunner", "gun"], ["split", "split"], ["mine", "mine"], ["tank", "tank"], ["orbitador", "orbitador"], ["medusa", "medusa"]]

static func _demo_reset() -> void:
	_en.clear(); _sb.clear(); _pt.clear(); _rg.clear(); _spawn = 0.3
	_pl.x = G.W / 2.0; _pl.tx = G.W / 2.0

static func _demo_update(dt: float) -> void:
	var W := G.W; var H := G.H
	if _pl.x == 0.0: _demo_reset()
	var maxE := 3 if Q.level() == 0 else 6
	_spawn -= dt
	if _spawn <= 0.0 and _en.size() < maxE:
		_spawn = randf_range(0.9, 1.8)
		var k: Array = _KINDS[randi() % _KINDS.size()]
		var side := randf() < 0.5
		var x0 := randf_range(W * 0.06, W * 0.28) if side else randf_range(W * 0.72, W * 0.94)
		if W < 700: x0 = randf_range(W * 0.12, W * 0.88)
		_en.append({"sh": k[0], "col": Neon.C.get(k[1], "#ff3df2"), "x": x0, "x0": x0, "y": -40.0, "r": randf_range(20, 30),
			"vy": randf_range(45, 80), "ph": randf() * TAU, "amp": randf_range(30, 90), "hp": 2, "fl": 0.0, "rot": 0.0})
	for e in _en:
		e.y += e.vy * dt
		e.ph += dt * 1.3
		e.x = e.x0 + sin(e.ph) * e.amp
		e.fl = maxf(0.0, e.fl - dt)
	_en = _en.filter(func(e): return e.y < H + 60 and e.hp > 0)
	# a nave da demonstração persegue o inimigo mais baixo e atira
	var alvo = null
	for e in _en:
		if e.y > 40 and (alvo == null or e.y > alvo.y): alvo = e
	_pl.tx = alvo.x if alvo != null else W / 2.0 + sin(t * 0.6) * W * 0.25
	var dx: float = _pl.tx - _pl.x
	_pl.x += clampf(dx * 2.2, -380, 380) * dt
	_pl.rot = lerpf(_pl.rot, clampf(dx * 0.002, -0.3, 0.3), minf(1.0, dt * 6))
	_pl.y = H * 0.86 + sin(t * 1.7) * 8
	_pl.cd -= dt
	if _pl.cd <= 0.0 and alvo != null and absf(dx) < 70:
		_pl.cd = 0.26
		_sb.append({"x": _pl.x, "y": _pl.y - 30})
	for b in _sb:
		b.y -= 900 * dt
		for e in _en:
			if e.hp > 0 and absf(b.x - e.x) < e.r and absf(b.y - e.y) < e.r:
				b.y = -100.0; e.hp -= 1; e.fl = 0.08
				if e.hp <= 0: _boom(e)
				break
	_sb = _sb.filter(func(b): return b.y > -50)
	for p in _pt:
		p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.life -= dt * 1.1
	_pt = _pt.filter(func(p): return p.life > 0)
	for r in _rg:
		r.r += r.vr * dt; r.life -= dt * 2.2
	_rg = _rg.filter(func(r): return r.life > 0)

static func _boom(e) -> void:
	var n := 6 if Q.level() == 0 else 12
	for i in n:
		var a := randf() * TAU; var sp := randf_range(60, 260)
		_pt.append({"x": e.x, "y": e.y, "vx": cos(a) * sp, "vy": sin(a) * sp, "a": randf() * TAU, "va": randf_range(-8, 8),
			"len": randf_range(8, 20), "col": e.col, "life": 1.0})
	_rg.append({"x": e.x, "y": e.y, "r": e.r * 0.5, "vr": e.r * 6, "col": e.col, "life": 1.0})

static func _demo_draw() -> void:
	var W := G.W; var H := G.H
	var A := 0.55          # tudo da demonstração fica atrás, discreto
	_grid_draw(A)
	for e in _en:
		Neon.neon_sh("#ffffff" if e.fl > 0 else e.col, 2.5, Neon.SH[e.sh], e.x, e.y, e.r, 0.0, A)
	if _sb.size():
		Neon.neon(Neon.C.pbul, 2.5, func():
			for b in _sb: Cx.move_to(b.x, b.y); Cx.line_to(b.x, b.y + 20), A)
	# nave do jogador com chama
	var fl := 1.2 + sin(t * 40) * 0.2
	var px: float = _pl.x; var py: float = _pl.y; var r := 28.0
	Neon.neon(Neon.C.flame, 2.5, func():
		Cx.move_to(px - 0.17 * r, py + 0.85 * r); Cx.line_to(px, py + (0.85 + fl * 0.55) * r); Cx.line_to(px + 0.17 * r, py + 0.85 * r), A)
	Neon.neon_sh(Neon.C.player, 3, Neon.SH.player, px, py, r, _pl.rot, A + 0.15)
	for p in _pt:
		var c: float = cos(p.a) * p.len / 2; var s: float = sin(p.a) * p.len / 2
		Cx.begin_path(); Cx.move_to(p.x - c, p.y - s); Cx.line_to(p.x + c, p.y + s)
		Cx.alpha = maxf(0, p.life) * A; Cx.stroke(p.col, 2.5)
	Cx.alpha = 1.0; Cx.begin_path()
	for rg in _rg: Neon.neon(rg.col, 2, func(): Cx.arc(rg.x, rg.y, rg.r, 0, TAU), maxf(0, rg.life) * A)
	# vinheta: escurece o centro de cima, onde ficam o logo e os botões (legibilidade)
	if Q.level() > 0:
		var cx := W / 2.0
		for i in 3:
			Cx.fill_circle(cx, H * 0.42, minf(W, H) * (0.55 - i * 0.12), Color(0, 0, 0, 0.16))

## grade em perspectiva na parte de baixo (horizonte magenta), andando na direção de quem joga
static func _grid_draw(A: float) -> void:
	var W := G.W; var H := G.H
	var hz := H * 0.74
	var ci := G.ci
	var col := Color(MG, 0.22 * A * 1.6)
	# horizonte com brilho
	Neon.neon(MG, 2, func(): Cx.move_to(0, hz); Cx.line_to(W, hz), 0.5 * A)
	var n := 7 if Q.level() == 0 else 11
	var off := fmod(t * 0.55, 1.0)
	for i in n:
		var z := (i + off) / n            # 0 = horizonte, 1 = perto
		var y := hz + (H - hz) * z * z
		ci.draw_line(Vector2(0, y), Vector2(W, y), Color(col, col.a * (0.3 + 0.7 * z)), 1.5)
	var m := 9 if Q.level() == 0 else 15
	for i in range(-m, m + 1):
		var xb := W / 2.0 + i * (W / float(m)) * 1.4
		ci.draw_line(Vector2(W / 2.0 + i * W * 0.035, hz), Vector2(xb, H), Color(col, col.a * 0.8), 1.2)

# ================================================================ logo PATRULHA / NEON traçado
static var _glyphs := {}         # texto -> {"letters": [{polys, x, len}], "w": largura} (no tamanho 100)
static var _rec := {}            # chave -> ops gravados (Cx.rec) de cada letra acesa
static var _flk := -1            # letra piscando (efeito de letreiro)
static var _flkT := 0.0
static var _flkNext := 6.0

static func _word(txt: String) -> Dictionary:
	if _glyphs.has(txt): return _glyphs[txt]
	var f: Font = Cx.font()
	var ts := TextServerManager.get_primary_interface()
	var rids := f.get_rids()
	var out := {"letters": [], "w": 0.0}
	if rids.is_empty():
		_glyphs[txt] = out
		return out
	var rid: RID = rids[0]
	var x := 0.0
	for ch in txt:
		var g := ts.font_get_glyph_index(rid, 100, ch.unicode_at(0), 0)
		var d: Dictionary = ts.font_get_glyph_contours(rid, 100, g)
		var polys := []
		if d.has("points"):
			var pts: PackedVector3Array = d.points
			var start := 0
			for end in d.contours:
				var poly := _contour(pts, start, int(end), x)
				if poly.size() > 2: polys.append(poly)
				start = int(end) + 1
		var L := 0.0
		for q in polys:
			for i in range(1, q.size()): L += q[i - 1].distance_to(q[i])
		out.letters.append({"polys": polys, "x": x, "len": L, "ch": ch})
		x += ts.font_get_glyph_advance(rid, 100, g).x
	out.w = x
	_glyphs[txt] = out
	return out

## contorno TrueType (pontos na curva = 1, controle quadrático = 0) → polilinha fechada
static func _contour(pts: PackedVector3Array, a: int, b: int, ox: float) -> PackedVector2Array:
	var n := b - a + 1
	var out := PackedVector2Array()
	if n < 2: return out
	var s := -1
	for i in n:
		if pts[a + i].z != 0.0: s = i; break
	var P := func(i: int) -> Vector2:
		var v: Vector3 = pts[a + ((i % n) + n) % n]
		return Vector2(v.x + ox, v.y)
	var first: Vector2
	if s < 0:
		s = 0; first = (P.call(0) + P.call(1)) / 2.0
	else: first = P.call(s)
	out.append(first)
	var ctrl = null
	for k in range(1, n + 1):
		var i := s + k
		var v: Vector3 = pts[a + (i % n)]
		var p: Vector2 = P.call(i)
		if k == n: p = first
		var on := v.z != 0.0 or k == n
		if on:
			if ctrl == null: out.append(p)
			else: _quad(out, ctrl, p); ctrl = null
		else:
			if ctrl == null: ctrl = p
			else:
				var mid: Vector2 = (ctrl + p) / 2.0
				_quad(out, ctrl, mid); ctrl = p
	return out

static func _quad(out: PackedVector2Array, c: Vector2, p: Vector2) -> void:
	var p0 := out[out.size() - 1]
	for i in range(1, 7):
		var u := i / 6.0
		out.append(p0.lerp(c, u).lerp(c.lerp(p, u), u))

## desenha o logo no retângulo do espaço reservado no menu (Ui.N["titulo"])
static func _logo_draw() -> void:
	var holder: Control = Ui.N.get("titulo")
	if holder == null or not holder.is_visible_in_tree(): return
	var r := holder.get_global_rect()
	var S: float = Ui.h1_size
	if S <= 0.0: return
	var simple := Q.level() == 0
	var lt := logo_t if logo_t >= 0.0 else 0.0
	if splash >= 0.0 and _splash_ok: lt = 0.0
	var b1 := r.position.y + S * 0.86
	var b2 := b1 + S * 0.98
	_logo_line(Tx.TITULO[0], CY, r.get_center().x, b1, S, lt, 0.0, 0.075, simple, 0)
	_logo_line(Tx.TITULO[1], MG, r.get_center().x, b2, S, lt, 0.45, 0.12, simple, 8)
	# piscada de letreiro: de vez em quando uma letra falha
	if lt > 2.2:
		_flkNext -= get_dt()
		if _flkNext <= 0.0:
			_flk = randi() % 12; _flkT = 0.35; _flkNext = randf_range(5.0, 10.0)
		if _flkT > 0.0:
			_flkT -= get_dt()
			if _flkT <= 0.0: _flk = -1

static var _lastT := 0.0
static var _dtv := 0.016
static func get_dt() -> float:
	if _lastT != t: _dtv = clampf(t - _lastT, 0.0, 0.1); _lastT = t
	return _dtv

static func _logo_line(txt: String, col: Color, cx: float, base: float, S: float, lt: float, t0: float, step: float, simple: bool, idx0: int) -> void:
	var wd := _word(txt)
	var k := S / 100.0
	var x0: float = cx - wd.w * k / 2.0
	var lw := maxf(2.2, S * 0.03)
	var pulse := 0.9 + 0.1 * sin(t * 2.4)
	var f := Cx.font()
	var i := 0
	for L in wd.letters:
		var li: float = lt - t0 - i * step
		var gi := idx0 + i
		i += 1
		if li <= 0.0: continue
		var tf := Transform2D(0.0, Vector2(k, k), 0.0, Vector2(x0, base))
		var trace := 0.5
		if simple:
			# leve: a letra só acende (sem traçado)
			var a := clampf(li / 0.25, 0.0, 1.0)
			_letter_lit(L, txt, gi, col, lw, k, tf, a * pulse, f, S, x0, base)
			continue
		if li < trace:
			var u := _ease(li / trace)
			var polys := []
			for q in L.polys:
				var tq := PackedVector2Array()
				for p in q: tq.append(tf * p)
				polys.append(tq)
			var heads := _partial(polys, u, col.lerp(Color.WHITE, 0.45), lw * 0.7, 0.9)
			for h in heads: Cx.fill_circle(h.x, h.y, lw * 1.3, Color(1, 1, 1, 0.9))
			continue
		# acendendo: falha 2-3 vezes antes de firmar (como um letreiro de neon)
		var a := pulse
		var ig := li - trace
		if ig < 0.28:
			var fl := int(ig * 30.0) % 3
			a = [0.25, 1.0, 0.5][fl]
		if gi == _flk and _flkT > 0.0: a *= 0.25 + 0.5 * float(int(_flkT * 40.0) % 2)
		_letter_lit(L, txt, gi, col, lw, k, tf, a, f, S, x0, base)

static func _letter_lit(L: Dictionary, txt: String, gi: int, col: Color, lw: float, k: float, tf: Transform2D, a: float, f: Font, S: float, _x0: float, _base: float) -> void:
	# preenchimento bem leve dentro da letra (como o título vazado do CSS)
	var fs := int(round(S))
	G.ci.draw_string(f, tf * Vector2(L.x, 0.0), L.ch, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(col, 0.10 * a))
	var key := [txt, gi, int(round(S)), col.to_html(), G.cfg.glow, G.cfg.line, G.LEVE].hash()
	var ops = _rec.get(key)
	if ops == null:
		var oxf := Cx.xf; var oa := Cx.alpha
		Cx.xf = Transform2D.IDENTITY; Cx.alpha = 1.0
		Cx.rec_begin()
		Neon.neon(col.lerp(Color.WHITE, 0.15), lw, func():
			for q in L.polys:
				var j := 0
				for p in q:
					var v: Vector2 = p * k
					if j == 0: Cx.move_to(v.x, v.y)
					else: Cx.line_to(v.x, v.y)
					j += 1
				Cx.close_path(), 1.0)
		ops = Cx.rec_end()
		Cx.xf = oxf; Cx.alpha = oa
		if _rec.size() > 64: _rec.clear()
		_rec[key] = ops
	Cx.play(ops, Transform2D(0.0, tf.origin), a)

# ================================================================ cartões de onda / zona / nave-mãe
static var _bTxt := ""
static var _bSub := ""
static var _bCol := Color.WHITE
static var _bDur := 1.0
static var _bLast := 0.0
static var _bKind := ""
static var _bWave := 0

static func _banner_update() -> void:
	if G.banner <= 0.0:
		_bLast = 0.0
		return
	if G.banner > _bLast + 0.05 or G.bannerTxt != _bTxt or G.bannerSub != _bSub:
		_bTxt = G.bannerTxt; _bSub = G.bannerSub
		_bCol = Cx.col(G.bannerCol)
		_bDur = maxf(0.5, G.banner)
		_bWave = _wave_n
		var LTon: bool = bool(G.LT.get("on"))
		var bb: bool = (G.LT.get("phase") == "chefe") if LTon else (G.wave % 5 == 0 and not (G.portal and G.portal.get("kind") == "lat"))
		if _bTxt.begins_with(Tx.t("ZONA")) or _bTxt == Tx.t("TRAVESSIA"): bb = false
		_bKind = "boss" if bb else ("zona" if _bSub != "" else "onda")
	_bLast = G.banner

static func _banner_draw() -> void:
	if G.banner <= 0.0 or _bTxt == "": return
	var e := _bDur - G.banner            # tempo desde o início
	var out := clampf(G.banner * 1.8, 0.0, 1.0)
	match _bKind:
		"boss": _card_boss(e, out)
		"zona": _card_zone(e, out)
		_: _card_wave(e, out)
	Cx.alpha = 1.0

## onda comum: discreta, mais alta e menor (não tampa a ação)
static func _card_wave(e: float, out: float) -> void:
	var W := G.W; var H := G.H
	var a := clampf(e / 0.2, 0.0, 1.0) * out
	var y := H * 0.30 - 14.0 * (1.0 - _ease(e / 0.35))
	var fs := Neon.fit_size(_bTxt, 58, W * 0.7)
	Cx.alpha = a
	Neon.glow_text(_bTxt, W / 2, y, fs, _bCol, "center", true)
	var tw := Cx.text_width(_bTxt, fs)
	var ln := minf(140.0, W * 0.16) * _ease((e - 0.1) / 0.4)
	var gx := tw / 2.0 + 18.0
	Cx.alpha = 1.0
	if ln > 1.0:
		Neon.neon(_bCol, 2, func():
			Cx.move_to(W / 2 - gx, y); Cx.line_to(W / 2 - gx - ln, y)
			Cx.move_to(W / 2 + gx, y); Cx.line_to(W / 2 + gx + ln, y), a * 0.8)

## entrada de zona / travessia: título que sobe letra a letra, linha que se desenha e subtítulo digitado
static func _card_zone(e: float, out: float) -> void:
	var W := G.W; var H := G.H
	var y := H * 0.40
	var fs := Neon.fit_size(_bTxt, 92, W * 0.86)
	# legenda pequena em cima: onda atual
	if _bWave > 0 and not G.LT.get("on"):
		Cx.alpha = clampf((e - 0.1) / 0.3, 0.0, 1.0) * out * 0.8
		_spaced(Tx.f("ONDA %s", [_bWave]), W / 2, y - fs * 0.5 - 30, 17, 6, Color("#9ffcff"), 1.0)
	# título: letras sobem e acendem uma a uma
	var tw := 0.0
	var ws := []
	for ch in _bTxt:
		var w := Cx.text_width(ch, fs); ws.append(w); tw += w
	var x := W / 2 - tw / 2
	var i := 0
	for ch in _bTxt:
		var li := e - i * 0.05
		var la := clampf(li / 0.22, 0.0, 1.0) * out
		if la > 0.0 and ch != " ":
			Cx.alpha = la
			Neon.glow_text(ch, x, y + 22.0 * (1.0 - _ease(li / 0.3)), fs, _bCol, "left", true)
		x += ws[i]; i += 1
	Cx.alpha = 1.0
	# linha que se desenha do centro para fora, com losangos nas pontas
	var ly := y + fs * 0.5 + 16
	var half := minf(W * 0.36, tw * 0.75) * _ease((e - 0.2) / 0.5)
	if half > 2.0:
		Neon.neon(_bCol, 2, func(): Cx.move_to(W / 2 - half, ly); Cx.line_to(W / 2 + half, ly), out)
		for sx in [-1.0, 1.0]:
			var dx: float = W / 2 + sx * (half + 9)
			Neon.neon(_bCol, 2, func():
				Cx.move_to(dx, ly - 5); Cx.line_to(dx + 5, ly); Cx.line_to(dx, ly + 5); Cx.line_to(dx - 5, ly); Cx.close_path(), out)
	# subtítulo digitado
	if _bSub != "":
		var n := int(clampf((e - 0.45) * 28.0, 0.0, _bSub.length()))
		if n > 0:
			var sfs := Neon.fit_size(_bSub, 34, W * 0.86)
			var sw := _spaced_w(_bSub, sfs, 5)
			if sw > W * 0.88: sfs = floorf(sfs * W * 0.88 / sw)
			Cx.alpha = out
			_spaced(_bSub.substr(0, n), W / 2 - (_spaced_w(_bSub, sfs, 5) - _spaced_w(_bSub.substr(0, n), sfs, 5)) / 2.0, ly + 44, sfs, 5, _bCol.lerp(Color.WHITE, 0.25), 1.0)
	Cx.alpha = 1.0

static func _spaced_w(txt: String, fs: float, sp: float) -> float:
	var w := 0.0
	for ch in txt: w += Cx.text_width(ch, fs)
	return w + sp * maxf(0, txt.length() - 1)

## nave-mãe: faixa de ALERTA com listras diagonais piscando e o nome da nave
static func _card_boss(e: float, out: float) -> void:
	var W := G.W; var H := G.H
	var y := H * 0.40
	var fullH := 210.0
	var open := _ease(e / 0.28) * minf(1.0, G.banner / 0.3)
	var hh := fullH * 0.5 * open
	if hh < 1.0: return
	var col := _bCol
	var top := y - hh; var bot := y + hh
	# fundo escurecido da faixa (legibilidade)
	Cx.fill_rect(-10, top, W + 20, bot - top, Color(0, 0, 0, 0.5 * out))
	# listras diagonais em cima e embaixo, andando e piscando
	var blink := 1.0 if e > 1.4 else (0.45 + 0.55 * float(int(e * 6.0) % 2))
	var sa := (0.55 if Q.level() > 0 else 0.45) * blink * out
	var sh := 16.0
	var spd := fmod(t * 90.0, 44.0)
	for yy in [top, bot - sh]:
		var pts := PackedVector2Array()
		var x := -60.0 + (spd if yy == top else -spd)
		while x < W + 40:
			Cx.begin_path()
			Cx.move_to(x, yy + sh); Cx.line_to(x + 22, yy + sh); Cx.line_to(x + 22 + sh, yy); Cx.line_to(x + sh, yy); Cx.close_path()
			Cx.alpha = sa * 0.75
			Cx.fill(col)
			x += 44.0
		Cx.alpha = 1.0
	Cx.begin_path()
	Neon.neon(col, 2, func():
		Cx.move_to(0, top); Cx.line_to(W, top)
		Cx.move_to(0, bot); Cx.line_to(W, bot), out)
	if open < 0.6: return
	var ta := clampf((e - 0.2) / 0.25, 0.0, 1.0) * out
	# "ALERTA · NAVE-MÃE" piscando, com triângulos de aviso
	var head := Tx.t("ALERTA  ·  NAVE-MÃE")
	var hfs := Neon.fit_size(head, 26, W * 0.62)
	var hy := y - 46
	var ha := ta * (1.0 if e > 1.4 else (0.35 + 0.65 * float(int(e * 6.0) % 2)))
	Cx.alpha = ha
	_spaced(head, W / 2, hy, hfs, 3, col.lerp(Color.WHITE, 0.3), 1.0)
	Cx.alpha = 1.0
	var hw := _spaced_w(head, hfs, 3) / 2.0 + 30
	if hw + 20 < W / 2:
		for sx in [-1.0, 1.0]:
			var tx: float = W / 2 + sx * hw
			Neon.neon(col, 2, func():
				Cx.move_to(tx, hy - 12); Cx.line_to(tx + 13, hy + 11); Cx.line_to(tx - 13, hy + 11); Cx.close_path()
				Cx.move_to(tx, hy - 4); Cx.line_to(tx, hy + 3), ha)
	# nome da nave, grande
	var nfs := Neon.fit_size(_bTxt, 84, W * 0.88)
	var sc := 1.0 + 0.25 * (1.0 - _ease((e - 0.25) / 0.35))
	Cx.alpha = ta
	if sc > 1.001:
		Cx.save(); Cx.translate(W / 2, y + 30); Cx.scale(sc); Cx.translate(-W / 2, -(y + 30))
	Neon.glow_text(_bTxt, W / 2, y + 30, nfs, col, "center", true)
	if sc > 1.001: Cx.restore()
	Cx.alpha = 1.0
