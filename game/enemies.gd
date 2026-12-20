class_name Foes
## Inimigos comuns das zonas 2D, zonas/cenários, cânion, ondas por zona
## (spawn, spawnFormation, spawnZ, updateZ, drawZExtras, killZ, eshoot, eaim, mineBurst, tankBlock).
## Porte fiel de tools/original_index.html (linhas 559-658, 688-716, 864-866, 913, e partes de update()/draw()).
## As formas/cores das zonas (linhas 582-596) moram em Neon.SH / Neon.C.
##
## Para o Core:
##   Foes.updateEnemy(e, dt, alive)  -> corpo do switch(e.type) do laço de inimigos de update() (sem 'boss' e sem e.lt)
##   Foes.drawLaserRays()            -> raios dos laseristas (no draw() original: logo depois dos bônus, antes dos tiros inimigos)
##   Foes.drawEnemy(e)               -> corpo do laço "inimigos" do draw(): drawZExtras + casco + escudos orbN + e.beams
##                                      (serve para qualquer inimigo, inclusive laterais e.lt; para boss chama Boss.drawBossDeco)
##   Foes.drawZoneBg(dt)             -> cenário da zona (o original chama com dtStars/1.6). As estrelas NÃO estão aqui (ficam no draw()).

# ---------------- zonas ----------------
static var ZONES := [
	{"nome": "Órbita", "col": "#29f3ff", "star": "200,240,255"},
	{"nome": "Cinturão de Asteroides", "col": "#ff9a3c", "star": "255,225,195"},
	{"nome": "Nebulosa", "col": "#c47dff", "star": "235,215,255"},
	{"nome": "Cânion", "col": "#6cff5a", "star": "215,255,225"}]

static var ZPOOL := [
	[["zig", 1, 3], ["diver", 1, 3], ["gunner", 2, 2], ["mine", 2, 2], ["split", 3, 2], ["serpent", 4, 1], ["tank", 6, 1], ["laser", 7, 1]],
	[["rocha", 1, 4], ["cometa", 1, 3], ["orbitador", 2, 2], ["zig", 1, 2], ["diver", 1, 2], ["gunner", 3, 1], ["mine", 4, 1], ["tank", 7, 1]],
	[["fantasma", 1, 3], ["medusa", 1, 3], ["espelho", 2, 2], ["diver", 1, 2], ["split", 2, 1], ["serpent", 4, 1], ["laser", 6, 1]],
	[["helice", 1, 4], ["barco", 1, 3], ["ponte", 2, 1], ["zig", 1, 2], ["gunner", 2, 1], ["tank", 5, 1], ["laser", 6, 1]]]

const ZONE_TYPES := ["rocha", "cometa", "orbitador", "fantasma", "medusa", "espelho", "helice", "barco", "ponte"]

static func sh(name: String) -> Array:
	return Neon.SH.get(name, [[[0.0, -1.0], [1.0, 0.0], [0.0, 1.0], [-1.0, 0.0]]])

static func col(name: String) -> String:
	return str(Neon.C.get(name, "#ffffff"))

static func _clamp(v: float, a: float, b: float) -> float:
	return maxf(a, minf(b, v))   # mesma ordem do clamp do JS: max(a, min(b, v))

static func _D() -> float: return G.D()

# ---------------- rochas / cenário ----------------
static func rockPoly(n = null, j = null):
	var out := []
	for i in int(n):
		var a: float = float(i) / n * TAU
		var r: float = 1.0 - j / 2.0 + randf() * j
		out.append([cos(a) * r, sin(a) * r])
	return out

static func mkBgRock(y = null):
	return {"x": randf(), "y": float(y), "r": 18 + randf() * 70, "rot": randf() * 6, "vr": (randf() - 0.5) * 0.4, "v": 18 + randf() * 40, "sh": [rockPoly(9, 0.5)]}

static func initZone(z = null):
	var t: int = int(z) % 4
	G.bgRocks = []
	G.cany = null
	if t == 1:
		for i in 14: G.bgRocks.append(mkBgRock(randf() * G.H))
	if t == 3: initCanyon()

# cânion (homenagem ao River Raid): margens que andam com a tela; encostar machuca
static func initCanyon():
	if G.W < 700:
		G.cany = null
		return
	G.cany = {"rows": [], "mid": G.W / 2.0, "half": G.W * 0.4, "n": 0, "dm": 0.0, "dh": 0.0}
	var y: float = G.H + 60
	while y > -120:
		G.cany.rows.append(newCanyonRow(y))
		y -= 60

static func newCanyonRow(y = null):
	var c: Dictionary = G.cany
	var bossOn := false
	for e in G.ens:
		if e.get("type") == "boss":
			bossOn = true
			break
	var minH: float = maxf(240.0, G.W * (0.43 if bossOn else 0.27))
	var maxH: float = G.W * 0.46
	c.n += 1
	c.dh = c.dh * 0.85 + (randf() - 0.5) * 14 + (6 if bossOn else 0)
	c.dm = c.dm * 0.88 + (randf() - 0.5) * 16
	c.half = _clamp(c.half + c.dh, minH, maxH)
	if c.half == minH or c.half == maxH: c.dh *= -0.5
	var m0: float = c.mid
	c.mid = _clamp(c.mid + c.dm, c.half + 20, G.W - c.half - 20)
	if c.mid != m0 + c.dm: c.dm *= -0.5
	return {"y": float(y), "l": c.mid - c.half, "r": c.mid + c.half, "n": c.n}

static func updateCanyon(dt = null):
	if not G.cany: return
	var v := 130.0
	for r in G.cany.rows: r.y += v * dt
	G.cany.rows = G.cany.rows.filter(func(r): return r.y < G.H + 130)
	if G.cany.rows.is_empty(): G.cany.rows.append(newCanyonRow(G.H + 60))
	while G.cany.rows.back().y > -60:
		G.cany.rows.append(newCanyonRow(G.cany.rows.back().y - 60))

static func canyonAt(y = null):
	if not G.cany: return [0.0, G.W]
	var R: Array = G.cany.rows
	for i in R.size() - 1:
		var a = R[i]
		var b = R[i + 1]
		if a.y >= y and b.y <= y:
			var den: float = a.y - b.y
			if den == 0: den = 1
			var t: float = (a.y - y) / den
			return [a.l + (b.l - a.l) * t, a.r + (b.r - a.r) * t]
	return [R[R.size() - 1].l, R[R.size() - 1].r]

static func drawZoneBg(dt = null):
	if dt == null: dt = 0.0
	var t: int = G.zone % 4
	if t == 1:
		for r in G.bgRocks:
			r.y += r.v * dt
			r.rot += r.vr * dt
			if r.y > G.H + 100: r.merge(mkBgRock(-100), true)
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
		updateCanyon(dt)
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

# ---------------- inimigos das zonas ----------------
static func spawnZ(type = null, e = null):
	var W: float = G.W
	var wave: float = Core.waveEff()   # velocidades: cresce devagar depois da onda 30
	match type:
		"rocha":
			e.merge({"r": 50, "hp": 4, "col": col("rocha"), "pts": 100, "size": 2, "vx": (randf() - 0.5) * 80, "vy": 70 + randf() * 60 + wave,
				"vr": (randf() - 0.5) * 1.5, "sh": [rockPoly(10, 0.45)]}, true)
		"cometa":
			e.merge({"r": 18, "hp": 1, "col": col("cometa"), "pts": 120, "vx": (-1.0 if randf() < 0.5 else 1.0) * (150 + randf() * 150),
				"vy": 340.0 + wave * 4, "trail": [], "sh": sh("cometa")}, true)
		"orbitador":
			e.merge({"r": 24, "hp": 2, "col": col("orbitador"), "pts": 200, "ph": "in", "cx": e.x, "cy": 200 + randf() * 180, "R": 110, "fire": 1.0,
				"sh": sh("orbitador")}, true)
			e.cx = _clamp(e.cx, 160, W - 160)
			e.x = e.cx
		"fantasma":
			e.merge({"r": 30, "hp": 3, "col": col("fantasma"), "pts": 250, "ty": 120 + randf() * 220, "vis": 1.0, "fire": 0.7, "sh": sh("fantasma")}, true)
		"medusa":
			e.merge({"r": 34, "hp": 4, "col": col("medusa"), "pts": 300, "vy": 55.0, "x0": e.x, "fire": 1.5, "sh": sh("medusa")}, true)
		"espelho":
			e.merge({"r": 32, "hp": 4, "col": col("espelho"), "pts": 350, "ty": 120 + randf() * 200, "open": false, "ot": 2.6, "sh": sh("espelho")}, true)
		"helice":
			var s := -1.0 if randf() < 0.5 else 1.0
			e.merge({"r": 30, "hp": 2, "col": col("helice"), "pts": 150, "x": W + 60 if s < 0 else -60.0, "y": 140 + randf() * 300,
				"vx": -s * (150 + wave * 3), "fire": 1.2, "sh": sh("helice")}, true)
		"barco":
			e.merge({"r": 26, "hp": 3, "col": col("barco"), "pts": 200, "vy": 95.0, "x0": e.x, "fire": 1.5, "sh": sh("barco")}, true)
		"ponte":
			var lr = canyonAt(-40)
			var l: float = lr[0]
			var r: float = lr[1]
			var hr: float = (r - l) / 2.0
			var ry: float = 22.0 / hr
			var shp := [[[-1.0, -ry], [1.0, -ry], [1.0, ry], [-1.0, ry]]]
			var n: int = maxi(4, int(round(hr / 45.0)))
			for i in n:
				var x0: float = -1.0 + i * 2.0 / n
				var x1: float = x0 + 2.0 / n
				shp.append([[x0, ry], [(x0 + x1) / 2.0, -ry]])
				shp.append([[(x0 + x1) / 2.0, -ry], [x1, ry]])
			e.merge({"x": (l + r) / 2.0, "y": -40.0, "r": hr, "ry": 22, "hp": 5 + wave * 0.08, "col": col("ponte"), "pts": 500, "vy": 130.0, "sh": shp}, true)

static func updateZ(e = null, dt = null, alive = null):
	var P: Dictionary = G.P
	var W: float = G.W
	match e.type:
		"rocha":
			e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt
			if (e.x < e.r and e.vx < 0) or (e.x > W - e.r and e.vx > 0): e.vx *= -1
			return true
		"cometa":
			e.trail.push_front([e.x, e.y])
			if e.trail.size() > 14: e.trail.resize(14)
			e.x += e.vx * dt; e.y += e.vy * dt
			e.rot = -atan2(e.vx, e.vy)
			if (e.x < 20 and e.vx < 0) or (e.x > W - 20 and e.vx > 0): e.vx *= -1
			return true
		"orbitador":
			e.rot += dt * 4
			if e.ph == "in":
				e.y += 220 * dt
				if e.y >= e.cy - e.R:
					e.ph = "orb"; e.a = -PI / 2; e.t0 = e.t
			elif e.ph == "orb":
				e.a += dt * 2.4
				e.x = e.cx + cos(e.a) * e.R; e.y = e.cy + sin(e.a) * e.R
				e.fire -= dt
				if e.fire <= 0 and alive:
					e.fire = 1.4 / _D(); eaim(e.x, e.y, 330)
				if e.t - e.t0 > 4:
					e.ph = "go"
					var a := atan2(P.y - e.y, P.x - e.x)
					e.vx = cos(a) * 540; e.vy = sin(a) * 540
					Snd.sfx("dash")
			else:
				e.x += e.vx * dt; e.y += e.vy * dt
			return true
		"fantasma":
			var p: float = fmod(e.t, 4.0)
			e.vis = 1.0 if p < 2 else (1 - (p - 2) / 0.5 if p < 2.5 else (0.07 if p < 3.6 else (p - 3.6) / 0.4))
			e.ghost = e.vis < 0.5
			if e.t > 16: e.y += 220 * dt
			elif e.y < e.ty: e.y += 150 * dt
			else: e.x += sin(e.t * 1.5) * 80 * dt
			if p >= 2.5 and not e.get("moved"):
				e.moved = 1
				var lr = canyonAt(e.y)
				e.x = lr[0] + 80 + randf() * maxf(10.0, lr[1] - lr[0] - 160)
			if p < 2.5: e.moved = 0
			if not e.ghost:
				e.fire -= dt
				if e.fire <= 0 and alive:
					e.fire = 0.8 / _D(); eaim(e.x, e.y + 20, 330)
			return true
		"medusa":
			e.y += (170.0 if e.t > 14 else e.vy) * dt
			e.x = e.x0 + sin(e.t * 0.8) * 90
			e.fire -= dt
			if e.fire <= 0 and alive:
				e.fire = 2.6 / _D()
				G.ebul.append({"x": e.x, "y": e.y + e.r, "vx": 0.0, "vy": 170.0, "homing": true, "life": 4.5})
				_tone(300, 120, 0.3, "sine", 0.05)
			return true
		"espelho":
			if e.t > 15: e.y += 180 * dt
			elif e.y < e.ty: e.y += 160 * dt
			else: e.x += sin(e.t * 0.9) * 70 * dt
			e.ot -= dt
			if e.ot <= 0:
				e.open = not e.open
				e.ot = 1.4 if e.open else 2.6
				if e.open and alive:
					var a := atan2(P.y - e.y, P.x - e.x)
					for d in [-0.25, 0.0, 0.25]: eshoot(e.x, e.y + 20, a + d, 320)
					Snd.sfx("eshot")
			e.rot = sin(e.t * 20) * 0.05 if e.open else 0.0
			return true
		"helice":
			e.x += e.vx * dt
			e.y += sin(e.t * 2) * 30 * dt
			e.fire -= dt
			if e.fire <= 0 and alive and e.x > 40 and e.x < W - 40:
				e.fire = 2 / _D(); eaim(e.x, e.y + 20, 320)
			if (e.vx > 0 and e.x > W + 80) or (e.vx < 0 and e.x < -80): e.gone = 1
			return true
		"barco":
			e.y += e.vy * dt
			var lr = canyonAt(e.y)
			e.x = _clamp(e.x0 + sin(e.t * 0.9) * 70, lr[0] + 40, lr[1] - 40)
			e.fire -= dt
			if e.fire <= 0 and alive and e.y > 40:
				e.fire = 2.2 / _D(); eaim(e.x, e.y - 10, 300)
			return true
		"ponte":
			e.y += e.vy * dt
			var lr = canyonAt(e.y)
			e.x = (lr[0] + lr[1]) / 2.0
			return true
	return false

## tone(f1,f2,dur,type,vol) do original (só a medusa usa aqui); o Snd pode ou não expor
static func _tone(f1, f2, dur, type, vol) -> void:
	if Snd.has_method("tone"): Snd.call("tone", f1, f2, dur, type, vol)

static func _quad(x0: float, y0: float, cx: float, cy: float, x1: float, y1: float) -> void:
	## ctx.moveTo(x0,y0); ctx.quadraticCurveTo(cx,cy,x1,y1)
	Cx.move_to(x0, y0)
	for i in range(1, 17):
		var t := i / 16.0
		var u := 1.0 - t
		Cx.line_to(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1)

static func drawZExtras(e = null):
	var ty: String = str(e.get("type", ""))
	if ty == "cometa" and e.trail.size() > 2:
		var tr: Array = e.trail
		Neon.neon(e.col, 2, func():
			var n := float(tr.size())
			for i in tr.size():
				var w := (1 - i / n) * 12
				if i: Cx.line_to(tr[i][0] + w, tr[i][1])
				else: Cx.move_to(tr[i][0], tr[i][1])
			for i in tr.size():
				var w := (1 - i / n) * 12
				if i: Cx.line_to(tr[i][0] - w, tr[i][1])
				else: Cx.move_to(tr[i][0], tr[i][1]), 0.6)
	if ty == "ltorre":
		Neon.neon("#ffffff" if e.get("flash", 0) > 0 else e.col, 3, func():
			var s := 1.0 if e.get("teto") else -1.0
			var cx: float = e.x
			var cy: float = e.y + s * 0.3 * e.r
			var a: float = e.aim if e.get("aim") != null else PI
			Cx.move_to(cx, cy)
			Cx.line_to(cx + cos(a) * e.r * 1.25, cy + sin(a) * e.r * 1.25))
	if ty == "medusa" or ty == "lbolha":
		Neon.neon(e.col, 2, func():
			for k in 5:
				var x0: float = e.x + (k - 2) * 0.38 * e.r
				var y: float = e.y + 0.15 * e.r
				Cx.move_to(x0, y)
				for j in range(1, 7):
					y += e.r * 0.22
					Cx.line_to(x0 + sin(e.t * 4 + j * 0.9 + k) * 8, y), 0.8)
	if ty == "helice":
		Neon.neon(e.col, 2, func():
			var a: float = e.t * 25
			var L: float = e.r * 1.3
			var cx: float = e.x
			var cy: float = e.y - 0.1 * e.r
			Cx.move_to(cx - cos(a) * L, cy - sin(a) * L * 0.25)
			Cx.line_to(cx + cos(a) * L, cy + sin(a) * L * 0.25)
			var tx: float = e.x
			var tyy: float = e.y + 1.1 * e.r
			var b: float = e.t * 30
			Cx.move_to(tx - cos(b) * 10, tyy - sin(b) * 10)
			Cx.line_to(tx + cos(b) * 10, tyy + sin(b) * 10))
	if ty == "espelho" and not e.get("open"):
		Neon.neon("#ffffff", 3, func():
			_quad(e.x - e.r * 1.15, e.y + e.r * 0.7, e.x, e.y + e.r * 1.25, e.x + e.r * 1.15, e.y + e.r * 0.7), 0.9)

static func killZ(e = null):
	if e.type == "rocha" and e.get("size", 0) > 0:
		for d in [-1, 1]:
			var c = spawn("rocha", e.x)
			var s: int = int(e.size) - 1
			c.merge({"y": e.y, "size": s, "r": 30 if s else 17, "hp": 2 if s else 1, "pts": 60 if s else 30,
				"vx": d * (80 + randf() * 80), "vy": e.vy * 0.8 + 40, "sh": [rockPoly(9, 0.45)]}, true)

# ---------------- criação ----------------
static func spawn(type = null, x = null):
	var W: float = G.W
	var wave: float = Core.waveEff()   # velocidades: cresce devagar depois da onda 30
	if type == "ponte" and not G.cany: type = "helice"
	var e := {"type": type, "t": 0.0, "flash": 0.0, "x": float(x) if x != null else 80 + randf() * (W - 160), "y": -60.0, "vx": 0.0, "vy": 0.0, "rot": 0.0}
	if G.cany and x == null:
		var lr = canyonAt(-60)
		e.x = lr[0] + 60 + randf() * maxf(10.0, lr[1] - lr[0] - 120)
	if type in ZONE_TYPES:
		spawnZ(type, e); G.ens.append(e); return e
	match type:
		"diver":
			e.merge({"r": 26, "hp": 1, "col": col("diver"), "pts": 150, "vy": 230.0 + wave * 8, "sh": sh("diver")}, true)
		"zig":
			e.merge({"r": 26, "hp": 2, "col": col("zig"), "pts": 120, "vy": 130.0 + Core.waveEff(wave) * 5, "amp": 80 + randf() * 130, "ph": randf() * 6, "sh": sh("zig")}, true)
			e.x0 = minf(maxf(e.x, e.amp + 40), W - e.amp - 40)
		"gunner":
			e.merge({"r": 32, "hp": 4, "col": col("gun"), "pts": 250, "ty": 110 + randf() * 230, "fire": 1.2, "sh": sh("gunner")}, true)
		"mine":
			e.merge({"r": 24, "hp": 3, "col": col("mine"), "pts": 200, "vy": 70.0 + wave * 2, "ty": 280 + randf() * 300, "sh": sh("mine")}, true)
		"tank":
			e.merge({"r": 38, "hp": 10, "col": col("tank"), "pts": 450, "ty": 120 + randf() * 150, "fire": 2.0, "sh": sh("tank"), "orbN": 3, "orbR": 64.0, "orbS": 1.6}, true)
		"split":
			e.merge({"r": 40, "hp": 5, "col": col("split"), "pts": 300, "vy": 85.0, "vx": (randf() - 0.5) * 140, "big": true, "sh": sh("split")}, true)
		"laser":
			e.merge({"r": 30, "hp": 5, "col": col("lzr"), "pts": 350, "ty": 100 + randf() * 150, "ph": "idle", "pt": 1.4, "sh": sh("lzr")}, true)
		"serpent":
			e.x = minf(maxf(e.x, 260), W - 260)
			e.merge({"type": "head", "r": 26, "hp": 4, "col": col("serp"), "pts": 300, "vy": 105.0 + wave * 2, "x0": e.x, "amp": 120 + randf() * 120, "sh": sh("head")}, true)
			var trail := []
			for i in 90: trail.append([e.x, e.y])
			e.trail = trail
			G.ens.append(e)
			for i in range(1, 9):
				G.ens.append({"type": "seg", "lead": e, "idx": i, "r": 18, "hp": 1, "col": col("serp"), "pts": 60, "t": 0.0, "flash": 0.0,
					"x": e.x, "y": -60.0, "vx": 0.0, "vy": 0.0, "rot": 0.0, "sh": sh("seg")})
			return e
	G.ens.append(e)
	return e

static func spawnFormation(rows = null, cols = null):
	var sp := 92.0
	var sy := 78.0
	# tela estreita (celular em pé): a fileira original (sp=92 fixo) passava da largura e despencava.
	# Corta as colunas que não cabem (mesmas linhas, menos invasores) e ajusta o espaçamento à largura.
	var avail: float = (G.W - 140.0) * 0.7   # 30% de folga para a fileira andar de um lado a outro
	var maxc: int = max(2, int(floor(avail / 60.0)) + 1)
	if int(cols) > maxc: cols = maxc
	if int(cols) > 1: sp = minf(92.0, avail / (int(cols) - 1))
	G.form = {"x": G.W / 2.0, "y": -rows * sy - 60, "ty": 130.0, "dir": 1, "sp": (48 + Core.waveEff() * 5) * _D(), "enter": true, "total": rows * cols, "fire": 1.5}
	var zc: Array = [col("crab"), "#ff9a3c", "#ff5ab4", "#4dd0ff"]
	for r in int(rows):
		for c in int(cols):
			G.ens.append({"type": "crab", "gx": (c - (cols - 1) / 2.0) * sp, "gy": r * sy, "r": 28, "hp": 2 if r == 0 else 1,
				"col": col("crab2") if r == 0 else zc[posmod(G.zone, 4)], "pts": 150 if r == 0 else 100, "t": 0.0, "flash": 0.0,
				"x": 0.0, "y": -200.0, "rot": 0.0, "sh": sh("crabA")})

# ---------------- tiros inimigos ----------------
static func eshoot(x = null, y = null, ang = null, sp = null):
	# limite de tiros inimigos na tela (naves-mãe ganham folga de 25%, para os padrões delas não sumirem)
	var cap: int = Core.ebulCap()
	if G.ens.any(func(e): return e.get("type") == "boss"): cap = int(cap * 1.25)
	if G.ebul.size() >= cap: return
	sp *= _D()
	G.ebul.append({"x": x, "y": y, "vx": cos(ang) * sp, "vy": sin(ang) * sp})

static func eaim(x = null, y = null, sp = null):
	eshoot(x, y, atan2(G.P.y - y, G.P.x - x), sp)
	Snd.sfx("eshot", x)

static func mineBurst(e = null):
	for i in 10: eshoot(e.x, e.y, i / 10.0 * TAU + e.rot, 210)
	Snd.boom(0.9, e.x)

static func tankBlock(e = null, b = null):
	for i in int(e.orbN):
		var a: float = e.t * e.orbS + i * TAU / e.orbN
		if Vector2(b.x - (e.x + cos(a) * e.orbR), b.y - (e.y + sin(a) * e.orbR)).length() < 26: return true
	return false

# ---------------- laço de inimigos (update) ----------------
## Corpo do switch(e.type) de update() (original ~1677). Antes: e.t+=dt; e.flash=...; G.P=Core.nearestPl(e.x,e.y).
static func updateEnemy(e: Dictionary, dt: float, alive: bool) -> void:
	var P: Dictionary = G.P
	var H: float = G.H
	match e.type:
		"diver":
			e.y += e.vy * dt
			if e.y > H * 0.2 and e.y < P.y - 60:
				e.vx += signf(P.x - e.x) * 700 * dt
				e.vx = maxf(-320, minf(320, e.vx))
			e.x += e.vx * dt
			e.rot = -atan2(e.vx, e.vy)
		"zig":
			e.y += e.vy * dt
			e.x = e.x0 + sin(e.t * 2.4 + e.ph) * e.amp
			e.rot = cos(e.t * 2.4 + e.ph) * 0.45
		"gunner":
			e.rot += dt * 0.8
			if e.t > 9: e.y += 170 * dt
			elif e.y < e.ty: e.y += 190 * dt
			else:
				e.x += sin(e.t * 1.3) * 60 * dt
				e.fire -= dt
				if e.fire <= 0 and alive:
					e.fire = 1.7 / _D(); eaim(e.x, e.y + 20, 360)
		"mine":
			e.y += e.vy * dt
			e.rot += dt * 1.5
			if e.y > e.ty - 80: e.flash = 0.05 if int(floor(e.t * 10)) % 2 else 0.0
			if e.y >= e.ty:
				e.dead = 1
				Neon.shatter(e.sh, e.x, e.y, e.r, e.rot, e.col, 0.0, 0.0)
				mineBurst(e)
		"tank":
			if e.t > 16: e.y += 90 * dt
			elif e.y < e.ty: e.y += 70 * dt
			else:
				e.x += sin(e.t * 0.7) * 55 * dt
				e.fire -= dt
				if e.fire <= 0 and alive:
					e.fire = 2.3 / _D()
					var a := atan2(P.y - e.y, P.x - e.x)
					for d in [-0.16, 0.0, 0.16]: eshoot(e.x, e.y + 30, a + d, 300)
					Snd.sfx("eshot")
		"split":
			e.x += e.vx * dt; e.y += e.vy * dt
			if (e.x < e.r and e.vx < 0) or (e.x > G.W - e.r and e.vx > 0): e.vx *= -1
			e.rot += dt * (0.6 if e.get("big") else 2.2)
		"head":
			e.y += e.vy * dt
			e.x = e.x0 + sin(e.t * 1.8) * e.amp
			var p = e.trail[0]
			e.rot = -atan2(e.x - p[0], e.y - p[1] + 0.001)
			e.trail.push_front([e.x, e.y])
			e.trail.resize(90)
		"seg":
			var lead: Dictionary = e.lead
			if not lead.get("dead") and not lead.get("gone"):
				var p = lead.trail[mini(int(e.idx) * 8, 89)]
				e.x = p[0]; e.y = p[1]
			else: e.y += 200 * dt
			e.rot += dt * 2
		"laser":
			if e.y < e.ty and e.ph == "idle" and e.t < 14: e.y += 160 * dt
			elif e.ph == "idle":
				if e.t > 14: e.y += 160 * dt
				else:
					var dx: float = P.x - e.x
					e.x += maxf(-150 * dt, minf(150 * dt, dx))
					e.pt -= dt
					if e.pt <= 0 and alive:
						e.ph = "charge"; e.pt = 1.1; Snd.sfx("charge", e.x)
			elif e.ph == "charge":
				e.pt -= dt
				if e.pt <= 0:
					e.ph = "beam"; e.pt = 0.9; Snd.sfx("beam", e.x)
					G.shake = maxf(G.shake, 0.15)
			else:
				e.pt -= dt
				Core.hurtWhere(func(p): return absf(p.x - e.x) < 20 + p.r * 0.45 and p.y > e.y)
				if e.pt <= 0:
					e.ph = "idle"; e.pt = 2.2 / _D()
		_:
			updateZ(e, dt, alive)

# ---------------- desenho ----------------
## raios dos laseristas (no draw() original vêm logo depois dos bônus e antes dos tiros inimigos)
static func drawLaserRays() -> void:
	var beam := col("beam")
	for e in G.ens:
		if e.get("type") != "laser": continue
		if e.ph == "charge":
			Neon.neon(beam, 1.5, func(): Cx.move_to(e.x, e.y + 28); Cx.line_to(e.x, G.H), 0.3 + 0.5 * absf(sin(e.t * 30)))
		if e.ph == "beam":
			Neon.neon(beam, 12 + sin(G.time * 60) * 3, func(): Cx.move_to(e.x, e.y + 28); Cx.line_to(e.x, G.H + 20))

## corpo do laço "inimigos" do draw() original (linhas 1861-1863) para um inimigo
static func drawEnemy(e: Dictionary) -> void:
	drawZExtras(e)
	var is_boss: bool = e.get("type") == "boss"
	var vis = e.get("vis")
	var shp = e.get("sh")
	if shp is Array:
		Neon.neon_sh("#ffffff" if e.get("flash", 0) > 0 else e.col, 4 if is_boss else 3, shp, e.x, e.y, e.r, e.get("rot", 0.0), 1.0 if vis == null else float(vis))
	if is_boss: Boss.drawBossDeco(e)
	if e.get("orbN"):
		Neon.neon(e.col, 3, func():
			var R: float = e.orbR
			var w: float = minf(0.35, 2.2 / e.orbN)
			for i in int(e.orbN):
				var a: float = e.t * e.orbS + i * TAU / e.orbN
				Cx.move_to(e.x + cos(a - w) * R, e.y + sin(a - w) * R)
				Cx.arc(e.x, e.y, R, a - w, a + w))
	if e.get("beams"):
		var beam := col("beam")
		for b in e.beams:
			if b.ph == "charge":
				Neon.neon(beam, 1.5, func(): Cx.move_to(b.x, e.y + 40); Cx.line_to(b.x, G.H), 0.3 + 0.5 * absf(sin(G.time * 30)))
			else:
				Neon.neon(beam, 13 + sin(G.time * 60) * 3, func(): Cx.move_to(b.x, e.y + 40); Cx.line_to(b.x, G.H + 20))
