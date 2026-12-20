class_name Lat
## Travessia lateral (fases vistas de lado) — port fiel das linhas 917–1187 do original.
## Estado da fase: G.LT (Dictionary; G.LT.on).
## Inimigos laterais (e.lt) são desenhados pelo laço genérico de inimigos do Core.draw()
## (neonSh com e.sh, drawZExtras para o cano da ltorre, drawBossDeco para o chefe), como no original:
## não há função de desenho própria por inimigo aqui (não existe Lat.drawL).
##
## Chamadas que o Core faz (como no original):
##   Lat.updateLat(dt)            em update(), se G.LT.on
##   Lat.updateL(e, dt, alive)    para cada inimigo com e.lt
##   Lat.latAt(x) -> [teto, chão] / Lat.latHit(x, y) -> bool
##   Lat.spawnAt(p) / Lat.latRot(n0) / Lat.plShape()
##   Lat.drawLat()                no draw(), se G.LT.on (já chama drawLatFar)
##   Lat.updateTurn(pt, dt) / Lat.drawTurn(pt)   via updatePortal/drawPortal2d (S3) quando portal.kind == "lat"
##   Lat.startLat() / Lat.endLat()   Lat.LZON[G.LT.zt] (nome/col para HUD e faíscas)

const NOTETO := -400.0

static var LZON := [
	{"nome": "Estação Orbital", "col": "#29f3ff", "col2": "#ff3df2", "teto": true, "estilo": "bloco"},
	{"nome": "Caverna do Asteroide", "col": "#ff9a3c", "col2": "#ffe14a", "teto": true, "estilo": "rocha"},
	{"nome": "Mar de Plasma", "col": "#00ffb3", "col2": "#c47dff", "teto": false, "estilo": "onda"},
	{"nome": "Rio do Cânion", "col": "#6cff5a", "col2": "#29f3ff", "teto": false, "estilo": "monte"}]

static var LSTEP := 40.0

# ---------- utilidades locais ----------
## clamp do JS: Math.max(a, Math.min(b, v))  (difere do clampf quando a > b)
static func _clamp(v: float, a: float, b: float) -> float:
	return maxf(a, minf(b, v))

## tone(f1,f2,dur,type,vol) do original — chama Snd.tone (o agente de áudio está expondo).
static func _tone(f1: float, f2: float, dur: float, type: String, vol: float) -> void:
	if Snd.has_method("tone"):
		Snd.call("tone", f1, f2, dur, type, vol)

## ctx.moveTo no primeiro ponto e lineTo nos demais (c.forEach((k,i)=>i?lineTo:moveTo))
static func _line(i: int, x: float, y: float) -> void:
	if i: Cx.line_to(x, y)
	else: Cx.move_to(x, y)

# ----- naves de perfil (vistas de lado). Desenhadas em coordenadas de tela (x para a direita, y para baixo)
# e convertidas para o referencial do jogo (nariz em −y), de modo que rot = π/2 deixa o desenho exatamente como foi feito.
static func toL(XY = null):
	return [float(XY[1]), -float(XY[0])]

static func side(pp: Array) -> Array:
	var out := []
	for p in pp:
		var q := []
		for v in p: q.append(toL(v))
		out.append(q)
	return out

static var SHL := {
	# jogador: nariz à direita, cabine, deriva (leme) em cima atrás, asa embaixo, bocal atrás
	"player": side([
		[[1, 0.04], [0.62, -0.12], [0.3, -0.2], [-0.5, -0.2], [-0.72, -0.72], [-0.92, -0.72], [-0.86, -0.16], [-0.95, -0.14], [-0.95, 0.16], [-0.55, 0.24], [0.45, 0.22], [0.82, 0.14]],
		[[0.5, -0.15], [0.28, -0.4], [0, -0.43], [-0.18, -0.2]],
		[[0.18, 0.2], [-0.3, 0.55], [-0.56, 0.55], [-0.42, 0.21]],
		[[0.12, 0.03], [-0.52, 0.03]], [[-0.62, -0.5], [-0.8, -0.5]]]),
	# caça inimigo: nariz à esquerda
	"caca": side([
		[[-1, 0.02], [-0.55, -0.16], [0.25, -0.2], [0.55, -0.62], [0.82, -0.62], [0.78, -0.12], [0.95, 0.08], [0.55, 0.26], [-0.55, 0.2]],
		[[-0.5, -0.14], [-0.28, -0.38], [0.04, -0.2]],
		[[-0.1, 0.18], [0.35, 0.58], [0.6, 0.58], [0.48, 0.2]]]),
	# kamikaze: dardo com aletas
	"kami": side([[[-1, 0], [-0.6, -0.18], [0.55, -0.18], [0.95, -0.58], [0.95, 0.58], [0.55, 0.18], [-0.6, 0.18]], [[-0.35, -0.18], [-0.35, 0.18]], [[0.2, 0], [0.95, 0]]]),
	# disco voador visto de lado
	"disco": side([[[-1, 0.1], [-0.62, -0.12], [0.62, -0.12], [1, 0.1], [0.62, 0.32], [-0.62, 0.32]], [[-0.42, -0.12], [-0.25, -0.52], [0.25, -0.52], [0.42, -0.12]],
		[[-0.55, 0.1], [-0.45, 0.1]], [[-0.05, 0.1], [0.05, 0.1]], [[0.45, 0.1], [0.55, 0.1]]]),
	# torre: base sobre o chão e cúpula (o cano é desenhado à parte, mirando)
	"torre": side([[[-0.95, 0.6], [-0.7, 0.1], [0.7, 0.1], [0.95, 0.6]], [[-0.55, 0.1], [-0.42, -0.3], [0, -0.48], [0.42, -0.3], [0.55, 0.1]], [[-0.3, 0.35], [0.3, 0.35]]]),
	# foguete de pé no chão
	"fogue": side([[[0, -1], [0.3, -0.55], [0.3, 0.55], [0.62, 0.95], [-0.62, 0.95], [-0.3, 0.55], [-0.3, -0.55]], [[-0.3, -0.3], [0.3, -0.3]]]),
}

static func plShape():
	return SHL.player if G.LT.get("on") else Neon.SH.player

# nave-mãe de perfil, gerada com semente (casco com proa à esquerda, superestrutura, torres, motores na popa)
static var LBCACHE := {}

static func genLBoss(k = null):
	if LBCACHE.get(k): return LBCACHE[k]
	var R: Callable = Boss.rngOf(k * 40503 + 911)
	var rr := func(a: float, b: float) -> float: return a + float(R.call()) * (b - a)
	var pick := func(a: Array): return a[int(float(R.call()) * a.size())]
	var def = Boss.bossDef(k)
	var ht: float = rr.call(0.17, 0.26)
	var hb: float = rr.call(0.2, 0.3)
	var proa = pick.call(["ponta", "cunha", "martelo"])
	var sh := []
	# casco
	var casco: Array
	if proa == "ponta":
		casco = [[-1, 0.04], [-0.72, -ht], [0.86, -ht], [1, -ht + 0.06], [1, hb - 0.06], [0.82, hb], [-0.55, hb], [-0.78, hb * 0.4]]
	elif proa == "cunha":
		casco = [[-1, -ht], [0.86, -ht], [1, -ht + 0.06], [1, hb - 0.06], [0.82, hb], [-0.6, hb], [-1, -ht * 0.1]]
	else:
		casco = [[-1, -ht - 0.08], [-0.84, -ht - 0.08], [-0.8, -ht], [0.88, -ht], [1, -ht + 0.08], [1, hb - 0.08], [0.84, hb], [-0.8, hb], [-0.84, hb + 0.08], [-1, hb + 0.08]]
	sh.append(casco)
	sh.append([[-0.7, 0.02], [0.9, 0.02]])                                    # faixa no casco
	# superestrutura (blocos em degraus) sobre o convés
	var nb := 1 + int(float(R.call()) * 2)
	var tops := []
	var x0: float = rr.call(-0.45, -0.1)
	for b in nb:
		var w: float = rr.call(0.18, 0.32)
		var tiers := 1 + int(float(R.call()) * 3)
		var y := -ht
		var ww := w
		for t in tiers:
			var hh: float = rr.call(0.08, 0.14)
			var c := x0 + w / 2
			sh.append([[c - ww / 2, y], [c - ww / 2 + 0.03, y - hh], [c + ww / 2, y - hh], [c + ww / 2, y]])
			y -= hh
			ww *= rr.call(0.55, 0.8)
		tops.append([x0 + w / 2, y])
		var ant: float = rr.call(0.12, 0.22)
		sh.append([[x0 + w / 2, y], [x0 + w / 2, y - ant]])
		x0 += w + rr.call(0.12, 0.3)
		if x0 > 0.6: break
	# janelas no casco
	var nj := 5 + int(float(R.call()) * 5)
	for i in nj:
		var x := -0.55 + i * (1.3 / nj)
		sh.append([[x, 0.1], [x + 0.05, 0.1], [x + 0.05, 0.15], [x, 0.15]])
	# barbatana ou casulo embaixo
	if float(R.call()) < 0.6:
		var c: float = rr.call(-0.2, 0.4)
		var b1: float = rr.call(0.18, 0.3)
		var b2: float = rr.call(0.12, 0.2)
		sh.append([[c - 0.2, hb], [c + 0.1, hb], [c + 0.28, hb + b1], [c - 0.05, hb + b2]])
	# bocais dos motores na popa
	var ne := 1 + int(float(R.call()) * 3)
	var eng := []
	for i in ne:
		var y := -ht + 0.08 + (i + 0.5) * ((ht + hb - 0.16) / ne)
		sh.append([[1, y - 0.05], [1.08, y - 0.07], [1.08, y + 0.07], [1, y + 0.05]])
		eng.append(y)
	# torres de tiro no convés e embaixo
	var GN := []
	var ng := 2 + int(float(R.call()) * 2)
	for i in ng:
		var x: float = rr.call(-0.75, 0.75)
		var emb := i % 2 == 1
		GN.append([x, hb + 0.04 if emb else -ht - 0.04])
	var deco := []
	for y in eng:
		var q = toL([1.08, y])
		deco.append({"t": "eng", "x": q[0], "y": q[1], "w": 0.05, "l": rr.call(0.9, 1.4)})
	for g in GN:
		var p = toL(g)
		deco.append({"t": "gun", "x": p[0], "y": p[1]})
	var cp = toL([rr.call(-0.3, 0.3), 0.06])
	deco.append({"t": "core", "x": cp[0], "y": cp[1], "r": 0.06, "f": pick.call(["dia", "circ", "hex", "tri"])})
	var lp := [toL(casco[0])]
	for tp in tops: lp.append(toL(tp))
	deco.append({"t": "lights", "p": lp})
	deco.append({"t": "lights", "p": [toL([1, hb - 0.06]), toL([1, -ht + 0.06])], "ph": 1})
	var guns := []
	for g in GN: guns.append(toL(g))
	var out := {"nome": def.nome, "col": def.col, "col2": def.col2, "hp": def.hp, "shape": side(sh), "deco": deco, "guns": guns, "ht": ht, "hb": hb}
	LBCACHE[k] = out
	return out

# paisagem ao fundo (paralaxe) para dar profundidade na visão lateral
static func drawLatFar():
	var L = G.LT
	var Z = LZON[L.zt]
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
			_line(i, x, y)
			if Z.estilo == "bloco": Cx.line_to(x + st, y)
	, 0.16)

static func latGap():
	return maxf(340.0, 480.0 - G.LT.c * 25)

# uma coluna nova do terreno (teto e chão) na posição x
static func latCol(x = null):
	var L = G.LT
	var H: float = G.H
	var Z = LZON[L.zt]
	var g: float = latGap()
	var fl = L.flat
	L.n += 1
	var top := NOTETO
	var bot := 0.0
	if Z.estilo == "bloco":
		L.run -= 1
		if L.run <= 0:
			L.run = 3 + int(randf() * 6)
			var q := func(v: float) -> float: return round(v / 60.0) * 60.0
			L.tt = 0.0 if fl else q.call(randf() * minf(300.0, H - g - 60))
			L.tb = H if fl else minf(H, q.call(L.tt + g + 30 + randf() * maxf(0.0, H - L.tt - g - 30)))
		top = L.tt; bot = L.tb
	elif Z.estilo == "rocha":
		L.run -= 1
		if L.run <= 0:
			L.run = 4 + int(randf() * 4)
			L.tt = 10.0 if fl else 20 + randf() * (H - g - 60) * 0.75
			L.tb = H - 10 if fl else minf(H - 20, L.tt + g + randf() * maxf(0.0, H - L.tt - g - 40))
		L.ct += (L.tt - L.ct) * 0.3 + (randf() - 0.5) * 26
		L.cb += (L.tb - L.cb) * 0.3 + (randf() - 0.5) * 26
		if L.cb - L.ct < g * 0.95:
			var m: float = (L.ct + L.cb) / 2.0
			L.ct = m - g * 0.475; L.cb = m + g * 0.475
		top = L.ct; bot = L.cb
	elif Z.estilo == "onda":
		bot = H - 50 if fl else H - 115 + sin(L.n * 0.21) * 38 + sin(L.n * 0.057) * 70
	else:
		L.run -= 1
		if L.run <= 0:
			L.run = 3 + int(randf() * 5)
			L.tb = H - 50 if fl else H - 90 - randf() * minf(310.0, H - g - 110)
		L.cb += (L.tb - L.cb) * 0.38 + (randf() - 0.5) * 30
		bot = L.cb
	return {"x": float(x), "top": top, "bot": bot, "n": L.n}

# teto e chão na posição x (interpolados entre as colunas)
static func latAt(x = null):
	var c = G.LT.get("cols")
	if not c: return [NOTETO, G.H + 200]
	var f: float = (x - c[0].x) / LSTEP
	var i := int(floor(f))
	if i < 0: return [c[0].top, c[0].bot]
	if i >= c.size() - 1:
		var l = c[c.size() - 1]
		return [l.top, l.bot]
	var u := f - i
	var a = c[i]
	var b = c[i + 1]
	return [a.top + (b.top - a.top) * u, a.bot + (b.bot - a.bot) * u]

static func latHit(x = null, y = null):
	var tb = latAt(x)
	return y < tb[0] or y > tb[1]

# posição de (re)nascer do jogador
static func spawnAt(q = null):
	if G.LT.get("on"):
		var x: float = G.W * 0.16
		var tb = latAt(x)
		var t: float = tb[0]
		var b: float = tb[1]
		var lo := maxf(60.0, t + 60)
		var hi := minf(G.H - 60, b - 60)
		q.x = x
		var off := 0.0
		if G.NP == 2: off = 60.0 if q.get("idx") else -60.0
		q.y = _clamp((maxf(t, 0.0) + minf(b, G.H)) / 2.0 + off, lo, hi)
		q.rot = PI / 2
	else:
		q.x = G.slotX(q.idx); q.y = G.H - 110; q.rot = 0.0
	q.vx = 0.0; q.vy = 0.0

# tiros que acabaram de sair: giram 90° (para a frente = direita)
static func latRot(n0 = null):
	var P = G.P
	for i in range(n0, G.bul.size()):
		var b = G.bul[i]
		var dx: float = b.x - P.x
		var dy: float = b.y - P.y
		b.x = P.x - dy; b.y = P.y + dx
		var vx = b.vx
		b.vx = -b.vy; b.vy = vx
		if b.get("t") == "w": b.lat = 1

static func startLat():
	var z: int = G.zoneOf(G.wave)
	G.LT = {"on": true, "phase": "cruza", "t": 0.0, "pt": 0.0, "zt": z % 4, "c": z, "v": 150.0 + 8 * mini(z, 8), "cols": [], "n": 0, "run": 0,
		"tt": 0.0, "tb": G.H, "ct": 60.0, "cb": G.H - 60, "flat": true, "qt": 0.0, "q": []}
	var x := -LSTEP * 2
	while x < G.W + LSTEP * 3:
		G.LT.cols.append(latCol(x))
		x += LSTEP
	G.LT.flat = false; G.LT.run = 0; G.LT.q = latScript()
	G.portal = null; G.cany = null; G.form = null; G.bul = []; G.ebul = []; G.ens = []
	for q in G.PL:
		q.r = 30; q.sc = 1; q.cool = 0; q.dash = 0
		if not q.get("gone"): spawnAt(q)
		q.rot = PI / 2; q.inv = 2.5
	G.P = G.PL[0]
	G.banner = 3.2; G.bannerTxt = "TRAVESSIA"; G.bannerSub = LZON[G.LT.zt].nome; G.bannerCol = LZON[G.LT.zt].col
	Snd.M.tr = 0; Snd.M.zone = G.zone
	Snd.music_mode("lat"); Snd.sfx("wave"); Snd.boom(1.2)

static func endLat():
	G.P = G.PL[0]
	for p in G.pows: Core.collect(p.k)
	G.pows = []
	G.LT = {"on": false}; G.flash = 1.2
	for q in G.PL:
		q.rot = 0.0; q.inv = 2.5; q.dash = 0
		if not q.get("gone"): spawnAt(q)
	G.bul = []; G.ebul = []; G.ens = []
	Foes.initZone(G.zone); Snd.boom(1.2); Core.nextWave()

static func latScript():
	var L = G.LT
	var z: int = L.zt
	var c: int = L.c
	var q := []
	var t := 3.0
	var pool := [["lzig", 3], ["lcaca", 3], ["lkami", 2], ["ltorre", 3], ["lfogue", 2], ["lmina", 2 if c > 0 else 1]]
	if z == 0: pool.append_array([["lcaca", 2], ["lkami", 1]])
	if z == 1: pool.append(["lrocha", 5])
	if z == 2: pool.append(["lbolha", 4])
	if z == 3: pool.append_array([["lfogue", 4], ["ltorre", 2]])
	var tot := 0
	for p in pool: tot += p[1]
	var n := mini(44, 20 + 4 * c)
	# a primeira travessia de cada tipo de cenário apresenta os inimigos um a um
	var lastI: Array = ["lfogue", "lfogue", "lrocha", "lbolha", "lfogue"]
	var intro := ["lzig", "ltorre", "lcaca", lastI[z] if z >= 0 and z < lastI.size() else "lfogue"]
	for i in n:
		var type: String
		if i < intro.size() and c < 4: type = intro[i]
		else:
			var r := randf() * tot
			type = "lzig"
			for p in pool:
				r -= p[1]
				if r < 0:
					type = p[0]; break
		if type == "lzig": q.append({"t": t, "f": func(): spawnLGroup()})
		elif type == "lkami":
			for j in 3: q.append({"t": t + j * 0.35, "f": func(): spawnL("lkami")})
		else:
			var ty := type
			q.append({"t": t, "f": func(): spawnL(ty)})
		t += maxf(0.85, 2.1 - 0.12 * c) + (1.3 if type == "lzig" else 0.0)
	return q

static func spawnL(type = null, y = null):
	var W: float = G.W
	var H: float = G.H
	var C = Neon.C
	var tb = latAt(W + 60)
	var t: float = tb[0]
	var b: float = tb[1]
	var lo := maxf(70.0, t + 70)
	var hi := minf(H - 70, b - 70)
	var e := {"type": type, "lt": 1, "t": 0.0, "flash": 0.0, "x": W + 60, "y": float(y) if y != null else (lo + randf() * maxf(10.0, hi - lo)), "vx": 0.0, "vy": 0.0, "rot": PI / 2}
	match type:
		"lcaca": e.merge({"r": 32, "hp": 3, "col": C.diver, "pts": 220, "sh": SHL.caca, "ph": 0, "tx": W * (0.6 + randf() * 0.28), "fire": 1.1}, true)
		"lkami": e.merge({"r": 24, "hp": 1, "col": "#ff3b4e", "pts": 160, "sh": SHL.kami, "vx": -(380.0 + 30 * mini(G.LT.c, 8)), "vy": 0.0}, true)
		"lmina": e.merge({"r": 24, "hp": 3, "col": C.mine, "pts": 200, "sh": Neon.SH.mine, "sp": G.LT.v * 0.7, "y0": e.y, "ph": randf() * 6}, true)
		"lrocha":
			var s := randf()
			var vx: float = -(G.LT.v + 40 + randf() * 120)
			var vy := (randf() - 0.5) * 120
			var vr := (randf() - 0.5) * 2
			e.merge({"r": 28 + s * 30, "hp": 2 + roundi(s * 3), "col": C.rocha, "pts": 100, "sh": [Foes.rockPoly(10, 0.45)], "vx": vx, "vy": vy, "vr": vr}, true)
		"ltorre":
			var teto: bool = LZON[G.LT.zt].teto and randf() < 0.45
			e.merge({"r": 28, "hp": 3, "col": C.gun, "pts": 200, "sh": SHL.torre, "rot": -PI / 2 if teto else PI / 2, "teto": teto, "fire": 1 + randf(), "chao": 1, "y": t if teto else b}, true)
		"lfogue": e.merge({"r": 22, "hp": 1, "col": C.zig, "pts": 150, "sh": SHL.fogue, "rot": PI / 2, "chao": 1, "go": 0, "trig": 200 + randf() * 260, "y": b}, true)
		"lbolha":
			var bx := W * (0.45 + randf() * 0.5)
			var bvy := -(70 + randf() * 40)
			e.merge({"r": 32, "hp": 4, "col": C.medusa, "pts": 300, "sh": Neon.SH.medusa, "x": bx, "y": H + 50, "vy": bvy, "fire": 1.8, "rot": 0.0}, true)
	G.ens.append(e)
	return e

# esquadrilha de 6 em ondulação: derrubar todas dá um bônus
static func spawnLGroup():
	var W: float = G.W
	var H: float = G.H
	var tb = latAt(W + 60)
	var lo := maxf(140.0, tb[0] + 130)
	var hi := minf(H - 140, tb[1] - 130)
	var y0 := lo + randf() * maxf(10.0, hi - lo)
	var g := {"n": 6}
	var amp := minf(110.0, (hi - lo) / 2 + 60)
	for i in 6:
		G.ens.append({"type": "lzig", "lt": 1, "grp": g, "t": 0.0, "flash": 0.0, "x": W + 60 + i * 70, "y": y0, "y0": y0, "amp": amp, "ph": -i * 0.55,
			"sp": 300.0 + 20 * mini(G.LT.c, 8), "vx": 0.0, "vy": 0.0, "rot": PI / 2, "r": 24, "hp": 1, "col": Neon.C.zig, "pts": 120, "sh": SHL.disco})

static func updateLat(dt = null):
	var L = G.LT
	L.t += dt
	L.dist = float(L.get("dist", 0.0)) + L.v * dt
	for c in L.cols: c.x -= L.v * dt
	while L.cols.size() and L.cols[0].x < -LSTEP * 2: L.cols.pop_front()
	while L.cols[L.cols.size() - 1].x < G.W + LSTEP * 2: L.cols.append(latCol(L.cols[L.cols.size() - 1].x + LSTEP))
	if L.phase == "cruza":
		L.qt += dt
		while L.q.size() and L.q[0].t <= L.qt: L.q.pop_front().f.call()
		if not L.q.size() and G.ens.all(func(e): return true if e.get("chao") else false) and G.anyAlive():
			L.phase = "abre"; L.pt = 0.0; L.flat = true; L.run = 0
	elif L.phase == "abre":
		L.pt += dt
		if L.pt > 3.2:
			L.phase = "chefe"; spawnLBoss()
	elif L.phase == "chefe":
		if not G.ens.any(func(e): return e.type == "boss"):
			L.phase = "saida"; L.pt = 0.0
			G.texts.append({"x": G.W / 2, "y": G.H * 0.3, "txt": "TRAVESSIA COMPLETA", "col": LZON[L.zt].col, "life": 2.6})
	elif L.phase == "saida":
		L.pt += dt
		if L.pt > 4 and G.anyAlive(): endLat()

static func updateL(e = null, dt = null, alive = null):
	var L = G.LT
	var P = G.P
	var W: float = G.W
	var H: float = G.H
	match e.type:
		"boss":
			updateLBoss(e, dt, alive); return
		"lcaca":
			if e.ph == 0:
				e.x += (e.tx - e.x) * minf(1.0, dt * 1.5); e.y += sin(e.t * 1.7) * 50 * dt; e.fire -= dt
				if e.fire <= 0 and alive and e.x < W - 30:
					e.fire = 1.7 / G.D()
					var a := atan2(P.y - e.y, P.x - e.x)
					for d in [-0.13, 0.0, 0.13]: Foes.eshoot(e.x - 20, e.y, a + d, 330)
					Snd.sfx("eshot", e.x)
				if e.t > 6:
					e.ph = 1; e.vx = -60.0; Snd.sfx("dash")
				e.rot = PI / 2
			else:
				e.vx -= 700 * dt; e.x += e.vx * dt; e.y += (P.y - e.y) * dt * 0.9; e.rot = atan2(-e.vx, (P.y - e.y) * 0.9)
		"lzig":
			e.x -= e.sp * dt; e.y = e.y0 + sin(e.t * 2.6 + e.ph) * e.amp; e.rot = PI / 2 - cos(e.t * 2.6 + e.ph) * 0.18
		"lkami":
			e.vy += signf(P.y - e.y) * 520 * dt; e.vy = _clamp(e.vy, -260, 260); e.x += e.vx * dt; e.y += e.vy * dt; e.rot = atan2(-e.vx, e.vy)
		"lmina":
			e.x -= e.sp * dt; e.y = e.y0 + sin(e.t * 1.4 + e.ph) * 26; e.rot += dt * 1.5
		"lrocha":
			e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt
			var tb = latAt(e.x)
			if (e.y < maxf(tb[0], 0.0) + e.r and e.vy < 0) or (e.y > minf(tb[1], H) - e.r and e.vy > 0): e.vy *= -1
		"ltorre":
			e.x -= L.v * dt
			var tb = latAt(e.x)
			e.y = tb[0] + e.r * 0.6 if e.teto else tb[1] - e.r * 0.6
			e.aim = atan2(P.y - e.y, P.x - e.x)
			e.fire -= dt
			if e.fire <= 0 and alive and e.x < W - 40 and e.x > 60:
				e.fire = 2.1 / G.D()
				var s := 1.0 if e.teto else -1.0
				Foes.eaim(e.x + cos(e.aim) * e.r * 1.25, e.y + s * 0.3 * e.r + sin(e.aim) * e.r * 1.25, 320)
		"lfogue":
			if not e.get("go"):
				e.x -= L.v * dt
				var tb = latAt(e.x)
				e.y = tb[1] - e.r * 0.8
				var q = Core.nearestPl(e.x, e.y)
				if alive and e.x - q.x < e.trig:
					e.go = 1; e.vy = -80.0; Snd.sfx("missile", e.x)
			else:
				e.x -= L.v * dt * 0.6; e.vy -= 560 * dt; e.y += e.vy * dt
				if randf() < 0.7: G.parts.append({"x": e.x, "y": e.y + e.r, "vx": (randf() - 0.5) * 40, "vy": 120.0, "a": PI / 2, "va": 0.0, "len": 8.0, "col": Neon.C.flame, "life": 0.4, "dec": 2.5})
				var tb = latAt(e.x)
				if e.y < tb[0] + 8:
					e.dead = 1; Neon.shatter(e.sh, e.x, e.y, e.r, e.rot, e.col); Snd.boom(0.5, e.x)
		"lbolha":
			e.y += (-200.0 if e.t > 12 else e.vy) * dt; e.x -= L.v * 0.45 * dt; e.rot = sin(e.t * 1.3) * 0.15; e.fire -= dt
			if e.fire <= 0 and alive and e.y < H - 60:
				e.fire = 2.6 / G.D()
				G.ebul.append({"x": e.x - e.r, "y": e.y, "vx": -170.0, "vy": 0.0, "homing": true, "life": 4.5})
				_tone(300, 120, 0.3, "sine", 0.05)

# ----- chefe lateral: nave-mãe gerada (nunca se repete) que entra pela direita, de lado -----
static var LPATS := ["lleque", "lraio", "lparede", "lminas", "lesquadrilha", "lorbes"]

static func spawnLBoss():
	var L = G.LT
	var c: int = L.c
	var k := 1000 + c
	var def = genLBoss(k)
	var R: Callable = Boss.rngOf(k * 7919 + 17)
	var W: float = G.W
	var H: float = G.H
	var len := minf(250.0, W * 0.19)
	var pats := ["lrajada"]
	var pool := LPATS.duplicate()
	for i in 2 + mini(2, int(floor(c / 2.0))):
		pats.append(pool.pop_at(int(float(R.call()) * pool.size())))
	var hp := roundi(def.hp * (1.4 + 0.35 * c))
	var furia := "lespiral" if float(R.call()) < 0.5 else "linvestida"
	var e := {"type": "boss", "lt": 1, "k": k, "tier": int(floor(c / 2.0)), "h": 1 + 0.12 * c, "nome": def.nome, "sh": def.shape, "col": def.col, "col2": def.col2,
		"deco": def.deco, "guns": def.guns, "cracks": Boss.bossCracks(),
		"r": len, "rx": len * 0.95, "ry": len * maxf(def.ht, def.hb) * 1.45, "vext": len * 0.62, "x": W + len * 1.2 + 80, "y": H / 2, "tx": W - len - 60,
		"hp": hp, "maxhp": hp, "pts": 4000 * (c + 1), "t": 0.0, "flash": 0.0, "rot": PI / 2,
		"pats": pats, "pi": -1, "pt": 2.6, "burst": 0, "bt": 0.0, "spiral": 0.0, "st": 0.0, "sa": 0.0, "beams": [], "hb": [], "dive": null, "fury": false, "furia": furia}
	G.ens.append(e)
	G.banner = 2.8; G.bannerTxt = str(def.nome).to_upper(); G.bannerSub = ""; G.bannerCol = def.col
	Snd.music_mode("latboss"); Snd.sfx("wave")

static func latBossPat(e = null, name = null):
	var H: float = G.H
	var P = G.P
	var h: float = e.h
	var sp := func(v: float) -> float: return v * minf(1.6, h)
	var fx: float = e.x - e.rx * 0.7
	var fu := 1 if e.fury else 0
	match name:
		"lrajada":
			e.burst = 4 + mini(e.k - 1000, 5) + 2 * fu; e.bt = 0.0
		"lleque":
			var n: int = 7 + 2 * e.tier + 2 * fu
			for i in n: Foes.eshoot(fx, e.y, PI + (i - (n - 1) / 2.0) * 0.17, sp.call(300))
			Snd.sfx("eshot", e.x)
		"lraio":
			var n: int = 1 + e.tier + fu
			for i in n:
				var off: float = 0.0 if i == 0 else (1.0 if i % 2 else -1.0) * ceil(i / 2.0) * 170
				e.hb.append({"y": _clamp(P.y + off, 40, H - 40), "ph": "charge", "t": 1.1})
			Snd.sfx("charge", e.x)
		"lparede":
			var gap := 140 + randf() * (H - 280)
			var gw := maxf(130.0, 190.0 - e.tier * 20)
			var y := 24.0
			while y < H:
				if absf(y - gap) > gw / 2: Foes.eshoot(fx, y, PI, sp.call(190))
				y += 44
			Snd.sfx("eshot", e.x)
		"lminas":
			for i in 2 + e.tier:
				spawnL("lmina", _clamp(e.y + (i - (1 + e.tier) / 2.0) * 130, 70, H - 70)).x = fx
		"lesquadrilha":
			for i in 3 + e.tier:
				spawnL("lkami", _clamp(e.y + (i - (2 + e.tier) / 2.0) * 90, 60, H - 60)).x = fx - i * 30
		"lorbes":
			for i in 3 + e.tier:
				var a: float = PI + (i - (2 + e.tier) / 2.0) * 0.5
				G.ebul.append({"x": fx, "y": e.y, "vx": cos(a) * 160, "vy": sin(a) * 160, "homing": true, "life": 5.0})
			_tone(300, 90, 0.4, "sine", 0.08)
		"lespiral":
			e.spiral = 2.2; e.st = 0.0
		"linvestida":
			e.dive = {"ph": "go", "ty": P.y}; _tone(180, 60, 0.6, "sawtooth", 0.06)

static func updateLBoss(e = null, dt = null, alive = null):
	var W: float = G.W
	var H: float = G.H
	if e.hp < e.maxhp * 0.5 and randf() < dt * (2.5 + 5 * (1 if e.fury else 0)) and e.cracks.size():
		var k = e.cracks[int(randf() * e.cracks.size())][0]
		var p = Boss.bossT(e).call(k[0], k[1])
		Neon.spark(p[0], p[1], e.col if randf() < 0.5 else "#ffffff", 3)
	if e.x > e.tx + 2 and not e.dive:
		e.x -= minf(160 * dt, e.x - e.tx); return
	if not e.fury and e.hp < e.maxhp * 0.5:
		e.fury = true; e.pats.append(e.furia); G.shake = 0.5; Snd.boom(1.5)
		G.rings.append({"x": e.x, "y": e.y, "r": e.r * 0.5, "vr": 900.0, "col": e.col, "life": 1.2})
		G.texts.append({"x": e.x, "y": e.y - e.ry * 0.8, "txt": "FÚRIA!", "col": e.col, "life": 1.6})
	var spd: float = (1.4 if e.fury else 1.0) * (1 + 0.1 * e.tier)
	var vext: float = e.get("vext") if e.get("vext") else e.ry
	var amp := maxf(0.0, H / 2 - vext - 40)
	if e.dive:
		var d = e.dive
		var tx: float = W * 0.3 if d.ph == "go" else e.tx
		var ty: float = d.ty if d.ph == "go" else H / 2
		var dx: float = tx - e.x
		var dy: float = ty - e.y
		var dist := Vector2(dx, dy).length()
		var v: float = (620.0 if d.ph == "go" else 320.0) * spd * dt
		if dist <= v:
			e.x = tx; e.y = ty
			if d.ph == "go":
				d.ph = "back"
				for i in 10: Foes.eshoot(e.x, e.y, i / 10.0 * PI * 2, 220)
				Snd.boom(0.8)
			else:
				e.dive = null; e.t0 = e.t
		else:
			e.x += dx / dist * v; e.y += dy / dist * v
	else:
		var ty: float = H / 2 + sin((e.t - float(e.get("t0", 0.0))) * 0.55 * spd) * amp
		e.y += (ty - e.y) * minf(1.0, dt * 2)
		e.x = e.tx + sin(e.t * 0.8) * 30
	e.rot = PI / 2 + sin(e.t * 0.9) * 0.05
	e.pt -= dt
	if e.pt <= 0 and alive and not e.dive:
		e.pi = (e.pi + 1) % e.pats.size()
		e.pt = 2.3 / G.D() / e.h * (0.72 if e.fury else 1.0)
		latBossPat(e, e.pats[e.pi])
	if e.burst > 0:
		e.bt -= dt
		if e.bt <= 0:
			e.bt = 0.2; e.burst -= 1
			var T: Callable = Boss.bossT(e)
			var gl = e.guns if e.get("guns") and e.guns.size() else [[-0.62, 0.44], [0.62, 0.44]]
			for g in gl:
				var p = T.call(g[0], g[1])
				Foes.eaim(p[0], p[1], 400 * minf(1.5, e.h))
	if e.spiral > 0:
		e.spiral -= dt; e.st -= dt
		if e.st <= 0:
			e.st = 0.08
			var arms: int = 2 + e.tier + (1 if e.fury else 0)
			for i in arms: Foes.eshoot(e.x - 10, e.y, e.sa + i * PI * 2 / arms, 230 * minf(1.5, e.h))
			e.sa += 0.27
	for b in e.hb:
		b.t -= dt
		if b.ph == "charge":
			if b.t <= 0:
				b.ph = "beam"; b.t = 0.9; Snd.sfx("beam", e.x); G.shake = maxf(G.shake, 0.15)
		else:
			var by: float = b.y
			var ex: float = e.x
			Core.hurtWhere(func(p): return absf(p.y - by) < 22 + p.r * 0.45 and p.x < ex)
			if b.t <= 0: b.dead = 1
	e.hb = e.hb.filter(func(b): return not b.get("dead"))

# ----- transição: a nave vira de lado (antes de começar a travessia) -----
static func updateTurn(pt = null, dt = null):
	var W: float = G.W
	var H: float = G.H
	if not pt.get("go"):
		pt.go = 1
		_tone(90, 700, 1.8, "sawtooth", 0.05); _tone(200, 1200, 1.8, "sine", 0.08)
		for e in G.ens: Neon.shatter(e.sh, e.x, e.y, e.r, e.rot, e.col)
		G.ens = []; G.ebul = []; G.P = G.PL[0]
		for p in G.pows: Core.collect(p.k)
		G.pows = []; Snd.set_laser(false)
		G.banner = 2.6; G.bannerTxt = "TRAVESSIA"; G.bannerSub = LZON[G.zone % 4].nome; G.bannerCol = "#9ffcff"
	var k := minf(1.0, dt * 2.4)
	for q in G.PL:
		if float(q.get("gone", 0)) > 1e8: continue
		q.gone = 0; q.inv = 1
		var tx := W * 0.16
		var off := 0.0
		if G.NP == 2: off = 60.0 if q.get("idx") else -60.0
		var ty := H / 2 + off
		q.x += (tx - q.x) * k; q.y += (ty - q.y) * k; q.rot += (PI / 2 - q.rot) * k
		if randf() < 0.6: G.ghosts.append({"x": q.x, "y": q.y, "rot": q.rot, "life": 0.3, "col": q.col})
	for l in G.stars:
		for s in l: s.y += dt * 900 * maxf(0.0, 1 - pt.t)
	if pt.t > 1.8:
		G.flash = 1.3; startLat()

static func drawTurn(pt = null):
	var W: float = G.W
	var H: float = G.H
	var time: float = G.time
	if pt.t < 0:
		var g := _clamp(pt.t + 3, 0, 1)
		var y := H * 0.28
		var a := g * (0.6 + 0.4 * sin(time * 8))
		Neon.glow_text("TRAVESSIA LATERAL", W / 2, y, Neon.fit_size("TRAVESSIA LATERAL", 40, W * 0.9), "#9ffcff", "center")
		Neon.neon("#29f3ff", 3, func():
			for i in 3:
				var x := W / 2 - 60 + i * 60 + fmod(time * 90, 60.0)
				Cx.move_to(x - 18, y + 40); Cx.line_to(x + 12, y + 68); Cx.line_to(x - 18, y + 96)
		, a)
		return
	var a2 := minf(1.0, pt.t * 1.5)
	Neon.neon("#9ffcff", 1.5, func():
		for i in 22:
			var y := fmod(i * 97.3 + 40, H)
			var x := W - fmod(time * 1600 + i * 311, W + 400) + 200
			Cx.move_to(x, y); Cx.line_to(x + 120 + i % 3 * 60, y)
	, a2 * 0.7)

# ----- desenho da travessia: teto e chão em neon, detalhes por cenário, raios do chefe lateral -----
static func drawLat():
	var L = G.LT
	var Z = LZON[L.zt]
	var c: Array = L.cols
	if not c.size(): return
	var W: float = G.W
	var H: float = G.H
	var time: float = G.time
	drawLatFar()
	if Z.teto:
		Neon.neon(Z.col, 3, func():
			for i in c.size(): _line(i, c[i].x, c[i].top)
		)
	Neon.neon(Z.col, 3, func():
		for i in c.size(): _line(i, c[i].x, c[i].bot)
	)
	if Z.estilo == "bloco":
		Neon.neon(Z.col2, 1.5, func():
			for k in c:
				if k.n % 2: continue
				Cx.move_to(k.x, k.bot + 12); Cx.line_to(k.x, minf(H + 10, k.bot + 70))
				if Z.teto and k.top > 12:
					Cx.move_to(k.x, k.top - 12); Cx.line_to(k.x, maxf(-10.0, k.top - 70))
			for i in c.size(): _line(i, c[i].x, c[i].bot + 70)
			for i in c.size(): _line(i, c[i].x, c[i].top - 70)
		, 0.35)
	elif Z.estilo == "rocha":
		Neon.neon(Z.col2, 1.5, func():
			for i in c.size():
				var k = c[i]
				if i: Cx.line_to(k.x, k.bot + 26 + (k.n * 37 % 19))
				else: Cx.move_to(k.x, k.bot + 26)
			for i in c.size():
				var k = c[i]
				if i: Cx.line_to(k.x, k.top - 26 - (k.n * 53 % 19))
				else: Cx.move_to(k.x, k.top - 26)
			for k in c:
				if k.n % 5 == 0:
					Cx.move_to(k.x, k.bot + 40); Cx.line_to(k.x + 18, k.bot + 80); Cx.move_to(k.x, k.top - 40); Cx.line_to(k.x - 18, k.top - 80)
		, 0.35)
	elif Z.estilo == "onda":
		for j in range(1, 4):
			Neon.neon(Z.col2 if j % 2 else Z.col, 1.6, func():
				for i in c.size():
					var k = c[i]
					_line(i, k.x, k.bot + j * 26 + sin(time * 2.2 + k.n * 0.5 + j) * 8)
			, 0.5 - j * 0.1)
	else:
		Neon.neon(Z.col2, 1.5, func():
			for i in c.size():
				var k = c[i]
				_line(i, k.x, k.bot + 38 + sin(k.n * 0.9) * 12)
		, 0.3)
		var v: float = L.v
		Neon.neon("#29f3ff", 1.5, func():
			for i in 8:
				var x := W - fmod(time * v * 1.4 + i * 260, W + 300)
				var y := H - 14 - (i % 3) * 8
				Cx.move_to(x, y); Cx.line_to(x + 70, y)
		, 0.45)
	# raios horizontais do chefe lateral
	for e in G.ens:
		if not (e.get("hb") is Array): continue
		for b in e.hb:
			var x0: float = e.x - e.rx * 0.7
			var by: float = b.y
			if b.ph == "charge":
				Neon.neon(Neon.C.beam, 1.5, func(): Cx.move_to(x0, by); Cx.line_to(0, by), 0.3 + 0.5 * absf(sin(time * 30)))
			else:
				Neon.neon(Neon.C.beam, 13 + sin(time * 60) * 3, func(): Cx.move_to(x0, by); Cx.line_to(-20, by))
