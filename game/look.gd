class_name Look
## Acabamento visual das entidades (nave do jogador, tiros, bônus, inimigos) — estilo vetorial neon,
## só contornos. Vale em todos os níveis (20/12/2026: o leve também tem a nave nova, os tiros e a camada de
## detalhe colorida — é só traço); o que é caro fica atrás de Q.level() dentro de cada função.
## Chamado do Core._draw_world (jogador, tiros, bônus) e do Foes.drawEnemy (inimigos).
## Custo: poucos Neon.neon por quadro, sempre em lote (todos os tiros numa chamada só).

const HOT := "#ff6a3d"          # tiros inimigos: laranja-vermelho quente
const FLAME_CORE := "#fff3b0"

# chama do motor (unidades do raio da nave, a partir do bocal; +y = para trás)
static var FLAME_C: Array = [[[-0.1, 0.0], [0.0, 0.9], [0.1, 0.0]]]
static var FLAME_K: Array = [[[-0.045, 0.02], [0.0, 0.5], [0.045, 0.02]]]
static var FLAME_S: Array = [[[-0.21, 0.0], [-0.15, 0.32], [-0.09, 0.04]], [[0.21, 0.0], [0.15, 0.32], [0.09, 0.04]]]
static var _trail := {}         # idx do jogador -> Array de Vector2 (rastro do motor, já com rolagem)
static var _lastT := {}       # idx -> G.time do último desenho

static var _off := OS.has_environment("LOOK_OFF")   # só para medir o custo (desliga o acabamento)
static func on() -> bool: return not _off

# ======================= jogador =======================
## Desenha chama + nave (+ rastro, luzes de navegação). Substitui o bloco "if not (P.inv ...)" do Core.
static func player(P: Dictionary, LTon: bool) -> void:
	var blink: bool = P.inv > 0 and int(floor(G.time * 14)) % 2 == 1
	var col = P.col
	# rastro (pontos do motor no mundo, que a rolagem leva para trás)
	var dt := clampf(G.time - float(_lastT.get(P.idx, G.time)), 0.0, 0.1)
	_lastT[P.idx] = G.time
	var tr: Array = _trail.get(P.idx, [])     # [ [pos, idade], ... ]
	var c := cos(P.rot); var s := sin(P.rot)
	var R: float = P.r
	var eng := Vector2(P.x - s * 0.95 * R, P.y + c * 0.95 * R)   # ponto (0, 0.95) local
	var scroll := Vector2(-380.0, 0.0) if LTon else Vector2(0.0, 380.0)
	for q in tr:
		q[0] += scroll * dt; q[1] += dt
	while tr.size() and tr[tr.size() - 1][1] > 0.11: tr.pop_back()
	if dt > 0.0 or tr.is_empty(): tr.push_front([eng, 0.0])
	else: tr[0][0] = eng
	_trail[P.idx] = tr
	if tr.size() > 2:
		Neon.neon(col, 1.4, func():
			Cx.move_to(tr[0][0].x, tr[0][0].y)
			for i in range(1, tr.size()): Cx.line_to(tr[i][0].x, tr[i][0].y), 0.28 if not blink else 0.1)
	# chama: 3 línguas (externa laranja, núcleo claro), cresce na esquiva e ao acelerar para a frente
	var fwd: float = clampf((P.vx if LTon else -P.vy) / 520.0, -1.0, 1.0)
	var boost := 1.0 + maxf(0.0, fwd) * 0.5 - maxf(0.0, -fwd) * 0.3 + (1.2 if P.dash > 0 else 0.0)
	var t := G.time
	var f0 := (0.62 + 0.16 * sin(t * 47.0) + randf() * 0.16) * boost
	var f1 := (0.8 + 0.2 * sin(t * 39.0 + 1.3) + randf() * 0.15)
	var pt := func(x: float, y: float) -> Vector2: return Vector2(P.x + (x * c - y * s) * R, P.y + (x * s + y * c) * R)
	var fa := 0.35 if blink else 1.0
	# formas fixas (cache do neon_sh) esticadas no eixo da nave: barato mesmo com cintilação
	Cx.save(); Cx.translate(P.x, P.y); Cx.rotate(P.rot); Cx.translate(0.0, 0.86 * R)
	Cx.scale(1.0, f0)
	Neon.neon_sh(Neon.C.flame, 2.2, FLAME_C, 0.0, 0.0, R, 0.0, fa)
	Neon.neon_sh(FLAME_CORE, 1.3, FLAME_K, 0.0, 0.0, R, 0.0, fa)
	Cx.scale(1.0, f1)
	Neon.neon_sh(Neon.C.flame, 2.0, FLAME_S, 0.0, 0.0, R, 0.0, fa * 0.9)
	Cx.restore()
	# nave com inclinação (escala no eixo lateral da nave) — invencível: pisca suave em vez de sumir
	var side: float = (P.vy if LTon else P.vx)
	var sx := 1.0 - minf(1.0, absf(side) / 640.0) * 0.12
	var a := 1.0
	if P.inv > 0: a = 0.3 + 0.7 * (0.5 + 0.5 * cos(G.time * 26.0))
	Cx.save()
	Cx.translate(P.x, P.y); Cx.rotate(P.rot); Cx.scale(sx, 1.0)
	Art.fill(Lat.plShape(), 0.0, 0.0, R, 0.0, Color(0.0, 0.03, 0.06, 0.82 * a))
	Neon.neon_sh(col, 3, Lat.plShape(), 0.0, 0.0, R, 0.0, a)
	if not LTon:
		var pu := 0.65 + 0.35 * sin(G.time * 6.0)
		Neon.neon_sh(Art.accent(col), 1.6, Art.DET.player, 0.0, 0.0, R, 0.0, a * 0.95)
		Neon.neon_sh("#ffffff", 1.2, REACTOR, 0.0, 0.0, R, 0.0, a * pu * 0.8)
	Cx.restore()
	if P.inv > 0:   # contorno branco fino respirando = "estou protegido"
		Cx.save(); Cx.translate(P.x, P.y); Cx.rotate(P.rot); Cx.scale(sx * 1.12, 1.12)
		Neon.neon_sh("#ffffff", 1.2, Lat.plShape(), 0.0, 0.0, R, 0.0, 0.25 + 0.2 * sin(G.time * 13.0))
		Cx.restore()
	# luzes de navegação nas pontas das asas (piscam alternadas)
	var on1 := fmod(G.time, 1.1) < 0.12
	var on2 := fmod(G.time + 0.55, 1.1) < 0.12
	if not LTon and (on1 or on2):
		var l: Vector2 = pt.call(-0.95 * sx, 0.62); var r: Vector2 = pt.call(0.95 * sx, 0.62)
		if on1: Neon.neon_sh("#ff3b4e", 2, DOT, l.x, l.y, 2.0, 0.0, a)
		if on2: Neon.neon_sh("#6cff5a", 2, DOT, r.x, r.y, 2.0, 0.0, a)

## escudo: hexágonos girando em sentidos alternados + leve pulso
static func shield(P: Dictionary, n: int, col) -> void:
	for i in n:
		var rr: float = P.r * 1.5 + i * 9
		var sp := (0.9 + i * 0.5) * (1.0 if i % 2 == 0 else -1.0)
		var pul := 1.0 + 0.03 * sin(G.time * 5.0 + i)
		Neon.neon_sh(col, 2, Neon.SH.hexa, P.x, P.y, rr * pul, G.time * sp, 0.85 - i * 0.2)
		Neon.neon(col, 1, func(): Cx.move_to(P.x + rr * 0.9, P.y); Cx.arc(P.x, P.y, rr * 0.9, 0, TAU), 0.18)

# ======================= tiros =======================
# formas unitárias (cacheadas pelo Neon.neon_sh: cada tiro vira só uma repetição de malha pronta)
static func _tear() -> Array:
	var out := []
	for i in 9:   # meia-volta na frente (+y é a frente), ponta atrás
		var a := PI * i / 8.0
		out.append([cos(a), sin(a)])
	out.append([0.0, -2.4])
	return [out, Neon.circ(6, 0.3)]
static var TEAR: Array = _tear()
static var STREAK: Array = [[[0.0, 0.0], [0.0, 1.0]]]
static var TAIL: Array = [[[0.0, 1.0], [0.0, 2.1]]]

## tiros do jogador (canhão e drones): risco claro com cauda colorida mais longa e fina
static func player_bullets(pb: Array, col_core, col_tail) -> void:
	for b in pb:
		var L := Vector2(b.vx, b.vy).length()
		if L <= 0.0: continue
		var rot := atan2(b.vy, b.vx) + PI / 2   # forma aponta para +y = para trás do tiro
		var l0: float = 14.0 if b.t == "d" else 22.0
		Neon.neon_sh(col_tail, 1.6, TAIL, b.x, b.y, l0, rot, 0.55)
		Neon.neon_sh(col_core, 3, STREAK, b.x, b.y, l0, rot)

## tiros inimigos comuns: gota quente com miolo claro — a ponta mostra a direção, sem crescer na tela
static func enemy_bullets(eb: Array) -> void:
	for b in eb:
		if b.get("homing"): continue
		var rot := atan2(b.vy, b.vx) - PI / 2 if (b.vx != 0.0 or b.vy != 0.0) else 0.0
		Neon.neon_sh(HOT, 2.5, TEAR, b.x, b.y, 6.5, rot)

## cauda de fogo dos mísseis
static func missile_flames(bul: Array) -> void:
	var any := false
	for b in bul:
		if b.t == "m": any = true; break
	if not any: return
	Neon.neon(Neon.C.flame, 1.6, func():
		for b in bul:
			if b.t != "m": continue
			var v := Vector2(b.vx, b.vy); var L := v.length()
			if L <= 0.0: continue
			var d := v / L; var n := Vector2(-d.y, d.x)
			var base := Vector2(b.x, b.y) - d * 9.0
			var tip := base - d * (8.0 + randf() * 8.0)
			Cx.move_to(base.x + n.x * 3, base.y + n.y * 3); Cx.line_to(tip.x, tip.y); Cx.line_to(base.x - n.x * 3, base.y - n.y * 3), 0.85)

# ======================= bônus =======================
## cápsula girando (pílula que vira no eixo vertical), letra no meio, anel que se expande e some
static func _capsule() -> Array:
	var out := []
	for i in 9: out.append([cos(PI + PI * i / 8.0) * 0.75, -1.0 + 0.75 + sin(PI + PI * i / 8.0) * 0.75])
	for i in 9: out.append([cos(PI * i / 8.0) * 0.75, 1.0 - 0.75 + sin(PI * i / 8.0) * 0.75])
	return [out, [[-0.6, -0.8], [0.6, -0.8]], [[-0.6, 0.8], [0.6, 0.8]]]
static var CAPS: Array = _capsule()
static func powerup(p: Dictionary, c) -> void:
	var t: float = p.t
	var turn := absf(cos(t * 2.2))
	var x: float = p.x; var y: float = p.y
	Cx.save(); Cx.translate(x, y); Cx.scale(0.4 + 0.6 * turn, 1.0)
	Neon.neon_sh(c, 2.5, CAPS, 0.0, 0.0, 20.0, 0.0)
	Cx.restore()
	var u := fmod(t * 0.8, 1.0)
	Neon.neon_sh(c, 1.5, Neon.SH.ring, x, y, 24.0 + u * 16.0, 0.0, (1.0 - u) * 0.7)
	Neon.glow_text(p.k, x, y + 1, 14.0 + 6.0 * turn, c, "center")

# ======================= inimigos =======================
## extras por inimigo, chamados depois do corpo (Foes.drawEnemy)
const MUZZLE := {"gunner": 20.0, "tank": 30.0, "orbitador": 0.0, "fantasma": 20.0, "helice": 20.0, "barco": -10.0, "lcaca": 0.0}
const CHARGE := 0.4
static var DOT: Array = [Neon.circ(8)]
static var REACTOR: Array = [[[0.0, 0.08], [0.04, 0.2], [0.0, 0.32], [-0.04, 0.2]]]

## por baixo do casco: miolo escuro (a nave continua vazada, mas recortada do fundo vivo)
static func enemy_under(e: Dictionary) -> void:
	var sh = e.get("sh")
	if not (sh is Array): return
	var vis = e.get("vis")
	var va: float = 1.0 if vis == null else float(vis)
	if e.get("type") == "boss":
		boss_back(e, va)
		return
	Art.fill(sh, e.x, e.y, e.r, e.get("rot", 0.0), Color(0.0, 0.0, 0.0, 0.6 * va))

## camada de detalhe em cor de destaque (por cima do casco)
static func enemy_detail(e: Dictionary) -> void:
	var d := Art.det_for(e)
	if d.is_empty(): return
	var vis = e.get("vis")
	var va: float = 1.0 if vis == null else float(vis)
	if va <= 0.05: return
	var c = "#ffffff" if e.get("flash", 0) > 0 else Art.accent(e.col)
	Neon.neon_sh(c, 1.5, d, e.x, e.y, e.r, e.get("rot", 0.0), 0.85 * va)

# ======================= naves-mãe =======================
## atrás do casco: disco escuro, halo pulsante na cor da nave e dois anéis de "escudo" girando em sentidos opostos
static var HALO: Array = [Neon.circ(48)]
static var TICKS: Array = _ticks()
static func _ticks() -> Array:
	var out := []
	for i in 24:
		var a := TAU * i / 24.0
		var r1 := 1.0 if i % 3 else 0.9
		out.append([[cos(a) * r1, sin(a) * r1], [cos(a) * 1.06, sin(a) * 1.06]])
	return out
static var ARCS: Array = _arcs()
static func _arcs() -> Array:
	var out := []
	for k in 3:
		var p := []
		var a0 := TAU * k / 3.0
		for j in 13:
			var a := a0 + (TAU / 3.0 - 0.5) * j / 12.0
			p.append([cos(a), sin(a)])
		out.append(p)
	return out
static func boss_back(e: Dictionary, va: float) -> void:
	var R: float = e.r
	var t: float = float(e.get("t", 0.0))
	var col = e.col
	var c2 = e.get("col2") if e.get("col2") else "#ffffff"
	var fu := 1.0 if e.get("fury") else 0.0
	Art.fill(e.sh, e.x, e.y, R, e.get("rot", 0.0), Color(0.0, 0.0, 0.0, 0.7 * va))
	if Q.level() == 0: return
	var pul := 0.5 + 0.5 * sin(t * (2.0 + 3.0 * fu))
	var inn = e.get("_in")
	if inn == null:
		inn = [e.sh[0]] if (e.sh is Array and e.sh.size()) else []
		e["_in"] = inn
	if (inn as Array).size():   # casco interno em cor de destaque: leitura de "blindagem em camadas"
		Neon.neon_sh(Art.accent(col), 1.3, inn, e.x, e.y, R * 0.84, e.get("rot", 0.0), (0.3 + 0.25 * pul) * va)
	Neon.neon_sh(col, 1.4, TICKS, e.x, e.y, R * 1.3, t * (0.25 + 0.5 * fu), 0.55 * va)
	Neon.neon_sh(c2, 2.2, ARCS, e.x, e.y, R * 1.17, -t * (0.5 + fu), (0.4 + 0.3 * pul) * va)
	if Q.level() >= 2:
		Neon.neon_sh(col, 1.0, HALO, e.x, e.y, R * (1.4 + 0.04 * pul), 0.0, 0.12 * va)

static var WAKE: Array = [[[-0.35, 0.0], [-0.35, -2.0]], [[0.35, 0.0], [0.35, -2.0]]]   # rastro: 2 riscos para trás (-y)
static func enemy(e: Dictionary) -> void:
	var ty: String = str(e.get("type", ""))
	if ty == "boss": return
	enemy_detail(e)
	# aviso de tiro: carga de luz no canhão nos últimos 0,4 s antes de disparar
	if MUZZLE.has(ty) and e.has("fire"):
		var f: float = float(e.fire)
		var lf: float = float(e.get("_lf", 99.0))
		e["_lf"] = f
		if f < CHARGE and f > 0.0 and f < lf and (e.get("vis") == null or float(e.vis) > 0.5):
			var k := 1.0 - f / CHARGE
			var mx: float = e.x
			var my: float = e.y + float(MUZZLE[ty])
			Neon.neon_sh(HOT, 2, DOT, mx, my, 5.0, 0.0, 0.3 + 0.7 * k)
			var r2 := 6.0 + (1.0 - k) * 16.0       # anel que se fecha sobre o canhão
			Cx.save(); Cx.translate(mx, my); Cx.scale(r2 / 12.0)
			Neon.neon_sh(HOT, 1.6, Neon.SH.ring, 0.0, 0.0, 12.0, 0.0, 0.25 + 0.6 * k)
			Cx.restore()
	match ty:
		"rocha":
			# crateras: eco interno girado do contorno (rocha com volume)
			var sh = e.get("sh")
			if sh is Array:
				Neon.neon_sh(e.col, 1.2, sh, e.x, e.y, e.r * 0.55, float(e.get("rot", 0.0)) + 0.9, 0.35)
				Neon.neon_sh("#29f3ff", 1.0, sh, e.x - e.r * 0.12, e.y + e.r * 0.1, e.r * 0.92, float(e.get("rot", 0.0)), 0.18)
		"diver", "lkami", "zig":
			# 20/12/2026: jato curvo — guarda por onde a cauda passou (como o rastro do jogador),
			# então o rastro acompanha o movimento lateral em vez de sair reto
			var r: float = e.r
			var rot: float = float(e.get("rot", 0.0))
			var fw := Vector2(-sin(rot), cos(rot))            # para onde o bico aponta (rot 0 = para baixo)
			if ty == "lkami":
				var v := Vector2(float(e.get("vx", 0.0)), float(e.get("vy", 0.0)))
				if v.length() > 1.0: fw = v.normalized()
			var tail := Vector2(e.x, e.y) - fw * r * 0.75
			var tr: Array = e.get("_tr", [])
			var et: float = float(e.get("t", 0.0))
			if tr.is_empty() or et - float(e.get("_trt", -1.0)) >= 0.035:
				tr.push_front(tail); e["_trt"] = et
				if tr.size() > 7: tr.resize(7)
				e["_tr"] = tr
			if tr.size() > 2:
				var sd := Vector2(-fw.y, fw.x) * r * 0.16
				var n := tr.size()
				var h := mini(4, n - 1)
				# perto da cauda: dois filetes fortes; mais longe: um filete fraco que afina
				Neon.neon(Neon.C.flame, 1.8, func():
					for sg in [-1.0, 1.0]:
						Cx.move_to(tail.x + sd.x * sg, tail.y + sd.y * sg)
						for i in range(1, h + 1):
							var k := 1.0 - float(i) / float(h)
							Cx.line_to(tr[i].x + sd.x * sg * k, tr[i].y + sd.y * sg * k), 0.7)
				if n - 1 > h:
					Neon.neon(e.col, 1.2, func():
						Cx.move_to(tr[h].x, tr[h].y)
						for i in range(h + 1, n): Cx.line_to(tr[i].x, tr[i].y), 0.3)
		"mine":
			# núcleo pulsando (mais rápido perto de explodir)
			var k := 0.5 + 0.5 * sin(float(e.t) * 9.0)
			Neon.neon_sh("#ffffff", 1.4, DOT, e.x, e.y, 4.0, 0.0, 0.3 + 0.6 * k)
		"gunner", "tank", "split", "head":
			# respiração: eco interno fino do contorno, lento
			var sh = e.get("sh")
			if sh is Array:
				var br := 0.5 + 0.5 * sin(float(e.get("t", 0.0)) * 2.4 + e.x * 0.01)
				Neon.neon_sh(e.col, 1, sh, e.x, e.y, e.r * (0.72 + 0.05 * br), e.get("rot", 0.0), (0.12 + 0.18 * br) * float(e.get("vis", 1.0) if e.get("vis") != null else 1.0))
