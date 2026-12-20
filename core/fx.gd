class_name Fx
## Efeitos visuais de impacto (dono: agente FX). Ganchos chamados pelo Core — mantenha as assinaturas.
##
## Tudo é desenhado em lote no Stage (G.ci) em draw_front(), depois do mundo 2D, dentro do tremor de tela:
##   - faíscas com rastro (linhas curtas na direção do movimento, branco-quente → cor do inimigo), em arrays
##     compactos (sem Dictionary por partícula) e desenhadas com 1–2 draw_multiline_colors;
##   - ondas de choque (textura de anel com borda nítida + traço neon fino), clarões (textura radial);
##   - destroços longos girando (só em mortes grandes / nave-mãe);
##   - nave-mãe: o contorno fica "agonizando" (piscando, tremendo) por ~1,3 s com explosões em cadeia, e
##     só então estilhaça com onda de choque gigante; micro-pausa + câmera lenta curta (Engine.time_scale,
##     controlada em tempo REAL para nunca ficar presa);
##   - jogador atingido: bordas vermelhas, tremor, vibração. Bomba: onda de choque enorme. Bônus: implosão.
## Qualidade (Q.level()): 0 = leve (poucas partículas, sem brilho extra, sem câmera lenta), 1 = médio, 2 = alto.
## Com a tela cheia de inimigos/tiros a quantidade de partículas cai sozinha (não poluir a tela).

static var vibrar := true          # ajuste do jogador (o menu pode expor)
static var off := "--semfx" in OS.get_cmdline_user_args()   # teste: desliga todos os efeitos (medir custo)

# ---------------- faíscas (struct-of-arrays, remoção por troca com o último) ----------------
const _CAPMAX := 1100
const _CAP := [160, 480, 1100]
static var _n := 0
static var _px := PackedFloat32Array()
static var _py := PackedFloat32Array()
static var _vx := PackedFloat32Array()
static var _vy := PackedFloat32Array()
static var _lf := PackedFloat32Array()     # vida 1 → 0
static var _dc := PackedFloat32Array()     # decaimento por segundo
static var _dr := PackedFloat32Array()     # arrasto
static var _st := PackedFloat32Array()     # comprimento do rastro (s de movimento)
static var _cl := PackedColorArray()
static var _init := false

# ---------------- destroços longos girando ----------------
const _DCAP := 160
static var _dn := 0
static var _dx := PackedFloat32Array()
static var _dy := PackedFloat32Array()
static var _dvx := PackedFloat32Array()
static var _dvy := PackedFloat32Array()
static var _da := PackedFloat32Array()
static var _dva := PackedFloat32Array()
static var _dl := PackedFloat32Array()
static var _dlf := PackedFloat32Array()
static var _ddc := PackedFloat32Array()
static var _dcl := PackedColorArray()

# ---------------- anéis, clarões, explosões agendadas, nave-mãe agonizando ----------------
static var _rings: Array = []      # {x,y,r,vr,dmp,life,dec,col:Color,w}
static var _blobs: Array = []      # {x,y,r,gr,life,dec,col:Color}
static var _sched: Array = []      # {t,x,y,s,col:Color}
static var _dying: Array = []      # {sh,x,y,r,rot,col,t,dur,vx,vy,lt}
static var _edge := 0.0            # bordas vermelhas (jogador atingido)
static var _edge_col := Color(1, 0.15, 0.25)

# ---------------- tempo (micro-pausa e câmera lenta, em tempo real) ----------------
static var _hit_end := 0           # µs
static var _slow_t0 := 0
static var _slow_end := 0
static var _owns_ts := false
static var _last_vib := 0

# ---------------- buffers de desenho reaproveitados ----------------
static var _pts := PackedVector2Array()
static var _cols := PackedColorArray()
static var _gcols := PackedColorArray()
static var _tex_blob: ImageTexture = null
static var _tex_ring: ImageTexture = null

const WHITE := Color(1, 1, 1, 1)

# =====================================================================================
#                                     GANCHOS
# =====================================================================================

## inimigo atingido e sobreviveu
static func on_hit(e) -> void:
	if off: return
	if G.V3.get("on"): return
	var now: float = G.time
	if now - float(e.get("_fxh", -9.0)) < 0.06: return   # laser/rajada: não multiplicar faíscas
	e["_fxh"] = now
	var r: float = float(e.get("r", 28.0))
	var col := Cx.col(e.get("col", "#ffffff"))
	var lat: bool = bool(G.LT.get("on"))
	var x: float = float(e.x); var y: float = float(e.y)
	var base: float
	if lat:
		x -= float(e.get("rx", r)) * 0.55; y += (randf() - 0.5) * r * 0.5; base = PI
	else:
		y += float(e.get("ry", r)) * 0.5; x += (randf() - 0.5) * r * 0.5; base = PI / 2.0
	var n := _count(3 if e.get("type") == "boss" else 4)
	for i in n:
		var a := base + (randf() - 0.5) * 1.8
		var s := 160.0 + randf() * 260.0
		_spark(x, y, cos(a) * s, sin(a) * s, 3.2 + randf() * 2.0, 4.0, 0.035, col.lerp(WHITE, 0.5 * randf()))
	if Q.level() > 0: _blob(x, y, minf(46.0, r * 0.9), 0.0, 9.0, col.lerp(WHITE, 0.6), 0.55)

## inimigo destruído (inclui naves-mãe: e.type == "boss")
static func on_kill(e) -> void:
	if off: return
	if G.V3.get("on"): return
	var col := Cx.col(e.get("col", "#ffffff"))
	var x: float = float(e.x); var y: float = float(e.y)
	var r: float = float(e.get("r", 28.0))
	if e.get("type") == "boss":
		_boss_kill(e, col)
		return
	var s := clampf(r / 28.0, 0.6, 2.4)
	var big := r >= 34.0
	var vx: float = float(e.get("vx", 0.0)); var vy: float = float(e.get("vy", 0.0))
	_explosion(x, y, s, col, vx * 0.4, vy * 0.4)
	if big:
		hitstop(0.035)
		_vibrate(40)
		G.shake = maxf(G.shake, 0.22)
		_post_shock(x, y, 0.45 * s)
		if Q.level() > 0: _debris_from(e.get("sh"), x, y, r, float(e.get("rot", 0.0)), col, 0.35)

## jogador atingido (inclui quando o escudo segura)
static func on_player_hit(p) -> void:
	if off: return
	var v3: bool = bool(G.V3.get("on"))
	var shield: bool = int(p.get("shield", 0)) > 0
	var x: float = float(p.get("x", G.W / 2.0)); var y: float = float(p.get("y", G.H * 0.8))
	if shield:
		var sc := Cx.col(Core.POW.E.col)
		_vibrate(60)
		_post_aber(0.4, 0.18)
		if not v3:
			_ring(x, y, float(p.get("r", 30.0)) * 1.2, 700.0, sc, 0.5, 3.0, 2.5)
			for i in _count(12):
				var a := randf() * TAU; var sp := 220.0 + randf() * 260.0
				_spark(x, y, cos(a) * sp, sin(a) * sp, 2.4, 3.2, 0.03, sc.lerp(WHITE, 0.4 * randf()))
		return
	_edge = 1.0
	_vibrate(260, true)
	hitstop(0.06)
	_post_flash(Color(1.0, 0.12, 0.2), 0.55)
	_post_aber(1.3, 0.45)
	if v3: return
	var pc := Cx.col(p.get("col", Neon.C.player))
	_blob(x, y, 150.0, 120.0, 3.2, Color(1, 0.55, 0.6), 1.0)
	_ring(x, y, 20.0, 1300.0, Color(1, 0.25, 0.35), 0.8, 1.9, 4.0)
	_ring(x, y, 10.0, 700.0, pc, 0.8, 2.2, 3.0)
	for i in _count(36):
		var a := randf() * TAU; var sp := 200.0 + randf() * 520.0
		_spark(x, y, cos(a) * sp, sin(a) * sp, 1.5 + randf() * 1.2, 2.4, 0.03, [pc, WHITE, Color(1, 0.3, 0.4)][i % 3])
	_post_shock(x, y, 0.9)

static func on_bomb(x: float, y: float) -> void:
	if off: return
	_vibrate(200, true)
	hitstop(0.05)
	_post_shock(x, y, 2.2)
	_post_flash(Color(0.75, 0.95, 1.0), 0.35)   # o Core já clareia a tela (G.flash)
	_post_aber(1.6, 0.55)
	if G.V3.get("on"): return
	var cy := Color(0.16, 0.95, 1.0)
	_blob(x, y, 160.0, 380.0, 3.0, Color(0.8, 0.95, 1.0), 0.8)
	_ring(x, y, 30.0, 3600.0, WHITE, 0.6, 1.7, 6.0, 1.0)
	_ring(x, y, 20.0, 2600.0, cy, 0.6, 1.8, 5.0, 1.0)
	if Q.level() > 0: _ring(x, y, 10.0, 1700.0, Color(1, 0.24, 0.95), 0.6, 2.0, 4.0, 1.0, false)
	for i in _count(70):
		var a := randf() * TAU; var sp := 500.0 + randf() * 1100.0
		_spark(x, y, cos(a) * sp, sin(a) * sp, 1.1 + randf() * 0.7, 1.6, 0.03, cy.lerp(WHITE, randf() * 0.7))

static func on_pickup(k, x: float, y: float) -> void:
	if off: return
	var col := Cx.col(Core.POW[k].col if Core.POW.has(k) else "#ffffff")
	_vibrate(18)
	if G.V3.get("on"): return
	_ring(x, y, 70.0, -230.0, col, 0.0, 3.2, 3.0)            # implosão: o anel fecha sobre a nave
	_ring(x, y, 16.0, 520.0, col.lerp(WHITE, 0.3), 2.5, 2.2, 2.5)
	_blob(x, y, 70.0, 60.0, 4.0, col.lerp(WHITE, 0.5), 0.8)
	for i in _count(16):
		var a := randf() * TAU; var sp := 140.0 + randf() * 300.0
		_spark(x, y, cos(a) * sp, sin(a) * sp, 2.0 + randf(), 3.0, 0.04, col.lerp(WHITE, 0.5 * randf()))

# =====================================================================================
#                                 ATUALIZAÇÃO E DESENHO
# =====================================================================================

static func update(dt: float) -> void:
	if off: return
	if not _prof:
		_update(dt); return
	var t0 := Time.get_ticks_usec()
	_update(dt)
	_pu += Time.get_ticks_usec() - t0

static var _stress_t := 0.0
static func _update(dt: float) -> void:
	if _demo == "stress" and G.state == "play":   # teste de custo: explosões contínuas + 1 final de nave-mãe a cada 3 s
		_stress_t += dt
		if randf() < dt * 6.0: _explosion(randf() * G.W, randf() * G.H * 0.6, 0.6 + randf() * 1.6, Color.from_hsv(randf(), 0.8, 1.0), 0.0, 0.0)
		if _stress_t > 3.0:
			_stress_t = 0.0
			_boss_final({"sh": Neon.SH["boss"], "x": G.W / 2.0, "y": 250.0, "r": 150.0, "rot": 0.0, "col": "#ff3b4e", "c2": "#ffe14a"})
	_demo_tick(dt)
	_time_ctl()
	if G.state == "menu":
		clear(); return
	_ensure()
	var t := dt
	# faíscas
	var i := _n - 1
	while i >= 0:
		var lf := _lf[i] - _dc[i] * t
		if lf <= 0.0:
			_n -= 1
			if i != _n: _copy(_n, i)
		else:
			_lf[i] = lf
			var f := maxf(0.0, 1.0 - _dr[i] * t * 60.0)
			_vx[i] *= f; _vy[i] *= f
			_px[i] += _vx[i] * t; _py[i] += _vy[i] * t
		i -= 1
	# destroços
	i = _dn - 1
	while i >= 0:
		var lf := _dlf[i] - _ddc[i] * t
		if lf <= 0.0:
			_dn -= 1
			if i != _dn: _dcopy(_dn, i)
		else:
			_dlf[i] = lf
			var f := maxf(0.0, 1.0 - 0.9 * t)
			_dvx[i] *= f; _dvy[i] *= f
			_dx[i] += _dvx[i] * t; _dy[i] += _dvy[i] * t; _da[i] += _dva[i] * t
		i -= 1
	# anéis
	var k := _rings.size() - 1
	while k >= 0:
		var r = _rings[k]
		r.life -= r.dec * t
		if r.life <= 0.0 or r.r <= 0.0: _rings.remove_at(k)
		else:
			r.r += r.vr * t; r.vr *= maxf(0.0, 1.0 - r.dmp * t)
		k -= 1
	k = _blobs.size() - 1
	while k >= 0:
		var b = _blobs[k]
		b.life -= b.dec * t
		if b.life <= 0.0: _blobs.remove_at(k)
		else: b.r += b.gr * t
		k -= 1
	# explosões agendadas (cadeia da nave-mãe)
	k = _sched.size() - 1
	while k >= 0:
		var s = _sched[k]
		s.t -= t
		if s.t <= 0.0:
			_sched.remove_at(k)
			_chain_pop(s)
		k -= 1
	# nave-mãe agonizando
	k = _dying.size() - 1
	while k >= 0:
		var d = _dying[k]
		d.t += t
		d.x += d.vx * t; d.y += d.vy * t; d.vx *= 1.0 - t * 1.5; d.vy *= 1.0 - t * 1.5
		if d.t >= d.dur:
			_dying.remove_at(k)
			_boss_final(d)
		k -= 1
	_edge = maxf(0.0, _edge - t * 1.8)

static var _prof := "--fxprof" in OS.get_cmdline_user_args()
static var _pu := 0
static var _pd := 0
static var _pn := 0
static var _pmax := 0
static func draw_front() -> void:
	if off: return
	if not _prof:
		_draw_front(); return
	var t0 := Time.get_ticks_usec()
	_draw_front()
	var d := Time.get_ticks_usec() - t0
	_pd += d; _pn += 1
	if _pn % 300 == 0:
		print("FXPROF q=%d update %.3f ms | draw %.3f ms (por quadro, média de 300) | faíscas=%d destroços=%d anéis=%d clarões=%d" % [Q.level(), _pu / 300000.0, _pd / 300000.0, _n, _dn, _rings.size(), _blobs.size()])
		_pu = 0; _pd = 0

static func _draw_front() -> void:
	_time_ctl()
	if G.state == "menu": return
	_ensure()
	var ci: CanvasItem = G.ci
	var lvl := Q.level()
	# nave-mãe agonizando: contorno piscando e tremendo (desenhado com o próprio neon do jogo)
	for d in _dying:
		var p: float = d.t / d.dur
		var jit: float = 3.0 + p * 10.0
		var fl := int(floor(G.time * (14.0 + p * 30.0))) % 2 == 0
		var c = "#ffffff" if fl else d.col
		var a := 1.0 - p * 0.35
		if p > 0.85: a *= (1.0 - p) / 0.15
		Neon.neon_sh(c, 4, d.sh, d.x + (randf() - 0.5) * jit, d.y + (randf() - 0.5) * jit, d.r * (1.0 + p * 0.06), d.rot + (randf() - 0.5) * 0.03 * p, a)
	ci.draw_set_transform_matrix(Cx.xf)
	# clarões
	for b in _blobs:
		var c: Color = b.col
		var a: float = clampf(b.life, 0.0, 1.0)
		a *= a
		var rr: float = b.r
		ci.draw_texture_rect(_tex_blob, Rect2(b.x - rr, b.y - rr, rr * 2.0, rr * 2.0), false, Color(c.r * 1.4, c.g * 1.4, c.b * 1.4, a * b.get("a", 1.0)))
	# ondas de choque: corpo suave (textura) + borda neon nítida
	for r in _rings:
		var c: Color = r.col
		var a: float = clampf(r.life, 0.0, 1.0)
		var rr: float = r.r
		if lvl > 0 and r.body:
			ci.draw_texture_rect(_tex_ring, Rect2(r.x - rr, r.y - rr, rr * 2.0, rr * 2.0), false, Color(c.r, c.g, c.b, a * a * 0.4 * minf(1.0, 320.0 / maxf(rr, 1.0))))
		var seg := clampi(int(rr * 0.25), 16, 72) if lvl > 0 else clampi(int(rr * 0.12), 12, 40)
		var w: float = r.w * (0.4 + 0.6 * a)
		if lvl > 0: ci.draw_arc(Vector2(r.x, r.y), rr, 0.0, TAU, seg, Color(c.r, c.g, c.b, a * 0.16), w * 3.5, false)
		ci.draw_arc(Vector2(r.x, r.y), rr, 0.0, TAU, seg, Color(minf(1.6, c.r * 1.3 + 0.25), minf(1.6, c.g * 1.3 + 0.25), minf(1.6, c.b * 1.3 + 0.25), a), w, false)
	# destroços (segmentos do contorno girando)
	if _dn > 0:
		_pts.resize(_dn * 2); _cols.resize(_dn); _gcols.resize(_dn)
		for i in _dn:
			var h := _dl[i] * 0.5
			var ca := cos(_da[i]) * h; var sa := sin(_da[i]) * h
			_pts[i * 2] = Vector2(_dx[i] - ca, _dy[i] - sa)
			_pts[i * 2 + 1] = Vector2(_dx[i] + ca, _dy[i] + sa)
			var c := _dcl[i]
			var a := minf(1.0, _dlf[i] * 1.6)
			if _dlf[i] < 0.35 and int(G.time * 30.0 + i) % 3 == 0: a *= 0.3   # cintila antes de sumir
			_cols[i] = Color(c.r * 1.25 + 0.15, c.g * 1.25 + 0.15, c.b * 1.25 + 0.15, a)
			_gcols[i] = Color(c.r, c.g, c.b, a * 0.25)
		if lvl > 0: ci.draw_multiline_colors(_pts, _gcols, 8.0)
		ci.draw_multiline_colors(_pts, _cols, 2.5)
	# faíscas com rastro
	if _n > 0:
		_pts.resize(_n * 2); _cols.resize(_n); _gcols.resize(_n)
		for i in _n:
			var lf := _lf[i]
			var x := _px[i]; var y := _py[i]
			var st := _st[i]
			var tx := _vx[i] * st; var ty := _vy[i] * st
			var l2 := tx * tx + ty * ty
			if l2 < 9.0:   # rastro mínimo de 3 px (faísca parada continua visível)
				var l := sqrt(l2) + 0.001
				tx = tx / l * 3.0; ty = ty / l * 3.0
			_pts[i * 2] = Vector2(x, y)
			_pts[i * 2 + 1] = Vector2(x - tx, y - ty)
			var c := _cl[i]
			var hot := lf * lf   # começa branca e esfria para a cor
			var k := Color(c.r + (1.0 - c.r) * hot, c.g + (1.0 - c.g) * hot, c.b + (1.0 - c.b) * hot)
			_cols[i] = Color(k.r * 1.35, k.g * 1.35, k.b * 1.35, minf(1.0, lf * 1.8))
			_gcols[i] = Color(c.r, c.g, c.b, lf * 0.3)
		if lvl > 0: ci.draw_multiline_colors(_pts, _gcols, 6.0)
		ci.draw_multiline_colors(_pts, _cols, 2.0 if lvl > 0 else 2.6)
	ci.draw_set_transform_matrix(Transform2D.IDENTITY)
	# bordas vermelhas (sem tremor)
	if _edge > 0.0: _draw_edges(ci)

## limpa tudo (novo jogo / menu)
static func clear() -> void:
	_n = 0; _dn = 0; _rings.clear(); _blobs.clear(); _sched.clear(); _dying.clear(); _edge = 0.0

# =====================================================================================
#                                     TEMPO
# =====================================================================================

## micro-pausa (hitstop) em tempo real
static func hitstop(sec: float) -> void:
	var now := Time.get_ticks_usec()
	_hit_end = maxi(_hit_end, now + int(sec * 1e6))
	_time_ctl()

## câmera lenta curta com volta suave (desligada no modo leve)
static func slowmo(sec: float, delay := 0.0) -> void:
	if Q.level() == 0: return
	var now := Time.get_ticks_usec()
	_slow_t0 = now + int(delay * 1e6)
	_slow_end = _slow_t0 + int(sec * 1e6)

static func _time_ctl() -> void:
	var now := Time.get_ticks_usec()
	var ts := 1.0
	if G.state == "play":
		if now < _hit_end: ts = 0.05
		elif now >= _slow_t0 and now < _slow_end:
			var p := float(now - _slow_t0) / float(maxi(1, _slow_end - _slow_t0))
			ts = 0.28
			if p > 0.45: ts = lerpf(0.28, 1.0, smoothstep(0.0, 1.0, (p - 0.45) / 0.55))
	else:
		_hit_end = 0; _slow_end = 0
	if ts != 1.0:
		Engine.time_scale = ts; _owns_ts = true
	elif _owns_ts:
		Engine.time_scale = 1.0; _owns_ts = false

static func _vibrate(ms: int, force := false) -> void:
	if not vibrar: return
	var os := OS.get_name()
	if os != "Android" and os != "iOS": return
	var now := Time.get_ticks_msec()
	if not force and now - _last_vib < 90: return
	_last_vib = now
	Input.vibrate_handheld(ms)

# =====================================================================================
#                                   NAVE-MÃE
# =====================================================================================

static func _boss_kill(e, col: Color) -> void:
	var x: float = float(e.x); var y: float = float(e.y)
	var r: float = float(e.get("r", 150.0))
	var ry: float = float(e.get("ry", r * 0.7))
	var lvl := Q.level()
	var dur := 1.35
	# o contorno continua na tela "agonizando"; o estilhaço acontece no fim da cadeia (_boss_final).
	# Para isso a forma é tirada da entidade morta ANTES do Core chamar Neon.shatter (que então só faz o anel).
	var sh = e.get("sh")
	if sh != null and sh is Array and sh.size() > 0:
		_dying.append({"sh": sh, "x": x, "y": y, "r": r, "rot": float(e.get("rot", 0.0)), "col": e.get("col", "#ffffff"),
			"t": 0.0, "dur": dur, "vx": float(e.get("vx", 0.0)) * 0.3, "vy": float(e.get("vy", 0.0)) * 0.3, "c2": e.get("col2", "#ffe14a")})
		e["sh"] = []
	hitstop(0.08)
	_vibrate(120, true)
	G.shake = maxf(G.shake, 0.9)
	_post_flash(WHITE, 0.5)
	_post_aber(1.0, 0.4)
	_post_shock(x, y, 1.2)
	_blob(x, y, r * 1.2, r * 2.0, 3.5, col.lerp(WHITE, 0.6), 1.0)
	_ring(x, y, r * 0.3, r * 6.0, WHITE, 2.0, 2.0, 4.0)
	# explosões em cadeia sobre o casco
	var n: int = [5, 9, 14][lvl]
	var c2 := Cx.col(e.get("col2", "#ffe14a"))
	for i in n:
		var a := randf() * TAU; var rad := sqrt(randf())
		_sched.append({"t": 0.05 + (float(i) / n) * (dur - 0.15) + randf() * 0.06,
			"x": x + cos(a) * r * 0.85 * rad, "y": y + sin(a) * ry * 0.85 * rad,
			"s": 0.9 + randf() * 0.8, "col": [col, c2, WHITE][i % 3], "bx": x, "by": y})

static func _chain_pop(s) -> void:
	_explosion(s.x, s.y, s.s * 1.5, s.col, 0.0, 0.0)
	_blob(s.x, s.y, 70.0 * s.s, 260.0, 3.6, s.col.lerp(WHITE, 0.7), 1.0)
	G.shake = maxf(G.shake, 0.35)
	if randf() < 0.6: Snd.boom(0.5 + randf() * 0.5, s.x)
	_vibrate(30)
	if Q.level() > 1 and randf() < 0.5: _post_shock(s.x, s.y, 0.35)

static func _boss_final(d) -> void:
	var col := Cx.col(d.col)
	var c2 := Cx.col(d.get("c2", "#ffe14a"))
	var x: float = d.x; var y: float = d.y; var r: float = d.r
	Neon.shatter(d.sh, x, y, r, d.rot, d.col)                  # os segmentos do contorno (desenho do Core)
	_debris_from(d.sh, x, y, r, d.rot, col, 1.0)                # e uma segunda camada mais lenta, girando
	Snd.boom(2.2)
	hitstop(0.07)
	slowmo(0.45, 0.07)      # câmera lenta no clímax (o estilhaço final)
	_vibrate(320, true)
	G.shake = maxf(G.shake, 1.1)
	_post_flash(col.lerp(WHITE, 0.6), 0.9)
	_post_aber(1.8, 0.6)
	_post_shock(x, y, 2.6)
	_blob(x, y, r * 1.4, r * 4.0, 1.8, col.lerp(WHITE, 0.75), 0.9)
	_blob(x, y, r * 0.8, r * 2.5, 2.2, WHITE, 1.0)
	_ring(x, y, r * 0.4, r * 16.0, WHITE, 1.6, 0.9, 7.0)
	_ring(x, y, r * 0.3, r * 11.0, col, 1.6, 1.0, 5.0)
	_ring(x, y, r * 0.2, r * 7.0, c2, 1.8, 1.2, 4.0)
	for i in _count(110):
		var a := randf() * TAU; var sp := 300.0 + randf() * 1300.0
		_spark(x + cos(a) * r * 0.3, y + sin(a) * r * 0.3, cos(a) * sp, sin(a) * sp, 0.6 + randf() * 0.7, 1.4, 0.03,
			[col, c2, WHITE][i % 3])
	# brasas lentas
	for i in _count(30):
		var a := randf() * TAU; var sp := 40.0 + randf() * 160.0
		_spark(x + (randf() - 0.5) * r, y + (randf() - 0.5) * r * 0.6, cos(a) * sp, sin(a) * sp, 0.35 + randf() * 0.3, 0.0, 0.0, col.lerp(c2, randf()))

# =====================================================================================
#                                   PRIMITIVAS
# =====================================================================================

## explosão padrão de tamanho s (1 = inimigo de raio 28)
static func _explosion(x: float, y: float, s: float, col: Color, vx: float, vy: float) -> void:
	var lvl := Q.level()
	_blob(x, y, 30.0 * s + 16.0, 160.0 * s, 5.0, col.lerp(WHITE, 0.65), 1.0)
	_ring(x, y, 10.0 * s, 520.0 * s + 160.0, col.lerp(WHITE, 0.25), 1.2, 3.6, 1.5 + s, 1.0, s > 1.3)
	if s > 1.3 and lvl > 0: _ring(x, y, 4.0 * s, 300.0 * s, WHITE, 1.5, 4.0, 1.5 + s * 0.5)
	var n := _count(int(7.0 + 7.0 * s))
	for i in n:
		var a := randf() * TAU
		var sp := (140.0 + randf() * 380.0) * (0.8 + s * 0.25)
		var c := col if i % 3 else col.lerp(WHITE, 0.6)
		_spark(x, y, vx + cos(a) * sp, vy + sin(a) * sp, 1.5 + randf() * 1.6, 2.0 + randf() * 0.8, 0.03, c)
	# brasas lentas (poucas)
	if lvl > 0:
		for i in _count(int(2.0 + 2.0 * s)):
			var a := randf() * TAU; var sp := 30.0 + randf() * 90.0
			_spark(x, y, vx + cos(a) * sp, vy + sin(a) * sp, 1.0 + randf() * 0.6, 0.0, 0.01, col.lerp(WHITE, 0.3))

## destroços longos a partir do contorno (sh, como Neon.shatter); frac = fração dos segmentos usados
static func _debris_from(sh, x: float, y: float, r: float, rot: float, col: Color, frac: float) -> void:
	if sh == null or not (sh is Array): return
	var c := cos(rot); var s := sin(rot)
	var lvl := Q.level()
	var fr: float = frac * [0.35, 0.7, 1.0][lvl]
	for p in sh:
		var m: int = p.size()
		for i in m:
			if randf() > fr: continue
			if _dn >= _DCAP: return
			var A = p[i]; var B = p[(i + 1) % m]
			var ax: float = x + (A[0] * c - A[1] * s) * r; var ay: float = y + (A[0] * s + A[1] * c) * r
			var bx: float = x + (B[0] * c - B[1] * s) * r; var by: float = y + (B[0] * s + B[1] * c) * r
			var mx := (ax + bx) * 0.5; var my := (ay + by) * 0.5
			var dx := mx - x; var dy := my - y
			var d := maxf(1.0, sqrt(dx * dx + dy * dy))
			var sp := 40.0 + randf() * 170.0
			var j := _dn; _dn += 1
			_dx[j] = mx; _dy[j] = my
			_dvx[j] = dx / d * sp; _dvy[j] = dy / d * sp
			_da[j] = atan2(by - ay, bx - ax); _dva[j] = (randf() - 0.5) * 7.0
			_dl[j] = minf(90.0, sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)))
			_dlf[j] = 1.0; _ddc[j] = 0.38 + randf() * 0.3
			_dcl[j] = col if randf() < 0.75 else col.lerp(WHITE, 0.6)

static func _spark(x: float, y: float, vx: float, vy: float, dec: float, streak: float, drag: float, col: Color) -> void:
	_ensure()
	var cap: int = _CAP[Q.level()]
	var j := _n
	if _n >= cap:
		j = randi() % _n   # cheio: substitui uma qualquer (nunca cresce)
	else: _n += 1
	_px[j] = x; _py[j] = y; _vx[j] = vx; _vy[j] = vy
	_lf[j] = 1.0; _dc[j] = maxf(0.2, dec)
	_dr[j] = drag; _st[j] = streak * 0.01; _cl[j] = col

static func _ring(x: float, y: float, r: float, vr: float, col: Color, dmp: float, dec: float, w: float, life := 1.0, body := true) -> void:
	if _rings.size() >= 40: _rings.pop_front()
	_rings.append({"x": x, "y": y, "r": r, "vr": vr, "dmp": dmp, "life": life, "dec": dec, "col": col, "w": w, "body": body})

static func _blob(x: float, y: float, r: float, gr: float, dec: float, col: Color, a: float) -> void:
	if _blobs.size() >= 24: _blobs.pop_front()
	if Q.level() == 0: r *= 0.7
	_blobs.append({"x": x, "y": y, "r": r, "gr": gr, "life": 1.0, "dec": dec, "col": col, "a": a})

## quantas partículas soltar: qualidade × lotação da tela (tela cheia de tiros → menos efeito)
static func _count(n: int) -> int:
	var q: float = [0.4, 0.75, 1.0][Q.level()]
	var load := float(G.ens.size()) + float(G.ebul.size()) * 0.5
	var b := clampf(1.0 - (load - 25.0) / 110.0, 0.35, 1.0)
	return maxi(1, int(round(n * q * b)))

static func _copy(from: int, to: int) -> void:
	_px[to] = _px[from]; _py[to] = _py[from]; _vx[to] = _vx[from]; _vy[to] = _vy[from]
	_lf[to] = _lf[from]; _dc[to] = _dc[from]; _dr[to] = _dr[from]; _st[to] = _st[from]; _cl[to] = _cl[from]

static func _dcopy(from: int, to: int) -> void:
	_dx[to] = _dx[from]; _dy[to] = _dy[from]; _dvx[to] = _dvx[from]; _dvy[to] = _dvy[from]
	_da[to] = _da[from]; _dva[to] = _dva[from]; _dl[to] = _dl[from]; _dlf[to] = _dlf[from]
	_ddc[to] = _ddc[from]; _dcl[to] = _dcl[from]

static func _draw_edges(ci: CanvasItem) -> void:
	var a := _edge * _edge * 0.6
	var c0 := Color(_edge_col.r * 1.3, _edge_col.g * 1.3, _edge_col.b * 1.3, a)
	var c1 := Color(_edge_col.r, _edge_col.g, _edge_col.b, 0.0)
	var W: float = G.W; var H: float = G.H
	var d := minf(W, H) * 0.2 * (0.7 + 0.3 * _edge)
	ci.draw_polygon(PackedVector2Array([Vector2(0, 0), Vector2(W, 0), Vector2(W - d, d), Vector2(d, d)]), PackedColorArray([c0, c0, c1, c1]))
	ci.draw_polygon(PackedVector2Array([Vector2(0, H), Vector2(d, H - d), Vector2(W - d, H - d), Vector2(W, H)]), PackedColorArray([c0, c1, c1, c0]))
	ci.draw_polygon(PackedVector2Array([Vector2(0, 0), Vector2(d, d), Vector2(d, H - d), Vector2(0, H)]), PackedColorArray([c0, c1, c1, c0]))
	ci.draw_polygon(PackedVector2Array([Vector2(W, 0), Vector2(W, H), Vector2(W - d, H - d), Vector2(W - d, d)]), PackedColorArray([c0, c0, c1, c1]))

static func _ensure() -> void:
	if _init: return
	_init = true
	_px.resize(_CAPMAX); _py.resize(_CAPMAX); _vx.resize(_CAPMAX); _vy.resize(_CAPMAX)
	_lf.resize(_CAPMAX); _dc.resize(_CAPMAX); _dr.resize(_CAPMAX); _st.resize(_CAPMAX); _cl.resize(_CAPMAX)
	_dx.resize(_DCAP); _dy.resize(_DCAP); _dvx.resize(_DCAP); _dvy.resize(_DCAP); _da.resize(_DCAP)
	_dva.resize(_DCAP); _dl.resize(_DCAP); _dlf.resize(_DCAP); _ddc.resize(_DCAP); _dcl.resize(_DCAP)
	# clarão: radial suave (centro quente)
	var N := 64
	var img := Image.create(N, N, false, Image.FORMAT_RGBA8)
	for yy in N:
		for xx in N:
			var dx := (xx + 0.5) / N * 2.0 - 1.0; var dy := (yy + 0.5) / N * 2.0 - 1.0
			var d := sqrt(dx * dx + dy * dy)
			var a := 0.0 if d >= 1.0 else pow(1.0 - d, 2.2) * 0.85 + exp(-d * d * 40.0) * 0.15
			img.set_pixel(xx, yy, Color(1, 1, 1, clampf(a, 0.0, 1.0)))
	_tex_blob = ImageTexture.create_from_image(img)
	# onda de choque: borda externa nítida, rastro suave para dentro
	N = 256
	img = Image.create(N, N, false, Image.FORMAT_RGBA8)
	for yy in N:
		for xx in N:
			var dx := (xx + 0.5) / N * 2.0 - 1.0; var dy := (yy + 0.5) / N * 2.0 - 1.0
			var d := sqrt(dx * dx + dy * dy)
			var a := 0.0
			if d < 1.0:
				var e := (d - 0.94)
				a = exp(-e * e / (0.0008 if e > 0.0 else 0.006))
			img.set_pixel(xx, yy, Color(1, 1, 1, clampf(a, 0.0, 1.0)))
	_tex_ring = ImageTexture.create_from_image(img)

# ---------- Post (carregado por caminho: funciona mesmo antes de a classe Post estar registrada) ----------
static var _post = null
static func _pp():
	if _post == null and ResourceLoader.exists("res://core/post.gd"): _post = load("res://core/post.gd")
	return _post
static func _post_shock(x: float, y: float, f := 1.0) -> void:
	if Q.level() == 0: f *= 0.6
	var p = _pp()
	if p: p.shockwave(x, y, f)
static func _post_aber(f := 1.0, d := 0.25) -> void:
	var p = _pp()
	if p: p.aberration(f, d)
static func _post_flash(c := Color.WHITE, f := 1.0) -> void:
	var p = _pp()
	if p: p.flash(c, f)

# ---------- demonstração para capturas de teste: --fxdemo=boss|bomb|hurt|kill  --fxt=S (tempo de jogo) ----------
static var _demo := ""
static var _demo_t := 3.0
static var _demo_done := false
static var _demo_read := false
static var _shots: Array = []
static var _shot_pre := "/tmp/fx"
static var _demo_fr := 0.0
static func _demo_tick(dt := 0.0) -> void:
	if not _demo_read:
		_demo_read = true
		for a in OS.get_cmdline_user_args():
			if a.begins_with("--fxdemo="): _demo = a.substr(9)
			elif a.begins_with("--fxt="): _demo_t = float(a.substr(6))
			elif a.begins_with("--fxshots="):
				for v in a.substr(10).split(","): _shots.append(int(v))
			elif a.begins_with("--fxpre="): _shot_pre = a.substr(8)
	if _demo_done and _shots.size():
		_demo_fr += dt * 100.0
		if _demo_fr >= _shots[0]:
			var path := "%s_%03d.png" % [_shot_pre, _shots[0]]
			_shots.pop_front()
			var last := _shots.is_empty()
			RenderingServer.frame_post_draw.connect(func():
				G.ci.get_viewport().get_texture().get_image().save_png(path)
				if last: G.ci.get_tree().quit(), CONNECT_ONE_SHOT)
	if _demo == "" or _demo_done or G.state != "play" or G.time < _demo_t: return
	match _demo:
		"boss":
			for e in G.ens:
				if e.type == "boss" and e.y > 150: _demo_done = true; print("FXDEMO kill t=%.2f frame=%d" % [G.time, Engine.get_physics_frames()]); Core.kill(e); return
		"bomb":
			_demo_done = true; G.P.bombs = maxi(1, int(G.P.bombs)); Core.bomb()
		"hurt":
			_demo_done = true; G.P.inv = 0; G.P.shield = 0; Core.hurt()
		"kill":
			for e in G.ens.duplicate():
				if e.type != "boss" and e.y > 40: Core.kill(e)
			_demo_done = true
		"pick":
			_demo_done = true; Core.collect1("L")
