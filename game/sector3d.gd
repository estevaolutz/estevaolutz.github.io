class_name S3
## Setor 3D em primeira pessoa e portal (port fiel das linhas 1188–1259 e 1273–1609 do original).
## Mesma abordagem do original: projeção em perspectiva feita à mão, desenhada no canvas 2D (Cx/Neon).
## Estado: G.V3 (Dictionary, G.V3.on) e G.portal.
## Pontos 3D: Vector3 (no JS eram arrays [x,y,z]); projeção devolve Vector2 (no JS [x,y]).
## Identidade de entidade (JS ===) usa is_same(), porque == em Dictionary compara conteúdo.

const NEAR := 40.0
const STICK_R := 110.0
const CAMX := 950.0
## mundo do setor renderizado em 3D de verdade (SubViewport) — game/s3d/r3d.gd; o caminho 2D antigo fica como reserva
const R3 = preload("res://game/s3d/r3d.gd")
static var _modo := -1   # 1 = GPU 3D, 0 = desenho 2D antigo (argumento --s3d2d)

static func _gpu() -> bool:
	if _modo < 0:
		_modo = 0 if OS.get_cmdline_user_args().has("--s3d2d") else 1
	return _modo == 1 and G.ci != null

# ---------- modelos em arame ----------
static var cubeV: Array = _mk_cubeV()
static var cubeE: Array = _mk_cubeE(_mk_cubeV())
static var octaV: Array = [Vector3(0, -1, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0), Vector3(1, 0, 0), Vector3(0, 0, -1), Vector3(0, 0, 1)]
static var octaE: Array = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]]
static var M3: Dictionary = _mk_M3()

static var E3 := {
	"caca": {"m": "fighter", "col": "#ffe14a", "s": 70, "hp": 2, "pts": 200},
	"drone": {"m": "octa", "col": "#ff8a2a", "s": 55, "hp": 1, "pts": 150},
	"kami": {"m": "tetra", "col": "#ff3b4e", "s": 62, "hp": 1, "pts": 180},
	"bloco": {"m": "cube", "col": "#4d8bff", "s": 62, "hp": 4, "pts": 350},
}

# ----- setores 3D: cenário, chefe e música próprios; mais longos; com bônus e armas -----
static var SETORES := [{"nome": "Hiperespaço", "col": "#ff3df2"}, {"nome": "Túnel de Luz", "col": "#29f3ff"}, {"nome": "Campo de Destroços", "col": "#ff9a3c"}]
static var CHEFES3D := [{"nome": "Guardião", "col": "#00ffb3", "col2": "#fff0a8"}, {"nome": "Leviatã", "col": "#ff5ab4", "col2": "#ffe14a"}, {"nome": "Olho", "col": "#ffe14a", "col2": "#ff3df2"}]

static func _mk_cubeV() -> Array:
	var v := []
	for x in [-1, 1]:
		for y in [-1, 1]:
			for z in [-1, 1]:
				v.append(Vector3(x, y, z))
	return v

static func _mk_cubeE(cv: Array) -> Array:
	var e := []
	for i in 8:
		for j in range(i + 1, 8):
			var d := 0
			for k in 3:
				if cv[i][k] != cv[j][k]: d += 1
			if d == 1: e.append([i, j])
	return e

static func _octaV() -> Array:
	return [Vector3(0, -1, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0), Vector3(1, 0, 0), Vector3(0, 0, -1), Vector3(0, 0, 1)]
static func _octaE() -> Array:
	return [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]]

static func mkFighter():
	var v := []
	for p in _octaV(): v.append(p * 0.45)
	var e := _octaE()
	for sx in [-1, 1]:
		var b := v.size()
		for i in 6:
			var a := float(i) / 6.0 * TAU
			v.append(Vector3(sx * 1.3, cos(a) * 0.95, sin(a) * 0.95))
			e.append([b + i, b + (i + 1) % 6])
		var core := 2 if sx < 0 else 3
		e.append([core, b]); e.append([core, b + 3])
	return {"v": v, "e": e}

static func mkRing():
	var v := []; var e := []; var n := 16
	for i in n:
		var a := float(i) / n * TAU
		v.append(Vector3(cos(a), sin(a), 0))
	for i in n:
		var a := float(i) / n * TAU
		v.append(Vector3(cos(a) * 0.8, sin(a) * 0.8, 0.12))
	for i in n:
		e.append([i, (i + 1) % n]); e.append([n + i, n + (i + 1) % n])
		if i % 2 == 0: e.append([i, n + i])
	var b := v.size()
	for p in _octaV(): v.append(p * 0.32)
	for q in _octaE(): e.append([b + q[0], b + q[1]])
	e.append([n + 0, b + 3]); e.append([n + 4, b + 1]); e.append([n + 8, b + 2]); e.append([n + 12, b + 0])
	return {"v": v, "e": e}

static func _mk_M3() -> Dictionary:
	var cv := _mk_cubeV(); var ce := _mk_cubeE(cv)
	var m := {
		"cube": {"v": cv, "e": ce},
		"octa": {"v": _octaV(), "e": _octaE()},
		"tetra": {"v": [Vector3(0, -1, 0), Vector3(-0.9, 0.6, -0.6), Vector3(0.9, 0.6, -0.6), Vector3(0, 0.6, 1.1)], "e": [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]]},
		"fighter": mkFighter(),
		"ring": mkRing(),
	}
	for k in 3:
		var v := []
		for p in cv: v.append(p * (0.65 + randf() * 0.6))
		m["rock" + str(k)] = {"v": v, "e": ce + [[0, 7], [2, 5]]}
	m["lhead"] = {"v": [Vector3(0, -0.6, 0), Vector3(0, 0.55, 0), Vector3(-0.85, 0, 0), Vector3(0.85, 0, 0), Vector3(0, 0, -1.45), Vector3(0, 0, 0.8), Vector3(-0.45, 0.55, -0.95), Vector3(0.45, 0.55, -0.95)],
		"e": _octaE() + [[6, 4], [7, 4], [6, 1], [7, 1], [6, 2], [7, 3]]}
	# olho: 3 anéis ortogonais + íris + pupila
	var ov := []; var oe := []
	var ring := func(fn: Callable, n := 16):
		var b := ov.size()
		for i in n:
			var a := float(i) / n * TAU
			ov.append(fn.call(cos(a), sin(a)))
			oe.append([b + i, b + (i + 1) % n])
	ring.call(func(c, s): return Vector3(c, s, 0))
	ring.call(func(c, s): return Vector3(c, 0, s))
	ring.call(func(c, s): return Vector3(0, c, s))
	ring.call(func(c, s): return Vector3(c * 0.45, s * 0.45, -0.9), 12)
	ring.call(func(c, s): return Vector3(c * 0.18, s * 0.18, -0.99), 8)
	m["olho"] = {"v": ov, "e": oe}
	return m

# ---------- projeção ----------
static func FOCAL():
	return G.H * 0.95

static func proj(x = null, y = null, z = null):
	var c: Dictionary = G.V3.cam
	var Z: float = maxf(z, 1.0); var f: float = FOCAL()
	var X: float = (x - c.x) * f / Z; var Y: float = (y - c.y) * f / Z
	var cr := cos(c.roll); var sr := sin(c.roll)
	return Vector2(G.W / 2.0 + X * cr - Y * sr, G.H / 2.0 + X * sr + Y * cr)

static func _pv(p: Vector3) -> Vector2:
	return proj(p.x, p.y, p.z)

static func xform(m = null, e = null):
	var out := []
	var a: float = e.get("rx", 0); var b: float = e.get("ry", 0); var g: float = e.get("rz", 0)
	var ca := cos(a); var sa := sin(a); var cb := cos(b); var sb := sin(b); var cg := cos(g); var sg := sin(g)
	var ex: float = e.x; var ey: float = e.y; var ez: float = e.z; var s: float = e.s
	for p in m.v:
		var x0: float = p.x; var y0: float = p.y; var z0: float = p.z
		var x := x0 * cg - y0 * sg; var y := x0 * sg + y0 * cg; var z := z0
		var x2 := x * cb + z * sb; var z2 := -x * sb + z * cb; x = x2; z = z2
		var y2 := y * ca - z * sa; z = y * sa + z * ca; y = y2
		out.append(Vector3(ex + x * s, ey + y * s, ez + z * s))
	return out

static func seg3(a = null, b = null):
	var ax: float = a.x; var ay: float = a.y; var az: float = a.z
	var bx: float = b.x; var by: float = b.y; var bz: float = b.z
	if az < NEAR and bz < NEAR: return
	if az < NEAR:
		var t := (NEAR - az) / (bz - az); ax += (bx - ax) * t; ay += (by - ay) * t; az = NEAR
	if bz < NEAR:
		var t := (NEAR - bz) / (az - bz); bx += (ax - bx) * t; by += (ay - by) * t; bz = NEAR
	var p: Vector2 = proj(ax, ay, az); var q: Vector2 = proj(bx, by, bz)
	Cx.move_to(p.x, p.y); Cx.line_to(q.x, q.y)

static func drawModel(e = null, col = null, w = null):
	var m: Dictionary = M3[e.m]; var v: Array = xform(m, e)
	var a := clampf(1.35 - e.z / 4600.0, 0.25, 1.0)
	var c = "#ffffff" if e.get("flash", 0) > 0 else col
	Neon.neon(c, w if w else 2.5, func():
		for ij in m.e: seg3(v[ij[0]], v[ij[1]])
	, a)

static func shatter3d(e = null):
	var m: Dictionary = M3[e.m]; var v: Array = xform(m, e)
	if R3.active() and G.V3.get("on"):
		R3.shatter(e, v, m.e); return
	var c: Vector2 = proj(e.x, e.y, maxf(e.z, NEAR))
	for ij in m.e:
		var vi: Vector3 = v[ij[0]]; var vj: Vector3 = v[ij[1]]
		if vi.z < NEAR or vj.z < NEAR: continue
		var p := _pv(vi); var q := _pv(vj)
		var mx := (p.x + q.x) / 2.0; var my := (p.y + q.y) / 2.0; var dx := mx - c.x; var dy := my - c.y
		var d := Vector2(dx, dy).length()
		if d == 0: d = 1.0
		var sp := 120.0 + randf() * 320.0
		G.parts.append({"x": mx, "y": my, "vx": dx / d * sp, "vy": dy / d * sp, "a": atan2(q.y - p.y, q.x - p.x), "va": (randf() - 0.5) * 9,
			"len": minf(160, (q - p).length()), "col": e.col, "life": 1.0, "dec": 0.7 + randf() * 0.6})
	G.rings.append({"x": c.x, "y": c.y, "r": 10.0, "vr": minf(900, e.s * FOCAL() / maxf(e.z, 200) * 8), "col": e.col, "life": 1.0})

# ---------- utilidades ----------
static func _h3(a: float, b: float, c: float) -> float:
	return sqrt(a * a + b * b + c * c)

static func _sats_alive(B) -> bool:
	if B == null or not B.get("sats"): return false
	for s in B.sats:
		if s.alive: return true
	return false

static func _not_alive(e) -> bool:   # JS: e.alive===false
	return e.has("alive") and e.alive == false

static func _has_same(arr: Array, e) -> bool:
	for x in arr:
		if is_same(x, e): return true
	return false

static func _is_boss(e) -> bool:
	return G.V3.get("boss") != null and is_same(e, G.V3.boss)

static func bounds3d():
	return {"x": 430.0, "y0": -440.0, "y1": 330.0} if G.V3.sector == 1 else {"x": CAMX, "y0": -400.0, "y1": 320.0}

static func pickPow():
	var tot := 0.0
	for k in Core.POW: tot += Core.POW[k].w
	var r := randf() * tot
	for k in Core.POW:
		r -= Core.POW[k].w
		if r < 0: return k
	return "T"

static func collect3d(k = null):
	var G2 = G.PL[1] if G.PL.size() > 1 else null
	if k == "V": Core.addLife()
	for q in (G.PL if G.SPLIT() else [G.P]):
		if k == "T":
			Core.addAmmo(q, "triple")
			if G2 and not is_same(G2, q): Core.addAmmo(G2, "triple")
		if k == "R":
			Core.addAmmo(q, "rapid")
			if G2 and not is_same(G2, q): Core.addAmmo(G2, "rapid")
		if k == "E": q.shield = mini(3, q.shield + 1)
		if k == "B": q.bombs += 1
		if k == "D": q.drones = 15
		if k == "Z": q.reflect = 10
		if k == "L": Core.addAmmo(q, "laser")
		if k == "M": Core.addAmmo(q, "missil")
		if k == "O": Core.addAmmo(q, "onda")
	Snd.sfx("power")
	G.texts.append({"x": G.W / 2.0, "y": G.H * 0.3, "txt": Tx.t(Core.POW[k].name), "col": Core.POW[k].col, "life": 1.4})
	G.rings.append({"x": G.W / 2.0, "y": G.H / 2.0, "r": 40.0, "vr": 700.0, "col": Core.POW[k].col, "life": 1.0})

static func parts3d():
	var B = G.V3.get("boss"); var out := []
	if B:
		if B.get("segs"):
			for s in B.segs:
				if s.alive: out.append(s)
		if B.get("sats"):
			for s in B.sats:
				if s.alive: out.append(s)
	return out

static func targets3d():
	var V: Dictionary = G.V3; var t: Array = V.en.duplicate()
	if V.boss:
		t.append_array(parts3d()); t.append(V.boss)
	return t

static func damage3d(t = null, d = null, quiet = null):
	if t.get("isPart"):
		if not t.alive: return
		t.hp -= d; t.flash = 0.07
		if t.hp <= 0:
			t.alive = false; G.score += t.pts; shatter3d(t); Snd.boom(0.6)
			var B = t.owner
			if t.kind == "sat" and not _sats_alive(B):
				B.fury = true; B.pats.append("espiral"); G.shake = 0.5; Snd.boom(1.5)
				G.texts.append({"x": G.W / 2.0, "y": G.H * 0.28, "txt": Tx.t("ESCUDO DESTRUÍDO!"), "col": B.col, "life": 1.8})
		elif not quiet: Snd.sfx("hit", -1.0, float(t.get("s", 50) if t.get("s") else 50) / 40.0)
		return
	if _is_boss(t) and _sats_alive(t):
		if not quiet:
			var p: Vector2 = proj(t.x, t.y, t.z)
			Neon.spark(p.x + (randf() - 0.5) * 60, p.y + (randf() - 0.5) * 60, t.col, 3); Snd.sfx("block")
		return
	if t.get("dead"): return
	t.hp -= d; t.flash = 0.07
	if t.hp <= 0: kill3d(t)
	elif not quiet: Snd.sfx("hit", -1.0, float(t.s if t.get("s") else 50) / 40.0)

# devolve true se o tiro bateu em algo da nave-chefe
static func boltBoss(B = null, b = null, dmg = null):
	for s in parts3d():
		if _h3(s.x - b.x, s.y - b.y, s.z - b.z) < s.s * 1.25:
			damage3d(s, dmg); return true
	var d := _h3(B.x - b.x, B.y - b.y, B.z - b.z)
	if d < B.s * (0.55 if B.kind == 0 else 0.8):
		damage3d(B, dmg); return true
	if B.kind == 0 and d < B.s * 1.15 and d > B.s * 0.75 and absf(B.z - b.z) < B.s * 0.3:
		var p: Vector2 = proj(b.x, b.y, b.z); Neon.spark(p.x, p.y, B.col, 4); Snd.sfx("block"); return true
	return false

static func spawnRock3d():
	var c: Dictionary = G.V3.cam; var k := randi() % 3; var s := 70.0 + randf() * 90.0
	G.V3.en.append({"type": "rocha3", "m": "rock" + str(k), "col": "#ff9a3c", "s": s, "hp": roundi(s / 40.0), "pts": 50,
		"x": c.x + (randf() - 0.5) * 1700, "y": -380 + randf() * 640, "z": 4400.0, "t": 0.0, "rx": randf() * 6, "ry": randf() * 6, "rz": 0.0,
		"vr": (randf() - 0.5) * 2, "flash": 0.0})

static func start3d():
	R3.free_all()
	var cyc := maxi(1, roundi(G.wave / 15.0))
	var sector := (cyc - 1) % 3; Snd.M.sector = sector
	var stars := []
	for i in 260: stars.append({"x": (randf() - 0.5) * 4000, "y": (randf() - 0.5) * 2400, "z": randf() * 4000 + 20})
	G.V3 = {"on": true, "phase": "tunel", "t": 0.0, "cycle": cyc, "sector": sector, "h": 1 + 0.15 * (cyc - 1), "goal": 30 + 8 * (cyc - 1), "spawned": 0, "kills": 0,
		"spawnT": 0.0, "en": [], "orbs": [], "bolts": [], "waves": [], "pows": [], "crateT": 5.0, "rockT": 1.0, "boss": null, "exitZ": 0.0, "dist": 0.0, "hit": 0.0,
		"cam": {"x": 0.0, "y": 0.0, "vx": 0.0, "vy": 0.0, "roll": 0.0}, "stars": stars, "laserTg": null, "aim2": null}
	G.portal = null
	for q in G.PL:
		q.r = 30; q.rot = 0; q.sc = 1; q.gone = 0; q.cool = 0
	G.P = G.PL[0]; G.bul = []; G.ebul = []; G.ens = []; G.pows = []; G.form = null
	G.banner = 3; G.bannerTxt = Tx.t("SETOR 3D"); G.bannerSub = Tx.t(SETORES[sector].nome); G.bannerCol = SETORES[sector].col
	Snd.M.tr = 0; Snd.music_mode("3d"); Snd.boom(1.5)

static func end3d():
	G.V3.on = false; G.flash = 1.2
	R3.free_all()
	for q in G.PL:
		q.x = G.slotX(q.idx); q.y = G.H - 110; q.vx = 0; q.vy = 0; q.inv = 2.5; q.gone = 0
	if G.SPLIT():
		for q in G.PL:
			if not Core.settle(q): q.gone = G.OUT
		Core.sumLives()
	G.P = G.PL[0]; G.bul = []; G.ebul = []; G.ens = []; Snd.M.tr = 0; Snd.boom(1.2); Core.nextWave()

static func spawn3d(type = null, x = null, y = null, z = null):
	var V: Dictionary = G.V3
	if not type:
		var pool := ["caca", "caca", "drone", "drone", "kami"]
		if V.cycle > 1 or V.spawned > 5: pool.append_array(["bloco", "kami"])
		type = pool[randi() % pool.size()]
	var d: Dictionary = E3[type]
	var e := {"type": type}
	e.merge(d, true)
	e.merge({"x": x if x != null else (V.cam.x * 0.6 + (randf() - 0.5) * 1800 * clampf(G.W / 1600.0, 0.5, 1)),
		"y": y if y != null else (-420 + randf() * 640), "z": z if z != null else 4300.0,
		"t": 0.0, "rx": randf() * 6, "ry": randf() * 6, "rz": 0.0, "flash": 0.0, "fire": 1 + randf() * 1.5, "tz": 1300 + randf() * 700,
		"ph": randf() * 6, "vx": 0.0, "vy": 0.0, "vz": -800.0}, true)
	V.en.append(e)
	return e

static func fireOrb(e = null, ox = 0.0, oy = 0.0, out = null):
	var c: Dictionary = G.V3.cam; var sp: float = 700 * G.D() * minf(1.5, G.V3.h)
	var tx: float = c.x + ox + (randf() - 0.5) * 40; var ty: float = c.y + oy + (randf() - 0.5) * 40
	var dx: float = tx - e.x; var dy: float = ty - e.y; var dz: float = -e.z; var d := _h3(dx, dy, dz)
	var o := {"x": e.x, "y": e.y, "z": e.z - float(e.get("s", 0) if e.get("s") else 0) * 0.6, "vx": dx / d * sp, "vy": dy / d * sp, "vz": dz / d * sp}
	if out:
		o.vx += out[0]; o.vy += out[1]
	G.V3.orbs.append(o)

static func hit3d(e = null, d = null):
	if e.get("dead"): return
	e.hp -= d; e.flash = 0.07
	if e.hp <= 0: kill3d(e)
	else: Snd.sfx("hit", -1.0, float(e.s if e.get("s") else 50) / 40.0)

static func kill3d(e = null):
	var V: Dictionary = G.V3
	e.dead = 1; G.score += e.pts; shatter3d(e)
	if _is_boss(e):
		for q in parts3d(): shatter3d(q)
		Snd.boom(2.8); G.shake = 1; G.flash = 0.8
		for i in 5:
			var c: Vector2 = proj(e.x, e.y, e.z)
			G.rings.append({"x": c.x + (randf() - 0.5) * 200, "y": c.y + (randf() - 0.5) * 120, "r": 10.0, "vr": 300.0 + i * 140, "col": ["#fff", e.col, "#ff3df2"][i % 3], "life": 1.2})
		G.texts.append({"x": G.W / 2.0, "y": G.H * 0.35, "txt": "+" + str(e.pts), "col": "#ffe14a", "life": 1.8})
		V.boss = null; V.phase = "saida"; V.t = 0.0; V.exitZ = 4200.0; V.orbs = []; Snd.music_mode("3d"); Core.addLife()
		G.texts.append({"x": G.W / 2.0, "y": G.H * 0.45, "txt": Tx.t("Vida extra"), "col": Core.POW.V.col, "life": 1.8})
		return
	Snd.boom(0.7)
	if e.type != "rocha3": V.kills += 1
	if randf() < (0.1 if e.type == "rocha3" else 0.14): V.pows.append({"k": pickPow(), "x": e.x, "y": e.y, "z": e.z, "t": 0.0})
	if e.pts >= 300:
		var c: Vector2 = proj(e.x, e.y, e.z)
		G.texts.append({"x": c.x, "y": c.y, "txt": "+" + str(e.pts), "col": e.col, "life": 1.0})

static func lockTarget():
	var V: Dictionary = G.V3; var f: float = FOCAL(); var best = null; var bd := 1e9
	for e in targets3d():
		if e.get("dead") or _not_alive(e) or e.z < NEAR + 60: continue
		var ib := _is_boss(e)
		if ib and (e.z > e.tz + 50 or _sats_alive(e)): continue
		var p: Vector2 = proj(e.x, e.y, e.z)
		var r := maxf(70, (0.55 if ib else 1.1) * e.s * f / e.z)
		var d := Vector2(p.x - G.W / 2.0, p.y - G.H / 2.0).length()
		if d < r and d < bd:
			bd = d; best = e
	return best

static func spawnBoss3d():
	var V: Dictionary = G.V3
	var c: int = V.cycle; var kind: int = V.sector; var base: Dictionary = CHEFES3D[kind]; var v := int(floor((c - 1) / 3.0))
	var hp := roundi([90, 110, 80][kind] * (1 + 0.5 * (c - 1)))
	# a cada volta do rodízio o chefe vem diferente: nome, cores, núcleo, mais anéis/gomos/satélites
	var hue := (c * 97 + kind * 120) % 360
	var def: Dictionary = {"nome": base.nome + " " + str(Boss.BEPI[(kind * 5 + v * 3) % 16]), "col": Boss.hslHex(hue, 100, 62), "col2": Boss.hslHex(hue + 160, 100, 74)} if v else base
	var pats: Array = [["anel", "rajada", "cacas", "kamis"], ["rajada", "salva", "kamis", "anel"], ["salva", "rajada", "anel", "cacas"]][kind].duplicate()
	if c > 1: pats.append("espiral")
	var b := {"type": "chefe3d", "kind": kind, "v": v, "col2": def.col2, "coreM": ["octa", "cube", "tetra"][v % 3], "nome": def.nome, "col": def.col,
		"m": ["ring", "lhead", "olho"][kind], "s": [340, 150, 240][kind], "x": 0.0, "y": -60.0, "z": 5400.0, "tz": 2600.0, "hp": hp, "maxhp": hp, "pts": 8000 * c,
		"t": 0.0, "flash": 0.0, "pt": 3.0, "pi": -1, "burst": 0, "bt": 0.0, "spiral": 0.0, "st": 0.0, "sa": 0.0, "fury": false, "rx": 0.0, "ry": 0.0, "rz": 0.0, "pats": pats}
	if kind == 1:
		b.trail = []
		var segs := []
		for i in 12 + 2 * (c - 1):
			segs.append({"isPart": 1, "kind": "seg", "owner": b, "m": ["cube", "octa", "tetra"][v % 3], "col": def.col2 if (i % 2 != 0 and v != 0) else def.col,
				"s": maxi(46, 74 - i * 2), "hp": 3, "pts": 150, "alive": true, "x": 0.0, "y": -60.0, "z": 5400.0 + i * 100, "rx": 0.0, "ry": 0.0, "rz": 0.0, "flash": 0.0, "i": i})
		b.segs = segs
	if kind == 2:
		var sats := []; var n := 4 + (c - 1)
		for i in n:
			sats.append({"isPart": 1, "kind": "sat", "owner": b, "m": "cube" if v % 2 else "octa", "col": def.col2 if v else "#ffb020", "s": 60, "hp": 8, "pts": 400, "alive": true,
				"a": float(i) / n * TAU, "x": 0.0, "y": 0.0, "z": 5400.0, "rx": 0.0, "ry": 0.0, "rz": 0.0, "flash": 0.0, "fire": 1 + i * 0.4})
		b.sats = sats
	V.boss = b; G.banner = 2.8; G.bannerTxt = Tx.nave(str(def.nome)).to_upper(); G.bannerSub = Tx.t("Chefe do setor"); G.bannerCol = def.col
	Snd.music_mode("boss3d"); Snd.sfx("wave")

static func updateBoss3d(b = null, dt = null, alive = null):
	var V: Dictionary = G.V3
	b.t += dt; b.flash = maxf(0, b.flash - dt)
	for s in parts3d(): s.flash = maxf(0, s.flash - dt)
	var sp: float = (1.4 if b.fury else 1.0) * V.h
	if b.kind == 0:
		b.rz += dt * (1.2 if b.fury else 0.6); b.ry = sin(b.t * 0.5) * 0.4; b.rx = sin(b.t * 0.37) * 0.25
	if b.kind == 2:
		b.ry = sin(b.t * 0.7) * 0.15; b.rx = sin(b.t * 0.5) * 0.1
	if b.z > b.tz:
		b.z -= 520 * dt
	elif b.kind == 1:
		b.x = sin(b.t * 0.55 * sp) * 620; b.y = -40 + sin(b.t * 0.9 * sp) * 220; b.z = b.tz + sin(b.t * 0.35 * sp) * 500
		b.ry = cos(b.t * 0.55 * sp) * 0.5; b.rx = cos(b.t * 0.9 * sp) * 0.3
	elif b.kind == 2:
		b.x = sin(b.t * 0.3 * sp) * 420; b.y = -60 + sin(b.t * 0.6 * sp) * 110
	else:
		b.x = sin(b.t * 0.4 * sp) * 520; b.y = -60 + sin(b.t * 0.8 * sp) * 130
	if b.kind == 1:
		b.trail.push_front(Vector3(b.x, b.y, b.z))
		if b.trail.size() > 400: b.trail.resize(400)
		var i := 0
		for s in b.segs:
			var p = b.trail[mini(b.trail.size() - 1, (i + 1) * 9)]
			if p != null:
				s.x = p.x; s.y = p.y; s.z = p.z + (i + 1) * 40
			s.rx += dt * 1.5; s.ry += dt * 1.1
			i += 1
	if b.kind == 2:
		for s in b.sats:
			s.a += dt * 0.9 * sp; s.x = b.x + cos(s.a) * b.s * 1.7; s.y = b.y + sin(s.a) * b.s * 1.7; s.z = b.z - 60; s.rx += dt * 2; s.ry += dt * 2.5
	if b.z > b.tz + 200: return
	if not b.fury and b.hp < b.maxhp * 0.5 and not _sats_alive(b):
		b.fury = true; b.pats.append("espiral"); G.shake = 0.5; Snd.boom(1.5); Snd.sfx("furia")
		var c: Vector2 = proj(b.x, b.y, b.z)
		G.texts.append({"x": c.x, "y": c.y - 80, "txt": Tx.t("FÚRIA!"), "col": b.col, "life": 1.6})
	b.pt -= dt
	if b.pt <= 0 and alive:
		b.pi = (b.pi + 1) % b.pats.size(); b.pt = 2.4 / G.D() / V.h * (0.72 if b.fury else 1.0)
		var p: String = b.pats[b.pi]
		if p == "anel":
			var n: int = 12 + 2 * V.cycle
			for i in n:
				var a := float(i) / n * TAU
				fireOrb(b, 0.0, 0.0, [cos(a) * 260, sin(a) * 260])
			Snd.sfx("eshot")
		elif p == "rajada":
			b.burst = 6 + V.cycle; b.bt = 0.0
		elif p == "cacas":
			for d in [-1, 1]: spawn3d("caca", b.x + d * 300, b.y, b.z - 100)
		elif p == "kamis":
			for i in 3: spawn3d("kami", b.x + (i - 1) * 220, b.y + 80, b.z - 80)
		elif p == "salva":
			for s in parts3d():
				if randf() < 0.7: fireOrb(s)
			Snd.sfx("eshot")
		elif p == "espiral":
			b.spiral = 2.2; b.st = 0.0
	if b.burst > 0:
		b.bt -= dt
		if b.bt <= 0:
			b.bt = 0.18; b.burst -= 1; fireOrb(b); Snd.sfx("eshot")
	if b.spiral > 0:
		b.spiral -= dt; b.st -= dt
		if b.st <= 0:
			b.st = 0.1
			for i in 3:
				var a: float = b.sa + i * TAU / 3.0
				fireOrb(b, 0.0, 0.0, [cos(a) * 320, sin(a) * 320])
			b.sa += 0.35

static func _bomb3d() -> void:
	var V: Dictionary = G.V3
	G.flash = 0.6; G.shake = 0.6; Snd.sfx("bomb"); V.orbs = []
	for e in targets3d(): damage3d(e, 12 if _is_boss(e) else 8, true)

static func update3d(dt = null):
	G.time += dt
	if G.banner > 0: G.banner -= dt
	G.P = G.PL[0]
	var P: Dictionary = G.P
	var V: Dictionary = G.V3; var c: Dictionary = V.cam
	var inp = Inp.readInput()
	if inp == null: inp = {"ax": 0.0, "ay": 0.0, "fire": false}
	var alive: bool = G.lives > 0 and not P.gone
	var bd: Dictionary = bounds3d()
	V.t += dt; V.hit = maxf(0, V.hit - dt)
	var spd := 3600.0 if V.phase == "tunel" else (1700.0 if V.phase == "saida" else 900.0)
	V.dist += spd * dt
	for s in V.stars:
		s.z -= spd * dt
		if s.z < 20:
			s.z += 4000; s.x = (randf() - 0.5) * 4000; s.y = (randf() - 0.5) * 2400
	P.lasering = false
	var w0: Dictionary = G.want[0]
	if P.gone > 0:
		P.gone -= dt
		if P.gone <= 0 and G.lives > 0:
			P.gone = 0; P.inv = 2.5
	elif G.lives > 0:
		if w0.bomb and P.bombs > 0:
			P.bombs -= 1; _bomb3d()
		if w0.dash and P.dcool <= 0:
			P.dcool = 0.26; P.dash = 0.25; c.vx = w0.dash * 1500; Snd.sfx("dash", float(w0.dash))
		if P.dash > 0: P.dash -= dt
		else:
			var sx: float = inp.ax; var sy: float = inp.ay
			var ptr: Dictionary = Inp.ptr
			if ptr.get("active"):
				var R := STICK_R
				var rx: float = ptr.get("rx", ptr.get("x", 0.0)); var ry: float = ptr.get("ry", ptr.get("y", 0.0))
				if not ptr.has("ox"): ptr.ox = rx
				if not ptr.has("oy"): ptr.oy = ry
				var dx: float = rx - ptr.ox; var dy: float = ry - ptr.oy; var d := Vector2(dx, dy).length()
				if d > R:
					ptr.ox += dx / d * (d - R); ptr.oy += dy / d * (d - R)
				var m := minf(1, d / R)
				sx = dx / d * m if d > 6 else 0.0; sy = dy / d * m if d > 6 else 0.0
				inp.fire = true
			var k := minf(1, dt * 8)
			c.vx += (sx * 880 - c.vx) * k; c.vy += (sy * 620 - c.vy) * k
		c.x = clampf(c.x + c.vx * dt, -bd.x, bd.x); c.y = clampf(c.y + c.vy * dt, bd.y0, bd.y1)
		P.cool -= dt
		if inp.fire and V.phase != "tunel":
			if P.weapon == "laser":
				P.lasering = true; Core.useAmmo(P, "laser", dt); Core.useMods(P, dt * 6)
			elif P.cool <= 0:
				var wp: String = P.weapon
				if P.weapon == "missil":
					P.cool = 0.22 if P.rapid > 0 else 0.34
					for gx in ([-170, 0, 170] if P.triple > 0 else [-150, 150]):
						V.bolts.append({"x": c.x + gx, "y": c.y + 90, "z": 30.0, "vx": gx * 2.0, "vy": -220.0, "vz": 1300.0, "mis": 1, "life": 3.0, "dmg": 2})
					Snd.sfx("missile")
				elif P.weapon == "onda":
					P.cool = 0.3 if P.rapid > 0 else 0.45
					for oy in ([-130, 0, 130] if P.triple > 0 else [0]):
						V.waves.append({"x": c.x, "y": c.y + oy, "z": 60.0, "r": 160.0, "hs": []})
					Snd.sfx("onda")
				else:
					P.cool = 0.09 if P.rapid > 0 else 0.17
					var guns: Array = [-170, 0, 170] if P.triple > 0 else [-130, 130]
					var tg = lockTarget(); var ax: float = c.x; var ay: float = c.y; var az := 2600.0
					if tg:
						ax = tg.x; ay = tg.y; az = maxf(tg.z, 300)
					for gx in guns:
						var bx: float = c.x + gx; var by: float = c.y + 90; var bz := 30.0
						var dx := ax - bx; var dy := ay - by; var dz := az - bz; var d := _h3(dx, dy, dz)
						V.bolts.append({"x": bx, "y": by, "z": bz, "vx": dx / d * 3400, "vy": dy / d * 3400, "vz": dz / d * 3400, "dmg": 1})
					Snd.sfx("shot")
				Core.useMods(P, 1)
				if wp != "base": Core.useAmmo(P, wp, 1)
		if P.lasering:
			var tg = lockTarget()
			if tg:
				damage3d(tg, (10 if _is_boss(tg) else 15) * dt, true)
				if randf() < 0.5:
					var p: Vector2 = proj(tg.x, tg.y, tg.z); Neon.spark(p.x, p.y, Neon.C.laserP, 1)
			V.laserTg = tg
		if P.drones > 0:
			P.dcoolF -= dt
			if P.dcoolF <= 0:
				P.dcoolF = 0.5
				for s in [-1, 1]:
					V.bolts.append({"x": c.x + s * 220, "y": c.y + 60, "z": 420.0, "vx": 0.0, "vy": -100.0, "vz": 1500.0, "mis": 1, "life": 2.5, "dmg": 1})
	w0.dash = 0; w0.bomb = false
	Snd.set_laser(bool(P.lasering))
	Snd.set_engine(0, alive and not P.gone, Vector2(c.vx, c.vy).length() / 900.0 + (0.5 if V.phase == "tunel" else 0.0),
		1.0 if P.dash > 0 else (0.35 if V.phase == "tunel" else 0.0), G.W / 2.0)
	Snd.set_engine(1, false)
	# jogador 2: artilheiro (mira livre na tela)
	if G.NP == 2:
		var G2: Dictionary = G.PL[1]; var i2 = Inp.inputFor(1); var w2: Dictionary = G.want[1]
		if i2 == null: i2 = {"ax": 0.0, "ay": 0.0, "fire": false}
		if V.get("aim2") == null: V.aim2 = {"x": 120.0, "y": 0.0}
		var a: Dictionary = V.aim2
		a.x = clampf(a.x + i2.ax * 720 * dt, -G.W * 0.42, G.W * 0.42); a.y = clampf(a.y + i2.ay * 560 * dt, -G.H * 0.4, G.H * 0.3); G2.cool -= dt
		if i2.fire and G2.cool <= 0 and G.lives > 0 and V.phase != "tunel":
			G2.cool = 0.09 if G2.rapid > 0 else 0.15
			var f: float = FOCAL(); var tz := 2600.0; var tx: float = c.x + a.x * tz / f; var ty: float = c.y + a.y * tz / f
			for gx in ([-60, 0, 60] if G2.triple > 0 else [0]):
				var bx: float = c.x + gx; var by: float = c.y + 150; var bz := 30.0
				var dx := tx - bx; var dy := ty - by; var dz := tz - bz; var d := _h3(dx, dy, dz)
				V.bolts.append({"x": bx, "y": by, "z": bz, "vx": dx / d * 3400, "vy": dy / d * 3400, "vz": dz / d * 3400, "p2": 1, "dmg": 1})
			Snd.sfx("shot"); Core.useMods(G2, 1)
		if w2.bomb and G2.bombs > 0 and G.lives > 0:
			G2.bombs -= 1; _bomb3d()
		w2.dash = 0; w2.bomb = false
	for k in ["inv", "dcool", "drones", "reflect"]: P[k] = maxf(0, P[k] - dt)
	c.roll += ((-c.vx / 560.0) * 0.22 - c.roll) * minf(1, dt * 6)
	# fases do setor
	if V.phase == "tunel" and V.t > 2.6:
		V.phase = "luta"; V.t = 0.0
	if V.phase == "luta":
		V.spawnT -= dt
		var n := 0
		for e in V.en:
			if e.type != "rocha3": n += 1
		if V.spawnT <= 0 and n < 6 + V.cycle and V.spawned < V.goal:
			V.spawnT = maxf(0.5, 1.45 - 0.12 * V.cycle) * (1.3 if G.cfg.easy else 1.0)
			if V.spawned % 10 == 9:
				for i in 5: spawn3d("caca", c.x + (i - 2) * 260, c.y - 120 + absi(i - 2) * 90, 4300 + absi(i - 2) * 250)
				V.spawned += 4
			else: spawn3d()
			V.spawned += 1
		if V.spawned >= V.goal and not n:
			V.phase = "chefe"; V.t = 0.0; spawnBoss3d()
	if V.phase == "luta" or V.phase == "chefe":
		V.crateT -= dt
		if V.crateT <= 0:
			V.crateT = 7 + randf() * 3
			V.pows.append({"k": pickPow(), "x": c.x + (randf() - 0.5) * 900, "y": c.y + (randf() - 0.5) * 350, "z": 4300.0, "t": 0.0})
		if V.sector == 2:
			V.rockT -= dt
			if V.rockT <= 0:
				V.rockT = maxf(0.5, 1.3 - 0.1 * V.cycle); spawnRock3d()
	if V.phase == "saida" and V.t > 1.5:
		V.exitZ -= 1700 * dt
		if V.exitZ < 90:
			end3d(); return
	# inimigos
	var h: float = V.h
	for e in V.en:
		e.t += dt; e.flash = maxf(0, e.flash - dt)
		if e.type == "caca":
			e.ry += dt * 1.2
			if e.t > 9: e.z -= 1100 * dt
			elif e.z > e.tz: e.z -= 900 * dt
			else:
				e.x += sin(e.t * 1.3 + e.ph) * 260 * dt; e.y += cos(e.t * 0.9 + e.ph) * 120 * dt; e.fire -= dt
				if e.fire <= 0 and alive:
					e.fire = 1.9 / G.D() / h; fireOrb(e); Snd.sfx("eshot")
		elif e.type == "drone":
			e.rx += dt * 2; e.ry += dt * 2.6; e.z -= 650 * h * dt; e.x += sin(e.t * 2 + e.ph) * 300 * dt; e.y += cos(e.t * 2.4 + e.ph) * 200 * dt
			if not e.get("shot") and e.z < 2300 and alive:
				e.shot = 1; fireOrb(e); Snd.sfx("eshot")
		elif e.type == "kami":
			e.rx += dt * 3; e.ry += dt * 2
			var sp := 820 * h; var dx: float = c.x - e.x; var dy: float = c.y - e.y; var dz: float = -e.z
			var d := _h3(dx, dy, dz)
			if d == 0: d = 1.0
			var k := minf(1, dt * 1.6)
			e.vx += (dx / d * sp - e.vx) * k; e.vy += (dy / d * sp - e.vy) * k; e.vz += (dz / d * sp - e.vz) * k
			e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt
			if e.z < 80:
				e.dead = 1
				if alive and Vector2(e.x - c.x, e.y - c.y).length() < 140 and P.dash <= 0: Core.hurt()
				else: Snd.boom(0.5)
		elif e.type == "bloco":
			e.rx += dt * 0.7; e.ry += dt * 0.9
			if e.t > 12: e.z -= 700 * dt
			elif e.z > e.tz: e.z -= 320 * dt
			else:
				e.x += sin(e.t * 0.8 + e.ph) * 120 * dt; e.fire -= dt
				if e.fire <= 0 and alive:
					e.fire = 2.4 / G.D() / h
					for o in [-90, 0, 90]: fireOrb(e, float(o), 0.0)
					Snd.sfx("eshot")
		elif e.type == "rocha3":
			e.rx += e.vr * dt; e.ry += e.vr * 0.7 * dt; e.z -= 750 * dt
			if e.z < 90:
				e.dead = 1
				if alive and P.dash <= 0 and absf(e.x - c.x) < e.s * 0.9 and absf(e.y - c.y) < e.s * 0.9:
					Core.hurt(); G.shake = 0.5
		if e.z < -60: e.dead = 1
	if V.boss: updateBoss3d(V.boss, dt, alive)
	# tiros do jogador (canhão, mísseis teleguiados, drones)
	for b in V.bolts:
		if b.get("mis"):
			b.life -= dt
			if b.life <= 0:
				b.dead = 1; continue
			var tg = lockTarget()
			if tg and tg.get("type") == "rocha3": tg = null
			if not tg:
				var bd2 := 1e18
				for e in targets3d():
					if e.z < b.z or e.get("type") == "rocha3" or _not_alive(e): continue
					var dd: float = (e.x - b.x) ** 2 + (e.y - b.y) ** 2 + (e.z - b.z) ** 2
					if dd < bd2:
						bd2 = dd; tg = e
			var sp := minf(2300, _h3(b.vx, b.vy, b.vz) + 1400 * dt)
			var vx: float = b.vx; var vy: float = b.vy; var vz: float = b.vz
			if tg:
				var dx: float = tg.x - b.x; var dy: float = tg.y - b.y; var dz: float = tg.z - b.z; var d := _h3(dx, dy, dz)
				if d == 0: d = 1.0
				var k := minf(1, dt * 3.5)
				vx += (dx / d * sp - vx) * k; vy += (dy / d * sp - vy) * k; vz += (dz / d * sp - vz) * k
			var nn := _h3(vx, vy, vz)
			if nn == 0: nn = 1.0
			b.vx = vx / nn * sp; b.vy = vy / nn * sp; b.vz = vz / nn * sp
		b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt
		if b.z > 4600 or b.z < 0:
			b.dead = 1; continue
		for o in V.orbs:
			if not o.get("dead") and _h3(o.x - b.x, o.y - b.y, o.z - b.z) < 48:
				o.dead = 1; b.dead = 1; G.score += 10
				var p: Vector2 = proj(o.x, o.y, o.z); Neon.spark(p.x, p.y, Neon.C.ebul, 4)
				break
		if b.get("dead"): continue
		for p in V.pows:
			if not p.get("dead") and _h3(p.x - b.x, p.y - b.y, p.z - b.z) < 90:
				p.dead = 1; b.dead = 1; collect3d(p.k)
				break
		if b.get("dead"): continue
		for e in V.en:
			if not e.get("dead") and _h3(e.x - b.x, e.y - b.y, e.z - b.z) < e.s * 1.3:
				b.dead = 1; damage3d(e, b.dmg if b.get("dmg") else 1)
				break
		if b.get("dead") or not V.boss: continue
		if boltBoss(V.boss, b, b.dmg if b.get("dmg") else 1): b.dead = 1
	# ondas
	for w in V.waves:
		w.z += 2400 * dt; w.r = minf(1200, w.r + 900 * dt)
		if w.z > 4600:
			w.dead = 1; continue
		for e in targets3d():
			var es: float = e.s if e.get("s") else 0.0
			if _has_same(w.hs, e) or absf(e.z - w.z) > 90 + es * 0.4 or absf(e.x - w.x) > w.r + es * 0.5 or absf(e.y - w.y) > 70 + es * 0.6: continue
			w.hs.append(e); damage3d(e, 2)
		for o in V.orbs:
			if not o.get("dead") and absf(o.z - w.z) < 80 and absf(o.x - w.x) < w.r and absf(o.y - w.y) < 80:
				o.dead = 1; G.score += 10
	# bônus
	Core.separar(V.pows, 240, 1, 300)
	for p in V.pows:
		p.t += dt; p.z -= 600 * dt
		if p.z < 90:
			p.dead = 1
			if alive and absf(p.x - c.x) < 170 and absf(p.y - c.y) < 140: collect3d(p.k)
	# tiros inimigos
	for o in V.orbs:
		o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt
		if o.z < 40:
			o.dead = 1
			if alive and Vector2(o.x - c.x, o.y - c.y).length() < 75 and P.dash <= 0:
				if P.reflect > 0:
					G.score += 10; Neon.spark(G.W / 2.0, G.H / 2.0, Core.POW.Z.col, 5); Snd.sfx("reflect")
				else: Core.hurt()
	var nd := func(x): return not x.get("dead")
	V.bolts = V.bolts.filter(nd); V.orbs = V.orbs.filter(nd); V.en = V.en.filter(nd); V.waves = V.waves.filter(nd); V.pows = V.pows.filter(nd)
	if G.score > G.hi: G.hi = G.score
	if G.overT > 0:
		G.overT -= dt
		if G.overT <= 0: Core.gameOver()

static func updatePortal(dt = null):
	var pt: Dictionary = G.portal
	pt.t += dt
	if pt.get("kind") == "lat":
		Lat.updateTurn(pt, dt); return
	if not pt.get("go"):
		pt.go = 1
		if Snd.has_method("tone"):
			Snd.call("tone", 120, 900, 2.2, "sine", 0.1); Snd.call("tone", 60, 500, 2.2, "sawtooth", 0.04)
		for e in G.ens: Neon.shatter(e.sh, e.x, e.y, e.r, e.get("rot", 0.0), e.col)
		G.ens = []; G.ebul = []; G.P = G.PL[0]
		for p in G.pows: Core.collect(p.k)
		G.pows = []
		for q in G.PL: q.gone = 0
		Snd.set_laser(false)
	for P in G.PL:
		var tx: float = pt.x + ((40 if P.idx else -40) * maxf(0, 1 - pt.t) if G.NP == 2 else 0.0)
		P.inv = 1
		var k := minf(1, dt * 2.2)
		P.x += (tx - P.x) * k; P.y += (pt.y - P.y) * k * (1.0 if pt.t > 0.6 else 0.4); P.rot += dt * (9 if pt.t > 1 else 0.5)
		P.sc = 1.0 if pt.t < 1.1 else maxf(0, 1 - (pt.t - 1.1)); P.r = 30 * maxf(0.02, P.sc)
	for i in 2:
		var a := randf() * TAU; var r := 260.0 + randf() * 120
		G.parts.append({"x": pt.x + cos(a) * r, "y": pt.y + sin(a) * r, "vx": -cos(a) * r * 1.6, "vy": -sin(a) * r * 1.6, "a": a, "va": 0.0, "len": 14.0,
			"col": "#29f3ff" if randf() < 0.5 else "#ff3df2", "life": 0.6, "dec": 1.6})
	if pt.t > 2.3:
		G.flash = 1.3; start3d()

static func drawPortal2d():
	var pt = G.portal
	if pt and pt.get("kind") == "lat":
		Lat.drawTurn(pt); return
	if not pt or pt.t < -1.2: return
	var g := clampf((pt.t + 1.2) / 1.2, 0, 1); var R := 170 * g
	var px: float = pt.x; var py: float = pt.y
	for i in 3:
		var r := R * (1 - i * 0.22); var col: String = ["#29f3ff", "#ff3df2", "#ffffff"][i]
		Neon.neon(col, 3 - i * 0.5, func():
			var n := 12
			for j in n:
				var a: float = G.time * (1.5 + i) * (-1 if i % 2 else 1) + float(j) / n * TAU
				Cx.move_to(px + cos(a) * r, py + sin(a) * r); Cx.arc(px, py, r, a, a + TAU / n * 0.7)
		, g)
	Neon.neon("#ffffff", 1.5, func():
		for j in 8:
			var a: float = -G.time * 3 + float(j) / 8 * TAU
			Cx.move_to(px + cos(a) * R * 0.2, py + sin(a) * R * 0.2); Cx.line_to(px + cos(a + 0.6) * R * 0.95, py + sin(a + 0.6) * R * 0.95)
	, g * 0.7)
	if pt.t < 0: Neon.glow_text(Tx.t("PORTAL"), px, py + R + 40, 28, "#29f3ff", "center")

# detalhes dos chefes 3D: anéis extras e raios do Guardião, coluna, barbatanas e olhos do Leviatã, íris, pupila e amarras do Olho
static func pt3(B = null, x = null, y = null, z = null):
	return xform({"v": [Vector3(x, y, z)]}, B)[0]

static func drawBoss3dX(B = null):
	if B.z < NEAR + 20: return
	var f: float = FOCAL(); var a := clampf(1.35 - B.z / 4600.0, 0.25, 1); var c2 = B.col2 if B.get("col2") else "#ffffff"
	var fu := 1 if B.fury else 0; var v: int = B.v if B.get("v") else 0; var t: float = B.t
	if B.kind == 0:
		for i in 1 + mini(2, v):
			var g := {"x": B.x, "y": B.y, "z": B.z, "s": B.s * (0.74 - i * 0.16), "rx": B.rx + t * (0.9 + i * 0.4) * (-1 if i % 2 else 1), "ry": B.ry + t * (0.6 + i * 0.3), "rz": -B.rz * 1.3}
			var m: Dictionary = M3.ring; var vv: Array = xform(m, g)
			Neon.neon(B.col if i % 2 else c2, 2, func():
				for pq in m.e:
					if pq[0] < 16 and pq[1] < 16: seg3(vv[pq[0]], vv[pq[1]])
			, a * 0.8)
		var core := {"m": B.coreM if B.get("coreM") else "octa", "x": B.x, "y": B.y, "z": B.z, "s": B.s * 0.2 * (0.85 + 0.15 * sin(t * (5 + 6 * fu))), "rx": t * 1.3, "ry": t * 1.7, "rz": 0.0, "flash": B.flash}
		drawModel(core, "#ff3b4e" if fu else c2, 3)
		var rv: Array = xform(M3.ring, B); var c0 := Vector3(B.x, B.y, B.z)
		Neon.neon(c2, 1.4, func():
			for i in range(0, 16, 2): seg3(c0, rv[i])
		, a * (0.35 + 0.25 * sin(t * 8)))
	elif B.kind == 1:
		var ch := [Vector3(B.x, B.y, B.z)]
		for s in B.segs:
			if s.alive: ch.append(Vector3(s.x, s.y, s.z))
		Neon.neon(c2, 2, func():
			for i in range(1, ch.size()): seg3(ch[i - 1], ch[i])
		, a * 0.7)
		Neon.neon(B.col, 1.6, func():
			for s in B.segs:
				if not s.alive: continue
				var w := sin(t * 4 + s.i * 0.6) * 0.6
				seg3(Vector3(s.x - s.s * 0.9, s.y, s.z), Vector3(s.x - s.s * 2.1, s.y - s.s * (0.6 + w), s.z + s.s))
				seg3(Vector3(s.x + s.s * 0.9, s.y, s.z), Vector3(s.x + s.s * 2.1, s.y - s.s * (0.6 - w), s.z + s.s))
		, a * 0.8)
		var on := int(floor(t * 3)) % 4 != 0
		Neon.neon("#ff3b4e" if fu else "#ffffff", 3, func():
			for sx in [-0.42, 0.42]:
				var p: Vector3 = pt3(B, sx, -0.15, -1.05)
				if p.z < NEAR: continue
				var q := _pv(p); var r := maxf(3, 0.09 * B.s * f / p.z)
				Cx.move_to(q.x + r, q.y); Cx.arc(q.x, q.y, r, 0, TAU)
		, a if on else a * 0.3)
		Neon.neon(c2, 2, func():
			var p: Vector3 = pt3(B, 0, 0.35, -1.4); var q: Vector3 = pt3(B, -0.3, 0.55, -0.95); var r: Vector3 = pt3(B, 0.3, 0.55, -0.95)
			seg3(p, q); seg3(p, r)
		, a)
	else:
		var zz := maxf(B.z - B.s, NEAR)
		var p: Vector2 = proj(B.x, B.y, zz); var R: float = B.s * f / zz; var c: Dictionary = G.V3.cam
		var lx := clampf((c.x - B.x) / 2000.0, -0.3, 0.3) * R; var ly := clampf((c.y - B.y) / 1500.0, -0.3, 0.3) * R
		var pul := 0.8 + 0.2 * sin(t * (3 + 6 * fu))
		Neon.neon(c2, 2, func():
			Cx.move_to(p.x + R * 0.55, p.y); Cx.arc(p.x, p.y, R * 0.55, 0, TAU)
			for i in 12:
				var b := float(i) / 12 * TAU + t * 0.4
				Cx.move_to(p.x + lx * 0.5 + cos(b) * R * 0.22, p.y + ly * 0.5 + sin(b) * R * 0.22); Cx.line_to(p.x + cos(b) * R * 0.52, p.y + sin(b) * R * 0.52)
		, a)
		Neon.neon("#ff3b4e" if fu else "#ffffff", 3, func():
			var r := R * 0.18 * pul
			Cx.move_to(p.x + lx + r, p.y + ly); Cx.arc(p.x + lx, p.y + ly, r, 0, TAU)
		, a)
		if B.get("sats"):
			Neon.neon(B.col, 1.4, func():
				for s in B.sats:
					if s.alive and randf() < 0.85: seg3(Vector3(B.x, B.y, B.z), Vector3(s.x, s.y, s.z))
			, a * 0.45)
		if v > 0:
			Neon.neon(B.col, 1.6, func():
				var n := 8 + v * 2
				for i in n:
					var b := float(i) / n * TAU - t * 0.7
					Cx.move_to(p.x + cos(b) * R * 1.25, p.y + sin(b) * R * 1.25); Cx.arc(p.x, p.y, R * 1.25, b, b + PI / n)
			, a * 0.6)

# ----- cabine do setor 3D: painel com console central, colunas curvas do canopi, radar com varredura, telas laterais (armas/escudo e horizonte artificial/velocidade), luzes e alerta -----
static func mfd(x = null, y = null, w = null, h = null, label = null):
	Neon.neon("#29f3ff", 1.2, func(): Cx.rect(x, y, w, h), 0.22)
	Neon.neon("#29f3ff", 2, func():
		var k := minf(14, w * 0.15)
		for q in [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]:
			Cx.move_to(q[0], q[1] + q[3] * k); Cx.line_to(q[0], q[1]); Cx.line_to(q[0] + q[2] * k, q[1])
	, 0.8)
	if label and not _ck_nolbl: Neon.glow_text(Tx.t(label), x + 8, y + 15, 10, "#9ffcffcc", "left")

## quadraticCurveTo do canvas (o ponto atual é p0)
static func _quad(p0: Vector2, cp: Vector2, p1: Vector2, n := 18) -> void:
	for i in range(1, n + 1):
		var t := float(i) / n
		Cx.line_to((1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * cp.x + t * t * p1.x, (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * cp.y + t * t * p1.y)

## fillRect com brilho (no lugar do shadowBlur do original)
static func _frect(x: float, y: float, w: float, h: float, col, hdr := 1.0) -> void:
	Cx.begin_path(); Cx.rect(x, y, w, h); Cx.fill(col, hdr); Cx.begin_path()

## recorta o segmento ab ao círculo (substitui o ctx.clip() do horizonte artificial)
static func _clip_circle(a: Vector2, b: Vector2, cc: Vector2, r: float):
	var d := b - a; var f := a - cc
	var A := d.dot(d)
	if A == 0: return null
	var Bq := 2 * f.dot(d); var Cq := f.dot(f) - r * r
	var disc := Bq * Bq - 4 * A * Cq
	if disc <= 0: return null
	var s := sqrt(disc)
	var t0 := maxf(0, (-Bq - s) / (2 * A)); var t1 := minf(1, (-Bq + s) / (2 * A))
	if t0 >= t1: return null
	return [a + d * t0, a + d * t1]

# partes fixas da cabine (colunas, arco, painel, contornos do radar, das telas e das grades)
static func cockpitStatic():
	var W: float = G.W; var H: float = G.H
	var CY := "#29f3ff"; var mid := W / 2; var cw := minf(W * 0.11, H * 0.17); var y0 := H * 0.8; var yc := H * 0.755
	var q := func(a, b, cc, t): return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * cc
	# colunas curvas do canopi, arco de cima e rebites
	var L1 := Vector2(W * 0.15, y0); var LC := Vector2(W * 0.055, H * 0.42); var L2 := Vector2(W * 0.1, -10)
	for pas in [[0.0, 2.5, 0.75], [16.0, 1.2, 0.3]]:
		var o: float = pas[0]
		Neon.neon(CY, pas[1], func():
			for s in [1, -1]:
				var X := func(x): return x + o if s > 0 else W - x - o
				var p0 := Vector2(X.call(L1.x), L1.y)
				Cx.move_to(p0.x, p0.y); _quad(p0, Vector2(X.call(LC.x), LC.y), Vector2(X.call(L2.x), L2.y))
		, pas[2])
	Neon.neon(CY, 2, func():
		Cx.move_to(W * 0.1, H * 0.035); _quad(Vector2(W * 0.1, H * 0.035), Vector2(mid, H * 0.1), Vector2(W * 0.9, H * 0.035))
	, 0.32)
	var oa := Cx.alpha
	Cx.alpha = oa * 0.55
	for s in [1, -1]:
		var t := 0.12
		while t < 0.95:
			var x: float = q.call(L1.x, LC.x, L2.x, t) + 8; var y: float = q.call(L1.y, LC.y, L2.y, t); var X := x if s > 0 else W - x
			Cx.fill_rect(X - 2, y - 2, 4, 4, CY)
			t += 0.13
	Cx.alpha = oa
	# painel
	var dash := [Vector2(-10, H * 0.87), Vector2(W * 0.15, y0), Vector2(mid - cw * 1.3, y0 - H * 0.01), Vector2(mid - cw, yc), Vector2(mid + cw, yc), Vector2(mid + cw * 1.3, y0 - H * 0.01), Vector2(W * 0.85, y0), Vector2(W + 10, H * 0.87)]
	var path := func(dy):
		for i in dash.size():
			if i: Cx.line_to(dash[i].x, dash[i].y + dy)
			else: Cx.move_to(dash[i].x, dash[i].y + dy)
	Cx.begin_path(); path.call(0.0); Cx.line_to(W + 10, H + 20); Cx.line_to(-10, H + 20); Cx.close_path(); Cx.fill("#000"); Cx.begin_path()
	Neon.neon(CY, 2.5, func(): path.call(0.0), 0.85)
	Neon.neon(CY, 1.2, func(): path.call(12.0), 0.3)
	Neon.neon(CY, 1.2, func():
		Cx.move_to(mid - cw, yc); Cx.line_to(mid - cw * 0.9, H + 10); Cx.move_to(mid + cw, yc); Cx.line_to(mid + cw * 0.9, H + 10)
	, 0.3)
	var rx := mid; var ry := H * 0.9; var R := minf(cw * 0.78, H * 0.075)
	Neon.neon(CY, 1.5, func():
		Cx.move_to(rx + R, ry); Cx.arc(rx, ry, R, 0, TAU); Cx.move_to(rx + R * 0.5, ry); Cx.arc(rx, ry, R * 0.5, 0, TAU)
		Cx.move_to(rx - R, ry); Cx.line_to(rx + R, ry); Cx.move_to(rx, ry - R); Cx.line_to(rx, ry + R)
	, 0.45)
	if W > 700:
		for s in [1, -1]:
			var gx := W * 0.035 if s > 0 else W * 0.965; var gw := minf(W * 0.1, 150); var cols := 5; var rows := 3; var bw := gw / cols
			Cx.alpha = oa * 0.35
			for i in rows:
				for j in cols:
					var x := gx + j * bw if s > 0 else gx - (j + 1) * bw; var y := H * 0.885 + i * H * 0.03
					Cx.stroke_rect(x + 3, y, bw - 6, H * 0.018, CY, 1)
			Cx.alpha = oa
			Neon.neon(CY, 1.2, func():
				for k in 5:
					var x := gx + k * gw / 5 if s > 0 else gx - k * gw / 5; var y := H * 0.985
					Cx.move_to(x, y); Cx.line_to(x + s * gw / 8, y - H * 0.012)
			, 0.3)
	var mw := minf(W * 0.19, 280); var mh := H * 0.105; var my := H * 0.845; var lx := mid - cw * 1.3 - mw - W * 0.015; var rx2 := mid + cw * 1.3 + W * 0.015
	mfd(lx, my, mw, mh, "ARMAS")
	mfd(rx2, my, mw, mh, "J2" if G.NP == 2 else "VOO")
	var hr := mh * 0.36; var hx := rx2 + hr + 12; var hy := my + mh * 0.56
	Neon.neon(CY, 1.6, func():
		Cx.move_to(hx + hr, hy); Cx.arc(hx, hy, hr, 0, TAU)
		Cx.move_to(hx - hr * 0.45, hy); Cx.line_to(hx - hr * 0.15, hy); Cx.line_to(hx, hy + hr * 0.12); Cx.line_to(hx + hr * 0.15, hy); Cx.line_to(hx + hr * 0.45, hy)
	, 0.8)
	if G.NP != 2 and mw > 130:
		var bx := rx2 + mw - 22; var bh := mh * 0.62
		Neon.neon(CY, 1.4, func(): Cx.rect(bx, my + mh * 0.26, 10, bh), 0.5)

## no original colava a imagem de cockpitStatic (cache). Aqui: grava as primitivas uma vez (Cx.rec_begin/rec_end)
## e só as redesenha por quadro (Cx.play) — a cabine fixa era a parte mais cara do quadro no 3D.
## Os rótulos das telas (texto) não entram na gravação e são desenhados à parte.
static var _ck_ops = null
static var _ck_key := 0
static var _ck_nolbl := false
static func _ck_free() -> void: _ck_ops = null
static func cockpitLayer():
	var key := [G.W, G.H, G.NP, G.cfg.line, G.cfg.glow, G.LEVE, Post.halo_scale()].hash()
	if _ck_ops == null or key != _ck_key:
		var oxf := Cx.xf; var oa := Cx.alpha
		Cx.xf = Transform2D.IDENTITY; Cx.alpha = 1.0
		_ck_nolbl = true
		Cx.rec_begin(); cockpitStatic(); _ck_ops = Cx.rec_end()
		_ck_nolbl = false
		Cx.xf = oxf; Cx.alpha = oa; _ck_key = key
		if G.ci and not G.ci.tree_exiting.is_connected(_ck_free): G.ci.tree_exiting.connect(_ck_free)
	Cx.play(_ck_ops, Cx.xf, Cx.alpha)
	var W: float = G.W; var H: float = G.H; var mid := W / 2; var cw := minf(W * 0.11, H * 0.17)
	var mw := minf(W * 0.19, 280); var my := H * 0.845; var lx := mid - cw * 1.3 - mw - W * 0.015; var rx2 := mid + cw * 1.3 + W * 0.015
	Neon.glow_text(Tx.t("ARMAS"), lx + 8, my + 15, 10, "#9ffcffcc", "left")
	Neon.glow_text(Tx.t("J2" if G.NP == 2 else "VOO"), rx2 + 8, my + 15, 10, "#9ffcffcc", "left")

static func _blip(rx: float, ry: float, R: float, c: Dictionary, x: float, z: float, col, r: float, hdr: float) -> void:
	var bx: float = (x - c.x) / 1400.0; var by := -clampf(z / 4600.0, 0, 1.2)
	var d := Vector2(bx, by).length()
	if d > 1:
		bx /= d; by /= d
	_frect(rx + bx * R * 0.95 - r, ry + by * R * 0.95 - r, r * 2, r * 2, col, hdr)

static func drawCockpit(all = null):
	var W: float = G.W; var H: float = G.H; var P: Dictionary = G.P
	var V: Dictionary = G.V3; var c: Dictionary = V.cam; var CY := "#29f3ff"; var mid := W / 2; var cw := minf(W * 0.11, H * 0.17); var y0 := H * 0.8; var yc := H * 0.755
	var glow: float = G.cfg.glow
	var sx: float = (randf() - 0.5) * 16 * V.hit if V.hit > 0 else 0.0; var sy: float = (randf() - 0.5) * 12 * V.hit if V.hit > 0 else 0.0
	Cx.save(); Cx.translate(sx, sy)
	# vidro: escada de arfagem e indicador do chefe fora da tela
	var roll: float = c.roll; var cr := cos(roll); var sr := sin(roll); var off: float = -c.vy * 0.06
	Neon.neon(CY, 1.2, func():
		for k in range(-2, 3):
			if not k: continue
			var oy := off + k * 70
			for s in [-1, 1]:
				var x1: float = s * 90; var x2: float = s * (150 if k % 2 else 170); var o2 := oy + (-8 if k > 0 else 8)
				Cx.move_to(mid + x1 * cr - oy * sr, H / 2 + x1 * sr + oy * cr); Cx.line_to(mid + x2 * cr - oy * sr, H / 2 + x2 * sr + oy * cr)
				Cx.line_to(mid + x2 * cr - o2 * sr, H / 2 + x2 * sr + o2 * cr)
	, 0.28)
	if V.boss and V.boss.z > NEAR:
		var p: Vector2 = proj(V.boss.x, V.boss.y, V.boss.z); var m := 70.0
		if p.x < m or p.x > W - m or p.y < m or p.y > y0 - 20:
			var ax := clampf(p.x, m, W - m); var ay := clampf(p.y, m, y0 - 40); var an := atan2(p.y - H / 2, p.x - mid)
			Neon.neon(V.boss.col, 2.5, func():
				Cx.move_to(ax + cos(an) * 22, ay + sin(an) * 22); Cx.line_to(ax + cos(an + 2.5) * 16, ay + sin(an + 2.5) * 16)
				Cx.line_to(ax + cos(an - 2.5) * 16, ay + sin(an - 2.5) * 16); Cx.close_path()
			, 0.6 + 0.4 * sin(G.time * 8))
	cockpitLayer()
	# luzes do console e alerta
	var LC2 := ["#6cff5a", "#ffe14a", "#29f3ff", "#ff3df2", "#ff8a2a", "#6cff5a", "#29f3ff"]
	var oa := Cx.alpha
	for i in 7:
		var on := (int(floor(G.time * (1.1 + i * 0.53))) + i) % 3 != 0; var x := mid - cw * 0.78 + i * cw * 0.26
		Cx.alpha = oa * (0.95 if on else 0.12)
		_frect(x - 6, yc + 14, 12, 5, LC2[i], (1.0 + 0.8 * glow) if (on and not G.LEVE) else 1.0)
	Cx.alpha = oa
	var perigo: bool = V.hit > 0
	if not perigo:
		for o in V.orbs:
			if o.z > NEAR and o.z < 800 and Vector2(o.x - c.x, o.y - c.y).length() < 320:
				perigo = true; break
	if perigo and int(floor(G.time * 6)) % 2: Neon.glow_text(Tx.t("ALERTA"), mid, yc - 12, 15, "#ff3b4e", "center")
	# radar com varredura (a nave no centro, frente para cima)
	var rx := mid; var ry := H * 0.9; var R := minf(cw * 0.78, H * 0.075)
	var sa: float = G.time * 2.6
	# varredura: rastro em leque (um polígono com degradê) + traço neon na frente (antes: 6 traços neon)
	var fan := PackedVector2Array([Cx.xf * Vector2(rx, ry)]); var fc := PackedColorArray([Cx.with_alpha(CY, 0.3)])
	for k in 9:
		var b := sa - 0.6 + k * 0.075
		fan.append(Cx.xf * Vector2(rx + cos(b) * R, ry + sin(b) * R)); fc.append(Cx.with_alpha(CY, 0.3 * k / 8.0))
	G.ci.draw_polygon(fan, fc)
	Neon.neon(CY, 2, func(): Cx.move_to(rx, ry); Cx.line_to(rx + cos(sa) * R, ry + sin(sa) * R), 0.75)
	var bh := 1.0 if G.LEVE else 1.0 + 0.6 * glow
	for e in all:
		if e.get("isPart"): continue
		var ib := _is_boss(e)
		_blip(rx, ry, R, c, e.x, e.z, e.col if ib else "#ff5a7a", (4 + 2 * sin(G.time * 8)) if ib else 3.0, bh)
	for p in V.pows: _blip(rx, ry, R, c, p.x, p.z, Core.POW[p.k].col, 3.0, bh)
	Cx.fill_rect(rx - 2, ry - 2, 4, 4, "#ffffff")
	# painéis laterais: grades de botões que piscam e grelhas
	if W > 700:
		for s in [1, -1]:
			var gx := W * 0.035 if s > 0 else W * 0.965; var gw := minf(W * 0.1, 150); var cols := 5; var rows := 3; var bw := gw / cols
			for i in rows:
				for j in cols:
					var x := gx + j * bw if s > 0 else gx - (j + 1) * bw; var y := H * 0.885 + i * H * 0.03
					var on := ((int(floor(G.time * (0.7 + ((i * 7 + j * 3) % 5) * 0.35))) + i * 3 + j) % 4) == 0
					var col = LC2[(i * 2 + j + (0 if s > 0 else 3)) % LC2.size()]
					if on:
						Cx.alpha = oa * 0.85
						_frect(x + 5, y + 2, bw - 10, H * 0.018 - 4, col, 1.0 if G.LEVE else 1.0 + 0.8 * glow)
			Cx.alpha = oa
	# tela da esquerda: bombas, escudo e arma
	var mw := minf(W * 0.19, 280); var mh := H * 0.105; var my := H * 0.845; var lx := mid - cw * 1.3 - mw - W * 0.015; var rx2 := mid + cw * 1.3 + W * 0.015
	Core.bombHud(lx + 6, my + mh * 0.5, P.bombs, P.col if G.NP == 2 else "#ffffff", "left")
	# cargas de escudo: acesas num traço só e apagadas noutro (antes: 3 traços)
	for on in [true, false]:
		var ns: int = P.shield
		if (on and ns <= 0) or (not on and ns >= 3): continue
		Neon.neon(Core.POW.E.col, 2, func():
			for i in 3:
				if (i < ns) != on: continue
				var x := lx + 20 + i * 22; var y := my + mh * 0.82
				Cx.move_to(x + 7, y); Cx.arc(x, y, 7, 0, TAU)
		, 1.0 if on else 0.18)
	if mw > 150:
		var wc = "#9ffcff" if P.weapon == "base" else Core.POW[{"laser": "L", "missil": "M", "onda": "O"}[P.weapon]].col
		Neon.glow_text(Tx.t(str(Core.WEAP[P.weapon])).to_upper(), lx + mw - 8, my + 15, 10, wc, "right")
	# tela da direita: horizonte artificial e velocidade (ou bombas do J2)
	var hr := mh * 0.36; var hx := rx2 + hr + 12; var hy := my + mh * 0.56
	Neon.neon(CY, 2, func():
		var o := clampf(c.vy / 620.0, -1, 1) * hr * 0.6
		for k in [0.0, -0.5, 0.5]:
			var yy: float = o + k * hr; var w := hr * 0.4 if k else hr * 1.2
			var seg = _clip_circle(Vector2(hx - sr * yy - cr * w, hy + cr * yy - sr * w), Vector2(hx - sr * yy + cr * w, hy + cr * yy + sr * w), Vector2(hx, hy), hr)
			if seg != null:
				Cx.move_to(seg[0].x, seg[0].y); Cx.line_to(seg[1].x, seg[1].y)
	, 0.85)
	if G.NP == 2: Core.bombHud(rx2 + mw - 6, my + mh * 0.5, G.PL[1].bombs, G.PL[1].col, "right")
	elif mw > 130:
		var vel := (3600.0 if V.phase == "tunel" else (1700.0 if V.phase == "saida" else 900.0)) + Vector2(c.vx, c.vy).length()
		var bx := rx2 + mw - 22; var bh2 := mh * 0.62; var fr := clampf(vel / 4000.0, 0, 1)
		Cx.alpha = oa * 0.85
		Cx.fill_rect(bx + 2, my + mh * 0.26 + bh2 * (1 - fr), 6, bh2 * fr, "#ff3df2" if V.phase == "tunel" else CY)
		Cx.alpha = oa
		Neon.glow_text(Tx.f("VEL %s", [roundi(vel / 10)]), bx - 8, my + mh * 0.62, 11, "#9ffcff", "right")
		Neon.glow_text(Tx.f("ALT %s", [roundi(-c.y)]), bx - 8, my + mh * 0.85, 10, "#9ffcffaa", "right")
	Cx.restore()

## cenário parado na tela (sol, planeta): no original ia para uma imagem em cache; aqui desenha direto
static func bgSprite(nome = null, cx = null, cy = null, rad = null, fn = null):
	fn.call()

# ---------- mundo do setor na GPU (R3): mesma cena do draw3d 2D, com profundidade real ----------
static func _world3d_gpu() -> Array:
	var W: float = G.W; var H: float = G.H; var P: Dictionary = G.P
	var V: Dictionary = G.V3; var c: Dictionary = V.cam; var time: float = G.time; var f: float = FOCAL()
	R3.ensure(V); R3.begin(V, G.cfg.glow, G.cfg.line)
	var all: Array = V.en.duplicate()
	if V.boss:
		all.append(V.boss); all.append_array(parts3d())
	for e in all:
		if e.z > NEAR: R3.inst(e.m, e, e.col, 3.5 if _is_boss(e) else 2.5, 1.0, 1.0 if e.get("flash", 0) > 0 else 0.0)
	if V.boss: _boss3d_gpu(V.boss)
	if V.boss and _sats_alive(V.boss) and V.boss.z > NEAR:
		var B: Dictionary = V.boss
		R3.style(B.col, 1.5, 0.35 + 0.2 * sin(time * 6)); R3.circle(B.x, B.y, B.z, B.s * 1.15, 0.0, TAU, 28)
	# portal de saída
	if V.phase == "saida" and V.exitZ < 4300:
		var z := maxf(V.exitZ, NEAR)
		for i in 3:
			var r := 320.0 - i * 60; R3.style(["#29f3ff", "#ff3df2", "#ffffff"][i], 3)
			var n := 12
			for j in n:
				var a := time * (1.5 + i) * (-1 if i % 2 else 1) + float(j) / n * TAU
				R3.circle(0, -30, z, r, a, a + TAU / n * 0.7, 3)
	for pw in V.pows:
		if pw.z < NEAR: continue
		R3.inst("pow", {"x": pw.x, "y": pw.y, "z": pw.z, "rz": time * 2}, Core.POW[pw.k].col, 2.5, 1.0, 0.0, 48.0)
	for w in V.waves:
		if w.z < NEAR: continue
		R3.style(Core.POW.O.col, 3.5)
		var n := 16
		for k in 2:
			for i in n:
				var u0 := -1 + 2.0 * i / n; var u1 := -1 + 2.0 * (i + 1) / n; var zz: float = w.z - k * 45
				R3.seg(Vector3(w.x + u0 * w.r, w.y + k * 10, zz + (1 - u0 * u0) * 90), Vector3(w.x + u1 * w.r, w.y + k * 10, zz + (1 - u1 * u1) * 90))
	R3.style(Neon.C.flame, 3)
	for b in V.bolts:
		if not b.get("mis"): continue
		var n := _h3(b.vx, b.vy, b.vz)
		if n == 0: n = 1.0
		R3.seg(Vector3(b.x, b.y, b.z), Vector3(b.x - b.vx / n * 90, b.y - b.vy / n * 90, b.z - b.vz / n * 90))
	if P.lasering and not P.gone:
		var tg = V.get("laserTg")
		var tp := Vector3(tg.x, tg.y, tg.z) if (tg and tg.z > NEAR) else Vector3(c.x, c.y, 3000.0)
		R3.style(Neon.C.laserP, 6 + sin(time * 50) * 2)
		for gx in [-130, 130]: R3.seg(Vector3(c.x + gx, c.y + 90, 70), tp)
	if P.drones > 0:
		R3.style(Core.POW.D.col, 2.5, 0.4 if (P.drones < 2 and int(floor(time * 10)) % 2) else 1.0)
		var r := 16.0 * 420.0 / f
		for sd in [-1, 1]:
			var x: float = c.x + sd * 220; var y: float = c.y + 60
			var q := [Vector3(x, y - r, 420), Vector3(x + r, y, 420), Vector3(x, y + r, 420), Vector3(x - r, y, 420)]
			for i in 4: R3.seg(q[i], q[(i + 1) % 4])
	for o in V.orbs:
		if o.z >= NEAR: R3.inst("orb", o, Neon.C.ebul, 2.5, 1.0, 0.0, 26.0)
	for b in V.bolts:
		if b.get("mis"): continue
		R3.style("#ffc2ef" if b.get("p2") else Neon.C.pbul, 3)
		R3.seg(Vector3(b.x, b.y, b.z), Vector3(b.x - b.vx * 0.03, b.y - b.vy * 0.03, b.z - b.vz * 0.03))
	R3.finish()
	# a textura do mundo 3D vai para o Stage (com o tremor de tela do Core.draw)
	G.ci.draw_texture_rect(R3.texture(), Rect2(Cx.xf * Vector2.ZERO, Vector2(W, H)), false)
	# letreiros que continuam 2D: letra dos bônus e aviso do portal
	for pw in V.pows:
		if pw.z < NEAR: continue
		var q: Vector2 = proj(pw.x, pw.y, pw.z); var r := clampf(48 * f / pw.z, 6, 120); var a := clampf(1.4 - pw.z / 4600.0, 0.3, 1)
		var oa := Cx.alpha
		Cx.alpha = oa * a; Neon.glow_text(Tx.letra(pw.k), q.x, q.y + 1, maxf(8, r * 0.95), Core.POW[pw.k].col, "center"); Cx.alpha = oa
	if V.phase == "saida" and V.exitZ < 4300 and V.exitZ > 2500: Neon.glow_text(Tx.t("PORTAL DE VOLTA"), W / 2, H * 0.2, 30, "#29f3ff", "center")
	_glass()
	if OS.get_cmdline_user_args().has("--s3dcmp"):   # DEBUG: arame 2D por cima para conferir a câmera
		for e in all:
			if e.z > NEAR: drawModel(e, "#ffffff", 1.0)
	return all

## reflexo sutil no vidro da cabine (duas faixas diagonais quase transparentes)
static func _glass() -> void:
	var W: float = G.W; var H: float = G.H; var o: Vector2 = Cx.xf * Vector2.ZERO
	var a := 0.025 if Q.level() > 0 else 0.0
	if a <= 0: return
	var cl := Color(0.62, 0.95, 1.0, a); var c0 := Color(0.62, 0.95, 1.0, 0.0)
	for k in [[0.18, 0.1], [0.27, 0.035]]:
		var x0: float = W * k[0]; var w: float = W * k[1]
		var pts := PackedVector2Array([o + Vector2(x0, 0), o + Vector2(x0 + w, 0), o + Vector2(x0 + w - H * 0.45, H * 0.8), o + Vector2(x0 - H * 0.45, H * 0.8)])
		G.ci.draw_polygon(pts, PackedColorArray([c0, cl, cl, c0]))

## extras dos chefes (como drawBoss3dX) em 3D: anéis girando, núcleo, raios, coluna, barbatanas, olhos, íris, pupila, amarras e coroa
static func _boss3d_gpu(B: Dictionary) -> void:
	if B.z < NEAR + 20: return
	var c2 = B.col2 if B.get("col2") else "#ffffff"
	var fu := 1 if B.fury else 0; var v: int = B.v if B.get("v") else 0; var t: float = B.t
	if B.kind == 0:
		for i in 1 + mini(2, v):
			var gg := {"x": B.x, "y": B.y, "z": B.z, "s": B.s * (0.74 - i * 0.16), "rx": B.rx + t * (0.9 + i * 0.4) * (-1 if i % 2 else 1), "ry": B.ry + t * (0.6 + i * 0.3), "rz": -B.rz * 1.3}
			var vv: Array = xform(M3.ring, gg)
			R3.style(B.col if i % 2 else c2, 2, 0.8)
			for k in 16: R3.seg(vv[k], vv[(k + 1) % 16])
		var core := {"x": B.x, "y": B.y, "z": B.z, "rx": t * 1.3, "ry": t * 1.7, "rz": 0.0}
		R3.inst(B.coreM if B.get("coreM") else "octa", core, "#ff3b4e" if fu else c2, 3, 1.0, 1.0 if B.flash > 0 else 0.0, B.s * 0.2 * (0.85 + 0.15 * sin(t * (5 + 6 * fu))))
		var rv: Array = xform(M3.ring, B); var c0 := Vector3(B.x, B.y, B.z)
		R3.style(c2, 1.4, 0.35 + 0.25 * sin(t * 8))
		for i in range(0, 16, 2): R3.seg(c0, rv[i])
	elif B.kind == 1:
		var prev := Vector3(B.x, B.y, B.z)
		R3.style(c2, 2, 0.7)
		for s in B.segs:
			if not s.alive: continue
			var p := Vector3(s.x, s.y, s.z); R3.seg(prev, p); prev = p
		R3.style(B.col, 1.6, 0.8)
		for s in B.segs:
			if not s.alive: continue
			var w := sin(t * 4 + s.i * 0.6) * 0.6
			R3.seg(Vector3(s.x - s.s * 0.9, s.y, s.z), Vector3(s.x - s.s * 2.1, s.y - s.s * (0.6 + w), s.z + s.s))
			R3.seg(Vector3(s.x + s.s * 0.9, s.y, s.z), Vector3(s.x + s.s * 2.1, s.y - s.s * (0.6 - w), s.z + s.s))
		var on := int(floor(t * 3)) % 4 != 0
		R3.style("#ff3b4e" if fu else "#ffffff", 3, 1.0 if on else 0.3)
		for sx in [-0.42, 0.42]:
			var p: Vector3 = pt3(B, sx, -0.15, -1.05)
			R3.circle(p.x, p.y, p.z, maxf(3.0 * p.z / FOCAL(), 0.09 * B.s), 0.0, TAU, 10)
		R3.style(c2, 2)
		var p0: Vector3 = pt3(B, 0, 0.35, -1.4)
		R3.seg(p0, pt3(B, -0.3, 0.55, -0.95)); R3.seg(p0, pt3(B, 0.3, 0.55, -0.95))
	else:
		var zz := maxf(B.z - B.s, NEAR); var R: float = B.s; var c: Dictionary = G.V3.cam
		var lx := clampf((c.x - B.x) / 2000.0, -0.3, 0.3) * R; var ly := clampf((c.y - B.y) / 1500.0, -0.3, 0.3) * R
		var pul := 0.8 + 0.2 * sin(t * (3 + 6 * fu))
		var bx: float = B.x; var by: float = B.y
		R3.style(c2, 2)
		R3.circle(bx, by, zz, R * 0.55, 0.0, TAU, 24)
		for i in 12:
			var b := float(i) / 12 * TAU + t * 0.4
			R3.seg(Vector3(bx + lx * 0.5 + cos(b) * R * 0.22, by + ly * 0.5 + sin(b) * R * 0.22, zz), Vector3(bx + cos(b) * R * 0.52, by + sin(b) * R * 0.52, zz))
		R3.style("#ff3b4e" if fu else "#ffffff", 3)
		R3.circle(bx + lx, by + ly, zz, R * 0.18 * pul, 0.0, TAU, 14)
		if B.get("sats"):
			R3.style(B.col, 1.4, 0.45)
			for s in B.sats:
				if s.alive and randf() < 0.85: R3.seg(Vector3(B.x, B.y, B.z), Vector3(s.x, s.y, s.z))
		if v > 0:
			R3.style(B.col, 1.6, 0.6)
			var n := 8 + v * 2
			for i in n:
				var b := float(i) / n * TAU - t * 0.7
				R3.circle(bx, by, zz, R * 1.25, b, b + PI / n, 3)

static var _pf := {"n": 0, "gpu": 0, "2d": 0}
static func draw3d():
	if _gpu():
		var t0 := Time.get_ticks_usec()
		var all := _world3d_gpu()
		if OS.get_cmdline_user_args().has("--s3dperf"):   # DEBUG: custo de CPU do mundo nos dois caminhos
			var t1 := Time.get_ticks_usec(); _world2d(); var t2 := Time.get_ticks_usec()
			_pf.n += 1; _pf.gpu += t1 - t0; _pf["2d"] += t2 - t1
			var t3 := Time.get_ticks_usec(); _overlay3d(all); _pf.ov = _pf.get("ov", 0) + Time.get_ticks_usec() - t3
			if _pf.n % 60 == 0:
				print("S3PERF setor %d fase %s: mundo GPU %.2f ms | mundo 2D %.2f ms | cabine+HUD %.2f ms" % [G.V3.sector, G.V3.phase, _pf.gpu / 60000.0, _pf["2d"] / 60000.0, _pf.ov / 60000.0]); _pf.gpu = 0; _pf["2d"] = 0; _pf.ov = 0
			return
		_overlay3d(all); return
	_overlay3d(_world2d())

## mundo do setor desenhado à mão no canvas 2D (caminho antigo, reserva com --s3d2d)
static func _world2d() -> Array:
	var W: float = G.W; var H: float = G.H; var P: Dictionary = G.P
	var V: Dictionary = G.V3; var c: Dictionary = V.cam
	if V.sector == 0: # sol synthwave + chão de grade
		var sx := W / 2; var sy := H / 2 - H * 0.06; var sr := H * 0.2
		bgSprite("sol", sx, sy, sr * 1.15, func(): Neon.neon("#ff8a2a", 2.5, func():
			Cx.move_to(sx + sr, sy); Cx.arc(sx, sy, sr, 0, PI, true)
			for i in 6:
				var yy := sy - sr * (0.1 + i * 0.15); var hw := sqrt(maxf(0, sr * sr - (sy - yy) ** 2))
				Cx.move_to(sx - hw, yy); Cx.line_to(sx + hw, yy)
		, 0.45))
		Neon.neon("#ff3df2", 1.4, func():
			var fy := 420.0
			var x := -2700.0
			while x <= 2700:
				seg3(Vector3(x, fy, NEAR), Vector3(x, fy, 4400)); x += 300
			var o := fmod(V.dist, 260.0)
			var z := 260 - o + NEAR
			while z < 4400:
				seg3(Vector3(-2700, fy, z), Vector3(2700, fy, z)); z += 260
		, 0.5)
	elif V.sector == 1: # túnel de anéis
		Neon.neon("#29f3ff", 1.5, func():
			var R := 760.0; var cy := -40.0; var n := 20; var o := fmod(V.dist, 300.0)
			var z := 300 - o + NEAR
			# cada anel é um caminho fechado só (antes: 20 traços soltos por anel = ~280 por quadro,
			# lento no Android). Anéis longe (pequenos na tela) usam menos lados.
			while z < 4400:
				var m := n if z < 2200 else 12
				for i in m:
					var a := float(i) / m * TAU
					var q: Vector2 = proj(cos(a) * R, cy + sin(a) * R, z)
					if i == 0: Cx.move_to(q.x, q.y)
					else: Cx.line_to(q.x, q.y)
				Cx.close_path()
				z += 300
			for i in 10:
				var a := float(i) / 10 * TAU + 0.3
				seg3(Vector3(cos(a) * R, cy + sin(a) * R, NEAR), Vector3(cos(a) * R, cy + sin(a) * R, 4400))
		, 0.45)
	else: # planeta distante
		var px := W * 0.74; var py := H * 0.3; var pr := H * 0.16
		bgSprite("planeta", px, py, pr * 2.05, func(): Neon.neon("#ff9a3c", 2, func():
			Cx.move_to(px + pr, py); Cx.arc(px, py, pr, 0, TAU)
			Cx.move_to(px + pr * 1.9, py); Cx.ellipse(px, py, pr * 1.9, pr * 0.38, -0.25)
			for i in range(1, 4):
				var yy := py - pr + i * pr / 2; var hw := sqrt(maxf(0, pr * pr - (yy - py) ** 2))
				Cx.move_to(px - hw, yy); Cx.line_to(px + hw, yy)
		, 0.35))
	# estrelas em fluxo (uma só chamada de desenho)
	var sl := 0.12 if V.phase == "tunel" else 0.035
	var dz := (3600.0 if V.phase == "tunel" else 900.0) * sl
	var pts := PackedVector2Array()
	for s in V.stars:
		pts.append(Cx.xf * proj(s.x, s.y, s.z)); pts.append(Cx.xf * proj(s.x, s.y, s.z + dz))
	if pts.size(): G.ci.draw_multiline(pts, Cx.with_alpha("#d2f0ff", 0.7), 1.6)
	var time: float = G.time
	# portal de saída
	if V.phase == "saida" and V.exitZ < 4300:
		var z := maxf(V.exitZ, NEAR); var p: Vector2 = proj(0, -30, z); var f: float = FOCAL() / z
		for i in 3:
			var r := (320 - i * 60) * f; var col: String = ["#29f3ff", "#ff3df2", "#ffffff"][i]
			Neon.neon(col, 3, func():
				var n := 12
				for j in n:
					var a := time * (1.5 + i) * (-1 if i % 2 else 1) + float(j) / n * TAU
					Cx.move_to(p.x + cos(a) * r, p.y + sin(a) * r); Cx.arc(p.x, p.y, r, a, a + TAU / n * 0.7)
			)
		if V.exitZ > 2500: Neon.glow_text(Tx.t("PORTAL DE VOLTA"), W / 2, H * 0.2, 30, "#29f3ff", "center")
	# inimigos (do mais longe para o mais perto)
	var all: Array = V.en.duplicate()
	if V.boss:
		all.append(V.boss); all.append_array(parts3d())
	all.sort_custom(func(a, b): return a.z > b.z)
	for e in all:
		if e.z > NEAR: drawModel(e, e.col, 3.5 if _is_boss(e) else 2.5)
	if V.boss: drawBoss3dX(V.boss)
	if V.boss and _sats_alive(V.boss) and V.boss.z > NEAR:
		var B: Dictionary = V.boss; var p: Vector2 = proj(B.x, B.y, B.z); var r: float = B.s * 1.15 * FOCAL() / B.z
		Neon.neon(B.col, 1.5, func(): Cx.move_to(p.x + r, p.y); Cx.arc(p.x, p.y, r, 0, TAU), 0.35 + 0.2 * sin(time * 6))
	for pw in V.pows:
		if pw.z < NEAR: continue
		var q: Vector2 = proj(pw.x, pw.y, pw.z); var r := clampf(48 * FOCAL() / pw.z, 6, 120); var col = Core.POW[pw.k].col; var a := clampf(1.4 - pw.z / 4600.0, 0.3, 1)
		Neon.neon(col, 2.5, func():
			Cx.move_to(q.x + r, q.y); Cx.arc(q.x, q.y, r, 0, TAU)
			var r2 := r * 1.25; var o := time * 2
			for i in 4:
				var b := o + i * PI / 2
				Cx.move_to(q.x + cos(b) * r2, q.y + sin(b) * r2); Cx.arc(q.x, q.y, r2, b, b + 0.6)
		, a)
		var oa := Cx.alpha
		Cx.alpha = oa * a; Neon.glow_text(Tx.letra(pw.k), q.x, q.y + 1, maxf(8, r * 0.95), col, "center"); Cx.alpha = oa
	for w in V.waves:
		if w.z < NEAR: continue
		Neon.neon(Core.POW.O.col, 3.5, func():
			var n := 16
			for k in 2:
				for i in n:
					var u0 := -1 + 2.0 * i / n; var u1 := -1 + 2.0 * (i + 1) / n; var zz: float = w.z - k * 45
					seg3(Vector3(w.x + u0 * w.r, w.y + k * 10, zz + (1 - u0 * u0) * 90), Vector3(w.x + u1 * w.r, w.y + k * 10, zz + (1 - u1 * u1) * 90))
		, clampf(1.3 - w.z / 4600.0, 0.2, 1))
	var mis: Array = V.bolts.filter(func(b): return b.get("mis"))
	if mis.size():
		Neon.neon(Neon.C.flame, 3, func():
			for b in mis:
				var n := _h3(b.vx, b.vy, b.vz)
				if n == 0: n = 1.0
				seg3(Vector3(b.x, b.y, b.z), Vector3(b.x - b.vx / n * 90, b.y - b.vy / n * 90, b.z - b.vz / n * 90))
		)
	if P.lasering and not P.gone:
		var tg = V.get("laserTg")
		var tp: Vector2 = proj(tg.x, tg.y, tg.z) if (tg and tg.z > NEAR) else Vector2(W / 2, H / 2)
		var w := 6 + sin(time * 50) * 2
		Neon.neon(Neon.C.laserP, w, func():
			for gx in [-130, 130]:
				var g: Vector2 = proj(c.x + gx, c.y + 90, 70)
				Cx.move_to(g.x, g.y); Cx.line_to(tp.x, tp.y)
		)
	if P.drones > 0:
		for sd in [-1, 1]:
			Neon.neon(Core.POW.D.col, 2.5, func():
				var p: Vector2 = proj(c.x + sd * 220, c.y + 60, 420); var r := 16.0
				Cx.move_to(p.x, p.y - r); Cx.line_to(p.x + r, p.y); Cx.line_to(p.x, p.y + r); Cx.line_to(p.x - r, p.y); Cx.close_path()
			, 0.4 if (P.drones < 2 and int(floor(time * 10)) % 2) else 1.0)
	if V.orbs.size():
		Neon.neon(Neon.C.ebul, 2.5, func():
			for o in V.orbs:
				if o.z < NEAR: continue
				var p: Vector2 = proj(o.x, o.y, o.z); var r := clampf(26 * FOCAL() / o.z, 2, 90)
				Cx.move_to(p.x + r, p.y); Cx.arc(p.x, p.y, r, 0, TAU); Cx.move_to(p.x + r * 0.4, p.y); Cx.arc(p.x, p.y, r * 0.4, 0, TAU)
		)
	var b2: Array = V.bolts.filter(func(b): return b.get("p2") and not b.get("mis"))
	if b2.size():
		Neon.neon("#ffc2ef", 3, func():
			for b in b2: seg3(Vector3(b.x, b.y, b.z), Vector3(b.x - b.vx * 0.03, b.y - b.vy * 0.03, b.z - b.vz * 0.03))
		)
	if V.bolts.size():
		Neon.neon(Neon.C.pbul, 3, func():
			for b in V.bolts:
				if not b.get("p2") and not b.get("mis"): seg3(Vector3(b.x, b.y, b.z), Vector3(b.x - b.vx * 0.03, b.y - b.vy * 0.03, b.z - b.vz * 0.03))
		)
	return all

## efeitos em tela, cabine, mira e HUD (2D por cima do mundo — igual nos dois caminhos)
static func _overlay3d(all: Array) -> void:
	var W: float = G.W; var H: float = G.H; var P: Dictionary = G.P
	var V: Dictionary = G.V3; var time: float = G.time
	# efeitos em tela
	var ln: float = G.cfg.line
	var oa0 := Cx.alpha
	for p in G.parts:
		var cc: float = cos(p.a) * p.len / 2; var ss: float = sin(p.a) * p.len / 2
		Cx.begin_path(); Cx.move_to(p.x - cc, p.y - ss); Cx.line_to(p.x + cc, p.y + ss)
		Cx.alpha = oa0 * maxf(0, p.life) * 0.25; Cx.stroke(p.col, 9 * ln)
		Cx.alpha = oa0 * maxf(0, p.life); Cx.stroke(p.col, 2.5 * ln)
	Cx.begin_path(); Cx.alpha = oa0
	for r in G.rings:
		Neon.neon(r.col, 2, func(): Cx.arc(r.x, r.y, maxf(0, r.r), 0, TAU), clampf(r.life, 0, 1))
	for t in G.texts:
		Cx.alpha = oa0 * minf(1, t.life * 1.5); Neon.glow_text(t.txt, t.x, t.y, 24, t.col, "center")
	Cx.alpha = oa0
	drawCockpit(all)
	# mira
	var tgt = lockTarget(); var lock: bool = tgt != null
	if tgt:
		var p: Vector2 = proj(tgt.x, tgt.y, tgt.z); var r := maxf(26, minf(140, tgt.s * FOCAL() / tgt.z * (0.6 if _is_boss(tgt) else 1.2)))
		Neon.neon("#ff3b4e", 2, func():
			for i in 4:
				var a := i * PI / 2 + time * 2
				Cx.move_to(p.x + cos(a) * r, p.y + sin(a) * r); Cx.arc(p.x, p.y, r, a, a + 0.7)
		)
	var mc := "#ff3b4e" if lock else "#29f3ff"
	Neon.neon(mc, 2, func():
		var r := 28.0
		Cx.move_to(W / 2 + r, H / 2); Cx.arc(W / 2, H / 2, r, 0, TAU)
		for ab in [[1, 0], [-1, 0], [0, 1], [0, -1]]:
			Cx.move_to(W / 2 + ab[0] * (r + 6), H / 2 + ab[1] * (r + 6)); Cx.line_to(W / 2 + ab[0] * (r + 22), H / 2 + ab[1] * (r + 22))
		Cx.move_to(W / 2 + 3, H / 2); Cx.arc(W / 2, H / 2, 3, 0, TAU)
	)
	if P.reflect > 0:
		Neon.neon(Core.POW.Z.col, 2, func(): Neon.path_shape(Neon.SH.hexa, W / 2, H / 2, minf(W, H) * 0.42, time * 0.5),
			((0.3 if int(floor(time * 10)) % 2 else 0.8) if P.reflect < 2 else 0.6))
	if G.NP == 2 and V.get("aim2") != null:
		var ax: float = W / 2 + V.aim2.x; var ay: float = H / 2 + V.aim2.y; var col = G.PL[1].col
		Neon.neon(col, 2, func():
			var r := 22.0
			Cx.move_to(ax + r, ay); Cx.arc(ax, ay, r, 0, TAU)
			for ab in [[1, 1], [-1, 1], [1, -1], [-1, -1]]:
				Cx.move_to(ax + ab[0] * (r + 4), ay + ab[1] * (r + 4)); Cx.line_to(ax + ab[0] * (r + 14), ay + ab[1] * (r + 14))
		)
		Neon.glow_text("2", ax + 30, ay - 30, 14, col, "left")
	var ptr: Dictionary = Inp.ptr
	if ptr.get("active"):
		var R := STICK_R
		var ox: float = ptr.get("ox", ptr.get("x", 0.0)); var oy: float = ptr.get("oy", ptr.get("y", 0.0))
		var rx: float = ptr.get("rx", ox); var ry: float = ptr.get("ry", oy)
		Neon.neon("#29f3ff", 2, func(): Cx.move_to(ox + R, oy); Cx.arc(ox, oy, R, 0, TAU), 0.45)
		var dx := rx - ox; var dy := ry - oy; var d := Vector2(dx, dy).length(); var m := minf(d, R)
		var kx := ox + (dx / d * m if d else 0.0); var ky := oy + (dy / d * m if d else 0.0)
		Neon.neon("#29f3ff", 3, func(): Cx.move_to(kx + 26, ky); Cx.arc(kx, ky, 26, 0, TAU), 0.8)
	# HUD
	Neon.glow_text(str(G.score).pad_zeros(6), 34, 40, 34, "#ffe14a", "left")
	if G.NP == 2: Neon.glow_text(Tx.t("J1 PILOTA · J2 ARTILHEIRO"), 34, 106, 13, "#9ffcffaa", "left")
	var lbl := Tx.t("SETOR 3D")
	if V.phase == "luta": lbl = Tx.f("SETOR 3D · %s", [str(mini(V.spawned, V.goal)) + "/" + str(V.goal)])
	elif V.phase == "chefe": lbl = Tx.f("SETOR 3D · %s", [Tx.nave(str(V.boss.nome)).to_upper() if V.boss else ""])
	Neon.glow_text(lbl, 34, 80, 18, "#9ffcff", "left")
	var yy := 134 if G.NP == 2 else 110
	var bars: Array = []
	var ah = Core.armasHud(P)
	if ah != null:
		bars = ah.duplicate(); bars.reverse()
	if P.drones > 0: bars.append([Tx.t("Drones"), P.drones, 15, Core.POW.D.col])
	if P.reflect > 0: bars.append([Tx.t("Refletor"), P.reflect, 10, Core.POW.Z.col])
	for bb in bars:
		Core.bar(bb[0], bb[1], bb[2], bb[3], yy); yy += 24
	Core.livesHud()
	if V.boss:
		var B: Dictionary = V.boss; var nar := W < 900; var bw := W - 68 if nar else minf(600, W * 0.5); var bx := 34.0 if nar else W / 2 - bw / 2; var by := 140.0 if nar else 70.0
		Neon.glow_text(Tx.nave(B.nome) + (Tx.t(" — FÚRIA") if B.fury else ""), bx + bw, by + 34, 15, B.col, "right")
		Neon.neon(B.col, 2, func(): Cx.rect(bx, by, bw, 14))
		Cx.alpha = oa0 * 0.8; Cx.fill_rect(bx + 3, by + 3, (bw - 6) * maxf(0, float(B.hp) / B.maxhp), 8, B.col); Cx.alpha = oa0
	if G.banner > 0:
		Cx.alpha = oa0 * minf(1, G.banner * 1.5)
		Neon.glow_text(G.bannerTxt, W / 2, H * 0.36, Neon.fit_size(G.bannerTxt, 100, W * 0.62), G.bannerCol, "center", true)
		if G.bannerSub: Neon.glow_text(G.bannerSub, W / 2, H * 0.36 + 75, Neon.fit_size(G.bannerSub, 34, W * 0.62), G.bannerCol, "center")
		Cx.alpha = oa0
	if P.inv > 0 and not P.gone and int(floor(time * 8)) % 2: Neon.neon("#29f3ff", 2, func(): Cx.rect(8, 8, W - 16, H - 16), 0.35)
	if V.hit > 0:
		Cx.set_transform_identity(); Cx.fill_rect(0, 0, W, H, Color(1, 40 / 255.0, 80 / 255.0, V.hit * 0.45))
	if G.flash > 0:
		Cx.set_transform_identity(); Cx.fill_rect(0, 0, W, H, Color(1, 1, 1, minf(0.6, G.flash * 0.5)))
