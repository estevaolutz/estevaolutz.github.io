class_name Core
## Núcleo do jogo: laço (frame/update/draw), jogador, tiros, colisões, bônus, vidas/continues, HUD, ondas.
## Port fiel do tools/original_index.html (linhas 500-557, 661-668, 877-912, 1675-1948 e o bloco final de testes).
##
## ===================== O QUE O CORE CHAMA EM OUTROS MÓDULOS =====================
## Foes (game/enemies.gd)
##   Foes.ZONES[z%4] -> {nome, col, star}           Foes.ZPOOL[z%4] -> Array de [tipo, ondaMin, peso]
##   Foes.initZone(z)          Foes.spawn(type, x=null) -> Dictionary     Foes.spawnFormation(rows, cols)
##   Foes.canyonAt(y) -> [l, r] (também sem cânion)   Foes.eshoot(x, y, ang, sp)   Foes.tankBlock(e, b) -> bool
##   Foes.killZ(e)             Foes.drawZoneBg(dt)
##   Foes.updateEnemy(e, dt, alive)   NOVA: o switch(e.type) do laço de inimigos (diver..laser, default→updateZ).
##                                    O Core já fez e.t+=dt, e.flash, G.P=nearestPl antes; faz saída de tela/colisão depois.
##   Foes.drawEnemy(e)                NOVA: corpo do laço "inimigos" do draw() para e.type!='boss' (inclui e.lt):
##                                    drawZExtras + neonSh(corpo, e.vis??1) + escudos orbN + e.beams.
##   Foes.drawLaserRays()             NOVA: raios dos laseristas (chamado logo depois dos bônus, como no original).
##   Foes.drawZExtras(e)              (só para a nave-mãe, antes do casco, como no original)
## Boss (game/bosses.gd)
##   Boss.bossInfo(n) -> {def:{nome, col, tr}, k}   Boss.spawnBoss(n)   Boss.updateBoss(e, dt, alive)
##   Boss.drawBossDeco(e)   (o casco da nave-mãe, orbN e beams são desenhados pelo Core)
## Lat (game/lateral.gd)
##   Lat.updateLat(dt)  Lat.updateL(e, dt, alive)  Lat.drawLat()  Lat.spawnAt(p)  Lat.latAt(x) -> [topo, base]
##   Lat.latHit(x, y) -> bool  Lat.latRot(n0)  Lat.plShape() -> forma  Lat.LZON[G.LT.zt] -> {nome, col}  Lat.startLat()
## S3 (game/sector3d.gd)
##   S3.update3d(dt)  S3.updatePortal(dt)  S3.drawPortal2d()  S3.draw3d()  S3.start3d()
## Inp (ui/inp.gd)
##   Inp.inputFor(i) -> {ax, ay, fire}   Inp.ptr {active, x, y}   Inp.cfgOpen   Inp.pollCtl(dt)   Inp.getPad()
##   Inp.getPads() -> Array de ids de joypad   Inp.actEdge(gp, acao, chave) -> bool
## Ui (ui/ui.gd)
##   Ui.build(layer: CanvasLayer)  Ui.on_state(s)  Ui.show_cont()  Ui.finalOver()  Ui.syncUI()  Ui.rankNew (var)
## Snd (audio/snd.gd)
##   Snd.sfx(nome, a, b)  nomes: shot eshot hit block power die bomb dash missile onda reflect wave
##   Snd.boom(tam, x)  Snd.set_laser(on)  Snd.set_engine(i, on, vel, imp, x)  Snd.engines_off()
##   Snd.music_mode(m)  Snd.music_start()  Snd.music_stop()  Snd.M.tr / Snd.M.zone / Snd.M.bossBpm
## Neon (core/neon.gd)
##   Neon.neon(col, w, build, a)  Neon.neon_sh(col, w, sh, x, y, r, rot, a)  Neon.glow_text(...)  Neon.fit_size(...)
##   Neon.shatter(sh, x, y, r, rot, col, vx, vy)  Neon.spark(x, y, col, n)  Neon.updateFx(dt)  Neon.SH.*  Neon.C.*

# ---------- dados (linhas 500-506) ----------
const Grid := preload("res://game/grid.gd")   # grade que se deforma (game/grid.gd)

static var POW := {
	"T": {"col": "#29f3ff", "name": "Tiro triplo", "w": 14}, "R": {"col": "#ffe14a", "name": "Tiro rápido", "w": 12},
	"L": {"col": "#ff3df2", "name": "Laser", "w": 10}, "M": {"col": "#ff8a2a", "name": "Mísseis", "w": 10},
	"O": {"col": "#00ffb3", "name": "Onda", "w": 10}, "E": {"col": "#6cff5a", "name": "Escudo", "w": 12},
	"D": {"col": "#4d8bff", "name": "Drones", "w": 9}, "Z": {"col": "#fff0a8", "name": "Refletor", "w": 8},
	"B": {"col": "#ffffff", "name": "Bomba", "w": 10}, "V": {"col": "#ff6b6b", "name": "Vida extra", "w": 5}}
static var WEAP := {"base": "Canhão", "laser": "Laser", "missil": "Mísseis", "onda": "Onda"}
static var AMMO := {"laser": {"ganho": 8, "max": 24}, "missil": {"ganho": 30, "max": 90}, "onda": {"ganho": 24, "max": 72},
	"triple": {"ganho": 50, "max": 150}, "rapid": {"ganho": 70, "max": 210}}

# ---------- estado só do Core ----------
static var perfAcc := 0.0
static var perfN := 0
static var perfPlay := 0.0   # segundos de partida medidos (carência do modo leve)
static var perfRuim := 0    # janelas lentas seguidas
static var fpsM := 60.0
static var errMsg := ""
static var errT := 0.0
static var _dtStars := 0.0
static var _main: Node = null

static func _now() -> float: return float(Time.get_ticks_msec())

static func _jsor(d: Dictionary, k: String, alt):
	## equivalente a (d.k || alt) do JS
	var v = d.get(k)
	return v if v else alt

static func _same_in(arr: Array, o) -> bool:
	for x in arr:
		if is_same(x, o): return true
	return false

# ======================= munição =======================
static func wcol(w = null):
	if w == "base": return "#9ffcff"
	return POW[{"laser": "L", "missil": "M", "onda": "O"}[w]].col

static func fmtAmmo(q = null, w = null):
	if w == "laser": return ("%.1f" % float(q.ammo.laser)).replace(".", ",") + " s"
	return str(int(ceil(float(q[w] if (w == "triple" or w == "rapid") else q.ammo[w]))))

static func addAmmo(q = null, w = null):
	var a = AMMO[w]
	if w == "triple" or w == "rapid":
		q[w] = min(a.max, _jsor(q, w, 0) + a.ganho)
		return
	if q.weapon != w:
		q.ammo = {"laser": 0.0, "missil": 0.0, "onda": 0.0}
		q.weapon = w
	q.ammo[w] = min(a.max, q.ammo[w] + a.ganho)

static func useAmmo(q = null, w = null, n = null):
	q.ammo[w] = max(0, q.ammo[w] - n)
	if q.ammo[w] <= 0 and q.weapon == w:
		q.weapon = "base"; q.lasering = false
		var v3 = G.V3.get("on")
		G.texts.append({"x": G.W / 2 if v3 else q.x, "y": G.H * 0.3 if v3 else q.y - 60, "txt": Tx.f("%s acabou", [Tx.t(WEAP[w])]), "col": wcol(w), "life": 1.1})

static func useMods(q = null, n = null):
	if q.triple > 0: q.triple = max(0, q.triple - n)
	if q.rapid > 0: q.rapid = max(0, q.rapid - n)

# ======================= vidas e jogadores =======================
static func sumLives():
	if G.SPLIT():
		var s := 0
		for p in G.PL: s += int(p.lv)
		G.lives = s

static func addLife():
	G.overT = 0
	Snd.sfx("vida")
	if G.SPLIT():
		for p in G.PL:
			p.lv += 1
			if p.gone > 1e8: p.gone = 0.01
		sumLives()
	else:
		G.lives += 1

static func settle(p = null):
	if p.lv > 0: return true
	var o = null
	for q in G.PL:
		if not is_same(q, p) and q.lv >= 2: o = q; break
	if o:
		o.lv -= 1; p.lv = 1
		G.texts.append({"x": G.W / 2, "y": G.H * 0.3, "txt": Tx.f("J%s pegou uma vida da J%s", [p.idx + 1, o.idx + 1]), "col": p.col, "life": 2.2})
		return true
	return false

static func nearestPl(x = null, y = null):
	var best = null
	var bd := 1e12
	for p in G.PL:
		if p.gone: continue
		var d: float = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y)
		if d < bd: bd = d; best = p
	return best if best != null else G.PL[0]

static func hurtWhere(test = null):
	for p in G.PL:
		if p.gone or p.inv > 0 or p.dash > 0: continue
		if test.call(p):
			var q = G.P
			G.P = p; hurt(); G.P = q

static func newPlayer(i = null):
	return {"idx": i, "col": G.PCOL[i], "x": G.slotX(i), "y": G.H - 110, "vx": 0.0, "vy": 0.0, "r": 30, "sc": 1, "rot": 0.0,
		"cool": 0.0, "inv": 2.0, "shield": 0, "triple": 0.0, "rapid": 0.0, "gone": 0, "weapon": "base",
		"ammo": {"laser": 0.0, "missil": 0.0, "onda": 0.0}, "drones": 0.0, "dcoolF": 0.0, "reflect": 0.0,
		"bombs": 3 if G.cfg.easy else 2, "dash": 0.0, "dcool": 0.0, "dvx": 0.0, "dvy": 0.0, "lasering": false}

static func newGame(n = null):
	G.NP = 2 if n == 2 else 1
	G.PL = []
	for i in G.NP: G.PL.append(newPlayer(i))
	G.P = G.PL[0]
	G.bul = []; G.ebul = []; G.ens = []; G.parts = []; G.rings = []; G.pows = []; G.texts = []; G.ghosts = []; G.form = null
	G.score = 0
	G.lives = (5 if G.cfg.easy else 3) + (2 if G.NP == 2 else 0)
	if G.SPLIT():
		for p in G.PL: p.lv = G.VIDAS_F
		sumLives()
	G.conts = 3 if G.cfg.easy else 0
	G.contUsed = 0; Ui.rankNew = null; G.wave = 0; G.zone = -1; G.overT = 0
	G.V3 = {"on": false}; G.LT = {"on": false}; G.portal = null; Snd.M.tr = 0
	nextWave()
	setState("play")

# ======================= ondas =======================
static func nextWave():
	G.wave += 1
	var nz := G.zoneOf(G.wave)
	var novaZona: bool = nz != G.zone or G.wave == 1
	G.zone = nz; Snd.M.zone = G.zone
	if novaZona: Foes.initZone(G.zone)
	G.bannerSub = ""
	G.waveQ = makeWave(G.wave); G.waveT = 0; G.banner = 2.4
	Trans.on_wave(G.wave, novaZona)
	if G.wave % 5 == 0:
		var bi = Boss.bossInfo(G.wave)
		G.bannerTxt = Tx.nave(str(bi.def.nome)).to_upper(); G.bannerCol = bi.def.col
		Snd.M.tr = bi.def.tr; Snd.M.bossBpm = 140 + min(30, (bi.k - 1) * 4)
	else:
		G.bannerTxt = Tx.f("ONDA %s", [G.wave]); G.bannerCol = "#ff3df2"; Snd.M.tr = 0
	if novaZona:
		var Z = Foes.ZONES[G.zone % 4]
		G.bannerTxt = Tx.f("ZONA %s", [G.zone + 1])
		G.bannerSub = Tx.t(Z.nome) + ((" " + ["", "II", "III", "IV"][mini(3, int(floor(G.zone / 4.0)))]) if G.zone >= 4 else "")
		G.bannerCol = Z.col; G.banner = 3.2
	Snd.sfx("wave")
	Snd.music_mode("boss" if G.wave % 5 == 0 else "play")

static func makeWave(n = null):
	var q := []
	var z := G.zoneOf(n)
	var lw: int = n - 15 * z
	var nd := int(waveDif(n))   # contagens e ritmo seguem a onda de dificuldade, não o número absoluto
	if n % 5 == 0:
		q.append({"t": 0.8, "f": func(): Boss.spawnBoss(n)})
		return q
	var k: int = (n - 1) % 4
	if (k == 0 or k == 2) and not (z % 4 == 3 and k == 2):
		var rows: int = mini(2 + int(ceil(nd / 3.0)), 5)
		var cols: int = mini(6 + int(floor(nd / 2.0)), 11)
		q.append({"t": 0.3, "f": func(): Foes.spawnFormation(rows, cols)})
	var pool: Array = Foes.ZPOOL[z % 4].filter(func(p): return lw >= p[1])
	if z >= 4:
		var ext := [["zig", 1, 1], ["gunner", 1, 1], ["mine", 1, 1], ["split", 1, 1], ["tank", 1, 1], ["laser", 1, 1], ["rocha", 1, 1], ["fantasma", 1, 1], ["orbitador", 1, 1]]
		var base := pool.duplicate()
		pool = pool + ext.filter(func(p): return not base.any(func(qq): return qq[0] == p[0]) and lw >= 3)
	# a onda em que um inimigo estreia na zona traz pelo menos um dele
	var debut = null
	for p in pool:
		if p[1] == lw and p[0] != "ponte": debut = p; break
	var t: float = 5.0 if k == 0 else 1.2
	var extra: int = mini(30, (2 if k == 0 else 5) + nd * 2)
	if debut != null:
		var ty = debut[0]
		q.append({"t": t, "f": func(): Foes.spawn(ty)}); t += 2
	var tot := 0.0
	for p in pool: tot += p[2]
	for i in extra:
		var r := randf() * tot
		var type = "zig"
		for p in pool:
			r -= p[2]
			if r < 0: type = p[0]; break
		if type == "diver" and randf() < 0.5:
			var x := 80 + randf() * (G.W - 160)
			for j in 3:
				var xx := x + (j - 1) * 70
				q.append({"t": t + j * 0.25, "f": func(): Foes.spawn("diver", xx)})
		else:
			var ty2 = type
			q.append({"t": t, "f": func(): Foes.spawn(ty2)})
		t += max(0.45, 1.4 - nd * 0.06) + (1.6 if type in ["tank", "laser", "serpent", "ponte"] else 0.0)
	return q

# ======================= colisões e dano =======================
static func hits(e = null, x = null, y = null, m = null):
	var dx: float = (x - e.x) / (_jsor(e, "rx", e.r) * 0.9 + m)
	var dy: float = (y - e.y) / (_jsor(e, "ry", e.r) * 0.9 + m)
	return dx * dx + dy * dy < 1

static func hitEnemy(e = null, d = null, quiet = null):
	if e.get("dead"): return
	e.hp -= d; e.flash = 0.07
	if e.hp <= 0: kill(e)
	else:
		Fx.on_hit(e)
		if not quiet: Grid.impulse(e.x, e.y, 3.0 + _jsor(e, "r", 28) * 0.05, 34.0)
		if not quiet: Snd.sfx("hit", e.x, _jsor(e, "r", 28) / 28.0)

static func kill(e = null):
	e.dead = 1; G.score += int(e.pts)
	Fx.on_kill(e)
	if e.type == "boss": Grid.impulse(e.x, e.y, 80.0, 300.0)
	else: Grid.impulse(e.x, e.y, 9.0 + e.r * 0.42, 40.0 + e.r * 2.4)
	if e.type != "boss": Neon.shatter(e.sh, e.x, e.y, e.r, e.get("rot", 0.0), e.col, e.get("vx", 0.0), e.get("vy", 0.0))   # nave-mãe: o Fx estilhaça no fim da cadeia
	if e.type == "boss":
		Snd.boom(2.6); G.shake = 0.9
		postBoss = 1.6   # espera o espetáculo da explosão antes da próxima onda
		for i in 5:
			G.rings.append({"x": e.x + (randf() - 0.5) * 200, "y": e.y + (randf() - 0.5) * 100, "r": 10, "vr": 300 + i * 120, "col": ["#ffffff", e.col, Neon.C.zig][i % 3], "life": 1.0})
		dropPow(e.x, e.y, "V"); dropPow(e.x - 100, e.y, ["L", "M", "O"][randi() % 3]); dropPow(e.x + 100, e.y, "B")
		G.texts.append({"x": e.x, "y": e.y, "txt": "+" + str(e.pts), "col": "#ffe14a", "life": 1.6})
		Snd.music_mode("lat" if e.get("lt") else "play")
		if e.get("lt"): return
		if G.wave % 15 == 0: G.portal = {"t": -3.0, "x": G.W / 2, "y": G.H * 0.35}
		# travessia lateral removida (20/12/2026): depois da nave-mãe da onda 10 o jogo segue direto para a 11
		return
	if e.type == "mine" or e.type == "lmina": Foes.mineBurst(e)
	else: Snd.boom(1.1 if e.r > 34 else 0.6, e.x)
	var grp = e.get("grp")
	if grp and not grp.get("esc"):
		grp.n -= 1
		if grp.n <= 0:
			dropPow(e.x, e.y)
			G.texts.append({"x": e.x, "y": e.y - 30, "txt": Tx.t("ESQUADRILHA!"), "col": Neon.C.zig, "life": 1.4})
	if e.type == "split" and e.get("big"):
		for k in 3:
			var a := -PI / 2 + (k - 1) * 0.9 + PI
			var c = Foes.spawn("split", e.x)
			if c != null:
				c.y = e.y; c.r = 20; c.hp = 1; c.big = false; c.pts = 80
				c.vx = cos(a) * 220; c.vy = absf(sin(a)) * 120 + 120
	Foes.killZ(e)
	if e.pts >= 300: G.texts.append({"x": e.x, "y": e.y, "txt": "+" + str(e.pts), "col": e.col, "life": 1.0})
	if randf() < (0.14 if G.cfg.easy else 0.1): dropPow(e.x, e.y)

## afasta objetos que estão um em cima do outro (bônus e letreiros)
static func separar(list = null, minD = null, ky = 1, keyZ = null):
	var n: int = list.size()
	for i in n:
		for j in range(i + 1, n):
			var a = list[i]; var b = list[j]
			if keyZ and absf(a.z - b.z) > keyZ: continue
			var dx: float = b.x - a.x
			var dy: float = (b.y - a.y) / ky
			var d := Vector2(dx, dy).length()
			if d >= minD: continue
			if d < 0.01:
				dx = randf() - 0.5; dy = randf() - 0.5; d = Vector2(dx, dy).length()
			var push: float = (minD - d) / 2
			var nx := dx / d; var ny := dy / d
			a.x -= nx * push; b.x += nx * push; a.y -= ny * push * ky; b.y += ny * push * ky

static func dropPow(x = null, y = null, k = null):
	if not k:
		var tot := 0.0
		for kk in POW: tot += POW[kk].w
		var r := randf() * tot
		for kk in POW:
			r -= POW[kk].w
			if r < 0: k = kk; break
	G.pows.append({"x": x, "y": y, "k": k, "t": 0.0})

static func hurt():
	var P = G.P
	if P.inv > 0 or P.gone or P.dash > 0: return
	Fx.on_player_hit(P)
	if not G.V3.get("on"): Grid.impulse(P.x, P.y, 34.0, 150.0)
	if P.shield > 0:
		P.shield -= 1; P.inv = 1.2
		if G.V3.get("on"):
			G.rings.append({"x": G.W / 2, "y": G.H / 2, "r": 60, "vr": 900, "col": POW.E.col, "life": 1.0}); G.V3.hit = 0.25
		else:
			G.rings.append({"x": P.x, "y": P.y, "r": P.r, "vr": 500, "col": POW.E.col, "life": 1.0})
		Snd.sfx("hit")
		return
	if G.V3.get("on"):
		G.V3.hit = 0.8; G.V3.orbs = []
	else:
		Neon.shatter(Lat.plShape(), P.x, P.y, P.r, P.rot, Neon.C.player, P.vx, P.vy)
	Snd.sfx("die"); G.shake = 0.6; G.ebul = []; P.gone = 1.4; P.triple = 0; P.rapid = 0; P.weapon = "base"
	P.ammo = {"laser": 0.0, "missil": 0.0, "onda": 0.0}; P.drones = 0; P.reflect = 0; Snd.set_laser(false)
	if G.SPLIT():
		if G.V3.get("on"):  # no 3D a nave é das duas
			var o = P if P.lv > 0 else null
			if o == null:
				for q in G.PL:
					if q.lv > 0: o = q; break
			if o: o.lv -= 1
		else:
			P.lv -= 1
			if not settle(P): P.gone = G.OUT
		sumLives()
	else:
		G.lives -= 1
	if G.lives <= 0: G.overT = 2

static func bomb():
	var P = G.P
	if P.bombs <= 0 or P.gone or G.lives <= 0: return
	P.bombs -= 1
	Fx.on_bomb(P.x, P.y)
	Grid.impulse(P.x, P.y, 85.0, 420.0)
	for b in G.ebul: Neon.spark(b.x, b.y, Neon.C.ebul, 2)
	G.ebul = []; G.shake = 0.7; G.flash = 0.35; Snd.sfx("bomb")
	G.rings.append({"x": P.x, "y": P.y, "r": 20, "vr": 3200, "col": "#ffffff", "life": 1.3})
	G.rings.append({"x": P.x, "y": P.y, "r": 10, "vr": 2200, "col": "#29f3ff", "life": 1.3})
	for e in G.ens.duplicate(): hitEnemy(e, 12 if e.type == "boss" else 8, true)

static func droneXY(i = null, p = null):
	if p == null: p = G.P
	var a: float = G.time * 3 + i * PI
	return [p.x + cos(a) * 64, p.y + sin(a) * 34]

# ======================= atualização =======================
static func update(dt = null):
	if G.V3.get("on"): S3.update3d(dt); return
	if G.portal and G.portal.t >= 0:
		G.time += dt
		if G.banner > 0: G.banner -= dt
		S3.updatePortal(dt)
		return
	if G.portal: G.portal.t += dt
	G.time += dt
	if G.LT.get("on"): Lat.updateLat(dt)
	else:
		# limite de inimigos na tela (20/12/2026, teste no celular: da onda 33 em diante ficava impossível):
		# enquanto houver inimigos demais, a fila da onda espera em vez de soltar mais.
		if busyFoes() < foeCap(): G.waveT += dt
		while G.waveQ.size() and G.waveQ[0].t <= G.waveT: G.waveQ.pop_front().f.call()
		if densOn: _dens(dt)
		if postBoss > 0: postBoss -= dt
		elif not G.waveQ.size() and not G.ens.size() and G.anyAlive() and not G.portal: nextWave()
	if G.banner > 0: G.banner -= dt
	var LTon: bool = bool(G.LT.get("on"))

	# ----- jogadores -----
	var lz := false
	for pl in G.PL:
		G.P = pl
		var P = pl
		var wn = G.want[P.idx]
		var inp = Inp.inputFor(P.idx)
		if inp == null: inp = {"ax": 0.0, "ay": 0.0, "fire": false}
		var ax: float = inp.ax; var ay: float = inp.ay; var fire: bool = bool(inp.fire)
		var usePtr: bool = bool(Inp.ptr.active) and P.idx == 0
		P.lasering = false
		if P.gone > 0:
			P.gone -= dt
			if P.gone <= 0 and G.lives > 0:
				P.gone = 0; Lat.spawnAt(P); P.inv = 2.5
		elif G.lives > 0:
			if wn.bomb: bomb()
			if wn.dash and P.dcool <= 0:
				var dir = wn.dash
				P.dash = 0.22; P.dcool = 0.23
				if LTon: P.dvy = signf(dir) * 1500; P.dvx = ax * 700
				else: P.dvx = signf(dir) * 1750; P.dvy = ay * 700
				Snd.sfx("dash", dir)
			if P.dash > 0:
				P.dash -= dt; P.vx = P.dvx; P.vy = P.dvy
				G.ghosts.append({"x": P.x, "y": P.y, "rot": P.rot, "life": 0.35, "col": P.col})
			elif usePtr:
				var dx: float = Inp.ptr.x - P.x; var dy: float = Inp.ptr.y - P.y
				var d := Vector2(dx, dy).length(); var sp := minf(d / dt, 950)
				P.vx = dx / d * sp if d > 1 else 0.0; P.vy = dy / d * sp if d > 1 else 0.0; fire = true
			else:
				var k := minf(1, dt * 12)
				P.vx += (ax * 640 - P.vx) * k; P.vy += (ay * 520 - P.vy) * k
			if LTon:
				P.x = clamp(P.x + P.vx * dt, 40, G.W * 0.66); P.y = clamp(P.y + P.vy * dt, 40, G.H - 40)
				var la = Lat.latAt(P.x)
				if la != null:
					var m: float = P.r * 0.55
					if P.y < la[0] + m or P.y > la[1] - m:
						P.y = clamp(P.y, la[0] + m + 2, la[1] - m - 2)
						Neon.spark(P.x, P.y, Lat.LZON[G.LT.zt].col, 4)
						hurtWhere(func(p): return is_same(p, pl))
			else:
				P.x = maxf(40, minf(G.W - 40, P.x + P.vx * dt)); P.y = maxf(G.H * 0.42, minf(G.H - 50, P.y + P.vy * dt))
			if G.cany:
				var ca = Foes.canyonAt(P.y)
				if ca != null:
					var m2: float = P.r * 0.6
					if P.x < ca[0] + m2 or P.x > ca[1] - m2:
						P.x = clamp(P.x, ca[0] + m2 + 2, ca[1] - m2 - 2)
						Neon.spark(P.x, P.y, "#6cff5a", 4)
						hurtWhere(func(p): return is_same(p, pl))
			var trot: float = (PI / 2 + clampf(P.vy, -900, 900) / 520 * 0.25) if LTon else (maxf(-900, minf(900, P.vx)) / 640) * 0.3
			P.rot += (trot - P.rot) * minf(1, dt * 10)
			P.cool -= dt
			if fire: firePlayer(dt)
			# drones
			if P.drones > 0:
				P.dcoolF -= dt
				if P.dcoolF <= 0:
					P.dcoolF = 0.4
					for i in 2:
						var dxy = droneXY(i)
						G.bul.append({"t": "d", "x": dxy[0] + 10, "y": dxy[1], "vx": 950, "vy": 0, "dmg": 0.6} if LTon else {"t": "d", "x": dxy[0], "y": dxy[1] - 10, "vx": 0, "vy": -950, "dmg": 0.6})
		wn.dash = 0; wn.bomb = false
		if P.lasering: lz = true
		for k in ["inv", "dcool", "drones", "reflect"]: P[k] = max(0, P[k] - dt)
	Snd.set_laser(lz)
	for i in 2:
		var pl = G.PL[i] if i < G.PL.size() else null
		if pl == null: Snd.set_engine(i, false, 0.0, 0.0, 0.0)
		else: Snd.set_engine(i, not pl.gone and G.lives > 0, Vector2(pl.vx, pl.vy).length() / 700, 1.0 if pl.dash > 0 else 0.0, pl.x)
	G.P = G.PL[0]

	# ----- formação -----
	if G.form:
		var form = G.form
		var cr: Array = G.ens.filter(func(e): return e.type == "crab")
		if not cr.size(): G.form = null
		else:
			if form.enter:
				form.y += 230 * dt
				if form.y >= form.ty: form.y = form.ty; form.enter = false
			else:
				var mul: float = 1 + (1 - cr.size() / float(form.total)) * 1.8
				form.x += form.dir * form.sp * mul * dt
				var mn := 1e9; var mx := -1e9
				for e in cr: mn = minf(mn, e.gx); mx = maxf(mx, e.gx)
				if (form.x + mn < 50 and form.dir < 0) or (form.x + mx > G.W - 50 and form.dir > 0):
					form.dir *= -1; form.y += 26
				form.fire -= dt
				if form.fire <= 0 and G.anyAlive():
					form.fire = (1.6 - mini(G.wave, 12) * 0.07) / G.D()
					var e = cr[randi() % cr.size()]
					var s = null
					for o in cr:
						if absf(o.gx - e.gx) < 1 and (s == null or not (s.gy > o.gy)): s = o
					Foes.eshoot(s.x, s.y + 22, PI / 2, 320); Snd.sfx("eshot")
			var fr = Neon.SH.crabB if int(floor(G.time * 2.5)) % 2 else Neon.SH.crabA
			for e in cr: e.x = form.x + e.gx; e.y = form.y + e.gy; e.sh = fr

	# ----- inimigos -----
	var alive := G.anyAlive()
	var ei := 0
	while ei < G.ens.size():
		var e = G.ens[ei]; ei += 1
		e.t += dt; e.flash = maxf(0, e.flash - dt); G.P = nearestPl(e.x, e.y)
		if e.get("lt"): Lat.updateL(e, dt, alive)
		elif e.type == "boss": Boss.updateBoss(e, dt, alive)
		else: Foes.updateEnemy(e, dt, alive)
		if e.type != "boss" and ((e.x < -160 or e.y < -260 or e.y > G.H + 260) if LTon else (e.y > G.H + 90 or e.x < -220 or e.x > G.W + 220)):
			e.gone = 1
			if e.get("grp"): e.grp.esc = 1
		if not e.get("dead") and not e.get("ghost"):
			for p in G.PL:
				if not p.gone and G.lives > 0 and hits(e, p.x, p.y, p.r * 0.55):
					var q = G.P; G.P = p; hurt(); G.P = q
					if e.type != "boss": hitEnemy(e, 5)
					break
	G.P = G.PL[0]

	# ----- laser do jogador -----
	for pl in G.PL:
		if not pl.lasering: continue
		for e in G.ens.duplicate():
			if e.get("dead") or e.get("ghost") or (e.type == "espelho" and not e.get("open")): continue
			var inb: bool
			if LTon: inb = e.x > pl.x and e.x < G.W + 40 and absf(e.y - pl.y) < _jsor(e, "ry", e.r) * 0.85 + 14
			else: inb = e.y < pl.y and e.y > -40 and absf(e.x - pl.x) < e.r * 0.85 + 14
			if inb: hitEnemy(e, 15 * dt, true)
		if randf() < 0.5:
			Neon.spark(pl.x + 40 if LTon else pl.x + (randf() - 0.5) * 10, pl.y + (randf() - 0.5) * 10 if LTon else pl.y - 40, Neon.C.laserP, 1)

	# ----- tiros do jogador -----
	for b in G.bul.duplicate():
		if b.t == "m":
			var tg = null; var bd := 1e12
			for e in G.ens:
				if e.get("dead") or ((e.x > G.W + 10) if LTon else (e.y < -20)) or e.type == "rocha" or e.type == "lrocha" or e.get("ghost"): continue
				var d: float = (e.x - b.x) * (e.x - b.x) + (e.y - b.y) * (e.y - b.y)
				if d < bd: bd = d; tg = e
			var a := atan2(b.vy, b.vx)
			if tg:
				var da := atan2(tg.y - b.y, tg.x - b.x) - a
				while da > PI: da -= 2 * PI
				while da < -PI: da += 2 * PI
				a += maxf(-6 * dt, minf(6 * dt, da))
			var sp := minf(Vector2(b.vx, b.vy).length() + 900 * dt, 840)
			b.vx = cos(a) * sp; b.vy = sin(a) * sp; b.life -= dt
			if b.life <= 0: b.dead = 1
			if randf() < 0.6: G.parts.append({"x": b.x, "y": b.y, "vx": 0.0, "vy": 0.0, "a": a, "va": 0.0, "len": 6, "col": Neon.C.flame, "life": 0.4, "dec": 2.5})
		b.x += b.vx * dt; b.y += b.vy * dt
		if b.t == "w": b.w = minf(b.w + 260 * dt, 170)
		if b.get("dead") or b.y < -60 or b.y > G.H + 60 or b.x < -60 or b.x > G.W + 60: b.dead = 1; continue
		if LTon and b.t != "w" and Lat.latHit(b.x, b.y):
			b.dead = 1; Neon.spark(b.x, b.y, Lat.LZON[G.LT.zt].col, 2); continue
		for e in G.ens:
			if e.get("dead") or e.get("ghost"): continue
			if b.t == "w":
				if e.type == "espelho" and not e.get("open"): continue
				var inw: bool
				if b.get("lat"): inw = absf(b.x - e.x) < _jsor(e, "rx", e.r) + 10 and absf(b.y - e.y) < b.w * 0.5 + _jsor(e, "ry", e.r) * 0.7
				else: inw = absf(b.y - e.y) < _jsor(e, "ry", e.r) + 10 and absf(b.x - e.x) < b.w * 0.5 + e.r * 0.7
				if inw and not _same_in(b.hs, e):
					b.hs.append(e); hitEnemy(e, b.dmg)
				continue
			if e.get("orbN") and Foes.tankBlock(e, b):
				b.dead = 1; Neon.spark(b.x, b.y, e.col, 4); Snd.sfx("block", b.x); break
			if e.type == "espelho" and not e.get("open") and hits(e, b.x, b.y, 10):
				# 22/12/2026: o espelho devolvia TODO tiro (com tiro automático no toque virava uma chuva sem limite em cima de
				# quem estava alinhado para atirar). Agora devolve no máximo um a cada 0,45 s, mais lento; o resto só rebate e some.
				b.dead = 1
				if e.t - float(e.get("rt", -9.0)) >= 0.45 and G.ebul.size() < ebulCap():
					e.rt = e.t
					G.ebul.append({"x": b.x, "y": b.y + 6, "vx": b.vx * 0.3, "vy": absf(b.vy) * 0.22 + 130})
					Snd.sfx("reflect", b.x)
				else: Snd.sfx("block", b.x)
				Neon.spark(b.x, b.y, "#ffffff", 3); break
			if hits(e, b.x, b.y, 8 if b.t == "m" else 4):
				b.dead = 1; hitEnemy(e, b.dmg)
				if b.t == "m": G.rings.append({"x": b.x, "y": b.y, "r": 6, "vr": 240, "col": Neon.C.flame, "life": 0.7})
				break

	# ----- tiros inimigos -----
	for b in G.ebul.duplicate():
		if b.get("homing"):
			b.life -= dt
			if b.life <= 0: b.dead = 1; Neon.spark(b.x, b.y, "#ffb0ff", 4); continue
			var T = nearestPl(b.x, b.y)
			var a := atan2(b.vy, b.vx)
			var da := atan2(T.y - b.y, T.x - b.x) - a
			while da > PI: da -= 2 * PI
			while da < -PI: da += 2 * PI
			a += maxf(-1.6 * dt, minf(1.6 * dt, da))
			b.vx = cos(a) * 190; b.vy = sin(a) * 190
		b.x += b.vx * dt; b.y += b.vy * dt
		if b.y > G.H + 30 or b.y < -30 or b.x < -30 or b.x > G.W + 30 or (LTon and Lat.latHit(b.x, b.y)): b.dead = 1; continue
		if not alive: continue
		for pl in G.PL:
			if pl.gone or b.get("dead"): continue
			if pl.drones > 0:
				var blocked := false
				for i in 2:
					var dxy = droneXY(i, pl)
					if Vector2(b.x - dxy[0], b.y - dxy[1]).length() < 20: blocked = true; break
				if blocked:
					b.dead = 1; Neon.spark(b.x, b.y, POW.D.col, 4); Snd.sfx("block"); break
			var d := Vector2(b.x - pl.x, b.y - pl.y).length()
			if pl.reflect > 0 and d < pl.r * 1.9:
				b.dead = 1
				G.bul.append({"t": "r", "x": b.x, "y": b.y, "vx": absf(b.vx) * 1.4 + 200, "vy": -b.vy * 1.3, "dmg": 1} if LTon else {"t": "r", "x": b.x, "y": b.y, "vx": -b.vx * 1.3, "vy": -absf(b.vy) * 1.4 - 200, "dmg": 1})
				Snd.sfx("reflect", b.x); break
			if d < pl.r * 0.5 + 5:
				b.dead = 1; hurtWhere(func(p): return is_same(p, pl)); break

	# ----- bônus -----
	separar(G.pows, 70)
	for p in G.pows:
		var ca = Foes.canyonAt(p.y)
		if ca != null: p.x = clamp(p.x, ca[0] + 28, ca[1] - 28)
	if LTon:
		for p in G.pows:
			var la = Lat.latAt(p.x)
			if la != null: p.y = clamp(p.y, maxf(30, la[0] + 30), minf(G.H - 30, la[1] - 30))
	for p in G.pows:
		p.t += dt
		if LTon:
			p.x -= 110 * dt
			if p.x < -40: p.dead = 1
		else:
			p.y += 110 * dt
			if p.y > G.H + 40: p.dead = 1
		if p.get("dead"): continue
		var who = null
		for q in G.PL:
			if not q.gone and G.lives > 0 and Vector2(p.x - q.x, p.y - q.y).length() < q.r + 26: who = q; break
		if who:
			p.dead = 1; Snd.sfx("power"); G.P = who; collect(p.k); G.P = G.PL[0]
			var suf := ""
			if G.NP == 2: suf = Tx.t(" (as duas)") if (G.SPLIT() and p.k != "V") else Tx.f(" (J%s)", [who.idx + 1])
			G.texts.append({"x": p.x, "y": p.y - 30, "txt": Tx.t(POW[p.k].name) + suf, "col": POW[p.k].col, "life": 1.3})
			G.rings.append({"x": p.x, "y": p.y, "r": 20, "vr": 300, "col": POW[p.k].col, "life": 1.0})
	G.bul = G.bul.filter(func(b): return not b.get("dead"))
	G.ebul = G.ebul.filter(func(b): return not b.get("dead"))
	G.ens = G.ens.filter(func(e): return not e.get("dead") and not e.get("gone"))
	G.pows = G.pows.filter(func(p): return not p.get("dead"))

	if G.score > G.hi: G.hi = G.score
	if G.overT > 0:
		G.overT -= dt
		if G.overT <= 0: gameOver()

static func collect(k = null):
	if k == "V": addLife(); return
	if G.SPLIT():
		var q = G.P
		for p in G.PL: G.P = p; collect1(k)
		G.P = q
	else: collect1(k)

static func collect1(k = null):
	var P = G.P
	Fx.on_pickup(k, float(P.get("x", G.W / 2.0)), float(P.get("y", G.H * 0.8)))
	Grid.pull(float(P.get("x", G.W / 2.0)), float(P.get("y", G.H * 0.8)), 16.0, 90.0)
	if k == "T": addAmmo(P, "triple")
	if k == "R": addAmmo(P, "rapid")
	if k == "E": P.shield = mini(3, P.shield + 1)
	if k == "D": P.drones = 15
	if k == "Z": P.reflect = 8
	if k == "B": P.bombs += 1
	if k == "L": addAmmo(P, "laser")
	if k == "M": addAmmo(P, "missil")
	if k == "O": addAmmo(P, "onda")

static func firePlayer(dt = null):
	var P = G.P
	if P.weapon == "laser":
		P.lasering = true; useAmmo(P, "laser", dt); useMods(P, dt * 6); return
	if P.cool > 0: return
	var w = P.weapon
	var n0 := G.bul.size()
	fireShot()
	if G.LT.get("on"): Lat.latRot(n0)
	useMods(P, 1)
	if w != "base": useAmmo(P, w, 1)

static func fireShot():
	var P = G.P
	var fast: bool = P.rapid > 0
	if P.weapon == "missil":
		P.cool = 0.22 if fast else 0.34
		for s in [-1, 1]: G.bul.append({"t": "m", "x": P.x + s * 26, "y": P.y, "vx": s * 260.0, "vy": -240.0, "dmg": 2, "life": 3.0})
		if P.triple > 0: G.bul.append({"t": "m", "x": P.x, "y": P.y - 30, "vx": 0.0, "vy": -400.0, "dmg": 2, "life": 3.0})
		Snd.sfx("missile", P.x); return
	if P.weapon == "onda":
		P.cool = 0.2 if fast else 0.3
		var angs0 := [-0.3, 0.0, 0.3] if P.triple > 0 else [0.0]
		for a in angs0: G.bul.append({"t": "w", "x": P.x, "y": P.y - 30, "vx": sin(a) * 720, "vy": -cos(a) * 720, "dmg": 1.5, "w": 40.0, "hs": []})
		Snd.sfx("onda", P.x); return
	P.cool = 0.085 if fast else 0.16
	var angs := [-0.17, 0.0, 0.17] if P.triple > 0 else [0.0]
	for a in angs: G.bul.append({"t": "b", "x": P.x + sin(a) * 12, "y": P.y - 30, "vx": sin(a) * 1150, "vy": -cos(a) * 1150, "dmg": 1})
	Snd.sfx("shot", P.x)

# ======================= HUD =======================
## linhas do HUD com a munição da arma atual e dos modificadores (de baixo para cima no 2D)
static func armasHud(q = null):
	var out := []
	if q.rapid > 0: out.append([Tx.f("Rápido %s", [fmtAmmo(q, "rapid")]), q.rapid, AMMO.rapid.max, POW.R.col])
	if q.triple > 0: out.append([Tx.f("Triplo %s", [fmtAmmo(q, "triple")]), q.triple, AMMO.triple.max, POW.T.col])
	if q.weapon != "base": out.append([Tx.t(WEAP[q.weapon]) + " " + fmtAmmo(q, q.weapon), q.ammo[q.weapon], AMMO[q.weapon].max, wcol(q.weapon)])
	return out

static func bombHud(x = null, y = null, n = null, col = null, al = null):
	var ix: float = x - 62 if al == "right" else x + 12
	Neon.neon(col, 2, func():
		Cx.move_to(ix + 11, y + 2); Cx.arc(ix, y + 2, 11, 0, TAU)
		Cx.move_to(ix + 7, y - 7)
		for i in range(1, 9):  # quadraticCurveTo(ix+12,y-16, ix+18,y-13)
			var t := i / 8.0; var u := 1.0 - t
			Cx.line_to(u * u * (ix + 7) + 2 * u * t * (ix + 12) + t * t * (ix + 18), u * u * (y - 7) + 2 * u * t * (y - 16) + t * t * (y - 13)))
	Neon.glow_text("×" + str(n), x if al == "right" else ix + 18, y + 3, 22, col, "right" if al == "right" else "left")

static func bar(label = null, v = null, max = null, col = null, y = null, rt = null):
	var lx: float = G.W - 34 if rt else 34.0
	var bx: float = G.W - 280 if rt else 150.0
	Neon.glow_text(label, lx, y, 14, col, "right" if rt else "left")
	var oa := Cx.alpha
	Cx.alpha = 0.85; Cx.fill_rect(bx, y - 3, maxf(0, float(v) / max) * 130, 6, col)
	Cx.alpha = 0.3; Cx.fill_rect(bx, y - 3, 130, 6, col)
	Cx.alpha = oa

static func livesHud():
	if not G.SPLIT():
		Neon.neon_sh(Neon.C.player, 2, Neon.SH.player, G.W - 112, 42, 15, 0)
		Neon.glow_text("×" + str(G.lives), G.W - 90, 43, 26, Neon.C.player, "left")
		return
	for p in G.PL:
		var x: float = G.W - 112 - (1 - p.idx) * 124
		var a := 1.0 if p.lv > 0 else 0.35
		Neon.neon_sh(p.col, 2, Neon.SH.player, x, 42, 15, 0, a)
		Cx.alpha = a; Neon.glow_text("×" + str(p.lv), x + 22, 43, 26, p.col, "left"); Cx.alpha = 1

# ======================= desenho =======================
static func draw(dtStars = null):
	var ds: float = _dtStars if dtStars == null else float(dtStars)
	_dtStars = 0.0
	Cx.reset()
	Grid.frame()
	if not Bg.backdrop(): Cx.fill_rect(-60, -60, G.W + 120, G.H + 120, "#000000")   # Bg: fundo por shader atrás do Stage
	var sx :=(randf() - 0.5) * 28 * G.shake if G.shake > 0 else 0.0
	var sy := (randf() - 0.5) * 28 * G.shake if G.shake > 0 else 0.0
	Cx.translate(sx, sy)
	_draw_world(ds)
	if not (G.V3.get("on") and G.state != "menu"): Fx.draw_front()
	# frameBody: qps e erro (fora do jogo)
	Cx.reset()
	if G.state != "play": Neon.glow_text(Tx.f("%s qps", [roundi(fpsM)]) + (Tx.t(" · leve") if G.LEVE else ""), G.W - 20, G.H - 16, 12, "#9ffcff88", "right")
	if errT > 0: Neon.glow_text(Tx.f("erro: %s", [errMsg]), 20, G.H - 16, 12, "#ff5a7a", "left")
	Trans.draw()

static func _draw_world(dtStars: float) -> void:
	if G.V3.get("on") and G.state != "menu": S3.draw3d(); return
	var LTon: bool = bool(G.LT.get("on"))
	Bg.draw_stars(dtStars, LTon)   # estrelas (nível 0 = idêntico ao antigo) — game/bg.gd
	if G.state == "menu": return
	if LTon: Lat.drawLat()
	else: Foes.drawZoneBg(dtStars / 1.6)
	var C = Neon.C; var SH = Neon.SH

	for p in G.pows:
		var c = POW[p.k].col
		if Look.on(): Look.powerup(p, c); continue
		var pul := 1 + sin(p.t * 6) * 0.08
		Neon.neon_sh(c, 2.5, SH.ring, p.x, p.y, 22 * pul, p.t)
		Neon.glow_text(Tx.letra(p.k), p.x, p.y + 1, 22, c, "center")
	# raios dos laseristas
	Foes.drawLaserRays()
	if G.ebul.size() and Look.on(): Look.enemy_bullets(G.ebul)
	elif G.ebul.size():
		Neon.neon(C.ebul, 2.5, func():
			for b in G.ebul:
				if not b.get("homing"): Cx.move_to(b.x + 7, b.y); Cx.arc(b.x, b.y, 7, 0, TAU))
	var hb: Array = G.ebul.filter(func(b): return b.get("homing"))
	if hb.size():
		Neon.neon("#ffb0ff", 2.5, func():
			for b in hb:
				var r := 11 + sin(G.time * 10) * 2
				Cx.move_to(b.x + r, b.y); Cx.arc(b.x, b.y, r, 0, TAU)
				Cx.move_to(b.x + 4, b.y); Cx.arc(b.x, b.y, 4, 0, TAU))
	var pb: Array = G.bul.filter(func(b): return b.t == "b" or b.t == "d")
	if pb.size() and Look.on(): Look.player_bullets(pb, C.pbul, C.player)
	elif pb.size():
		Neon.neon(C.pbul, 3, func():
			for b in pb:
				var l: float = (14.0 if b.t == "d" else 22.0) / Vector2(b.vx, b.vy).length()
				Cx.move_to(b.x, b.y); Cx.line_to(b.x - b.vx * l, b.y - b.vy * l))
	var rb: Array = G.bul.filter(func(b): return b.t == "r")
	if rb.size():
		Neon.neon(POW.Z.col, 3, func():
			for b in rb: Cx.move_to(b.x + 6, b.y); Cx.arc(b.x, b.y, 6, 0, TAU))
	if Look.on(): Look.missile_flames(G.bul)
	for b in G.bul:
		if b.t == "m": Neon.neon_sh(C.flame, 2, SH.missile, b.x, b.y, 11, atan2(b.vy, b.vx) + PI / 2)
		elif b.t == "w":
			var a := atan2(b.vy, b.vx); var hw: float = b.w / 2
			var cx: float = b.x - cos(a) * hw * 0.2; var cy: float = b.y - sin(a) * hw * 0.2
			Neon.neon(POW.O.col, 3.5, func():
				var rot := a + PI / 2
				for i in 13:
					var t := -PI * 0.5 - 0.9 + 1.8 * i / 12.0
					var v := Vector2(cos(t) * hw, sin(t) * hw * 0.45).rotated(rot)
					if i == 0: Cx.move_to(cx + v.x, cy + v.y)
					else: Cx.line_to(cx + v.x, cy + v.y), maxf(0.3, 1 - b.w / 260))
	# inimigos
	for e in G.ens:
		if e.type != "boss": Foes.drawEnemy(e); continue
		Foes.drawZExtras(e)
		Boss.drawBoss(e)   # casco, detalhes, escudos orbitais e raios da nave-mãe (game/bosses.gd + game/boss_art.gd)
	S3.drawPortal2d()
	# jogador
	for g in G.ghosts: Neon.neon_sh(_jsor(g, "col", C.player), 2, Lat.plShape(), g.x, g.y, 30, g.rot, g.life * 1.6)
	for P in G.PL:
		if P.gone or G.lives <= 0: continue
		if P.lasering:
			var w := 7 + sin(G.time * 50) * 2
			Neon.neon(C.laserP, w, func():
				if LTon: Cx.move_to(P.x + 30, P.y); Cx.line_to(G.W + 20, P.y)
				else: Cx.move_to(P.x, P.y - 30); Cx.line_to(P.x, -20))
		if Look.on():
			Look.player(P, LTon)
			if G.NP == 2: Neon.glow_text(str(P.idx + 1), P.x, P.y + P.r + 26, 15, P.col, "center")
		elif not (P.inv > 0 and int(floor(G.time * 14)) % 2):
			var fl := 1.2 + randf() * 0.35
			Neon.neon(C.flame, 2.5, func():
				var c := cos(P.rot); var s := sin(P.rot)
				var pt := func(x: float, y: float) -> Vector2: return Vector2(P.x + (x * c - y * s) * P.r, P.y + (x * s + y * c) * P.r)
				var q: Vector2 = pt.call(-0.17, 0.85); Cx.move_to(q.x, q.y)
				q = pt.call(0.0, 0.85 + fl * (1.4 if P.dash > 0 else 0.55)); Cx.line_to(q.x, q.y)
				q = pt.call(0.17, 0.85); Cx.line_to(q.x, q.y))
			Neon.neon_sh(P.col, 3, Lat.plShape(), P.x, P.y, P.r, P.rot)
			if G.NP == 2: Neon.glow_text(str(P.idx + 1), P.x, P.y + P.r + 26, 15, P.col, "center")
		if Look.on(): Look.shield(P, int(P.shield), POW.E.col)
		else:
			for i in int(P.shield):
				Neon.neon(POW.E.col, 2, func(): Cx.arc(P.x, P.y, P.r * 1.45 + i * 9, 0, TAU), 0.85 - i * 0.2)
		if P.reflect > 0:
			Neon.neon_sh(POW.Z.col, 2, SH.hexa, P.x, P.y, P.r * 1.9, G.time * 1.5, ((0.4 if int(floor(G.time * 10)) % 2 else 1.0) if P.reflect < 2 else 0.9))
		if P.drones > 0:
			for i in 2:
				var dxy = droneXY(i, P)
				Neon.neon_sh(POW.D.col, 2.5, SH.drone, dxy[0], dxy[1], 13, G.time * 4, 0.4 if (P.drones < 2 and int(floor(G.time * 10)) % 2) else 1.0)
	var glow: float = float(G.cfg.glow); var line: float = float(G.cfg.line)
	for p in G.parts:
		var c: float = cos(p.a) * p.len / 2; var s: float = sin(p.a) * p.len / 2
		Cx.begin_path(); Cx.move_to(p.x - c, p.y - s); Cx.line_to(p.x + c, p.y + s)
		Cx.alpha = maxf(0, p.life) * 0.25 * minf(1, glow); Cx.stroke(p.col, 9 * line)   # brilho também no leve (é só um traço)
		Cx.alpha = maxf(0, p.life); Cx.stroke(p.col, 2.5 * line)
	Cx.alpha = 1; Cx.begin_path()
	for r in G.rings: Neon.neon(r.col, 2, func(): Cx.arc(r.x, r.y, r.r, 0, TAU), maxf(0, minf(1, r.life)))
	for t in G.texts:
		Cx.alpha = minf(1, t.life * 1.5); Neon.glow_text(t.txt, t.x, t.y, 24, t.col, "center")
	Cx.alpha = 1

	# HUD
	Neon.glow_text(str(G.score).pad_zeros(6), 34, 40, 34, "#ffe14a", "left")
	Neon.glow_text(Tx.f("RECORDE %s", [G.hi]), 34, 78, 16, "#ffe14aaa", "left")
	if LTon:
		var lz = Lat.LZON[G.LT.zt]
		Neon.glow_text(Tx.t("TRAVESSIA"), 34, 108, 20, "#9ffcff", "left")
		Neon.glow_text(Tx.f("ZONA %s", [G.zone + 1]) + " · " + Tx.t(lz.nome), 34, 132, 13, lz.col, "left")
	else:
		var Z = Foes.ZONES[G.zone % 4]
		Neon.glow_text(Tx.f("ONDA %s", [G.wave]), 34, 108, 20, "#9ffcff", "left")
		Neon.glow_text(Tx.f("ZONA %s", [G.zone + 1]) + " · " + Tx.t(Z.nome), 34, 132, 13, Z.col, "left")
	livesHud()
	for P in G.PL:
		var rt: bool = P.idx == 1
		var lx: float = G.W - 34 if rt else 34.0
		var al := "right" if rt else "left"
		var yy := G.H - 34
		bombHud(lx, yy, P.bombs, P.col if G.NP == 2 else "#ffffff", al); yy -= 34
		for row in armasHud(P): bar(row[0], row[1], row[2], row[3], yy, rt); yy -= 26
		if P.drones > 0: bar(Tx.t("Drones"), P.drones, 15, POW.D.col, yy, rt); yy -= 26
		if P.reflect > 0: bar(Tx.t("Refletor"), P.reflect, 8, POW.Z.col, yy, rt); yy -= 26
	var boss = null
	for e in G.ens:
		if e.type == "boss": boss = e; break
	if boss:
		var nar := G.W < 900
		var bw: float = G.W - 68 if nar else minf(600, G.W * 0.5)
		var bx: float = 34.0 if nar else G.W / 2 - bw / 2
		var by: float = 140.0 if nar else 70.0
		Neon.glow_text(Tx.nave(str(boss.get("nome", ""))) + (Tx.t(" — FÚRIA") if boss.get("fury") else ""), bx + bw, by + 34, 15, boss.col, "right")
		Neon.neon(boss.col, 2, func(): Cx.rect(bx, by, bw, 14))
		Cx.alpha = 0.8; Cx.fill_rect(bx + 3, by + 3, (bw - 6) * maxf(0, float(boss.hp) / boss.maxhp), 8, boss.col); Cx.alpha = 1
	# banner de onda/zona/nave-mãe (G.banner*): desenhado pelo Trans.draw (cartões animados)
	if G.flash > 0:
		Cx.set_transform_identity()
		Cx.fill_rect(0, 0, G.W, G.H, Color(1, 1, 1, minf(0.45, G.flash * 0.5)))

# ======================= laço =======================
static func frame(dt: float) -> void:
	var raw := dt
	frameBody(minf(0.1, dt), raw)

static func frameBody(dt = null, raw = null):
	if raw > 0 and raw < 0.5:
		fpsM += (1.0 / raw - fpsM) * 0.05
		if G.state == "play" and G.cfg.perf == "auto" and not G.LEVE:
			# 20/12/2026: bem mais paciente antes do MODO LEVE — 25 s de carência na partida,
			# janelas de 300 quadros, só se ficar abaixo de ~25 qps (40 ms) em 3 janelas seguidas
			perfPlay += raw
			if perfPlay > 25.0:
				perfAcc += raw; perfN += 1
				if perfN >= 300:
					perfRuim = perfRuim + 1 if perfAcc / perfN > 0.040 else 0
					if perfRuim >= 3:
						G.LEVE = true; resize()
						G.texts.append({"x": G.W / 2, "y": G.H * 0.4, "txt": Tx.t("MODO LEVE"), "col": "#9ffcff", "life": 1.6})
					perfAcc = 0; perfN = 0
	if G.state == "play":
		var n := maxi(1, int(ceil(dt / 0.0334 - 0.01)))
		for i in n: update(dt / n)
	else: Snd.engines_off()
	if G.state != "pause":
		Neon.updateFx(dt); Fx.update(dt)
	Trans.update(dt)
	Inp.getPad()
	if Inp.cfgOpen: Inp.pollCtl(dt)
	else:
		var pads = Inp.getPads()
		if pads == null: pads = []
		for i in mini(2, pads.size()):
			var gp = pads[i]
			var st = Inp.actEdge(gp, "pause", "m" + str(i)); var fi = Inp.actEdge(gp, "fire", "m" + str(i))
			var n: int = G.NP if G.state == "over" else (2 if i == 1 else 1)
			var pronto: bool = _now() - G.stT > 900  # evita pular a tela sem querer
			if st:
				if G.state == "play": setState("pause")
				elif G.state == "pause": setState("play")
				elif G.state == "cont":
					if pronto: doContinue()
				elif G.state == "rank": setState("menu")
				elif not Inp.cfgOpen and (G.state != "over" or pronto): newGame(n)
				break
			# A/X do joystick 1 já clica o botão com foco nos menus (navegação do Godot): aqui só o joystick 2
			if fi and i == 1:
				if G.state == "cont" and pronto: doContinue(); break
				if G.state == "menu" or (G.state == "over" and pronto): newGame(n); break
	if errT > 0: errT -= dt if dt else 0.016
	_dtStars = 0.0 if G.state == "pause" else (dt * 1.6 if G.state == "play" else dt)

static func resize():
	if G.ci == null or not G.ci.is_inside_tree(): return
	var r := G.ci.get_viewport_rect().size
	if r.y > 0: G.W = r.x * (G.H / r.y)
	G.S = 1.0

# ======================= estados =======================
static func setState(s = null):
	G.state = s; G.stT = _now()
	Ui.on_state(s)
	if s == "menu": Snd.music_mode("menu")
	if s == "pause": Snd.music_stop(); Snd.set_laser(false)
	if s == "play": Inp.ptr.active = false; Snd.music_start()
	if s == "over": Snd.music_mode("menu")
	if s == "cont": Snd.music_stop(); Snd.set_laser(false)

# ---- continues (modo fácil) ----
static func gameOver():
	if G.conts > 0: showCont(); return
	Ui.finalOver()

static func showCont():
	## o Ui preenche contPts/contTxt (score, onda, VIDAS_F, conts) e chama Core.setState("cont")
	Ui.show_cont()

static func doContinue():
	if G.state != "cont": return
	G.conts -= 1; G.contUsed += 1
	for p in G.PL:
		p.gone = 0 if (G.V3.get("on") and p.idx > 0) else 0.01
		p.bombs = maxi(p.bombs, 3 if G.cfg.easy else 2); p.lv = G.VIDAS_F
	if G.SPLIT(): sumLives()
	else: G.lives = G.VIDAS_F
	G.overT = 0; G.ebul = []
	if G.V3.get("on"): G.V3.orbs = []
	G.texts.append({"x": G.W / 2, "y": G.H * 0.35, "txt": Tx.t("CONTINUE"), "col": "#6cff5a", "life": 2.0})
	setState("play")

# ======================= início =======================
static func boot(main: Node) -> void:
	_main = main
	if main.has_node("UI"): Ui.build(main.get_node("UI"))
	G.P = {"x": 0.0, "y": 0.0, "r": 30, "rot": 0.0, "gone": 1, "bombs": 0, "dcool": 0.0, "weapon": "base", "ammo": {"laser": 0.0, "missil": 0.0, "onda": 0.0},
		"shield": 0, "reflect": 0.0, "drones": 0.0, "inv": 0.0, "triple": 0.0, "rapid": 0.0, "dash": 0.0, "idx": 0, "col": G.PCOL[0], "vx": 0.0, "vy": 0.0, "lasering": false}
	G.PL = [G.P]
	G.bul = []; G.ebul = []; G.ens = []; G.parts = []; G.rings = []; G.pows = []; G.texts = []; G.ghosts = []
	G.lives = 0; G.wave = 0; G.score = 0
	Ui.syncUI()
	setState("menu")
	# testes (como os ?onda= ?fase= ?j= do original): --play --j=2 --onda=N --fase=3d --zona=N --fase=lateral --facil
	var qs := {}
	for a in OS.get_cmdline_user_args():
		for part in str(a).trim_prefix("--").split("&"):
			var kv := part.trim_prefix("--").split("=", true, 1)
			qs[kv[0]] = kv[1] if kv.size() > 1 else "1"
	if qs.has("facil"): G.cfg.easy = true
	var j := 2 if qs.get("j") == "2" else 1
	if qs.has("onda"):
		newGame(j); G.wave = maxi(1, int(qs.onda)) - 1; G.zone = -1; nextWave()
	elif qs.get("fase") == "3d":
		var z := maxi(1, int(qs.get("zona", "1")) if int(qs.get("zona", "1")) else 1)
		newGame(j); G.wave = 15 * z; G.zone = z - 1; G.waveQ = []; G.ens = []; S3.start3d()
	elif qs.get("fase") == "lateral":
		var z2 := maxi(0, (int(qs.get("zona", "1")) if int(qs.get("zona", "1")) else 1) - 1)
		newGame(j); G.wave = 15 * z2 + 10; G.zone = z2; Snd.M.zone = z2; G.waveQ = []; G.ens = []; Foes.initZone(z2); Lat.startLat()
	elif qs.has("play"):
		newGame(j)


# ======================= densidade da tela (versão Google Play) =======================
# Tela estreita (celular em pé, largura ~400) tolera menos coisas ao mesmo tempo que deitada (1600).
static func _narrow() -> float: return clampf((G.W - 450.0) / 1000.0, 0.0, 1.0)   # 0 = em pé, 1 = deitada
static func foeCap() -> int: return int(round(lerpf(7.0, 13.0, _narrow())))
static func ebulCap() -> int: return int(round(lerpf(26.0, 46.0, _narrow())))   # 22/12/2026: era 32–60 (tela nunca sobrecarregada)
## inimigos que contam para o limite: não contam a formação (crab), gomos da serpente e naves-mãe
static func busyFoes() -> int:
	var n := 0
	for e in G.ens:
		var t = e.get("type")
		if t != "crab" and t != "seg" and t != "boss" and not e.get("dead"): n += 1
	return n
## onda usada nas fórmulas de velocidade/cadência: cresce normal até 30 e depois bem devagar
static func waveEff(n = null) -> float:
	var w: float = waveDif(G.wave) if n == null else float(n)
	return w if w <= 30.0 else 30.0 + (w - 30.0) * 0.3

## Onda "de dificuldade" (22/12/2026): cada zona recomeça mais leve que o fim da anterior e cresce de novo, em vez de
## tudo crescer com o número absoluto da onda (a Nebulosa, ondas 31–45, chegava com tudo no máximo desde a 1ª onda).
## Zona 1 = igual à onda; zona 2 começa em 9, zona 3 (Nebulosa, inimigos mais chatos) em 6, zona 4 em 11; da 5ª em diante +4 por zona.
const ZDIF := [0, 8, 5, 10]
static func waveDif(n = null) -> float:
	var w: int = maxi(1, int(G.wave if n == null else n))
	var z := G.zoneOf(w)
	return float(w - 15 * z + ZDIF[mini(z, 3)] + maxi(0, z - 3) * 4)

static var densOn := "--densidade" in OS.get_cmdline_user_args()
static var _dt := 0.0
static var _mx := [0, 0]
static func _dens(dt: float) -> void:
	_mx[0] = max(_mx[0], busyFoes()); _mx[1] = max(_mx[1], G.ebul.size())
	_dt += dt
	if _dt >= 5.0:
		print("DENS onda=%d W=%d inimigos_max=%d tiros_max=%d (limites %d/%d)" % [G.wave, int(G.W), _mx[0], _mx[1], foeCap(), ebulCap()])
		_dt = 0.0; _mx = [0, 0]

static var postBoss := 0.0
