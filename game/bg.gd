class_name Bg
## Cenários (dono: agente BG): estrelas, fundo de cada zona 2D, paisagem da travessia lateral e o
## "fundo por shader" (nuvens de gás/horizonte numa SubViewport pequena atrás do Stage).
##
## Ganchos (chamados pelos donos dos outros módulos, edições pontuais):
##   Core.draw            -> if not Bg.backdrop(): Cx.fill_rect(..., "#000000")
##   Core._draw_world     -> Bg.draw_stars(dtStars, LTon)
##   Foes.drawZoneBg(dt)  -> Bg.draw_zone(dt)        (inclui Foes.updateCanyon, como antes)
##   Lat.drawLatFar()     -> Bg.draw_lat_far()
##
## Qualidade (Q.level()), 20/12/2026: as mesmas cores e a mesma arte em todos os níveis; muda o custo —
##   0 = fundo por shader em 72 linhas com 2 oitavas de ruído, menos rochas/satélites, sem cintilação nem cruzes;
##   1 = 104 linhas, 3 oitavas; 2 = 144 linhas, 4 oitavas + distorção (um pouco mais leve que antes: 160/5).
## A travessia lateral usa a paisagem nova também no 0 (o cenário antigo ficou só em _legacy_lat, sem uso).
## Estilo: só linhas e brilho, fundo escuro e de alfa baixo — tiros e inimigos sempre mandam.

const NEB_SHADER := "res://shaders/art_bg.gdshader"

static var lv := 0
static var _z := -1          # zona desenhada (0..3)
static var _pz := -1         # zona anterior (cruzamento)
static var _f := 1.0         # 0..1 do cruzamento
static var _W := 0.0         # largura com que o estado foi montado

# ======================================================================
# utilidades
# ======================================================================
static func _h(n: float) -> float:
	return fmod(absf(sin(n * 12.9898) * 43758.5453), 1.0)

## ruído de valor 1D suave
static func _vn(x: float) -> float:
	var i := floorf(x)
	var f := x - i
	var u := f * f * (3.0 - 2.0 * f)
	return lerpf(_h(i), _h(i + 1.0), u)

static func _c(hex: String, a: float) -> Color:
	var k := Cx.col(hex)
	k.a = a
	return k

static func _tf() -> void: G.ci.draw_set_transform_matrix(Cx.xf)
static func _tf0() -> void: G.ci.draw_set_transform_matrix(Transform2D.IDENTITY)

## linha com brilho barato: faixa larga translúcida + traço
static func _gl(p: PackedVector2Array, k: Color, w: float, glow := true) -> void:
	if p.size() < 2 or k.a <= 0.004: return
	if glow and lv >= 2:
		G.ci.draw_polyline(p, Color(k.r, k.g, k.b, k.a * 0.22), w * 4.0, true)
	G.ci.draw_polyline(p, k, w, true)

static func _ml(p: PackedVector2Array, k: Color, w := -1.0) -> void:
	if p.size() < 2 or k.a <= 0.004: return
	G.ci.draw_multiline(p, k, w)

static func _rnd(a: float, b: float) -> float: return a + randf() * (b - a)

# ======================================================================
# fundo por shader (SubViewport de baixa resolução atrás do Stage)
# ======================================================================
static var _bn: Node2D = null
static var _vp: SubViewport = null
static var _cr: ColorRect = null
static var _spr: Sprite2D = null
static var _mat: ShaderMaterial = null
static var _creating := false
static var _bt := -1.0       # último G.time visto pelo backdrop
static var _u := {"a": Vector3.ZERO, "b": Vector3.ZERO, "amt": 0.0, "dens": 0.5, "h": Vector3.ZERO, "hamt": 0.0, "hy": 0.62, "base": Vector3.ZERO}
static var _offs := Vector2.ZERO
static var _vlv := -1
static var _vw := 0.0

static func _create() -> void:
	if G.ci == null: _creating = false; return
	var main: Node = G.ci.get_parent()
	if main == null: _creating = false; return
	RenderingServer.set_default_clear_color(Color.BLACK)
	_bn = Node2D.new(); _bn.name = "BgBack"
	main.add_child(_bn)
	var idx: int = G.ci.get_index()
	var gr: Node = main.get_node_or_null("Grid")
	if gr != null: idx = mini(idx, gr.get_index())
	main.move_child(_bn, idx)
	_vp = SubViewport.new()
	_vp.disable_3d = true
	_vp.transparent_bg = false
	_vp.size = Vector2i(256, 144)
	_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	_cr = ColorRect.new()
	_cr.size = Vector2(256, 144)
	_mat = ShaderMaterial.new()
	_mat.shader = load(NEB_SHADER)
	_cr.material = _mat
	_vp.add_child(_cr)
	_bn.add_child(_vp)
	_spr = Sprite2D.new()
	_spr.centered = false
	_spr.texture = _vp.get_texture()
	_spr.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	_bn.add_child(_spr)
	_bn.visible = false
	_creating = false

static func _ready_back() -> bool:
	if _bn != null and is_instance_valid(_bn): return true
	if not _creating and G.ci != null:
		_creating = true
		(func(): Bg._create()).call_deferred()
	return false

static func _v3(hex: String, k := 1.0) -> Vector3:
	var c := Cx.col(hex)
	return Vector3(c.r, c.g, c.b) * k

## zona do fundo de arte e cruzamento entre zonas
static var _za := -1
static var _zb := 0
static var _mz := 1.0

## chamado no começo do Core.draw. true = o fundo por shader está cobrindo a tela (não pinte de preto).
## Desde a direção de arte nova o fundo vale em todos os níveis (no 0 sem ruído e em resolução mínima).
static func backdrop() -> bool:
	lv = Q.level()
	Art.apply()
	var on: bool = not G.V3.get("on") and not G.LT.get("on")
	if not on:
		if _bn != null and is_instance_valid(_bn) and _bn.visible:
			_bn.visible = false
			_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
		_bt = -1.0
		return false
	if not _ready_back(): return false
	var dt := 0.0
	if _bt >= 0.0: dt = clampf(G.time - _bt, 0.0, 0.1)
	_bt = G.time
	var z: int = maxi(0, G.zone) % 4
	if _za < 0: _za = z; _zb = z; _mz = 1.0
	elif z != _za: _zb = _za; _za = z; _mz = 0.0
	_mz = minf(1.0, _mz + dt / 2.5)
	_offs += Vector2(0.0, -0.035) * dt
	if _offs.length() > 200.0: _offs = Vector2.ZERO
	# resolução da SubViewport por nível
	if _vlv != lv or absf(_vw - G.W) > 1.0:
		_vlv = lv; _vw = G.W
		var hh: int = [72, 104, 144][lv]
		var ww := maxi(16, int(round(hh * G.W / G.H)))
		_vp.size = Vector2i(ww, hh)
		_cr.size = Vector2(ww, hh)
		_spr.scale = Vector2(G.W / ww, G.H / hh)
		_mat.set_shader_parameter("octaves", [2, 3, 4][lv])
		_mat.set_shader_parameter("warp", 1.0 if lv >= 2 else 0.0)
		_mat.set_shader_parameter("aspect", G.W / G.H)
	var m := _mat
	m.set_shader_parameter("zone_a", _za)
	m.set_shader_parameter("zone_b", _zb)
	m.set_shader_parameter("mixz", _mz * _mz * (3.0 - 2.0 * _mz))
	m.set_shader_parameter("offs", _offs)
	# em pé (tela estreita) o corredor é a tela toda: fundo um pouco mais contido
	var gn := 1.0 if G.W >= 700 else 0.8
	if z == 3 and not G.cany: gn *= 0.75
	# 0: 2 oitavas viram manchas largas que parecem mais claras; 2: completo um pouco mais contido
	gn *= [0.92, 1.0, 0.93][lv]
	m.set_shader_parameter("gain", gn)
	# planeta da Órbita (o disco sombreado sai no shader, alinhado com a malha de arame)
	if _st.has(0):
		var p: Dictionary = _st[0].pl
		m.set_shader_parameter("pl", Vector3(float(p.x) / G.H, float(p.y) / G.H, float(p.r) / G.H))
		var pc := Cx.col(p.col)
		m.set_shader_parameter("pl_col", Vector3(pc.r, pc.g, pc.b))
	if _st.has(1):
		var su: Dictionary = _st[1].sun
		m.set_shader_parameter("sun", Vector3(float(su.x) / G.H, float(su.y) / G.H, float(su.r) / G.H))
	if G.cany and G.cany.rows.size() > 2:
		var mids := []
		for yy in [0.0, G.H * 0.5, G.H]:
			var lr = Foes.canyonAt(yy)
			mids.append((float(lr[0]) + float(lr[1])) * 0.5 / G.W)
		m.set_shader_parameter("riv", Vector3(mids[0], mids[1], mids[2]))
	else:
		m.set_shader_parameter("riv", Vector3(0.5, 0.5, 0.5))
	var fl := 0.0
	if G.zone % 4 == 2 and G.nebFlash > 0 and G.nebBolt is Array and G.nebBolt.size():
		fl = clampf(G.nebFlash * 4.0, 0.0, 1.0) * (0.7 + 0.3 * randf())
		var b0: Array = G.nebBolt[int(G.nebBolt.size() / 2)]
		m.set_shader_parameter("flash_at", Vector2(float(b0[0]) / G.W, float(b0[1]) / G.H))
	m.set_shader_parameter("flash", fl)
	if not _bn.visible:
		_bn.visible = true
		_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	return true

# ======================================================================
# estrelas
# ======================================================================
const SL := [[0.22, 1.2, 40], [0.42, 1.8, 95], [0.75, 2.4, 190]]

static func draw_stars(dtStars: float, LTon: bool) -> void:
	_bench_maybe()
	lv = Q.level()
	var starCol: String = "200,240,255" if G.state == "menu" else str(Foes.ZONES[G.zone % 4].star)
	var sp := starCol.replace(" ", "").split(",")
	var base := Color(sp[0].to_float() / 255.0, sp[1].to_float() / 255.0, sp[2].to_float() / 255.0)
	var side: bool = LTon and G.state != "menu"
	var off := Cx.xf.origin
	if lv == 0:
		var hide0: bool = not side and G.zone % 4 == 0 and _st.has(0)
		for l in 3:
			var a: float = SL[l][0]; var sz: float = SL[l][1]; var v: float = SL[l][2]
			var c := Cx.with_alpha(base, a)
			if side:
				for s in G.stars[l]:
					s.x -= v * 1.3 * dtStars / G.W
					if s.x < 0: s.x += 1; s.y = randf() * G.H
					G.ci.draw_rect(Rect2(off + Vector2(s.x * G.W, s.y), Vector2(sz * (3 if l == 2 else 1), sz)), c)
			else:
				for s in G.stars[l]:
					s.y += v * dtStars
					if s.y > G.H: s.y -= G.H; s.x = randf()
					if hide0 and _behind_planet(s.x * G.W, s.y): continue
					G.ci.draw_rect(Rect2(off + Vector2(s.x * G.W, s.y), Vector2(sz, sz * (3 if l == 2 else 1))), c)
		return
	# cintilação por estrela + rastro proporcional ao deslocamento do quadro; algumas estrelas
	# próximas ganham cruz de brilho (nível 2)
	var tm: float = G.time
	var hide: bool = not side and G.state != "menu" and G.zone % 4 == 0 and _st.has(0)
	for l in 3:
		var a: float = SL[l][0]; var sz: float = SL[l][1]; var v: float = SL[l][2]
		var mv: float = v * (1.3 if side else 1.0) * dtStars       # px andados neste quadro
		var tail: float = sz * (3.0 if l == 2 else 1.0) + (minf(mv, 3.0) * (1.5 if l == 2 else 0.5) if lv >= 2 else 0.0)
		var arr: Array = G.stars[l]
		var tw: float = 0.45 if l < 2 else 0.25
		# cintilação por grupos de fase (4 cores por camada em vez de um seno por estrela)
		var cs: Array = []
		for g in 4:
			cs.append(Cx.with_alpha(base, a * (1.0 - tw + tw * (0.5 + 0.5 * sin(tm * (1.3 + 0.37 * g) + g * 1.7 + l)))))
		for i in arr.size():
			var s: Dictionary = arr[i]
			if side:
				s.x -= mv / G.W
				if s.x < 0: s.x += 1; s.y = randf() * G.H
			else:
				s.y += mv
				if s.y > G.H: s.y -= G.H; s.x = randf()
			var c: Color = cs[i & 3]
			if hide and _behind_planet(s.x * G.W, s.y): continue
			var p := off + Vector2(s.x * G.W, s.y)
			if side: G.ci.draw_rect(Rect2(p, Vector2(tail, sz)), c)
			else: G.ci.draw_rect(Rect2(p - Vector2(0, tail - sz), Vector2(sz, tail)), c)
			if l == 2 and lv >= 2 and i % 7 == 0:
				var fl := 0.5 + 0.5 * sin(tm * 2.1 + i * 0.9)
				var r := 3.0 + 5.0 * fl
				var cc := Cx.with_alpha(base, 0.35 * fl)
				var q := p + Vector2(sz * 0.5, sz * 0.5)
				G.ci.draw_line(q - Vector2(r, 0), q + Vector2(r, 0), cc, 1.0)
				G.ci.draw_line(q - Vector2(0, r), q + Vector2(0, r), cc, 1.0)

# ======================================================================
# zonas 2D (vista de cima)
# ======================================================================
static func draw_zone(dt: float) -> void:
	var t: int = G.zone % 4
	if t == 3 and G.cany: Foes.updateCanyon(dt)
	lv = Q.level()
	if absf(_W - G.W) > 1.0:
		_W = G.W
		_st.clear()
	if t != _z:
		_pz = _z; _z = t; _f = 0.0 if _pz >= 0 else 0.35
	_f = minf(1.0, _f + dt / 2.2)
	if _pz >= 0 and _f < 1.0:
		_draw_z(_pz, dt, 1.0 - _f)
	_draw_z(t, dt, _f)
	_tf0()
	# naves-mãe: camada de trás (miolo escuro, placas tingidas, desmontagem e destroços) — o Core desenha o casco depois
	Boss.drawBack()

static var _st := {}   # estado por zona

static func _draw_z(t: int, dt: float, a: float) -> void:
	match t:
		0: _orbit(dt, a)
		1: _asteroids(dt, a)
		2: _nebula(dt, a)
		_: _canyon(dt, a)

# ---------------------------------------------------------------- Órbita
static var _sph := {}   # detalhe -> [polylines de Vector3]
static func _sphere(lat_n: int, lon_n: int) -> Array:
	var key := lat_n * 100 + lon_n
	if _sph.has(key): return _sph[key]
	var out := []
	for i in lat_n:
		var phi := -PI / 2.0 + PI * (i + 1) / (lat_n + 1)
		var pl := []
		for j in 37:
			var th := TAU * j / 36.0
			pl.append(Vector3(cos(phi) * cos(th), sin(phi), cos(phi) * sin(th)))
		out.append(pl)
	for i in lon_n:
		var th := PI * i / lon_n
		var pl := []
		for j in 37:
			var phi := TAU * j / 36.0
			pl.append(Vector3(cos(phi) * cos(th), sin(phi), cos(phi) * sin(th)))
		out.append(pl)
	_sph[key] = out
	return out

const PCOLS := ["#29f3ff", "#ff3df2", "#4d8bff", "#a974ff", "#00ffb3"]
## planeta gigante: metade fora da tela, numa borda (o disco sombreado vem do shader; aqui só linhas nítidas)
static func _mk_planet(first: bool, small := false) -> Dictionary:
	var r: float
	if small: r = _rnd(30, 52)
	else: r = minf(G.H * _rnd(0.42, 0.52), G.W * 0.5)
	var left := randf() < 0.5
	var x: float
	if small: x = G.W * (_rnd(0.06, 0.16) if left else _rnd(0.84, 0.94))
	else: x = (_rnd(-0.12, 0.1) * r) if left else (G.W - _rnd(-0.12, 0.1) * r)
	var y: float = G.H * _rnd(0.18, 0.32) if first else -r * 2.2
	return {"x": x, "y": y, "r": r, "rot": randf() * TAU, "vr": _rnd(0.03, 0.06) * (1 if randf() < 0.5 else -1),
		"tilt": _rnd(0.28, 0.42), "ring": not small, "col": PCOLS[randi() % PCOLS.size()],
		"col2": "#ff3df2", "v": (3.0 if small else 2.2) + randf() * 1.5, "small": small, "left": left}

static func _mk_sat(y: float) -> Dictionary:
	return {"x": randf() * G.W, "y": y, "vx": _rnd(-14, 14), "vy": _rnd(10, 22), "rot": randf() * TAU, "vr": _rnd(-0.4, 0.4),
		"s": _rnd(5, 10), "ph": randf() * 6, "col": ["#9ffcff", "#ffe14a", "#ff9ad5"][randi() % 3]}

## luz do planeta: vem do alto, do lado do centro da tela (o lado aceso fica virado para o jogo)
static func _pl_light(p: Dictionary) -> Vector3:
	var to := Vector2(G.W * 0.5, -G.H * 0.35) - Vector2(p.x, p.y)
	var d := to.normalized()
	return Vector3(d.x * 0.85, d.y * 0.85, 0.5).normalized()

static func _orbit(dt: float, a: float) -> void:
	if not _st.has(0):
		var sats := []
		for i in 5: sats.append(_mk_sat(randf() * G.H))
		var pl := _mk_planet(true)
		var mo := _mk_planet(true, true)
		mo.x = G.W * (0.86 if pl.left else 0.14); mo.y = G.H * _rnd(0.12, 0.3)
		_st[0] = {"pl": pl, "mo": mo, "sats": sats}
	var S: Dictionary = _st[0]
	_tf()
	var tm: float = G.time
	# órbitas: elipses enormes cortando a tela pelas bordas, com pontos de luz viajando nelas
	var pl0: Dictionary = S.pl
	var oc := Cx.col(pl0.col); var om := Cx.col("#ff3df2")
	for k in (2 if lv >= 1 else 1):
		var R: float = float(pl0.r) * (2.1 + k * 0.9)
		var tilt: float = 0.22 + k * 0.08
		var c0 := Vector2(pl0.x, pl0.y)
		var ok := "orb%d" % k
		if not pl0.has(ok):    # elipse relativa ao planeta, calculada uma vez
			var pp := PackedVector2Array()
			for j in 73:
				var th := TAU * j / 72.0
				pp.append(Vector2(cos(th) * R, sin(th) * R * tilt).rotated(-0.35 if pl0.left else 0.35))
			pl0[ok] = pp
		var kc := oc if k == 0 else om
		G.ci.draw_set_transform_matrix(Cx.xf * Transform2D(0.0, c0))
		G.ci.draw_polyline(pl0[ok], Color(kc.r, kc.g, kc.b, 0.13 * a), 1.0, true)
		if lv >= 2: G.ci.draw_polyline(pl0[ok], Color(kc.r, kc.g, kc.b, 0.035 * a), 6.0, false)
		_tf()
		for n in 3:
			var th := tm * (0.05 + 0.02 * k) * (1.0 if k == 0 else -1.0) + n * TAU / 3.0
			var q := c0 + Vector2(cos(th) * R, sin(th) * R * tilt).rotated(-0.35 if pl0.left else 0.35)
			G.ci.draw_circle(q, 2.2, Color(1, 1, 1, 0.7 * a))
			G.ci.draw_circle(q, 6.0, Color(kc.r, kc.g, kc.b, 0.18 * a))
	for key in ["mo", "pl"]:
		var p: Dictionary = S[key]
		p.y += p.v * dt
		p.rot += p.vr * dt
		if p.y - p.r * 2.2 > G.H:
			S[key] = _mk_planet(false, key == "mo")
			p = S[key]
			if key == "mo": p.x = G.W * (0.86 if S.pl.left else 0.14)
		_planet(p, a * (0.8 if p.small else 1.0))
	# satélites distantes
	var segs := PackedVector2Array()
	var nsat := 5 if lv >= 2 else 3
	for i in nsat:
		var s: Dictionary = S.sats[i]
		s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt
		if s.y > G.H + 30 or s.x < -40 or s.x > G.W + 40: S.sats[i] = _mk_sat(-20.0); continue
		var c := Vector2(s.x, s.y); var r: float = s.s
		var ax := Vector2(cos(s.rot), sin(s.rot))
		var ay := Vector2(-ax.y, ax.x)
		var q := [c + (ax + ay) * r * 0.35, c + (ax - ay) * r * 0.35, c + (-ax - ay) * r * 0.35, c + (-ax + ay) * r * 0.35]
		for j in 4: segs.append(q[j]); segs.append(q[(j + 1) % 4])
		for sg in [-1.0, 1.0]:
			var p0: Vector2 = c + ax * sg * r * 0.45
			var p1: Vector2 = c + ax * sg * r * 1.6
			segs.append(p0 + ay * r * 0.3); segs.append(p1 + ay * r * 0.3)
			segs.append(p0 - ay * r * 0.3); segs.append(p1 - ay * r * 0.3)
			segs.append(p1 + ay * r * 0.3); segs.append(p1 - ay * r * 0.3)
			segs.append(p0 + ay * r * 0.3); segs.append(p0 - ay * r * 0.3)
		var bl := fmod(G.time + s.ph, 1.6)
		if bl < 0.12: G.ci.draw_circle(c + ay * r * 0.6, 1.6, _c(s.col, 0.8 * a))
	_ml(segs, _c("#9ffcff", 0.3 * a), 1.0)
	_tf0()

## true se o ponto (coords do mundo) está atrás do planeta grande da Órbita (as estrelas não aparecem ali)
static func _behind_planet(x: float, y: float) -> bool:
	if not _st.has(0) or _z != 0: return false
	var p: Dictionary = _st[0].pl
	var dx: float = x - p.x; var dy: float = y - p.y
	return dx * dx + dy * dy < p.r * p.r

## planeta de arame sobre o disco sombreado do shader: malha só no lado aceso, borda acesa nítida,
## atmosfera em camadas e anéis largos de duas cores (trás antes, frente depois)
static func _planet(p: Dictionary, a: float) -> void:
	var small: bool = p.small
	var mesh := _sphere(4, 3) if small or lv < 2 else _sphere(9, 8)
	var c := Vector2(p.x, p.y)
	var r: float = p.r
	var col := Cx.col(p.col)
	var c2 := Cx.col(p.col2)
	var ct := cos(p.tilt); var st := sin(p.tilt)
	var cr := cos(p.rot); var sr := sin(p.rot)
	var L := _pl_light(p)
	if not small: _mat_light(L)
	var ring: bool = p.ring
	var rr := ([1.32, 1.42, 1.5, 1.62, 1.9, 2.0] if lv >= 1 else [1.42, 1.62, 1.9]) if ring else []
	var rg = p.get("rg")
	if ring and (rg == null or (rg[0] as Array).size() != rr.size()):
		var rb := []; var rf := []
		for ri in rr.size():
			var R: float = rr[ri]
			var b0 := PackedVector2Array(); var f0 := PackedVector2Array()
			var prev := Vector2.ZERO; var pz := 0.0
			for j in 73:
				var th := TAU * j / 72.0
				var x := cos(th) * R; var z := sin(th) * R
				var q := Vector2(x, -z * st) * r
				var z2 := z * ct
				if j > 0:
					var dst := f0 if (z2 + pz) * 0.5 >= 0.0 else b0
					dst.append(prev); dst.append(q)
				prev = q; pz = z2
			rb.append(b0); rf.append(f0)
		rg = [rb, rf]
		p["rg"] = rg
	var rot_ring := Transform2D(-0.18 if p.get("left") else 0.18, c)
	if ring:
		G.ci.draw_set_transform_matrix(Cx.xf * rot_ring)
		for ri in rr.size():
			var kc := col if rr[ri] < 1.8 else c2
			_ml(rg[0][ri], Color(kc.r, kc.g, kc.b, (0.3 if rr[ri] == 1.62 else 0.16) * a), 1.0)
		_tf()
	if small: G.ci.draw_circle(c, r, Color(col.r * 0.04, col.g * 0.04, col.b * 0.07, 0.95 * a))
	var mc = p.get("mc")
	if mc == null or absf(float(mc[0]) - float(p.rot)) > (0.004 if lv >= 2 else 0.015) or absf(float(mc[1]) - a) > 0.03 or int(mc[2]) != lv:
		var pts := PackedVector2Array(); var cols := PackedColorArray()
		for pl in mesh:
			var prev := Vector2.ZERO; var pk := 0.0; var pv := false
			for j in pl.size():
				var v: Vector3 = pl[j]
				var x := v.x * cr + v.z * sr
				var z := -v.x * sr + v.z * cr
				var y2 := v.y * ct - z * st
				var z2 := v.y * st + z * ct
				var vis := z2 > -0.02
				var lit := clampf(Vector3(x, y2, z2).dot(L), 0.0, 1.0)
				var k := (0.02 + 0.3 * lit * lit) * clampf(z2 * 2.5 + 0.2, 0.0, 1.0)
				var q := Vector2(x, y2) * r
				if j > 0 and vis and pv:
					pts.append(prev); pts.append(q)
					cols.append(Color(col.r, col.g, col.b, (pk + k) * 0.5 * a))
				prev = q; pk = k; pv = vis
		mc = [p.rot, a, lv, pts, cols]
		p["mc"] = mc
	if (mc[3] as PackedVector2Array).size():
		G.ci.draw_set_transform_matrix(Cx.xf * Transform2D(0.0, c))
		G.ci.draw_multiline_colors(mc[3], mc[4], 1.0)
		_tf()
	# borda acesa (crescente nítido) + atmosfera
	var la := atan2(L.y, L.x)
	G.ci.draw_arc(c, r, 0, TAU, 96, Color(col.r, col.g, col.b, 0.22 * a), 1.2, true)
	G.ci.draw_arc(c, r, la - 1.25, la + 1.25, 64, Color(col.r * 0.6 + 0.4, col.g * 0.6 + 0.4, col.b * 0.6 + 0.4, 0.75 * a), 2.2, true)
	if not small and lv >= 1:
		for i in 3:
			G.ci.draw_arc(c, r + 3 + i * 7, la - 1.1 + i * 0.15, la + 1.1 - i * 0.15, 48, Color(col.r, col.g, col.b, (0.16 - i * 0.045) * a), 5.0, false)
	if ring:
		G.ci.draw_set_transform_matrix(Cx.xf * rot_ring)
		for ri in rr.size():
			var kc := col if rr[ri] < 1.8 else c2
			var main: bool = rr[ri] == 1.62
			_ml(rg[1][ri], Color(kc.r, kc.g, kc.b, (0.7 if main else 0.4) * a), 2.0 if main else 1.2)
		_tf()

static func _mat_light(L: Vector3) -> void:
	if _mat != null: _mat.set_shader_parameter("pl_l", L)

# ---------------------------------------------------------------- Asteroides
## cinturão em brasa: estrela gigante numa borda do alto, rochas recortadas em contraluz (miolo escuro,
## borda acesa do lado da estrela em laranja-ouro, sombra fria em azul-petróleo), poeira em riscos
static func _mk_rock(layer: int, y: float) -> Dictionary:
	var R: Array = [[5.0, 14.0, 12.0, 24.0], [18.0, 52.0, 30.0, 55.0], [90.0, 160.0, 70.0, 95.0]][layer]
	var n := 8 + randi() % 4
	var pts := []
	for i in n:
		var ang := float(i) / n * TAU + _rnd(-0.2, 0.2)
		var rr := 1.0 - 0.26 + randf() * 0.5
		pts.append(Vector2(cos(ang) * rr, sin(ang) * rr))
	var r := _rnd(R[0], R[1])
	var x := randf() * G.W
	if layer == 2:   # rochas enormes só nas bordas (o corredor central fica livre)
		x = (_rnd(-0.3, 0.25) * r) if randf() < 0.5 else (G.W + _rnd(-0.25, 0.3) * r)
	return {"x": x, "y": y if y > -1e8 else -r * 1.5, "r": r, "rot": randf() * TAU, "vr": _rnd(-0.4, 0.4) / (1.0 + layer * 2),
		"v": _rnd(R[2], R[3]), "pts": pts, "c": Vector2(_rnd(-0.25, 0.25), _rnd(-0.25, 0.25))}

static func _asteroids(dt: float, a: float) -> void:
	if not _st.has(1):
		var L := [[], [], []]
		for i in 22: L[0].append(_mk_rock(0, randf() * G.H))
		for i in 10: L[1].append(_mk_rock(1, randf() * G.H))
		for i in 3: L[2].append(_mk_rock(2, randf() * G.H * 1.6 - G.H * 0.4))
		var dust := []
		for i in 60: dust.append(Vector3(randf() * G.W, randf() * G.H, _rnd(140, 260)))
		var left := randf() < 0.5
		var sun := {"x": G.W * (-0.02 if left else 1.02), "y": G.H * 0.14, "r": minf(G.H * 0.16, G.W * 0.22)}
		_st[1] = {"L": L, "dust": dust, "sun": sun}
	var S: Dictionary = _st[1]
	var sun: Dictionary = S.sun
	var sp := Vector2(sun.x, sun.y)
	_tf()
	# estrela: borda nítida, arcos de coroa girando e protuberâncias
	var tm: float = G.time
	var hot := Color(1.0, 0.62, 0.2)
	G.ci.draw_arc(sp, sun.r, 0, TAU, 72, Color(1.0, 0.92, 0.7, 0.85 * a), 2.0, true)
	if lv >= 1:
		for k in 4:
			var rr: float = sun.r * (1.12 + k * 0.13)
			var o := tm * (0.08 + k * 0.03) * (1.0 if k % 2 == 0 else -1.0) + k
			for j in 3:
				var a0 := o + j * TAU / 3.0
				G.ci.draw_arc(sp, rr, a0, a0 + 0.9 - k * 0.12, 24, Color(hot.r, hot.g, hot.b, (0.32 - k * 0.06) * a), 1.4, true)
	var oc := Color(1.0, 0.68, 0.36)    # borda acesa (mais âmbar e fina que a rocha inimiga, que é laranja com brilho)
	var cold := Color(0.1, 0.75, 0.85)  # sombra fria (contraste)
	var nl := 3
	var cnt := [22, 10, 3] if lv >= 2 else ([14, 8, 2] if lv == 1 else [10, 6, 2])
	for l in nl:
		var arr: Array = S.L[l]
		var lit := PackedVector2Array()
		var shd := PackedVector2Array()
		var fac := PackedVector2Array()
		for i in mini(cnt[l], arr.size()):
			var r: Dictionary = arr[i]
			r.y += r.v * dt; r.rot += r.vr * dt
			if r.y - r.r > G.H + 10: arr[i] = _mk_rock(l, -1e9); continue
			var c := Vector2(r.x, r.y)
			var cs := cos(r.rot); var sn := sin(r.rot)
			var poly := PackedVector2Array()
			for v in r.pts:
				poly.append(c + Vector2(v.x * cs - v.y * sn, v.x * sn + v.y * cs) * r.r)
			if l >= 1:   # miolo escuro: recorta a poeira brilhante atrás (contraluz)
				G.ci.draw_colored_polygon(poly, Color(0.02, 0.006, 0.004, 0.96 * a))
			var ld := (sp - c).normalized()
			var n := poly.size()
			for j in n:
				var p0 := poly[j]; var p1 := poly[(j + 1) % n]
				var mid := (p0 + p1) * 0.5 - c
				var dst := lit if mid.dot(ld) > 0.0 else shd
				dst.append(p0); dst.append(p1)
			if l >= 1:
				var cc: Vector2 = c + Vector2(r.c.x * cs - r.c.y * sn, r.c.x * sn + r.c.y * cs) * r.r
				for j in range(0, n, 2): fac.append(cc); fac.append(poly[j])
		var al: float = [0.25, 0.5, 0.6][l] * a
		var w: float = [1.0, 1.1, 1.6][l]
		if l == 2 and lv >= 2: _ml(lit, Color(oc.r, oc.g, oc.b, al * 0.2), w * 4.0)
		_ml(lit, Color(oc.r, oc.g, oc.b, al), w)
		_ml(shd, Color(cold.r, cold.g, cold.b, al * 0.55), 1.0)
		_ml(fac, Color(oc.r, oc.g, oc.b, al * 0.18), 1.0)
	# poeira com rastro
	var dsg := PackedVector2Array()
	var nd := 60 if lv >= 2 else 30
	for i in nd:
		var d: Vector3 = S.dust[i]
		d.y += d.z * dt
		if d.y > G.H + 20: d = Vector3(randf() * G.W, -20, _rnd(140, 260))
		S.dust[i] = d
		dsg.append(Vector2(d.x, d.y)); dsg.append(Vector2(d.x, d.y - d.z * 0.06))
	_ml(dsg, Color(1.0, 0.8, 0.55, 0.22 * a), 1.0)
	_tf0()

# ---------------------------------------------------------------- Nebulosa
static var _bolt: Array = []      # ramos do relâmpago (PackedVector2Array)
static func _nebula(dt: float, a: float) -> void:
	if not _st.has(2):
		var fl := []
		for i in 7: fl.append({"x": randf() * G.W, "y": randf() * G.H, "v": _rnd(14, 30), "ph": randf() * 6, "s": _rnd(6, 16), "col": ["#e0c8ff", "#9fffe0", "#ff9ad5"][i % 3]})
		_st[2] = {"fl": fl}
	var S: Dictionary = _st[2]
	var tm: float = G.time
	_tf()
	# filamentos (linhas de gás finas que derivam; as nuvens suaves vêm do shader)
	var nb := 6 if lv >= 2 else 4
	for k in nb:
		var c := Cx.col("#c47dff") if k % 2 else Cx.col("#00ffb3")
		var base: float = fmod(G.H * 0.19 * k + tm * (20 + k * 4), G.H * 1.2) - 80
		var p := PackedVector2Array()
		var x := -40.0
		while x <= G.W + 40:
			p.append(Vector2(x, base + sin(x * 0.004 + tm * 0.3 + k) * 60 + sin(x * 0.011 - tm * 0.2 + k * 2) * 25))
			x += 32
		var al := (0.05 + 0.03 * sin(tm * 0.5 + k)) * a
		if lv >= 2: G.ci.draw_polyline(p, Color(c.r, c.g, c.b, al * 0.35), 16.0 - k * 1.5, false)
		G.ci.draw_polyline(p, Color(c.r, c.g, c.b, al * 1.4), 1.2, true)
	# estrelas nascendo (brilhos em cruz)
	for s in S.fl:
		s.y += s.v * dt
		if s.y > G.H + 30: s.y = -30; s.x = randf() * G.W
		var f := 0.55 + 0.45 * sin(tm * 1.7 + s.ph)
		var c := Cx.col(s.col); c.a = 0.35 * f * a
		var q := Vector2(s.x, s.y); var r: float = s.s * (0.7 + 0.3 * f)
		G.ci.draw_line(q - Vector2(r, 0), q + Vector2(r, 0), c, 1.0, true)
		G.ci.draw_line(q - Vector2(0, r * 1.4), q + Vector2(0, r * 1.4), c, 1.0, true)
		G.ci.draw_circle(q, 1.8, Color(1, 1, 1, 0.5 * f * a))
		if lv >= 2: G.ci.draw_circle(q, r * 0.5, Color(c.r, c.g, c.b, 0.06 * f * a))
	_tf0()
	# relâmpagos (mesma frequência do original; agora com ramos e tremulação)
	if a < 0.5: return
	G.nebFlash = maxf(0.0, G.nebFlash - dt)
	if not G.nebFlash and randf() < 0.004:
		G.nebFlash = 0.25
		var x: float = randf() * G.W
		var y := 0.0
		G.nebBolt = [[x, y]]
		_bolt = []
		var main := PackedVector2Array([Vector2(x, y)])
		while y < G.H * 0.7:
			x += (randf() - 0.5) * 90
			y += 40 + randf() * 50
			G.nebBolt.append([x, y])
			main.append(Vector2(x, y))
			if randf() < 0.35 and lv >= 2:
				var br := PackedVector2Array([Vector2(x, y)])
				var bx := x; var by := y; var dir := signf(randf() - 0.5)
				for j in 2 + randi() % 3:
					bx += dir * (20 + randf() * 40); by += 25 + randf() * 35
					br.append(Vector2(bx, by))
				_bolt.append(br)
		_bolt.push_front(main)
	if G.nebFlash > 0 and _bolt.size():
		var fk := G.nebFlash * 3.0 * (0.55 + 0.45 * randf())
		var bolts := _bolt
		Neon.neon("#e0c8ff", 2, func():
			var p: PackedVector2Array = bolts[0]
			for i in p.size():
				if i: Cx.line_to(p[i].x, p[i].y)
				else: Cx.move_to(p[i].x, p[i].y), fk)
		for bi in range(1, bolts.size()):
			var p: PackedVector2Array = bolts[bi]
			Neon.neon("#c47dff", 1.2, func():
				for i in p.size():
					if i: Cx.line_to(p[i].x, p[i].y)
					else: Cx.move_to(p[i].x, p[i].y), fk * 0.7)

# ---------------------------------------------------------------- Cânion
const TOPO_H := 1800.0
static func _topo_build() -> Dictionary:
	var W: float = G.W + 40.0
	var cs := 26.0 if lv >= 2 else 34.0
	var nx := int(ceil(W / cs)) + 1
	var ny := int(TOPO_H / cs)
	var csy := TOPO_H / ny
	var f := PackedFloat32Array(); f.resize(nx * (ny + 1))
	var K := TAU / TOPO_H
	for j in ny + 1:
		var y := j * csy
		for i in nx:
			var x := i * cs - 20.0
			f[j * nx + i] = sin(x * 0.0055 + 1.3 * sin(y * K * 2.0)) * 0.5 + sin(y * K * 3.0 + x * 0.004) * 0.35 \
				+ sin(x * 0.013 + y * K * 5.0 + 1.7) * 0.2 + sin(y * K * 7.0 - x * 0.009) * 0.12
	var step := 0.14
	var segs := PackedVector2Array(); var idx := PackedVector2Array()
	for j in ny:
		for i in nx - 1:
			var v0 := f[j * nx + i]; var v1 := f[j * nx + i + 1]
			var v2 := f[(j + 1) * nx + i + 1]; var v3 := f[(j + 1) * nx + i]
			var lo := minf(minf(v0, v1), minf(v2, v3)); var hi := maxf(maxf(v0, v1), maxf(v2, v3))
			var l0 := int(ceil(lo / step)); var l1 := int(floor(hi / step))
			if l1 < l0: continue
			var x0 := i * cs - 20.0; var y0 := j * csy
			var P := [Vector2(x0, y0), Vector2(x0 + cs, y0), Vector2(x0 + cs, y0 + csy), Vector2(x0, y0 + csy)]
			var V := [v0, v1, v2, v3]
			for lvn in range(l0, l1 + 1):
				var iso := lvn * step
				var hits := []
				for e in 4:
					var va: float = V[e]; var vb: float = V[(e + 1) % 4]
					if (va < iso) != (vb < iso):
						var u := (iso - va) / (vb - va)
						hits.append((P[e] as Vector2).lerp(P[(e + 1) % 4], u))
				var dst := idx if lvn % 4 == 0 else segs
				if hits.size() >= 2: dst.append(hits[0]); dst.append(hits[1])
				if hits.size() == 4: dst.append(hits[2]); dst.append(hits[3])
	return {"segs": segs, "idx": idx, "y": 0.0}

static func _canyon(dt: float, a: float) -> void:
	if not _st.has(3):
		_st[3] = _topo_build()
	var S: Dictionary = _st[3]
	S.y = fmod(S.y + 130.0 * dt, TOPO_H)
	var g := Cx.col("#6cff5a")
	for k in 2:
		var oy: float = S.y - TOPO_H * k
		G.ci.draw_set_transform_matrix(Cx.xf * Transform2D(0.0, Vector2(0, oy)))
		_ml(S.segs, Color(g.r * 0.6, g.g * 0.85, g.b * 0.6, 0.2 * a))
		_ml(S.idx, Color(g.r, g.g, g.b, 0.42 * a), 1.3 if lv >= 2 else -1.0)
	_tf()
	if G.cany and a > 0.02:
		var R: Array = G.cany.rows
		# rio: preenchimento escuro (esconde as curvas de nível) e linhas de margem rasa
		# água: faixa em tiras (margem azul elétrica clara -> meio fundo escuro), opaca: esconde o relevo
		var tp := PackedVector2Array(); var tc := PackedColorArray()
		var ce := Color(0.02, 0.2, 0.36, 0.95 * a); var cm := Color(0.0, 0.025, 0.07, 0.95 * a)
		for i in R.size() - 1:
			var r0: Dictionary = R[i]; var r1: Dictionary = R[i + 1]
			var m0: float = (r0.l + r0.r) * 0.5; var m1: float = (r1.l + r1.r) * 0.5
			for side in [[r0.l, r1.l], [r0.r, r1.r]]:
				var a0 := Vector2(side[0], r0.y); var a1 := Vector2(side[1], r1.y)
				var b0 := Vector2(m0, r0.y); var b1 := Vector2(m1, r1.y)
				tp.append_array([a0, b0, a1, a1, b0, b1])
				tc.append_array([ce, cm, ce, ce, cm, cm])
		var ix := PackedInt32Array(); ix.resize(tp.size())
		for i in tp.size(): ix[i] = i
		RenderingServer.canvas_item_add_triangle_array(G.ci.get_canvas_item(), ix, tp, tc)
		var b := Cx.col("#4dd0ff")
		for dd in ([10.0, 26.0] if lv >= 2 else [12.0]):
			var pl := PackedVector2Array(); var pr := PackedVector2Array()
			for r in R:
				pl.append(Vector2(r.l + dd, r.y)); pr.append(Vector2(r.r - dd, r.y))
			var al: float = (0.3 if dd < 15 else 0.14) * a
			G.ci.draw_polyline(pl, Color(b.r, b.g, b.b, al), 1.0, true)
			G.ci.draw_polyline(pr, Color(b.r, b.g, b.b, al), 1.0, true)
		# margens em degraus (relevo/profundidade para fora do rio)
		for dd in [16.0, 38.0, 66.0]:
			var pl := PackedVector2Array(); var pr := PackedVector2Array()
			for r in R:
				var o: float = sin(r.n * 0.7 + dd) * dd * 0.18
				pl.append(Vector2(r.l - dd - o, r.y)); pr.append(Vector2(r.r + dd + o, r.y))
			var al: float = 0.26 * a * (1.0 - dd / 90.0)
			G.ci.draw_polyline(pl, Color(g.r, g.g, g.b, al), 1.0, true)
			G.ci.draw_polyline(pr, Color(g.r, g.g, g.b, al), 1.0, true)
		# hachuras das encostas (as do original, mais suaves)
		var hs := PackedVector2Array()
		for r in R:
			var o: float = (int(r.n) % 3) * 18
			hs.append(Vector2(r.l - 30 - o, r.y)); hs.append(Vector2(r.l - 12, r.y))
			hs.append(Vector2(r.r + 12, r.y)); hs.append(Vector2(r.r + 30 + o, r.y))
		_ml(hs, Color(g.r, g.g, g.b, 0.16 * a), 1.5)
		# ondulação da água: linhas onduladas de margem a margem descendo com a correnteza
		var tmw: float = G.time
		var sp := 46.0
		var y0 := fmod(tmw * 130.0, sp)
		var wv := PackedVector2Array()
		var yy := -sp + y0
		while yy < G.H + sp:
			var lr = Foes.canyonAt(yy)
			var l0: float = lr[0] + 14.0; var r0: float = lr[1] - 14.0
			var n := 9
			var prev := Vector2.ZERO
			for j in n + 1:
				var u := float(j) / n
				var x := lerpf(l0, r0, u)
				var q := Vector2(x, yy + sin(u * 9.0 + tmw * 2.0 + yy * 0.05) * 4.0 + sin(u * PI) * 10.0)
				if j > 0: wv.append(prev); wv.append(q)
				prev = q
			yy += sp
		_ml(wv, Color(b.r, b.g, b.b, 0.09 * a), 1.0)
		# reflexos da correnteza: traços que descem mais rápido que a margem, cintilando
		var gl := PackedVector2Array()
		var tm: float = G.time
		var nn := 18 if lv >= 2 else 10
		for i in nn:
			var u := 0.15 + _h(i * 3.1) * 0.7
			var y := fmod(tm * (190 + _h(i) * 60) + _h(i * 7.7) * G.H, G.H + 80) - 40
			var lr = Foes.canyonAt(y)
			var x: float = lr[0] + (lr[1] - lr[0]) * u
			var ln := 26 + _h(i * 1.3) * 40
			var f := 0.5 + 0.5 * sin(tm * 3.0 + i * 1.9)
			if f < 0.25: continue
			gl.append(Vector2(x, y)); gl.append(Vector2(x, y + ln * f))
		_ml(gl, Color(b.r, b.g, b.b, 0.5 * a), 1.5)
	_tf0()
	# paredes do cânion (gameplay: mesmas do original)
	if G.cany:
		var R2: Array = G.cany.rows
		Neon.neon("#6cff5a", 3, func():
			for i in R2.size():
				if i: Cx.line_to(R2[i].l, R2[i].y)
				else: Cx.move_to(R2[i].l, R2[i].y)
			for i in R2.size():
				if i: Cx.line_to(R2[i].r, R2[i].y)
				else: Cx.move_to(R2[i].r, R2[i].y), 0.85 * maxf(a, 1.0 if _z == 3 else a))

# ---------------------------------------------------------------- cenário antigo (nível 0)
static func _legacy(dt: float, t: int) -> void:
	if t == 1:
		for r in G.bgRocks:
			r.y += r.v * dt
			r.rot += r.vr * dt
			if r.y > G.H + 100: r.merge(Foes.mkBgRock(-100), true)
			Cx.begin_path()
			Neon.path_shape(r.sh, r.x * G.W, r.y, r.r, r.rot)
			Cx.stroke(Color(1.0, 154 / 255.0, 60 / 255.0, 0.12 + r.r / 700.0), 1.5 + r.r / 40.0)
			Cx.begin_path()
	if t == 2:
		for k in 6:
			var c := Color(196 / 255.0, 125 / 255.0, 1.0) if k % 2 else Color(0.0, 1.0, 179 / 255.0)
			c.a = 0.07 + 0.04 * sin(G.time * 0.5 + k)
			Cx.begin_path()
			var base: float = fmod(G.H * 0.19 * k + G.time * 28, G.H * 1.2) - 80
			var x := -40.0
			while x <= G.W + 40:
				var y: float = base + sin(x * 0.004 + G.time * 0.3 + k) * 60 + sin(x * 0.011 - G.time * 0.2 + k * 2) * 25
				if x == -40.0: Cx.move_to(x, y)
				else: Cx.line_to(x, y)
				x += 40
			Cx.stroke(c, 22 - k * 2.5)
			Cx.begin_path()
		G.nebFlash = maxf(0.0, G.nebFlash - dt)
		if not G.nebFlash and randf() < 0.004:
			G.nebFlash = 0.25
			var x: float = randf() * G.W
			var y := 0.0
			G.nebBolt = [[x, y]]
			while y < G.H * 0.7:
				x += (randf() - 0.5) * 90
				y += 40 + randf() * 50
				G.nebBolt.append([x, y])
		if G.nebFlash > 0 and G.nebBolt:
			var bolt: Array = G.nebBolt
			Neon.neon("#e0c8ff", 2, func():
				for i in bolt.size():
					if i: Cx.line_to(bolt[i][0], bolt[i][1])
					else: Cx.move_to(bolt[i][0], bolt[i][1]), G.nebFlash * 3)
	if t == 3 and G.cany:
		var R: Array = G.cany.rows
		Neon.neon("#6cff5a", 3, func():
			for i in R.size():
				if i: Cx.line_to(R[i].l, R[i].y)
				else: Cx.move_to(R[i].l, R[i].y)
			for i in R.size():
				if i: Cx.line_to(R[i].r, R[i].y)
				else: Cx.move_to(R[i].r, R[i].y), 0.85)
		Cx.begin_path()
		for r in R:
			var o: float = (int(r.n) % 3) * 18
			Cx.move_to(r.l - 30 - o, r.y); Cx.line_to(r.l - 12, r.y)
			Cx.move_to(r.r + 12, r.y); Cx.line_to(r.r + 30 + o, r.y)
		Cx.stroke(Color(108 / 255.0, 1.0, 90 / 255.0, 0.25), 2)
		Cx.begin_path()
		for r in R:
			if int(r.n) % 2: continue
			var w: float = r.r - r.l
			Cx.move_to(r.l + w * 0.3, r.y); Cx.line_to(r.l + w * 0.42, r.y)
			Cx.move_to(r.l + w * 0.6, r.y + 20); Cx.line_to(r.l + w * 0.7, r.y + 20)
		Cx.stroke(Color(77 / 255.0, 208 / 255.0, 1.0, 0.12), 1.5)
		Cx.begin_path()

# ======================================================================
# travessia lateral: paisagem de perfil em camadas
# ======================================================================
static var _latF := 0.0
static var _latT := -1.0

static func draw_lat_far() -> void:
	var L = G.LT
	var Z = Lat.LZON[L.zt]
	lv = Q.level()
	if _latT < 0.0 or G.time - _latT > 0.5: _latF = 0.0
	var dt := clampf(G.time - _latT, 0.0, 0.1) if _latT >= 0.0 else 0.0
	_latT = G.time
	_latF = minf(1.0, _latF + dt / 1.5)
	var a := _latF
	var o: float = float(L.get("dist", 0.0))
	_tf()
	match str(Z.estilo):
		"bloco": _lat_station(o, a, Z)
		"rocha": _lat_cave(o, a, Z)
		"onda": _lat_sea(o, a, Z)
		_: _lat_mount(o, a, Z)
	_tf0()

## perfil suave: y(x) = base − amp·ruído, rolando com paralaxe p
static func _ridge(o: float, p: float, st: float, base: float, amp: float, seed: float, step := 20.0) -> PackedVector2Array:
	var out := PackedVector2Array()
	var x := -step
	var W: float = G.W
	while x <= W + step:
		var u := (x + o * p) / st
		var n := 0.62 * _vn(u + seed) + 0.28 * _vn(u * 2.3 + seed * 1.7) + 0.10 * _vn(u * 5.1 + seed * 3.1)
		out.append(Vector2(x, base - amp * n))
		x += step
	return out

## camada de montanhas: preenchimento escuro (esconde as de trás) + crista + curvas de nível embaixo
static func _range(r: PackedVector2Array, bottom: float, k: Color, a: float, fillA: float, bands: int, up := false) -> void:
	var poly := r.duplicate()
	poly.append(Vector2(r[r.size() - 1].x, bottom)); poly.append(Vector2(r[0].x, bottom))
	G.ci.draw_colored_polygon(poly, Color(k.r * 0.04, k.g * 0.04, k.b * 0.05, fillA * a))
	_gl(r, Color(k.r, k.g, k.b, k.a * a), 1.4)
	for b in bands:
		var f := float(b + 1) / (bands + 1)
		var q := PackedVector2Array(); q.resize(r.size())
		for i in r.size():
			q[i] = Vector2(r[i].x, r[i].y + (bottom - r[i].y) * f * f * (0.9 if up else 1.0))
		G.ci.draw_polyline(q, Color(k.r, k.g, k.b, k.a * a * (0.55 - f * 0.4)), 1.0, true)

static func _lat_mount(o: float, a: float, Z) -> void:
	var H: float = G.H; var W: float = G.W
	var c1 := Cx.col(Z.col); var c2 := Cx.col(Z.col2); var sun := Cx.col("#ff3df2")
	# sol "synthwave": círculo com faixas horizontais, quase parado (muito longe)
	var sc := Vector2(W * 0.68 - fmod(o * 0.01, W * 0.3), H * 0.47)
	var sr := minf(150.0, W * 0.3)
	if lv >= 2: G.ci.draw_circle(sc, sr * 1.25, Color(sun.r, sun.g, sun.b, 0.035 * a))
	G.ci.draw_arc(sc, sr, PI, TAU, 48, Color(sun.r, sun.g, sun.b, 0.35 * a), 1.5, true)
	var segs := PackedVector2Array()
	for i in 12:
		var yy := sc.y - sr + sr * 2.0 * (i + 0.5) / 12.0
		if yy > sc.y and i % 2 == 0: continue    # faixas cortadas na metade de baixo
		var dy := yy - sc.y
		var hw := sqrt(maxf(0.0, sr * sr - dy * dy))
		segs.append(Vector2(sc.x - hw, yy)); segs.append(Vector2(sc.x + hw, yy))
	_ml(segs, Color(1.0, 0.45, 0.6, 0.22 * a), 1.5)
	# três cadeias de montanhas (mais apagadas e puxadas para o ciano: o chão de verdade é o neon verde forte)
	var cm := c1.lerp(c2, 0.5)
	_range(_ridge(o, 0.06, 260, H * 0.66, 240, 3.0), H + 10, Color(c2.r, c2.g, c2.b, 0.12), a, 0.97, 2 if lv >= 2 else 1)
	_range(_ridge(o, 0.14, 180, H * 0.72, 220, 11.0), H + 10, Color(cm.r, cm.g, cm.b, 0.14), a, 0.97, 2 if lv >= 2 else 1)
	if lv >= 2:
		_range(_ridge(o, 0.26, 140, H * 0.82, 200, 23.0, 16.0), H + 10, Color(c1.r, c1.g, c1.b, 0.16), a, 0.97, 2)

static func _lat_cave(o: float, a: float, Z) -> void:
	var H: float = G.H
	var c1 := Cx.col(Z.col); var c2 := Cx.col(Z.col2)
	# paredes distantes da caverna, de cima e de baixo, em duas profundidades
	var far := _ridge(o, 0.08, 170, H * 0.86, 230, 5.0)
	_range(far, H + 10, Color(c1.r, c1.g, c1.b, 0.13), a, 0.95, 2)
	var top := _ridge(o, 0.08, 150, 0.0, -200, 9.0)
	_range(top, -10, Color(c1.r, c1.g, c1.b, 0.13), a, 0.95, 2, true)
	if lv >= 2:
		_range(_ridge(o, 0.18, 120, H * 0.94, 220, 17.0, 16.0), H + 10, Color(c1.r, c1.g, c1.b, 0.18), a, 0.95, 2)
		_range(_ridge(o, 0.18, 110, -20.0, -220, 29.0, 16.0), -10, Color(c1.r, c1.g, c1.b, 0.18), a, 0.95, 2, true)
	# cristais brilhando nas paredes do fundo
	var st := 150.0
	var p := 0.08
	var i0 := int(floor(o * p / st))
	for i in int(ceil(G.W / st)) + 2:
		var n := i0 + i
		if _h(n * 1.7) < 0.45: continue
		var x := n * st - o * p + _h(n) * 60
		var up := _h(n * 3.3) < 0.5
		var y := (H * 0.86 - 230 * 0.4 + 30) if not up else 100.0 + _h(n * 5.1) * 40
		var s := 5.0 + _h(n * 2.2) * 6
		var f := 0.5 + 0.5 * sin(G.time * 2.0 + n)
		var k := Color(c2.r, c2.g, c2.b, (0.18 + 0.2 * f) * a)
		var d := PackedVector2Array([Vector2(x, y - s * 1.6), Vector2(x + s, y), Vector2(x, y + s * 1.6), Vector2(x - s, y), Vector2(x, y - s * 1.6)])
		G.ci.draw_polyline(d, k, 1.0, true)

static func _lat_sea(o: float, a: float, Z) -> void:
	var H: float = G.H; var W: float = G.W
	var c1 := Cx.col(Z.col); var c2 := Cx.col(Z.col2)
	var hy := H * 0.66
	var tm: float = G.time
	# aurora: cortinas de linhas verticais no céu
	if lv >= 2:
		var pts := PackedVector2Array(); var cols := PackedColorArray()
		var x := 0.0
		while x < W:
			var u := (x + o * 0.03) * 0.006
			var top := H * 0.12 + sin(u * 1.7 + tm * 0.25) * 50 + sin(u * 4.1 - tm * 0.4) * 20
			var ln := 120 + 90 * (0.5 + 0.5 * sin(u * 2.3 + tm * 0.3))
			var k := 0.5 + 0.5 * sin(u * 3.0 + tm * 0.6)
			var cc := c1.lerp(c2, 0.5 + 0.5 * sin(u * 0.9))
			pts.append(Vector2(x, top)); pts.append(Vector2(x, top + ln))
			cols.append(Color(cc.r, cc.g, cc.b, 0.10 * k * a))
			x += 9.0
		G.ci.draw_multiline_colors(pts, cols, 1.5)
	# horizonte e ilhas distantes
	_range(_ridge(o, 0.05, 90, hy, 50, 2.0, 16.0), hy + 2, Color(c2.r, c2.g, c2.b, 0.25), a, 0.9, 0)
	_gl(PackedVector2Array([Vector2(-10, hy), Vector2(W + 10, hy)]), Color(c1.r, c1.g, c1.b, 0.35 * a), 1.2)
	G.ci.draw_rect(Rect2(-10, hy, W + 20, H - hy + 10), Color(0, 0.02, 0.018, 0.9 * a))
	# ondas em perspectiva: mais juntas perto do horizonte, mais rápidas perto da câmera
	var nw := 9 if lv >= 2 else 5
	for j in nw:
		var f := float(j + 1) / nw
		var y := hy + (H - hy) * f * f
		var sp := 0.04 + f * 0.5
		var q := PackedVector2Array()
		var x := -20.0
		while x <= W + 20:
			q.append(Vector2(x, y + sin((x + o * sp) * (0.03 / (0.3 + f)) + tm * 1.5 + j) * (2.0 + f * 7.0)))
			x += 24.0
		var cc := c1 if j % 2 else c2
		G.ci.draw_polyline(q, Color(cc.r, cc.g, cc.b, (0.05 + 0.13 * (1.0 - f)) * a), 1.0, true)

static func _lat_station(o: float, a: float, Z) -> void:
	var H: float = G.H; var W: float = G.W
	var c1 := Cx.col(Z.col); var c2 := Cx.col(Z.col2)
	# planeta enorme lá embaixo (curvatura) com paralelos
	var pc := Vector2(W * 0.5, H * 2.25)
	var pr := H * 1.55
	G.ci.draw_circle(pc, pr, Color(0.0, 0.02, 0.04, 0.96 * a), true, -1.0, false)
	G.ci.draw_arc(pc, pr, PI * 1.15, PI * 1.85, 96, Color(c1.r, c1.g, c1.b, 0.4 * a), 1.6, true)
	if lv >= 2: G.ci.draw_arc(pc, pr + 8, PI * 1.15, PI * 1.85, 96, Color(c1.r, c1.g, c1.b, 0.07 * a), 10.0, false)
	for i in 4:
		var rr := pr - 40 - i * i * 30
		var sh := fmod(o * 0.0004, 0.2)
		G.ci.draw_arc(pc, rr, PI * (1.18 + sh * 0.1), PI * (1.82 - sh * 0.1), 64, Color(c1.r, c1.g, c1.b, 0.10 * a), 1.0, true)
	# torres da estação ao longe (duas profundidades), com janelas e antenas piscando
	for layer in (2 if lv >= 2 else 1):
		var p := 0.10 if layer == 0 else 0.22
		var st := 70.0 if layer == 0 else 95.0
		var base := H * (0.80 if layer == 0 else 0.9)
		var k := c2 if layer == 0 else c1
		var al := 0.16 if layer == 0 else 0.22
		var i0 := int(floor(o * p / st))
		var sky := PackedVector2Array()
		var win := PackedVector2Array()
		var ants := []
		for i in int(ceil(W / st)) + 2:
			var n := i0 + i
			var x := n * st - o * p
			var hh := 60 + _h(n * 1.31 + layer * 7) * (220 if layer == 0 else 170)
			var y := base - hh
			sky.append(Vector2(x, y)); sky.append(Vector2(x + st * 0.82, y))
			sky.append(Vector2(x + st * 0.82, base)); sky.append(Vector2(x + st, base))
			# janelas: traços curtos em fileiras
			var rows := int(hh / 26)
			for rw in rows:
				if _h(n * 9.1 + rw) < 0.45: continue
				var wy := y + 14 + rw * 26
				win.append(Vector2(x + 10, wy)); win.append(Vector2(x + st * 0.82 - 10, wy))
			if _h(n * 4.7) < 0.35: ants.append(Vector2(x + st * 0.4, y))
		var poly := sky.duplicate()
		poly.append(Vector2(sky[sky.size() - 1].x, H + 10)); poly.append(Vector2(sky[0].x, H + 10))
		G.ci.draw_colored_polygon(poly, Color(0.0, 0.01, 0.02, 0.92 * a))
		_gl(sky, Color(k.r, k.g, k.b, al * a), 1.2)
		_ml(win, Color(k.r, k.g, k.b, al * 0.5 * a), 1.0)
		for q in ants:
			G.ci.draw_line(q, q - Vector2(0, 40), Color(k.r, k.g, k.b, al * a), 1.0, true)
			if fmod(G.time + q.x * 0.01, 1.4) < 0.25:
				G.ci.draw_circle(q - Vector2(0, 42), 2.0, Color(1.0, 0.3, 0.4, 0.8 * a))

static func _legacy_lat(L, Z) -> void:
	var o: float = float(L.get("dist", 0.0)) * 0.3
	var st := 70.0
	var i0 := int(floor(o / st))
	var W: float = G.W
	var H: float = G.H
	Neon.neon(Z.col2, 1.5, func():
		for i in int(ceil(W / st)) + 2:
			var n := i0 + i
			var x := (n * st) - o
			var hsh := fmod(absf(sin(n * 12.9898) * 43758.5453), 1.0)
			var y: float
			if Z.estilo == "bloco": y = H * 0.5 + hsh * H * 0.3
			else: y = H * 0.62 + sin(n * 0.45) * 60 + hsh * 40
			if i == 0: Cx.move_to(x, y)
			else: Cx.line_to(x, y)
			if Z.estilo == "bloco": Cx.line_to(x + st, y)
	, 0.16)

# ======================================================================
# teste de custo: godot --headless -- --play --bgbench  (mede CPU de estrelas/cenário por nível e zona e sai)
# ======================================================================
static var _bench_chk := false
static func _bench_maybe() -> void:
	if _bench_chk: return
	_bench_chk = true
	if not OS.get_cmdline_user_args().has("--bgbench"): return
	var N := 240
	for q in [0, 1, 2]:
		Q._forcado = q
		for z in [0, 1, 2, 3, 4, 5, 6, 7]:
			var lat: bool = z >= 4
			if lat:
				G.LT = {"on": true, "zt": z - 4, "dist": 0.0, "v": 160.0}
			else:
				G.LT = {"on": false}; G.zone = z; Foes.initZone(z)
			_st.clear(); _z = -1
			var t0 := Time.get_ticks_usec()
			for i in N:
				G.time += 1.0 / 60
				draw_stars(1.6 / 60, lat)
			var t1 := Time.get_ticks_usec()
			for i in N:
				G.time += 1.0 / 60
				if lat: G.LT.dist += 3.0; draw_lat_far()
				else: draw_zone(1.0 / 60)
			var t2 := Time.get_ticks_usec()
			G.ci.draw_set_transform_matrix(Transform2D.IDENTITY)
			print("BGBENCH q=%d %s estrelas %.3f ms  cenario %.3f ms" % [q, ("lat%d" % (z - 3)) if lat else ("zona%d" % (z + 1)), (t1 - t0) / 1000.0 / N, (t2 - t1) / 1000.0 / N])
	G.LT = {"on": false}
	G.ci.get_tree().quit()
