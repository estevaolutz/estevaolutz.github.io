class_name Neon
## Desenho neon (halo + traço brilhante + núcleo branco) e utilidades visuais — port de
## neon/neonSh/pathShape/shRad/glowText/glowText0/fitSize/shatter/spark/updateFx/crab/SH/C do original.
## O brilho (ctx.shadowBlur do canvas) é reproduzido na própria malha do traço, sem depender do glow do
## WorldEnvironment: as cores ficam fiéis (≤ 1) em qualquer GPU, inclusive no modo leve.
##
## API (nomes do JS em camelCase são apelidos dos nomes em snake_case — os dois funcionam):
##   Neon.SH["player"] / Neon.SH.crabA ...      formas (Array de polígonos; polígono = Array de [x, y])
##   Neon.C["player"] / Neon.C.crab ...         cores (String "#rrggbb")
##   Neon.circ(n, r=1, o=0) / Neon.star(n, r1, r2) / Neon.crab(up)   geradores de forma do original
##   Neon.neon(col, w, build: Callable, a=1)    traço neon; build monta o caminho com Cx.move_to/line_to/arc...
##   Neon.neon_sh(col, w, sh, x, y, r, rot=0, a=1)      = neonSh
##   Neon.path_shape(sh, x, y, r, rot=0)                = pathShape (só monta o caminho no Cx)
##   Neon.sh_rad(sh) -> float                           = shRad
##   Neon.glow_text(t, x, y, size, col, align="left", outline=false)   = glowText (glowText0 é o mesmo)
##   Neon.fit_size(t, size, max_w) -> float             = fitSize
##   Neon.shatter(sh, x, y, r, rot, col, vx=0, vy=0) / Neon.spark(x, y, col, n=5) / Neon.updateFx(dt)
##   Neon.sprite(...) existe só por compatibilidade (o cache de imagens do original vira o cache de malha do neon_sh).


# ================= FORMAS (só contornos) =================
static func circ(n, r = 1.0, o = 0.0) -> Array:
	var out := []
	for i in int(n):
		var a: float = float(o) + float(i) / float(n) * PI * 2.0
		out.append([cos(a) * float(r), sin(a) * float(r)])
	return out

static func star(n, r1, r2) -> Array:
	var out := []
	for i in int(n) * 2:
		var a: float = float(i) / (float(n) * 2.0) * PI * 2.0
		var r: float = float(r2) if i % 2 else float(r1)
		out.append([cos(a) * r, sin(a) * r])
	return out

static func crab(up = null) -> Array:
	var ly := 0.3 if up else 0.78
	var lx := 1.0 if up else 0.72
	return [[[-0.5,-0.75],[-0.25,-0.38],[0.25,-0.38],[0.5,-0.75],[0.45,-0.25],[0.9,0],[1,0.4],[lx,ly],[0.55,0.32],[0.3,0.55],[-0.3,0.55],[-0.55,0.32],[-lx,ly],[-1,0.4],[-0.9,0],[-0.45,-0.25]],[[-0.42,-0.08],[-0.16,-0.08],[-0.16,0.16],[-0.42,0.16]],[[0.42,-0.08],[0.16,-0.08],[0.16,0.16],[0.42,0.16]]]

static func _mirror(pp: Array) -> Array:
	var out := []
	for q in pp: out.append([-q[0], q[1]])
	return out

static func _boss_shape() -> Array:
	var half := [[0,-0.72],[0.18,-0.72],[0.3,-0.56],[0.62,-0.56],[0.98,-0.3],[1,-0.04],[0.86,0.06],[0.7,0.06],[0.62,0.2],[0.42,0.22],[0.32,0.46],[0.16,0.5],[0.1,0.7],[0,0.74]]
	var casco := half.duplicate(true)
	var mid := half.slice(1, half.size() - 1)
	mid.reverse()
	for q in mid: casco.append([-q[0], q[1]])
	var asa := [[0.4,-0.44],[0.62,-0.44],[0.86,-0.26],[0.86,-0.1],[0.44,-0.1]]
	var motor := [[0.3,-0.56],[0.42,-0.56],[0.4,-0.68],[0.32,-0.68]]
	var pod := [[0.66,0.06],[0.8,0.06],[0.8,0.3],[0.66,0.3]]
	var cano := [[0.7,0.3],[0.76,0.3],[0.76,0.44],[0.7,0.44]]
	return [casco,
		[[-0.16,-0.46],[0.16,-0.46],[0.25,-0.29],[0.16,-0.12],[-0.16,-0.12],[-0.25,-0.29]],   # ponte de comando
		[[-0.1,-0.34],[0.1,-0.34],[0.1,-0.25],[-0.1,-0.25]],                                  # janela da ponte
		[[0,-0.04],[0.13,0.13],[0,0.38],[-0.13,0.13]],[[0,0.06],[0.06,0.14],[0,0.26],[-0.06,0.14]], # núcleo
		asa,_mirror(asa),motor,_mirror(motor),[[-0.06,-0.72],[0.06,-0.72],[0.05,-0.82],[-0.05,-0.82]],
		pod,_mirror(pod),cano,_mirror(cano),[[-0.04,0.74],[0.04,0.74],[0.04,0.88],[-0.04,0.88]],
		[[0.44,-0.1],[0.62,0.2]],[[-0.44,-0.1],[-0.62,0.2]],[[0.25,-0.29],[0.4,-0.44]],[[-0.25,-0.29],[-0.4,-0.44]],
		[[0.16,-0.12],[0.42,0.22]],[[-0.16,-0.12],[-0.42,0.22]]]

static func _colmeia() -> Array:
	var out := [circ(6,1,PI/6),circ(6,0.55,PI/6),circ(6,0.2,PI/6)]
	for q in circ(6,1,PI/6): out.append([[q[0]*0.55,q[1]*0.55],[q[0],q[1]]])
	return out

static func _hidra() -> Array:
	var c0 := []
	for q in circ(12,1): c0.append([q[0]*0.55,q[1]*0.4-0.25])
	var c1 := []
	for q in circ(8,0.15): c1.append([q[0],q[1]-0.25])
	return [c0,[[-0.35,-0.08],[-0.75,0.33]],[[-0.27,0],[-0.68,0.38]],[[0,0.15],[0,0.52]],[[0.08,0.14],[0.08,0.52]],[[0.35,-0.08],[0.75,0.33]],[[0.27,0],[0.68,0.38]],
		[[-0.78,0.32],[-0.64,0.45],[-0.78,0.62],[-0.92,0.45]],[[0,0.54],[0.14,0.68],[0,0.86],[-0.14,0.68]],[[0.78,0.32],[0.92,0.45],[0.78,0.62],[0.64,0.45]],
		[[-0.3,-0.58],[-0.22,-0.8],[-0.12,-0.62]],[[-0.06,-0.64],[0.02,-0.88],[0.1,-0.64]],[[0.14,-0.62],[0.24,-0.8],[0.32,-0.58]],c1]

static func _build_sh() -> Dictionary:
	var sh := {
		"player": [[[0,-1],[0.3,-0.25],[0.95,0.45],[0.95,0.8],[0.32,0.55],[0.22,0.85],[-0.22,0.85],[-0.32,0.55],[-0.95,0.8],[-0.95,0.45],[-0.3,-0.25]],[[0,-0.5],[0.14,0.05],[-0.14,0.05]]],
		"crabA": crab(false), "crabB": crab(true),
		"diver": [[[0,1],[0.85,-0.5],[0.35,-0.25],[0,-0.95],[-0.35,-0.25],[-0.85,-0.5]],[[0,0.45],[0.2,-0.08],[-0.2,-0.08]]],
		"zig": [[[0,-1],[0.75,0],[0,1],[-0.75,0]],[[0,-0.45],[0.32,0],[0,0.45],[-0.32,0]]],
		"gunner": [circ(6),[[0,0.55],[0.45,-0.25],[-0.45,-0.25]]],
		"mine": [star(8,1,0.5),circ(8,0.28)],
		"tank": [circ(8,1,PI/8),circ(4,0.45,PI/4),[[-0.12,0.45],[0.12,0.45],[0.12,1.1],[-0.12,1.1]]],
		"split": [circ(5,1,-PI/2),circ(5,0.48,PI/2)],
		"head": [[[0,1],[0.7,0.35],[0.85,-0.45],[0.35,-0.9],[-0.35,-0.9],[-0.85,-0.45],[-0.7,0.35]],[[-0.45,-0.1],[-0.15,-0.1],[-0.3,0.25]],[[0.45,-0.1],[0.15,-0.1],[0.3,0.25]]],
		"seg": [circ(6),circ(6,0.42)],
		"lzr": [[[-1,-0.6],[1,-0.6],[0.55,0.45],[0.2,0.45],[0,0.95],[-0.2,0.45],[-0.55,0.45]],[[-0.5,-0.32],[0.5,-0.32],[0.25,0.18],[-0.25,0.18]]],
		"boss": _boss_shape(),
		"colmeia": _colmeia(),
		"fortaleza": [[[-1,-0.5],[1,-0.5],[1,0.2],[0.6,0.2],[0.6,0.55],[0.2,0.55],[0.2,0.78],[-0.2,0.78],[-0.2,0.55],[-0.6,0.55],[-0.6,0.2],[-1,0.2]],
			[[-0.45,-0.3],[0.45,-0.3],[0.45,0.05],[-0.45,0.05]],[[-0.85,0.2],[-0.72,0.2],[-0.72,0.42],[-0.85,0.42]],[[0.85,0.2],[0.72,0.2],[0.72,0.42],[0.85,0.42]]],
		"arraia": [[[0,-0.62],[0.42,-0.45],[1,0.12],[0.45,0.22],[0.16,0.55],[0.05,1],[-0.05,1],[-0.16,0.55],[-0.45,0.22],[-1,0.12],[-0.42,-0.45]],
			[[-0.3,-0.2],[-0.12,-0.08],[-0.3,0]],[[0.3,-0.2],[0.12,-0.08],[0.3,0]],[[0,0.05],[0.12,0.35],[-0.12,0.35]]],
		"drone": [circ(4),circ(4,0.4)],
		"missile": [[[0,-1],[0.35,0.15],[0.35,0.8],[-0.35,0.8],[-0.35,0.15]]],
		"ring": [circ(20)], "hexa": [circ(6,1,PI/6)],
		# Object.assign(SH,{...}) das zonas (linha 594 do original)
		"cometa": [[[0,-1],[0.55,0],[0,1],[-0.55,0]],[[0,-0.4],[0.2,0],[0,0.4],[-0.2,0]]],
		"orbitador": [circ(6,0.62),[[0.62,0],[1,0]],[[-0.62,0],[-1,0]],[[0,0.62],[0,1]],[[0,-0.62],[0,-1]],circ(4,0.25,PI/4)],
		"fantasma": [[[-0.8,0.6],[-0.8,-0.2],[-0.6,-0.7],[-0.2,-0.95],[0.2,-0.95],[0.6,-0.7],[0.8,-0.2],[0.8,0.6],[0.55,0.9],[0.3,0.6],[0,0.9],[-0.3,0.6],[-0.55,0.9]],
			[[-0.45,-0.35],[-0.28,-0.2],[-0.45,-0.05],[-0.62,-0.2]],[[0.45,-0.35],[0.62,-0.2],[0.45,-0.05],[0.28,-0.2]]],
		"medusa": [[[-1,0.15],[-0.95,-0.3],[-0.7,-0.7],[-0.3,-0.92],[0.3,-0.92],[0.7,-0.7],[0.95,-0.3],[1,0.15]],[[-0.6,0.15],[-0.5,-0.3],[0,-0.55],[0.5,-0.3],[0.6,0.15]]],
		"espelho": [circ(6,1,PI/6),circ(6,0.4,PI/6)],
		"helice": [[[-0.35,-0.5],[0.35,-0.5],[0.48,0],[0.3,0.45],[-0.3,0.45],[-0.48,0]],[[-0.07,0.45],[0.07,0.45],[0.05,1.1],[-0.05,1.1]],[[-0.2,-0.38],[0.2,-0.38],[0.25,-0.1],[-0.25,-0.1]]],
		"barco": [[[0,-1],[0.42,-0.5],[0.42,0.85],[-0.42,0.85],[-0.42,-0.5]],[[-0.18,-0.05],[0.18,-0.05],[0.18,0.35],[-0.18,0.35]],[[0,-0.05],[0,-0.55]]],
		"mineradora": [[[-0.7,-0.6],[0.7,-0.6],[0.95,-0.3],[0.95,0.05],[0.55,0.2],[0.3,0.25],[-0.3,0.25],[-0.55,0.2],[-0.95,0.05],[-0.95,-0.3]],
			[[-0.28,0.25],[0.28,0.25],[0,0.98]],[[-0.2,0.4],[0.19,0.46]],[[-0.13,0.6],[0.12,0.65]],[[-0.06,0.8],[0.06,0.83]],
			[[-0.95,-0.1],[-1.15,0.2],[-1.02,0.6],[-0.86,0.48],[-0.96,0.26],[-0.8,0.1]],[[0.95,-0.1],[1.15,0.2],[1.02,0.6],[0.86,0.48],[0.96,0.26],[0.8,0.1]],
			[[-0.3,-0.48],[0.3,-0.48],[0.22,-0.22],[-0.22,-0.22]],[[-0.62,-0.45],[-0.45,-0.45]],[[-0.62,-0.33],[-0.45,-0.33]],[[0.62,-0.45],[0.45,-0.45]],[[0.62,-0.33],[0.45,-0.33]]],
		"hidra": _hidra(),
	}
	# números inteiros do JS viram float (evita divisão inteira em quem fizer conta com eles)
	for k in sh:
		for p in sh[k]:
			for q in p:
				q[0] = float(q[0]); q[1] = float(q[1])
	return sh

static var SH: Dictionary = _build_sh()

static var C: Dictionary = {
	"player": "#29f3ff", "pbul": "#bffdff", "crab": "#ff3df2", "crab2": "#a974ff", "diver": "#ffe14a", "zig": "#ff8a2a",
	"gun": "#6cff5a", "boss": "#ff3b4e", "ebul": "#ff5a7a", "flame": "#ff9a3c",
	"mine": "#ff6b6b", "tank": "#4d8bff", "split": "#00ffb3", "serp": "#ff9ad5", "lzr": "#fff0a8", "beam": "#ff2d6f", "laserP": "#ff3df2",
	# Object.assign(C,{...}) das zonas (linha 611 do original)
	"rocha": "#ff9a3c", "cometa": "#ffe8a0", "orbitador": "#ff5ab4", "fantasma": "#e6e6ff", "medusa": "#c47dff",
	"espelho": "#bfefff", "helice": "#6cff5a", "barco": "#4dd0ff", "ponte": "#ffe14a",
}

# ================= NEON =================
## neon(col, w, build, a): mesma aparência das 3 passadas do canvas — halo largo translúcido (4,5×, alfa
## 0,16·brilho), traço com shadowBlur 14·brilho e núcleo branco fino (0,35×, alfa 0,6). Aqui halo + sombra +
## traço saem numa malha só, com o perfil de alfa através do traço numa textura 1D calculada a partir da
## mesma conta do canvas (sombra = gaussiana com σ = blur/2); o núcleo é uma linha fina com antialias.
## Modo leve (G.LEVE): com o traço na GPU (shader do Stage) o halo continua — é calculado por pixel no mesmo
## draw, custo baixo — só um pouco mais estreito (menos área preenchida) e o traço ×1,15. Sem o shader
## (fallback de CPU) segue o original: sem halo nem sombra, traço ×1,35.
static func neon(c, w, build: Callable, a = 1.0) -> void:
	var af: float = 1.0 if a == null else float(a)
	if af <= 0.0: return
	Cx.begin_path()
	build.call()
	var lw: float = float(w) * float(G.cfg.line)
	var g: float = float(G.cfg.glow) * Post.halo_scale()
	var oa := Cx.alpha
	var k := Cx.col(c)
	Cx.alpha = oa * af
	var sc := Cx.xf.get_scale().x
	if gpu:
		# traço calculado no shader do Stage: núcleo branco + traço + brilho + halo numa malha só
		var lp := lw * sc * (1.15 if G.LEVE else 1.0)
		var half := maxf(lp * 0.5, 0.45)
		var s2p := 0.0 if g <= 0.0 else (3.5 + lp * 0.9) * g * (0.8 if G.LEVE else 1.0)
		var ht := half + 1.0 + s2p * 2.6
		Cx.stroke_neon(k, ht / maxf(sc, 0.0001), half / ht, s2p / ht)
		Cx.alpha = oa
		Cx.begin_path()
		return
	var pr := _profile(lw * sc * 1.35, 0.0) if G.LEVE else _profile(lw * sc, g)   # leve: só o traço, ×1,35
	Cx.stroke_profile(k, pr[0] / maxf(sc, 0.0001), pr[1])
	Cx.alpha = oa * 0.6 * af
	Cx.stroke(Color.WHITE, lw * 0.35)
	Cx.alpha = oa
	Cx.begin_path()

## perfil do traço neon (em pixels do mundo): [meia-largura total, textura]. Cache por (largura, brilho).
static var _prof := {}
const PROF_N := 128
static func _profile(lw: float, g: float) -> Array:
	var key := Vector2i(int(round(lw * 8.0)), int(round(g * 20.0)))
	var hit = _prof.get(key)
	if hit != null: return hit
	var lwq := key.x / 8.0
	var gq := key.y / 20.0
	var half := lwq * 0.5
	var halo_a := minf(1.0, 0.16 * gq) if gq > 0.0 else 0.0
	var halo_r := lwq * 2.25
	var sig := 7.0 * gq                        # shadowBlur = 14·glow → σ ≈ blur/2
	var ht := half + 1.0
	if gq > 0.0: ht = maxf(halo_r + 1.0, half + sig * 2.6 + 1.0)
	var img := Image.create(PROF_N, 1, false, Image.FORMAT_RGBA8)
	for i in PROF_N:
		var d := (i + 0.5) / PROF_N * ht
		var halo := halo_a * clampf(halo_r + 0.5 - d, 0.0, 1.0)
		var sh := 0.0
		if sig > 0.0: sh = _phi((d + half) / sig) - _phi((d - half) / sig)
		var al := 1.0 - (1.0 - halo) * (1.0 - sh)
		var core := clampf(half + 0.5 - d, 0.0, 1.0)   # traço principal com borda suave (antialias)
		al = al + (1.0 - al) * core
		img.set_pixel(i, 0, Color(1, 1, 1, clampf(al, 0.0, 1.0)))
	img.set_pixel(PROF_N - 1, 0, Color(1, 1, 1, 0))
	var out := [ht, ImageTexture.create_from_image(img)]
	if _prof.size() > 200: _prof.clear()
	_prof[key] = out
	return out

## distribuição normal acumulada (aprox. de Abramowitz-Stegun 7.1.26)
static func _phi(x: float) -> float:
	var z := absf(x) / sqrt(2.0)
	var t := 1.0 / (1.0 + 0.3275911 * z)
	var y := 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-z * z)
	return 0.5 * (1.0 + (y if x >= 0.0 else -y))

## pathShape(sh, x, y, r, rot): sh = Array de polígonos, cada um Array de [x, y] (coordenadas unitárias)
static func path_shape(sh, x, y, r, rot = 0.0) -> void:
	var ro: float = 0.0 if rot == null else float(rot)
	var c := cos(ro); var s := sin(ro)
	var X0: float = float(x); var Y0: float = float(y); var R: float = float(r)
	for p in sh:
		var i := 0
		for q in p:
			var X: float = X0 + (q[0] * c - q[1] * s) * R
			var Y: float = Y0 + (q[0] * s + q[1] * c) * R
			if i == 0: Cx.move_to(X, Y)
			else: Cx.line_to(X, Y)
			i += 1
		Cx.close_path()

## neonSh(col, w, sh, x, y, r, rot, a): mesma aparência de neon(col, w, ()=>pathShape(...), a).
## Como o sprite() do original: a forma é montada uma vez por (forma, raio arredondado, cor, w, ajustes)
## e depois só redesenhada com translação/rotação/escala/alfa (Cx.play) — barato por quadro.
static var _mc := {}
static var cache_on := true
## true quando o Stage usa shaders/neon_stage.gdshader (Post.setup liga): traços neon calculados por pixel
static var gpu := false
static func neon_sh(c, w, sh, x, y, r, rot = 0.0, a = 1.0) -> void:
	var af: float = 1.0 if a == null else float(a)
	if af <= 0.0 or r == null or not (float(r) > 0.0): return
	if af > 1.0: af = 1.0
	var ro: float = 0.0 if rot == null else float(rot)
	if not cache_on or Cx._clip.size() > 2 or Cx._rec != null:
		neon(c, w, func(): path_shape(sh, x, y, r, ro), af)
		return
	var R := float(r)
	var st := maxf(0.5, R * 0.04)
	var rq := maxf(1.0, round(R / st) * st)
	var key := [sh.hash(), rq, c, w, G.cfg.line, G.cfg.glow, G.LEVE, Post.halo_scale(), gpu].hash()
	var ops = _mc.get(key)
	if ops == null:
		var oxf := Cx.xf; var oa := Cx.alpha
		Cx.xf = Transform2D.IDENTITY; Cx.alpha = 1.0
		Cx.rec_begin()
		neon(c, w, func(): path_shape(sh, 0.0, 0.0, rq, 0.0), 1.0)
		ops = Cx.rec_end()
		Cx.xf = oxf; Cx.alpha = oa
		if _mc.size() > 600: _mc.clear()
		_mc[key] = ops
	var k := R / rq
	Cx.play(ops, Cx.xf * Transform2D(ro, Vector2(k, k), 0.0, Vector2(float(x), float(y))), Cx.alpha * af)

static var _shrad := {}
static func sh_rad(sh) -> float:
	var key: int = sh.hash()
	if _shrad.has(key): return _shrad[key]
	var r := 0.0
	for p in sh:
		for q in p: r = maxf(r, Vector2(q[0], q[1]).length())
	_shrad[key] = r
	return r

## glowText(t, x, y, size, col, align, outline): texto com meio vertical em y (textBaseline 'middle').
## O shadowBlur 12·brilho do canvas vira 3 contornos largos e translúcidos por baixo do texto.
const GT_FULL := [[24.0, 0.07], [12.0, 0.13], [5.0, 0.22]]
const GT_LEVE := [[10.0, 0.2]]   # leve: um contorno só (1 draw a mais em vez de 3), mesmo tom
static var diario = null      # teste de idioma: tudo o que foi escrito na tela
static func glow_text(t, x, y, size, c, align = "left", outline = false) -> void:
	if diario != null: diario[str(t)] = 1
	if t == null: return
	var s := str(t)
	if s == "": return
	var al: String = "left" if align == null or str(align) == "" else str(align)
	var g: float = float(G.cfg.glow) * Post.halo_scale()
	var X := float(x); var Y := float(y); var Z := float(size)
	var ol: float = 2.0 * float(G.cfg.line) if outline else 0.0
	if g > 0.0:
		var oa := Cx.alpha
		var k := Cx.col(c)
		for L in (GT_LEVE if G.LEVE else GT_FULL):   # [largura do contorno por brilho, alfa]
			# como o shadowBlur: brilho maior espalha mais (largura) e por isso fica mais fraco em cada ponto
			Cx.alpha = oa * L[1] * clampf(1.0 / g, 0.35, 1.0)
			Cx.text(s, X, Y, Z, k, al, 1.0, ol + L[0] * g)
		Cx.alpha = oa
	Cx.text(s, X, Y, Z, c, al, 1.0, ol)

static func fit_size(t, size, max_w) -> float:
	var w := Cx.text_width(str(t), float(size))
	return floorf(float(size) * float(max_w) / w) if w > float(max_w) else float(size)

# ================= EFEITOS =================
static func shatter(sh = null, x = 0.0, y = 0.0, r = 1.0, rot = 0.0, col = "#ffffff", vx = 0.0, vy = 0.0) -> void:
	var ro: float = 0.0 if rot == null else float(rot)
	var c := cos(ro); var s := sin(ro)
	var X: float = float(x); var Y: float = float(y); var R: float = float(r)
	var VX: float = 0.0 if vx == null else float(vx)
	var VY: float = 0.0 if vy == null else float(vy)
	if sh != null:
		for p in sh:
			var n: int = p.size()
			for i in n:
				var A = p[i]; var B = p[(i + 1) % n]
				var ax: float = X + (A[0] * c - A[1] * s) * R; var ay: float = Y + (A[0] * s + A[1] * c) * R
				var bx: float = X + (B[0] * c - B[1] * s) * R; var by: float = Y + (B[0] * s + B[1] * c) * R
				var mx := (ax + bx) / 2.0; var my := (ay + by) / 2.0
				var dx := mx - X; var dy := my - Y
				var d := Vector2(dx, dy).length()
				if d == 0.0: d = 1.0
				var sp := 80.0 + randf() * 280.0
				if Fx.gpu_ready():   # estilhaço na GPU (mesmo movimento: arrasto 0,8/s, giro, vida 1 → 0)
					Fx.seg(mx, my, VX * 0.3 + dx / d * sp, VY * 0.3 + dy / d * sp, atan2(by - ay, bx - ax), (randf() - 0.5) * 9.0,
						Vector2(bx - ax, by - ay).length(), 0.6 + randf() * 0.7, 0.8, Cx.col(col), 1.25 * float(G.cfg.line))
					continue
				G.parts.append({"x": mx, "y": my, "vx": VX * 0.3 + dx / d * sp, "vy": VY * 0.3 + dy / d * sp,
					"a": atan2(by - ay, bx - ax), "va": (randf() - 0.5) * 9.0, "len": Vector2(bx - ax, by - ay).length(),
					"col": col, "life": 1.0, "dec": 0.6 + randf() * 0.7})
	G.rings.append({"x": X, "y": Y, "r": R * 0.4, "vr": R * 7.0, "col": col, "life": 1.0})

static func spark(x = 0.0, y = 0.0, col = "#ffffff", n = 5) -> void:
	var nn: int = 5 if n == null else int(n)
	var gp := Fx.gpu_ready()
	if G.LEVE and not gp:   # leve sem partículas na GPU: metade (na GPU a faísca é barata)
		if G.parts.size() > 220: return
		nn = ceili(nn / 2.0)
	elif G.parts.size() > 700: return
	var kc := Cx.col(col) if gp else Color.WHITE
	for i in nn:
		var a := randf() * PI * 2.0
		var s := 100.0 + randf() * 200.0
		if gp:   # faísca na GPU: segmento de 7 px na direção do movimento, vida 0,3 s
			Fx.seg(float(x), float(y), cos(a) * s, sin(a) * s, a, 0.0, 7.0, 3.3, 0.8, kc, 1.25 * float(G.cfg.line))
			continue
		G.parts.append({"x": float(x), "y": float(y), "vx": cos(a) * s, "vy": sin(a) * s, "a": a, "va": 0.0, "len": 7.0,
			"col": col, "life": 0.6, "dec": 2.0})

static func updateFx(dt = 0.0) -> void:
	var t: float = float(dt)
	for p in G.parts:
		p.x += p.vx * t; p.y += p.vy * t; p.vx *= 1.0 - t * 0.8; p.vy *= 1.0 - t * 0.8; p.a += p.va * t; p.life -= t * p.dec
	for r in G.rings:
		r.r += r.vr * t; r.vr *= 1.0 - t * 2.5; r.life -= t * 1.8
	for tx in G.texts:
		tx.y -= 50.0 * t; tx.life -= t
	if G.texts.size():
		var tl := []
		for tx in G.texts: tl.append({"t": tx, "x": tx.x / 4.0, "y": tx.y})
		Core.separar(tl, 30, 1)
		for o in tl: o.t.y = o.y
	for gh in G.ghosts: gh.life -= t
	G.parts = G.parts.filter(func(p): return p.life > 0)
	G.rings = G.rings.filter(func(r): return r.life > 0)
	G.texts = G.texts.filter(func(x): return x.life > 0)
	G.ghosts = G.ghosts.filter(func(x): return x.life > 0)
	G.shake = maxf(0.0, G.shake - t)
	G.flash = maxf(0.0, G.flash - t * 1.6)

# ================= nomes do JS (apelidos) =================
static func neonSh(col = null, w = null, sh = null, x = null, y = null, r = null, rot = null, a = null):
	neon_sh(col, w, sh, x, y, r, 0.0 if rot == null else rot, 1.0 if a == null else a)

static func pathShape(sh = null, x = null, y = null, r = null, rot = null):
	path_shape(sh, x, y, r, 0.0 if rot == null else rot)

static func shRad(sh = null) -> float:
	return sh_rad(sh)

static func glowText(t = null, x = null, y = null, size = null, col = null, align = null, outline = null):
	glow_text(t, x, y, size, col, align, outline)

static func glowText0(t = null, x = null, y = null, size = null, col = null, align = null, outline = null):
	glow_text(t, x, y, size, col, align, outline)

static func fitSize(t = null, size = null, maxW = null) -> float:
	return fit_size(t, size, maxW)

## cache de imagens do original: não portado (a GPU desenha direto). sprite() só roda fn e devolve null.
static func sprite(key = null, wd = null, hd = null, fn = null):
	if fn is Callable: fn.call(null, null)
	return null
