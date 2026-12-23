class_name Boss
## Naves-mãe 2D — port fiel das linhas 717–863 do original (BOSSES, genBoss, bossDef, bossPat,
## updateBoss, drawBossDeco ...) + drawBoss(e): a parte do draw() do original que é específica
## das naves-mãe (casco, deco, rachaduras, escudos orbitais e raios).
## Dono: agente BOSS.
##
## O Core deve chamar, no laço de inimigos do draw():
##   Foes.drawZExtras(e)          (como no original, para todo inimigo)
##   if e.type == "boss": Boss.drawBoss(e)   (substitui o neonSh/orbs/beams genéricos desse inimigo)
## A barra de vida/nome da nave-mãe continua no HUD do Core.

const PI2 := TAU
## arte nova das naves-mãe (redesenho de 20/12/2026) — preload: sem class_name (não depende do cache do editor)
const BA = preload("res://game/boss_art.gd")

# ---------------------------------------------------------------- utilidades locais
## circ(n, r, o) do original (const da linha 462) — cópia local para não depender da ordem de carga.
static func _circ(n: int, r := 1.0, o := 0.0) -> Array:
	var out := []
	for i in n:
		out.append([cos(o + float(i) / n * PI2) * r, sin(o + float(i) / n * PI2) * r])
	return out

## Math.round do JS (meio arredonda para +infinito)
static func _jsround(x: float) -> int:
	return int(floor(x + 0.5))

static func _mx(a: Array) -> Array:
	var out := []
	for q in a: out.append([-q[0], q[1]])
	return out

## tone(f1,f2,dur,type,vol) é do Snd; chama só se o módulo de áudio a expuser.
static func _tone(f1, f2, dur, type, vol) -> void:
	if Snd.has_method("tone"): Snd.call("tone", f1, f2, dur, type, vol)

## Array.prototype.sort do V8 (TimSort; para n < 64 vira run + inserção binária) — reproduz a
## MESMA sequência de chamadas ao comparador, necessária para `.sort(()=>R()-0.5)` dar o mesmo resultado.
static func _v8sort(a: Array, cmp: Callable) -> Array:
	var n := a.size()
	if n < 2: return a
	# CountAndMakeRun(0, n)
	var run := 1
	if n > 1:
		run = 2
		var desc: bool = float(cmp.call(a[1], a[0])) < 0
		var prev = a[1]
		for idx in range(2, n):
			var cur = a[idx]
			var order := float(cmp.call(cur, prev))
			if desc:
				if order >= 0: break
			else:
				if order < 0: break
			prev = cur
			run += 1
		if desc:
			var lo := 0; var hi := run - 1
			while lo < hi:
				var t = a[lo]; a[lo] = a[hi]; a[hi] = t
				lo += 1; hi -= 1
	# BinaryInsertionSort(0, run, n)  (minRun = n para n < 64)
	var start := run
	if start == 0: start = 1
	while start < n:
		var left := 0
		var right := start
		var pivot = a[start]
		while left < right:
			var mid := left + ((right - left) >> 1)
			if float(cmp.call(pivot, a[mid])) < 0: right = mid
			else: left = mid + 1
		var p := start
		while p > left:
			a[p] = a[p - 1]; p -= 1
		a[left] = pivot
		start += 1
	return a

# ---------------------------------------------------------------- dados
static var BOSSES = _mkBosses()  # ORIGINAL linha 717

static func _mkBosses() -> Array:
	return [
		{"nome": "Cruzador", "sh": "boss", "col": "#ff3b4e", "col2": "#ffe14a", "r": 150, "ry": 110, "hp": 50, "tr": 0, "pats": ["leque", "rajada", "mergulho"], "furia": "anel", "guns": [[-0.73, 0.44], [0.73, 0.44]],
			"deco": [{"t": "eng", "x": -0.36, "y": -0.68, "w": 0.04, "l": 0.9}, {"t": "eng", "x": 0, "y": -0.82, "w": 0.045, "l": 1.3}, {"t": "eng", "x": 0.36, "y": -0.68, "w": 0.04, "l": 0.9}, {"t": "core", "x": 0, "y": 0.17, "r": 0.1, "f": "dia"},
				{"t": "scan", "x": 0, "y": -0.295, "w": 0.085}, {"t": "gun", "x": -0.73, "y": 0.44}, {"t": "gun", "x": 0.73, "y": 0.44}, {"t": "lights", "p": [[-1, -0.04], [1, -0.04]]}, {"t": "lights", "p": [[0, -0.77]], "ph": 1}]},
		{"nome": "Colmeia", "sh": "colmeia", "col": "#ffb020", "col2": "#fff0a8", "r": 130, "ry": 120, "hp": 60, "tr": 3, "pats": ["espiral", "enxame", "anel"], "furia": "orbes",
			"deco": [{"t": "cells"}, {"t": "core", "x": 0, "y": 0, "r": 0.14, "f": "hex"}, {"t": "ring", "r": 1.22, "n": 6, "sp": -0.7}, {"t": "lights", "p": _circ(6, 1, PI / 6)}]},
		{"nome": "Fortaleza", "sh": "fortaleza", "col": "#6f7bff", "col2": "#9ff4ff", "r": 175, "ry": 100, "hp": 75, "tr": -2, "pats": ["raio", "leque", "parede"], "furia": "espiral", "orbN": 4, "guns": [[-0.785, 0.44], [0.785, 0.44]],
			"deco": [{"t": "scan", "x": 0, "y": -0.12, "w": 0.38}, {"t": "gun", "x": -0.785, "y": 0.44}, {"t": "gun", "x": 0.785, "y": 0.44}, {"t": "core", "x": 0, "y": 0.62, "r": 0.09, "f": "circ"},
				{"t": "eng", "x": -0.6, "y": -0.5, "w": 0.05, "l": 0.8}, {"t": "eng", "x": -0.2, "y": -0.5, "w": 0.05, "l": 1}, {"t": "eng", "x": 0.2, "y": -0.5, "w": 0.05, "l": 1}, {"t": "eng", "x": 0.6, "y": -0.5, "w": 0.05, "l": 0.8}, {"t": "lights", "p": [[-1, -0.5], [1, -0.5], [-1, 0.2], [1, 0.2]]}]},
		{"nome": "Arraia", "sh": "arraia", "col": "#b6ff3d", "col2": "#ff3df2", "r": 150, "ry": 110, "hp": 68, "tr": 5, "pats": ["investida", "orbes", "parede", "minas"], "furia": "espiral", "guns": [[-0.6, 0.18], [0.6, 0.18]],
			"deco": [{"t": "eye", "x": -0.22, "y": -0.1, "r": 0.07}, {"t": "eye", "x": 0.22, "y": -0.1, "r": 0.07}, {"t": "core", "x": 0, "y": 0.26, "r": 0.08, "f": "tri"}, {"t": "tent", "x": 0, "y": 0.98, "l": 0.5, "n": 1},
				{"t": "eng", "x": -0.25, "y": -0.5, "w": 0.05, "l": 0.9}, {"t": "eng", "x": 0.25, "y": -0.5, "w": 0.05, "l": 0.9}, {"t": "lights", "p": [[-1, 0.12], [1, 0.12]]}]},
		{"nome": "Mineradora", "sh": "mineradora", "col": "#ff9a3c", "col2": "#ffe14a", "r": 150, "ry": 110, "hp": 80, "tr": 2, "pats": ["rochas", "investida", "leque", "minas"], "furia": "enxame", "guns": [[-1.02, 0.6], [1.02, 0.6]],
			"deco": [{"t": "drill"}, {"t": "eng", "x": -0.5, "y": -0.6, "w": 0.06, "l": 1}, {"t": "eng", "x": 0, "y": -0.6, "w": 0.06, "l": 1.2}, {"t": "eng", "x": 0.5, "y": -0.6, "w": 0.06, "l": 1}, {"t": "scan", "x": 0, "y": -0.35, "w": 0.2},
				{"t": "gun", "x": -1.02, "y": 0.6}, {"t": "gun", "x": 1.02, "y": 0.6}, {"t": "lights", "p": [[-0.95, -0.3], [0.95, -0.3]]}]},
		{"nome": "Hidra", "sh": "hidra", "col": "#c47dff", "col2": "#7dfcff", "r": 160, "ry": 110, "hp": 88, "tr": 7, "pats": ["trirraio", "espiral", "serpentes", "orbes"], "furia": "anel", "guns": [[-0.78, 0.62], [0.78, 0.62]],
			"deco": [{"t": "eye", "x": -0.78, "y": 0.47, "r": 0.08}, {"t": "eye", "x": 0, "y": 0.7, "r": 0.08}, {"t": "eye", "x": 0.78, "y": 0.47, "r": 0.08}, {"t": "core", "x": 0, "y": -0.25, "r": 0.1, "f": "star"},
				{"t": "eng", "x": -0.22, "y": -0.62, "w": 0.04, "l": 0.8}, {"t": "eng", "x": 0.24, "y": -0.62, "w": 0.04, "l": 0.8}, {"t": "ring", "x": 0, "y": -0.25, "r": 0.62, "n": 8, "sp": 0.5}]},
	]

static var ALLPATS = ["leque", "rajada", "mergulho", "espiral", "enxame", "anel", "raio", "parede", "orbes", "minas", "rochas", "trirraio"]  # ORIGINAL linha 736

## xorshift32 com semente — mesmo algoritmo e mesmos números do JS (seed>>>0, operações de 32 bits).
static func rngOf(seed = null) -> Callable:
	var s0: int = int(seed) & 0xFFFFFFFF if seed is int else _touint32(float(seed))
	if s0 == 0: s0 = 1
	var st := [s0]
	return func() -> float:
		var s: int = st[0]
		s = (s ^ (s << 13)) & 0xFFFFFFFF
		s = s ^ (s >> 17)
		s = (s ^ (s << 5)) & 0xFFFFFFFF
		st[0] = s
		return s / 4294967296.0

## ToUint32 do JS para um double (valor inteiro exato até 2^53)
static func _touint32(v: float) -> int:
	if is_nan(v) or is_inf(v): return 0
	var t := float(int(v)) if absf(v) < 9.0e18 else v
	var m := fmod(t, 4294967296.0)
	if m < 0: m += 4294967296.0
	return int(m)

static func hslHex(h = null, s = null, l = null) -> String:
	var H: float = fmod(fmod(float(h), 360.0) + 360.0, 360.0)
	var S: float = float(s) / 100.0
	var L: float = float(l) / 100.0
	var a := S * minf(L, 1.0 - L)
	var out := "#"
	for n in [0, 8, 4]:
		var k := fmod(n + H / 30.0, 12.0)
		var v := L - a * maxf(-1.0, minf(minf(k - 3.0, 9.0 - k), 1.0))
		out += "%02x" % _jsround(v * 255.0)
	return out

static var BNOMES = ["Carcará", "Basilisco", "Quimera", "Mantícora", "Kraken", "Grifo", "Golias", "Ciclope", "Fênix", "Escaravelho", "Sentinela", "Tritão", "Ouroboros", "Gárgula", "Nautilus", "Ceifador"]  # ORIGINAL linha 740

static var BEPI = ["do Vazio", "da Aurora", "de Cobalto", "das Cinzas", "do Eclipse", "da Tempestade", "de Obsidiana", "do Abismo", "de Plasma", "das Marés", "do Zênite", "de Quartzo", "da Nebulosa", "do Inverno", "de Ferro-Rubro", "do Último Sol"]  # ORIGINAL linha 741

static var BCACHE = {}  # ORIGINAL linha 742

static func genBoss(k = null) -> Dictionary:
	k = int(k)
	var R: Callable = rngOf(k * 2654435761 + 12345)
	var rr := func(a: float, b: float) -> float: return a + R.call() * (b - a)
	var pick := func(a: Array): return a[int(R.call() * a.size())]
	var j: int = k - 7
	# nome único: 16 nomes × 16 complementos (as 256 primeiras combinações não se repetem)
	var nome: String = BNOMES[j % 16] + " " + BEPI[(j % 16 + 5 * int(floor(j / 16.0))) % 16]
	var hue := fmod(k * 137.508 + 40.0, 360.0)
	var col := hslHex(hue, 100, 62)
	var col2 := hslHex(hue + 150.0 + rr.call(-25, 25), 100, 72)
	# casco: meia silhueta sorteada e espelhada
	var n: int = 4 + int(R.call() * 3)
	var half := []
	var w0: float = rr.call(0.25, 0.45)
	var bu: float = rr.call(0.2, 0.45)
	var pk: float = rr.call(0.3, 0.7)
	for i in n:
		var u := float(i) / (n - 1)
		var inner := minf(1.0, u / pk / 2.0 + ((u - pk) / (1.0 - pk) / 2.0 if u > pk else 0.0))
		var hx: float = (w0 + bu * sin(PI * inner) + rr.call(-0.06, 0.06)) * (0.6 if i == 0 else 1.0)
		var hy: float = -0.82 + 1.6 * u + rr.call(-0.05, 0.05)
		half.append([hx, hy])
	var top := [0.0, rr.call(-1, -0.82)]
	var tip := [0.0, rr.call(0.75, 1.05)]
	var mh := _mx(half); mh.reverse()
	var body := [top] + half + [tip] + mh
	var inner_b := []
	for q in body: inner_b.append([q[0] * 0.5, q[1] * 0.5 + 0.04])
	var sh := [body, inner_b]
	var guns := []
	var mid: Array = half[int(floor(n / 2.0))]
	var wx: float = mid[0]
	var my: float = mid[1]
	var ws: String = pick.call(["flecha", "delta", "dupla", "pods", "garras", "lâminas"])
	if ws == "flecha":
		var p1x: float = wx + rr.call(0.5, 0.75); var p1y: float = my + rr.call(0.1, 0.4)
		var p2x: float = wx + rr.call(0.35, 0.5); var p2y: float = my + rr.call(0.45, 0.6)
		var w := [[wx, my - 0.15], [p1x, p1y], [p2x, p2y], [wx, my + 0.2]]
		sh.append(w); sh.append(_mx(w)); guns.append(w[2])
	elif ws == "delta":
		var w := [[wx, my - 0.35], [wx + rr.call(0.6, 0.8), my + 0.3], [wx, my + 0.3]]
		sh.append(w); sh.append(_mx(w)); sh.append([[wx, my], [wx + 0.4, my + 0.3]]); sh.append(_mx([[wx, my], [wx + 0.4, my + 0.3]]))
		guns.append([w[1][0] - 0.08, w[1][1]])
	elif ws == "dupla":
		for dy in [-0.3, 0.2]:
			var w := [[wx, my + dy], [wx + rr.call(0.45, 0.7), my + dy + 0.12], [wx, my + dy + 0.22]]
			sh.append(w); sh.append(_mx(w))
		guns.append([wx + 0.4, my + 0.34])
	elif ws == "pods":
		var px: float = wx + rr.call(0.3, 0.5)
		var py: float = my + rr.call(-0.1, 0.2)
		var w := [[px - 0.1, py - 0.25], [px + 0.1, py - 0.25], [px + 0.1, py + 0.25], [px - 0.1, py + 0.25]]
		sh.append(w); sh.append(_mx(w)); sh.append([[wx, py], [px - 0.1, py]]); sh.append([[-wx, py], [-px + 0.1, py]])
		sh.append([[px - 0.1, py], [px + 0.1, py]]); sh.append(_mx([[px - 0.1, py], [px + 0.1, py]]))
		guns.append([px, py + 0.3])
	elif ws == "garras":
		var w := [[wx, my], [wx + 0.35, my + 0.15], [wx + 0.42, my + 0.52], [wx + 0.26, my + 0.4], [wx + 0.2, my + 0.2]]
		sh.append(w); sh.append(_mx(w)); guns.append([wx + 0.42, my + 0.52])
	else:
		for i in 3:
			var w := [[wx, my - 0.3 + i * 0.22], [wx + rr.call(0.35, 0.6) - i * 0.08, my - 0.18 + i * 0.25], [wx, my - 0.12 + i * 0.22]]
			sh.append(w); sh.append(_mx(w))
		guns.append([wx + 0.3, my + 0.4])
	guns.append([-guns[0][0], guns[0][1]])
	sh.append([[0.0, top[1] + 0.14], [0.0, tip[1] - 0.28]])  # espinha
	for i in range(1, n - 1):  # placas
		if R.call() < 0.65:
			var x: float = half[i][0]; var y: float = half[i][1]
			sh.append([[x * 0.58, y], [x * 0.9, y]]); sh.append([[-x * 0.58, y], [-x * 0.9, y]])
	if R.call() < 0.5:  # antenas
		for s in [-1.0, 1.0]:
			sh.append([[s * half[1][0] * 0.9, half[1][1]], [s * half[1][0] * 0.9 + s * 0.12, half[1][1] - 0.25]])
	# normaliza para caber no raio 1
	var mxx := 0.0; var myy := 0.0
	for p in sh:
		for q in p:
			mxx = maxf(mxx, absf(q[0])); myy = maxf(myy, absf(q[1]))
	var sc := 1.0 / maxf(maxf(mxx, myy), 0.01)
	var shape := []
	for p in sh:
		var pp := []
		for q in p: pp.append([q[0] * sc, q[1] * sc])
		shape.append(pp)
	var G2 := []
	for q in guns: G2.append([q[0] * sc, q[1] * sc])
	var deco := []
	var ne: int = pick.call([1, 2, 3])
	var ey: float = half[0][1] * sc
	var ex: float = half[0][0] * sc * 0.6
	var xs := [0.0] if ne == 1 else ([-ex, ex] if ne == 2 else [-ex, 0.0, ex])
	for x in xs:
		var yv: float = ey if x else top[1] * sc + 0.04
		deco.append({"t": "eng", "x": x, "y": yv, "w": 0.045, "l": rr.call(0.8, 1.4)})
	var cy: float = rr.call(-0.12, 0.22) * sc
	var cr: float = rr.call(0.09, 0.14)
	var cf: String = pick.call(["dia", "hex", "circ", "tri", "star"])
	deco.append({"t": "core", "x": 0.0, "y": cy, "r": cr, "f": cf})
	for g in G2: deco.append({"t": "gun", "x": g[0], "y": g[1]})
	if R.call() < 0.45:
		var rr_: float = rr.call(1.02, 1.2)
		var rn: int = pick.call([3, 4, 6, 8])
		var rs: float = rr.call(0.4, 1)
		rs *= -1.0 if R.call() < 0.5 else 1.0
		deco.append({"t": "ring", "r": rr_, "n": rn, "sp": rs})
	if R.call() < 0.4:
		var ty: float = tip[1] * sc - 0.04
		var tl: float = rr.call(0.3, 0.55)
		var tn: int = pick.call([1, 2, 3])
		deco.append({"t": "tent", "x": 0.0, "y": ty, "l": tl, "n": tn, "sp": 0.2})
	var vis: String = pick.call(["eye", "scan", "eyes", "nada"])
	if vis == "eye": deco.append({"t": "eye", "x": 0.0, "y": rr.call(-0.45, -0.3), "r": 0.1})
	elif vis == "eyes":
		for s in [-1.0, 1.0]: deco.append({"t": "eye", "x": s * 0.18, "y": rr.call(-0.4, -0.3), "r": 0.065})
	elif vis == "scan": deco.append({"t": "scan", "x": 0.0, "y": rr.call(-0.45, -0.3), "w": 0.18})
	var lp := []
	for g in G2: lp.append([g[0], g[1] - 0.12])
	deco.append({"t": "lights", "p": lp})
	var pool: Array = _v8sort(ALLPATS + ["investida", "serpentes"], func(_a, _b): return R.call() - 0.5)
	var np: int = 3 + (1 if R.call() < 0.5 else 0)
	var pats := pool.slice(0, np)
	var r: float = rr.call(140, 175)
	var ry := r * maxf(0.55, myy * sc * 0.85)
	var hp := _jsround(rr.call(65, 90))
	var tr := _jsround(rr.call(-5, 7))
	var orbN := 0
	if R.call() < 0.25: orbN = 3 + int(R.call() * 3)
	var mov := int(R.call() * 6)
	return {"nome": nome, "col": col, "col2": col2, "shape": shape, "r": r, "ry": ry, "hp": hp, "tr": tr, "pats": pats, "furia": pool[np], "orbN": orbN, "mov": mov, "deco": deco, "guns": G2}

static func bossDef(k = null) -> Dictionary:
	k = int(k)
	if k <= 6:
		var d: Dictionary = BOSSES[k - 1].duplicate()
		d["mov"] = k - 1
		return d
	if not BCACHE.has(k): BCACHE[k] = genBoss(k)
	return BCACHE[k]

static func bossInfo(n = null) -> Dictionary:
	var k := _jsround(float(n) / 5.0)
	var tier := int(floor((k - 1) / 6.0))
	var def := bossDef(k)
	return {"k": k, "kind": def.mov, "tier": tier, "def": def}

static func bossCracks() -> Array:
	var out := []
	for i in 10:
		var a := randf() * PI2
		var d := randf() * 0.55
		var x := cos(a) * d
		var y := sin(a) * d * 0.7
		var k := [[x, y]]
		var dir := randf() * PI2
		var m := 3 + int(randf() * 2)   # (o JS reavalia o limite a cada volta)
		var j := 0
		while j < m:
			dir += (randf() - 0.5) * 1.6
			x += cos(dir) * 0.11; y += sin(dir) * 0.11
			k.append([x, y])
			j += 1
			m = 3 + int(randf() * 2)
		out.append(k)
	return out

const KD := 0.22
static func spawnBoss(n = null) -> void:
	var info := bossInfo(n)
	var k: int = info.k; var kind: int = info.kind; var tier: int = info.tier; var def: Dictionary = info.def
	# 22/12/2026: vida e ritmo cresciam em linha reta com o número da nave-mãe (a 9ª tinha 4,2× a vida e atirava 2× mais
	# depressa: 3 min de luta na Nebulosa). Agora as 3 primeiras são como antes e depois o crescimento é bem mais lento.
	var kd: float = float(k) if k <= 3 else 3.0 + (k - 3) * KD
	var hp := _jsround(def.hp * (1 + 0.4 * (kd - 1)))
	var pats: Array = def.pats.duplicate()
	for i in tier:
		var extra = ALLPATS.filter(func(p): return not pats.has(p))
		if extra.size(): pats.append(extra[int(randf() * extra.size())])
	var shp = def.get("shape") if def.get("shape") else Neon.SH[def.sh]
	var e := {"type": "boss", "kind": kind, "tier": tier, "k": k, "kd": kd, "h": minf(1.6, 1 + 0.12 * (kd - 1)), "nome": def.nome, "sh": shp, "col": def.col, "col2": def.col2,
		"deco": def.get("deco", []), "guns": def.get("guns"), "cracks": bossCracks(), "r": float(def.r), "ry": float(def.ry), "x": G.W / 2.0, "y": -260.0, "ty": 200.0,
		"hp": hp, "maxhp": hp, "pts": 3000 * k, "t": 0.0, "flash": 0.0, "rot": 0.0,
		"pats": pats, "pi": -1, "pt": 2.5, "burst": 0, "bt": 0.0, "spiral": 0.0, "st": 0.0, "sa": 0.0, "beams": [], "dive": null, "fury": false, "furia": def.furia}
	var sc := minf(1.0, G.W / 1100.0)
	if sc < 1:
		e.r *= sc; e.ry *= sc; e.ty = 230.0
	if def.get("orbN"):
		e.orbN = def.orbN + tier; e.orbR = e.r * 1.18; e.orbS = 1.1
	# arte nova: o casco do projeto vira e.sh (miolo escuro, contorno agonizando e estilhaço do Fx)
	e["_osh"] = shp
	var dz: Dictionary = BA.design_for(def, k)
	e["_ba"] = dz; e.sh = dz.hull_sh
	_dbg_spawn(e)
	_live.append(e)
	G.ens.append(e)

## bossT(e): função (x,y) → [x,y] no mundo (coordenadas unitárias da nave, girada e escalada).
static func bossT(e = null) -> Callable:
	var c := cos(e.get("rot", 0.0)); var s := sin(e.get("rot", 0.0)); var R: float = e.r
	var ex: float = e.x; var ey: float = e.y
	return func(x, y): return [ex + (x * c - y * s) * R, ey + (x * s + y * c) * R]

## versão rápida (Vector2) usada internamente
static func _T(e: Dictionary, x: float, y: float) -> Vector2:
	var rot: float = e.get("rot", 0.0)
	var c := cos(rot); var s := sin(rot); var R: float = e.r
	return Vector2(e.x + (x * c - y * s) * R, e.y + (x * s + y * c) * R)

static func coreShape(f = null, p = null, r = null, rot = null) -> void:
	if f == "circ":
		Cx.move_to(p[0] + r, p[1]); Cx.arc(p[0], p[1], r, 0, PI2); return
	var n := 3 if f == "tri" else (6 if f == "hex" else (10 if f == "star" else 4))
	for i in n + 1:
		var a: float = rot + float(i) / n * PI2 - PI / 2
		var rr: float = r * 0.45 if (f == "star" and i % 2) else r
		var x: float = p[0] + cos(a) * rr
		var y: float = p[1] + sin(a) * rr
		if i: Cx.line_to(x, y)
		else: Cx.move_to(x, y)

static func _dot(p: Vector2, r: float) -> void:
	Cx.move_to(p.x + r, p.y); Cx.arc(p.x, p.y, r, 0, PI2)

static func _aimAt(p: Vector2) -> float:
	var tg = Core.nearestPl(p.x, p.y)
	if tg == null: return PI / 2
	return atan2(tg.y - p.y, tg.x - p.x)

static func drawBossDeco(e = null) -> void:
	var R: float = e.r
	var c2 = e.get("col2") if e.get("col2") else "#ffffff"
	var fu := 1.0 if e.get("fury") else 0.0
	var hp := maxf(0.0, float(e.hp) / float(e.maxhp))
	var fl: bool = e.get("flash", 0) > 0
	var et: float = e.t
	var rot: float = e.get("rot", 0.0)
	for d in e.deco:
		match d.t:
			"eng":
				var L: float = d.get("l", 1) * (0.13 + randf() * 0.1) * (1 + 0.6 * fu)
				var w: float = d.get("w", 0.05)
				Neon.neon(Neon.C.flame, 2.5, func():
					var a := _T(e, d.x - w, d.y); Cx.move_to(a.x, a.y)
					a = _T(e, d.x, d.y - L); Cx.line_to(a.x, a.y)
					a = _T(e, d.x + w, d.y); Cx.line_to(a.x, a.y)
					a = _T(e, d.x - w * 0.45, d.y); Cx.move_to(a.x, a.y)
					a = _T(e, d.x, d.y - L * 0.55); Cx.line_to(a.x, a.y)
					a = _T(e, d.x + w * 0.45, d.y); Cx.line_to(a.x, a.y))
			"core":
				var p := _T(e, d.x, d.y)
				var pul := 0.78 + 0.22 * sin(et * (4 + 7 * fu))
				var r: float = d.r * R * pul
				Neon.neon("#ffffff" if fl else c2, 2.5, func(): coreShape(d.f, p, r, et * 0.6 + rot))
				Neon.neon("#ff3b4e" if fu else "#ffffff", 1.6, func(): coreShape(d.f, p, r * (0.25 + 0.3 * hp), -et * 2), 0.8)
			"gun":
				var p := _T(e, d.x, d.y)
				var a := _aimAt(p)
				var r := 0.07 * R
				Neon.neon(c2, 2, func():
					_dot(p, r)
					Cx.move_to(p.x + cos(a) * r, p.y + sin(a) * r)
					Cx.line_to(p.x + cos(a) * r * 2.4, p.y + sin(a) * r * 2.4))
			"ring":
				var p := _T(e, d.get("x", 0.0), d.get("y", 0.0))
				var r: float = d.r * R
				var n: int = d.get("n", 6) if d.get("n") else 6
				var w := PI / n * 0.55
				var o: float = et * (d.get("sp") if d.get("sp") else 0.6) * (1 + fu)
				Neon.neon(c2, 2, func():
					for i in n:
						var a := o + i * PI2 / n
						Cx.move_to(p.x + cos(a - w) * r, p.y + sin(a - w) * r)
						Cx.arc(p.x, p.y, r, a - w, a + w), 0.6)
			"lights":
				var on := int(floor(et * (2 + 2 * fu) + d.get("ph", 0))) % 2
				Neon.neon("#ffffff" if on else e.col, 2, func():
					for q in d.p: _dot(_T(e, q[0], q[1]), 5), 1.0 if on else 0.45)
			"scan":
				var a := _T(e, d.x - d.w, d.y)
				var b := _T(e, d.x + d.w, d.y)
				var u := 0.5 + 0.5 * sin(et * (2.2 + 3 * fu))
				var p := a + (b - a) * u
				Neon.neon("#ff3b4e", 2, func(): Cx.move_to(a.x, a.y); Cx.line_to(b.x, b.y), 0.35)
				Neon.neon("#ff3b4e", 3, func(): _dot(p, 6))
			"eye":
				var p := _T(e, d.x, d.y)
				var a := _aimAt(p)
				var r: float = (d.get("r") if d.get("r") else 0.07) * R
				var blink := fmod(et * 0.7 + d.x * 3 + 10, 3.0) < 0.12
				Neon.neon(c2, 2, func():
					Cx.move_to(p.x + r, p.y)
					Cx.ellipse(p.x, p.y, r, r * 0.1 if blink else r * 0.7, 0.0))
				if not blink:
					Neon.neon("#ff3b4e" if fu else "#ffffff", 2.5, func(): _dot(Vector2(p.x + cos(a) * r * 0.45, p.y + sin(a) * r * 0.3), r * 0.26))
			"tent":
				var n: int = d.get("n") if d.get("n") else 1
				Neon.neon(e.col, 2.2, func():
					for k in n:
						var x0: float = d.x + ((k - (n - 1) / 2.0) * (d.get("sp") if d.get("sp") else 0.22) if n > 1 else 0.0)
						var q := _T(e, x0, d.y); Cx.move_to(q.x, q.y)
						for jj in range(1, 10):
							var u := jj / 9.0
							q = _T(e, x0 + sin(et * 2.4 + u * 4 + k * 1.7) * 0.13 * u * (1 + fu), d.y + u * d.l)
							Cx.line_to(q.x, q.y))
			"cells":
				Neon.neon(c2, 2, func():
					for i in 6:
						if (int(floor(et * 3)) + i) % 3: continue
						var a := i / 6.0 * PI2
						var c := _T(e, cos(a) * 0.78, sin(a) * 0.78)
						var rr := 0.11 * R
						for m in 7:
							var b := rot + PI / 6 + m / 6.0 * PI2
							var x := c.x + cos(b) * rr; var y := c.y + sin(b) * rr
							if m: Cx.line_to(x, y)
							else: Cx.move_to(x, y), 0.85)
			"drill":
				Neon.neon(c2, 2, func():
					for k in 4:
						var u := fmod(k / 4.0 + et * (1.5 + 2 * fu), 1.0)
						var y := 0.25 + u * 0.73
						var hw := 0.28 * (1 - u)
						var q := _T(e, -hw, y - 0.03); Cx.move_to(q.x, q.y)
						q = _T(e, hw, y + 0.04); Cx.line_to(q.x, q.y))
	if hp < 0.75:
		var cr: Array = e.cracks
		var n := mini(cr.size(), int(ceil((0.75 - hp) / 0.75 * cr.size())))
		Neon.neon("#ffffff" if fl else c2, 1.3, func():
			for i in n:
				var k: Array = cr[i]
				var q := _T(e, k[0][0], k[0][1]); Cx.move_to(q.x, q.y)
				for m in range(1, k.size()):
					q = _T(e, k[m][0], k[m][1]); Cx.line_to(q.x, q.y), 0.5 + 0.3 * randf())

## Desenho completo de uma nave-mãe 2D (parte do draw() do original, linhas 1861–1863):
## casco, deco/rachaduras, escudo orbital e raios (carregando/disparando).
static func drawBoss(e) -> void:
	if e.get("_ba") != null and not e.get("lt") and not _dbg.has("antigo"):
		_drawNew(e); return
	var t0 := Time.get_ticks_usec() if _prof else 0
	Neon.neon_sh("#ffffff" if e.get("flash", 0) > 0 else e.col, 4, e.get("_osh", e.sh), e.x, e.y, e.r, e.get("rot", 0.0), float(e.get("vis", 1)))
	drawBossDeco(e)
	if e.get("orbN"):
		Neon.neon(e.col, 3, func():
			var R: float = e.orbR
			var w := minf(0.35, 2.2 / e.orbN)
			for i in e.orbN:
				var a: float = e.t * e.orbS + i * PI2 / e.orbN
				Cx.move_to(e.x + cos(a - w) * R, e.y + sin(a - w) * R)
				Cx.arc(e.x, e.y, R, a - w, a + w))
	if e.get("beams"):
		for b in e.beams:
			if b.ph == "charge":
				Neon.neon(Neon.C.beam, 1.5, func(): Cx.move_to(b.x, e.y + 40); Cx.line_to(b.x, G.H), 0.3 + 0.5 * absf(sin(G.time * 30)))
			else:
				Neon.neon(Neon.C.beam, 13 + sin(G.time * 60) * 3, func(): Cx.move_to(b.x, e.y + 40); Cx.line_to(b.x, G.H + 20))
	if _prof:
		_pt += Time.get_ticks_usec() - t0; _pn += 1
		if _pn % 60 == 0:
			print("CHEFEPROF ANTIGO q=%d %.3f ms/quadro" % [Q.level(), _pt / 60000.0]); _pt = 0

static func bossPat(e = null, name = null) -> void:
	var h: float = e.h
	var spf := func(v: float) -> float: return v * minf(1.6, h)
	var P = G.P
	var W: float = G.W
	var tier: int = e.tier
	match name:
		"leque":
			var n: int = 7 + 2 * tier + (2 if e.fury else 0)
			for i in n: Foes.eshoot(e.x, e.y + 70, PI / 2 + (i - (n - 1) / 2.0) * 0.2, spf.call(300))
			Snd.sfx("eshot")
		"rajada":
			e.burst = mini(9, 4 + int(round(e.get("kd", e.k))) + (2 if e.fury else 0)); e.bt = 0.0
		"mergulho":
			for i in 2 + tier:
				var d = Foes.spawn("diver", e.x + (1 if i % 2 else -1) * (120 + 60 * (i >> 1)))
				d.y = e.y
		"enxame":
			for i in 4 + tier * 2:
				var z = Foes.spawn("zig", e.x + (i - 2) * 70)
				z.y = e.y + 20
				z.x0 = minf(maxf(z.x, z.amp + 40), W - z.amp - 40)
		"minas":
			for d in [-1, 1]:
				for j in 1 + tier:
					var m = Foes.spawn("mine", e.x + d * (90 + j * 90))
					m.y = e.y + 40
					m.ty = e.y + 240 + randf() * 220
		"espiral":
			e.spiral = 2.2; e.st = 0.0
		"anel":
			var n: int = 16 + 4 * tier
			for i in n: Foes.eshoot(e.x, e.y, float(i) / n * PI2 + e.t, spf.call(240))
			Snd.boom(0.4)
		"parede":
			var gap := 120 + randf() * (W - 240)
			if G.cany:   # no Cânion a brecha tem de cair onde a nave consegue chegar (antes podia abrir atrás da margem)
				var ca = Foes.canyonAt(P.y)
				if ca != null and ca[1] - ca[0] > 200: gap = ca[0] + 90 + randf() * (ca[1] - ca[0] - 180)
			var gw := maxf(110, 170 - tier * 20)
			var x := 24.0
			while x < W:
				if absf(x - gap) > gw / 2: Foes.eshoot(x, e.y + 40, PI / 2, spf.call(190))
				x += 44
			Snd.sfx("eshot")
		"orbes":
			for i in 3 + tier:
				var a := PI / 2 + (i - (2 + tier) / 2.0) * 0.5
				# 20/12/2026 (pedido do Estevão): sem teleguiado — tiro reto, mesmo leque e mesma velocidade (160)
				Foes.eshoot(e.x, e.y + 50, a, 160.0 / Foes._D())
			_tone(300, 90, 0.4, "sine", 0.08)
		"raio":
			if e.beams.size() >= 2: return   # 22/12/2026: não empilha raios novos em cima dos que ainda estão acesos
			var n: int = mini(3, 1 + tier + (1 if e.fury else 0))   # 22/12/2026: no máximo 3 raios de uma vez (eram até 5)
			if G.cany: n = mini(n, 2)   # no Cânion já há as margens: no máximo 2 raios
			for i in n:
				var off: float = 0.0 if i == 0 else (1 if i % 2 else -1) * ceil(i / 2.0) * 190
				e.beams.append({"x": maxf(30, minf(W - 30, P.x + off)), "ph": "charge", "t": 1.1})
			Snd.sfx("charge", e.x)
		"rochas":
			for i in 3 + tier:
				var c = Foes.spawn("rocha", e.x + (i - 1) * 70)
				var a := atan2(P.y - e.y, P.x - e.x) + (randf() - 0.5) * 0.6
				c.y = e.y + e.r * 0.6; c.size = 1; c.r = 30; c.hp = 2; c.pts = 60
				c.vx = cos(a) * 240 * minf(1.4, h); c.vy = maxf(120, sin(a) * 240 * minf(1.4, h))
				c.sh = [Foes.rockPoly(9, 0.45)]
			Snd.boom(0.6)
		"trirraio":
			if e.beams.size() >= 2: return
			for hx in [-0.78, 0.0, 0.78]: e.beams.append({"x": clampf(e.x + hx * e.r, 30, W - 30), "ph": "charge", "t": 1.1})
			Snd.sfx("charge", e.x)
		"serpentes":
			var sp = Foes.spawn("serpent", e.x)
			sp.y = e.y
			for t in sp.trail:
				t[0] = sp.x; t[1] = sp.y
		"investida":
			e.dive = {"ph": "down", "tx": P.x}
			_tone(180, 60, 0.6, "sawtooth", 0.06)

static func updateBoss(e = null, dt = null, alive = null) -> void:
	if e.hp < e.maxhp * 0.5 and randf() < dt * (2.5 + 5 * (1 if e.fury else 0)) and e.cracks.size():
		var k = e.cracks[int(randf() * e.cracks.size())][0]
		var p := _T(e, k[0], k[1])
		Neon.spark(p.x, p.y, e.col if randf() < 0.5 else "#ffffff", 3)
	if e.y < e.ty and not e.dive:
		e.y += 120 * dt; return
	if not e.fury and e.hp < e.maxhp * 0.5:
		e.fury = true; e.pats.append(e.furia); G.shake = 0.5; Snd.boom(1.5); Snd.sfx("furia")
		G.rings.append({"x": e.x, "y": e.y, "r": e.r * 0.5, "vr": 900, "col": e.col, "life": 1.2})
		G.texts.append({"x": e.x, "y": e.y - e.r * 0.8, "txt": Tx.t("FÚRIA!"), "col": e.col, "life": 1.6})
	var spd: float = (1.4 if e.fury else 1.0) * (1 + 0.1 * e.tier)
	var P = G.P
	var W: float = G.W
	if e.dive:
		var d: Dictionary = e.dive
		var down: bool = d.ph == "down"
		var ty: float = G.H * 0.62 if down else e.ty
		var tx: float = d.tx if down else e.x
		var dx: float = tx - e.x; var dy: float = ty - e.y
		var dist := Vector2(dx, dy).length()
		var v: float = (560 if down else 300) * spd * dt
		if dist <= v:
			e.x = tx; e.y = ty
			if down:
				d.ph = "up"
				for i in 10: Foes.eshoot(e.x, e.y, i / 10.0 * PI2, 220)
				Snd.boom(0.8)
			else: e.dive = null
		else:
			e.x += dx / dist * v; e.y += dy / dist * v
	elif e.kind == 0: e.x = W / 2 + sin(e.t * 0.5 * spd) * (W / 2 - 220)
	elif e.kind == 1:
		e.x = W / 2 + sin(e.t * 0.35 * spd) * (W / 2 - 260); e.y = e.ty + sin(e.t * 1.1) * 30; e.rot += dt * 0.25 * spd
	elif e.kind == 2:
		var dx: float = P.x - e.x
		e.x += maxf(-70 * spd * dt, minf(70 * spd * dt, dx))
	elif e.kind == 3:
		e.x = W / 2 + sin(e.t * 0.7 * spd) * (W / 2 - 220); e.y = e.ty + sin(e.t * 1.4 * spd) * 60; e.rot = cos(e.t * 0.7 * spd) * 0.25
	elif e.kind == 4:
		var dx: float = P.x - e.x
		e.x += maxf(-90 * spd * dt, minf(90 * spd * dt, dx)); e.y = e.ty + sin(e.t * 1.6) * 25
	else:
		e.x = W / 2 + sin(e.t * 0.42 * spd) * (W / 2 - 240); e.y = e.ty + sin(e.t * 0.9 * spd) * 45; e.rot = sin(e.t * 0.6) * 0.08
	e.pt -= dt
	if e.pt <= 0 and alive and not e.dive:
		e.pi = (e.pi + 1) % e.pats.size(); e.pt = 2.3 / G.D() / minf(e.h, 1.3) * (0.72 if e.fury else 1.0)   # 22/12/2026: ritmo dos ataques para de crescer em 1,3 (raios e investidas se encavalavam)
		bossPat(e, e.pats[e.pi])
	if e.burst > 0:
		e.bt -= dt
		if e.bt <= 0:
			e.bt = 0.2; e.burst -= 1
			var gl = e.guns if (e.get("guns") and e.guns.size()) else [[-0.62, 0.44], [0.62, 0.44]]
			for g in gl:
				var p := _T(e, g[0], g[1])
				Foes.eaim(p.x, p.y, 400 * minf(1.5, e.h) * lerpf(0.78, 1.0, Core._narrow()))   # 22/12/2026: tela em pé tem menos espaço para desviar: tiro mirado mais lento
	if e.spiral > 0:
		e.spiral -= dt; e.st -= dt
		if e.st <= 0:
			e.st = lerpf(0.15, 0.1, Core._narrow())   # espiral mais rala na tela em pé
			var arms: int = 2 + (1 if e.fury else 0)   # 22/12/2026: sem braço extra por nível (4 braços enchiam a tela)
			for i in arms: Foes.eshoot(e.x, e.y + 10, e.sa + i * PI2 / arms, 230 * minf(1.5, e.h))
			e.sa += 0.27
	for b in e.beams:
		b.t -= dt
		if b.ph == "charge":
			if b.t <= 0:
				b.ph = "beam"; b.t = 0.9; Snd.sfx("beam", b.x); G.shake = maxf(G.shake, 0.15)
		else:
			if G.V3.on:
				if alive and absf(P.x - b.x) < 22 + P.r * 0.45 and P.y > e.y: Core.hurt()
			else:
				Core.hurtWhere(func(p): return absf(p.x - b.x) < 22 + p.r * 0.45 and p.y > e.y)
			if b.t <= 0: b.dead = 1
	e.beams = e.beams.filter(func(b): return not b.get("dead"))


# =====================================================================================
#   arte nova (20/12/2026): ganchos de desenho e ferramentas de teste
# =====================================================================================
static var _live := []   # naves-mãe vivas (para perceber a morte e começar a desmontagem)

## camada de trás (chamada no fim do Bg.draw_zone): miolo escuro, placas tingidas, naves desmontando, destroços
static func drawBack() -> void:
	var t0 := Time.get_ticks_usec() if _prof else 0
	var alive := []
	var k := _live.size() - 1
	while k >= 0:
		var e: Dictionary = _live[k]
		if e.get("dead"):
			BA.on_death(e); _live.remove_at(k)
		elif not G.ens.any(func(x): return is_same(x, e)):
			_live.remove_at(k)
		elif not e.get("lt"):
			if _dbg.size() > 1: _dbg_fix(e)
			alive.append(e)
		k -= 1
	if _dbg.has("antigo"):
		for e in alive:
			var sh = e.sh; e.sh = e._osh
			if Look.on(): Look.enemy_under(e)
			e.sh = sh
		alive = []
	BA.draw_layer_back(alive)
	if _prof: _pt += Time.get_ticks_usec() - t0; _pb += Time.get_ticks_usec() - t0

static func _drawNew(e: Dictionary) -> void:
	var t0 := Time.get_ticks_usec() if _prof else 0
	BA.draw_front(e)
	var t1 := Time.get_ticks_usec() if _prof else 0
	if _prof: _pa += t1 - t0
	if e.get("orbN"): _shields(e)
	if e.get("beams"):
		for b in e.beams:
			if b.ph == "charge":
				Neon.neon(Neon.C.beam, 1.5, func(): Cx.move_to(b.x, e.y + 40); Cx.line_to(b.x, G.H), 0.3 + 0.5 * absf(sin(G.time * 30)))
			else:
				Neon.neon(Neon.C.beam, 13 + sin(G.time * 60) * 3, func(): Cx.move_to(b.x, e.y + 40); Cx.line_to(b.x, G.H + 20))
	BA.draw_debris()
	if _prof:
		_pt += Time.get_ticks_usec() - t0
		_pn += 1
		if _pn % 60 == 0:
			print("CHEFEPROF q=%d desenho da nave-mãe %.3f ms/quadro (média de 60) front=%.3f back=%.3f" % [Q.level(), _pt / 60000.0, _pa / 60000.0, _pb / 60000.0])
			_pa = 0; _pb = 0
			_pt = 0

## escudos orbitais (orbN): placas curvas com emissor no meio, girando (mesmo ângulo/largura do bloqueio)
static var _SHD := {}
static func _shields(e: Dictionary) -> void:
	var n: int = int(e.orbN)
	var w := minf(0.35, 2.2 / n)
	var key := int(w * 1000)
	if not _SHD.has(key):
		var c := []
		for i in 9: c.append([cos(-w + 2 * w * i / 8.0), sin(-w + 2 * w * i / 8.0)])
		for i in 9: c.append([cos(w - 2 * w * i / 8.0) * 0.9, sin(w - 2 * w * i / 8.0) * 0.9])
		_SHD[key] = [[c, [[0.88, -0.05], [0.95, 0.0], [0.88, 0.05], [0.81, 0.0]]], [[[1.0, 0.0], [1.08, 0.0]]]]
	var sd: Array = _SHD[key]
	var c2 = e.get("col2", "#ffffff")
	for i in n:
		var a: float = e.t * e.orbS + i * PI2 / n
		Neon.neon_sh(e.col, 2.2, sd[0], e.x, e.y, e.orbR * 1.03, a)
		Neon.neon_sh(c2, 1.4, sd[1], e.x, e.y, e.orbR, a, 0.7)

## testes: --chefe_hp=F (vida inicial em fração), --chefe_fixo (parada no centro), --chefe_morte=S (morre aos S s),
## --chefeprof (mede o custo do desenho)
static var _prof := "--chefeprof" in OS.get_cmdline_user_args()
static var _pt := 0
static var _pa := 0
static var _pb := 0
static var _pn := 0
static var _dbg := {}
static func _dbg_spawn(e: Dictionary) -> void:
	if _dbg.is_empty():
		_dbg["ok"] = 1
		for a in OS.get_cmdline_user_args():
			if a.begins_with("--chefe_hp="): _dbg["hp"] = float(a.substr(11))
			elif a == "--chefe_fixo": _dbg["fixo"] = 1
			elif a == "--chefe_antigo": _dbg["antigo"] = 1   # compara com a arte antiga (só teste)
			elif a.begins_with("--chefe_morte="): _dbg["morte"] = float(a.substr(14))
	if _dbg.has("hp"): e.hp = maxf(1.0, round(e.maxhp * _dbg.hp))

static func _dbg_fix(e: Dictionary) -> void:
	if e.y >= e.ty - 1 or e.t > 4.5: e["_dbgin"] = 1
	if _dbg.has("fixo") and e.get("_dbgin") and not e.get("dive"):
		e.x = G.W / 2.0; e.y = e.ty; e.rot = 0.0
	if _dbg.has("morte") and e.t >= _dbg.morte and not e.get("dead"):
		Core.kill(e)

