class_name Art
## Direção de arte "ousada" (dono: agente ARTE). Define a identidade visual nova sem mexer no core:
##   - Art.apply(): sobrescreve, uma vez, entradas de Neon.SH (formas) e Neon.C (cores) com o desenho novo.
##     Chamado pelo Bg no primeiro quadro (Bg.backdrop / Bg.draw_stars), antes de qualquer inimigo nascer.
##   - Art.DET[tipo]: camada de detalhe interna (painéis, olhos, faixas) desenhada pelo Look numa cor de
##     destaque (Art.accent) — naves em duas cores, sempre só contorno.
##   - Art.fill(...): miolo escuro translúcido sob a silhueta — as naves continuam vazadas, mas não se perdem
##     no fundo agora bem mais vivo.
## Zonas (fundo em shaders/art_bg.gdshader + linhas nítidas no game/bg.gd):
##   Órbita     — "synthwave orbital": céu índigo, faixa galáctica magenta, planeta gigante com anéis ciano/magenta
##   Asteroides — "cinturão em brasa": estrela laranja com coroa, poeira em faixas, rochas recortadas em contraluz
##   Nebulosa   — "bioluminescente": gás violeta/água-marinha com veios rosa, pilares escuros, relâmpagos
##   Cânion     — "vale tóxico": relevo verde-ácido, fendas magenta, rio azul elétrico brilhando

static var _done := false

static func apply() -> void:
	if _done: return
	_done = true
	for k in SH: Neon.SH[k] = _f(SH[k])
	for k in C: Neon.C[k] = C[k]
	for k in DET: DET[k] = _f(DET[k])

## números inteiros viram float (como o Neon faz com as formas dele)
static func _f(sh: Array) -> Array:
	for p in sh:
		for q in p:
			q[0] = float(q[0]); q[1] = float(q[1])
	return sh

static func _m(pp: Array) -> Array:
	var out := []
	for q in pp: out.append([-q[0], q[1]])
	return out

## polígono simétrico a partir da metade direita (do topo ao fundo, x >= 0)
static func _sym(half: Array) -> Array:
	var out := half.duplicate(true)
	var mid := half.slice(1, half.size() - 1)
	mid.reverse()
	for q in mid: out.append([-q[0], q[1]])
	return out

static func _circ(n: int, r := 1.0, o := 0.0) -> Array: return Neon.circ(n, r, o)

# ======================================================================
# paleta: mais saturada, com destaques de contraste
# ======================================================================
static var C := {
	"player": "#29f3ff", "pbul": "#e6ffff",
	"crab": "#ff2bd6", "crab2": "#9d5cff",
	"diver": "#ffe600", "zig": "#ff7a1a", "gun": "#5dff3a", "mine": "#ff3b5c", "tank": "#3d7bff",
	"split": "#00ffc8", "serp": "#ff6ac1", "lzr": "#fff27a",
	"cometa": "#fff0b8", "orbitador": "#ff3fa8", "fantasma": "#eef0ff", "medusa": "#b45cff",
	"espelho": "#9ff3ff", "helice": "#7dff3a", "barco": "#33c8ff",
}

## cor de destaque (complementar quente/fria) para a camada de detalhe de cada cor de casco
const ACC := {
	"#29f3ff": "#ff3df2", "#ff2bd6": "#ffe14a", "#9d5cff": "#29f3ff", "#ffe600": "#ff3b4e", "#ff7a1a": "#29f3ff",
	"#5dff3a": "#ff3df2", "#ff3b5c": "#ffffff", "#3d7bff": "#ffb020", "#00ffc8": "#ff3df2", "#ff6ac1": "#ffe14a",
	"#fff27a": "#ff3b4e", "#ff9a3c": "#29f3ff", "#ff5ab4": "#29f3ff", "#4dd0ff": "#ff9a3c", "#fff0b8": "#ff7a1a",
	"#ff3fa8": "#29f3ff", "#eef0ff": "#ff3df2", "#b45cff": "#00ffb3", "#9ff3ff": "#ff3df2", "#7dff3a": "#ffe14a",
	"#33c8ff": "#ffe14a", "#ffe14a": "#ff3df2", "#ff3df2": "#29f3ff", "#6cff5a": "#ff3df2", "#a974ff": "#ffe14a",
	"#c47dff": "#00ffb3", "#00ffb3": "#ff3df2", "#ff3b4e": "#ffe14a",
}
static func accent(col) -> String:
	var s := str(col).to_lower()
	if ACC.has(s): return ACC[s]
	var k := Cx.col(s)
	var h := fmod(k.h + 0.5, 1.0)
	return "#" + Color.from_hsv(h, 0.85, 1.0).to_html(false)

# ======================================================================
# formas novas (unidade = raio; -y = frente)
# ======================================================================
static var SH := {
	# interceptador: bico longo, canards, asas em flecha com pontas viradas, duas naceles
	"player": [
		_sym([[0, -1.05], [0.1, -0.72], [0.15, -0.42], [0.3, -0.26], [0.26, -0.12], [0.44, 0.0], [0.96, 0.38], [1.02, 0.66],
			[0.66, 0.58], [0.46, 0.52], [0.4, 0.88], [0.2, 0.88], [0.16, 0.66], [0, 0.74]]),
		[[0, -0.66], [0.09, -0.4], [0.07, -0.16], [-0.07, -0.16], [-0.09, -0.4]],                    # cabine
		[[0.44, 0.0], [0.46, 0.52]], [[-0.44, 0.0], [-0.46, 0.52]],                                  # raiz das asas
		[[0.2, 0.36], [0.2, 0.88]], [[-0.2, 0.36], [-0.2, 0.88]],                                    # naceles
	],
	# invasor-caranguejo: carapaça em camadas, garras e olhos (dois quadros de animação)
	"crabA": _crab(false), "crabB": _crab(true),
	# vespa mergulhadora
	"diver": [_sym([[0, 1.05], [0.22, 0.45], [0.92, -0.42], [0.56, -0.38], [0.32, -0.62], [0, -1.0]]),
		[[0, 0.62], [0.16, 0.1], [0, -0.3], [-0.16, 0.1]]],
	# shuriken giratório
	"zig": [[[0, -1], [0.2, -0.2], [1, 0], [0.2, 0.2], [0, 1], [-0.2, 0.2], [-1, 0], [-0.2, -0.2]], _circ(8, 0.34, PI / 8)],
	# torreta hexagonal com cano
	"gunner": [_circ(6, 1, PI / 6), _circ(6, 0.62, PI / 6), [[-0.14, 0.3], [0.14, 0.3], [0.14, 0.95], [-0.14, 0.95]]],
	"mine": [Neon.star(10, 1, 0.55), _circ(10, 0.34)],
	# tanque blindado: casco octogonal, esteiras, torre redonda
	"tank": [_circ(8, 1, PI / 8), [[-0.95, -0.55], [-0.7, -0.55], [-0.7, 0.55], [-0.95, 0.55]], [[0.95, -0.55], [0.7, -0.55], [0.7, 0.55], [0.95, 0.55]],
		_circ(10, 0.4), [[-0.1, 0.38], [0.1, 0.38], [0.1, 1.15], [-0.1, 1.15]]],
	# cristal que se parte: pentágono com facetas
	"split": [_circ(5, 1, -PI / 2), _circ(5, 0.5, PI / 2)],
	# cabeça do dragão-serpente
	"head": [_sym([[0, 1.05], [0.3, 0.7], [0.72, 0.3], [0.95, -0.35], [0.62, -0.22], [0.5, -0.82], [0.2, -0.6], [0, -0.75]]),
		[[-0.5, -0.05], [-0.2, 0.05], [-0.38, 0.28]], [[0.5, -0.05], [0.2, 0.05], [0.38, 0.28]]],
	"seg": [_circ(6), _circ(6, 0.5, PI / 6)],
	"lzr": [_sym([[0, -0.55], [0.55, -0.62], [1.0, -0.35], [0.6, 0.4], [0.22, 0.42], [0.1, 0.98], [0, 1.0]]),
		[[-0.45, -0.3], [0.45, -0.3], [0.2, 0.15], [-0.2, 0.15]]],
	"cometa": [[[0, -1], [0.5, -0.2], [0.42, 0.45], [0, 1], [-0.42, 0.45], [-0.5, -0.2]], _circ(6, 0.32)],
	"orbitador": [_circ(8, 0.62, PI / 8), [[0.62, 0], [1, 0]], [[-0.62, 0], [-1, 0]], [[0, 0.62], [0, 1]], [[0, -0.62], [0, -1]], _circ(4, 0.28, PI / 4)],
	"fantasma": [[[-0.8, 0.6], [-0.82, -0.2], [-0.6, -0.72], [-0.2, -0.98], [0.2, -0.98], [0.6, -0.72], [0.82, -0.2], [0.8, 0.6], [0.55, 0.95], [0.3, 0.62], [0, 0.95], [-0.3, 0.62], [-0.55, 0.95]],
		[[-0.48, -0.38], [-0.24, -0.2], [-0.48, -0.02], [-0.66, -0.2]], [[0.48, -0.38], [0.66, -0.2], [0.48, -0.02], [0.24, -0.2]]],
	"medusa": [[[-1, 0.15], [-0.95, -0.32], [-0.7, -0.72], [-0.3, -0.95], [0.3, -0.95], [0.7, -0.72], [0.95, -0.32], [1, 0.15], [0.7, 0.28], [0.35, 0.15], [0, 0.3], [-0.35, 0.15], [-0.7, 0.28]],
		[[-0.6, 0.05], [-0.5, -0.35], [0, -0.6], [0.5, -0.35], [0.6, 0.05]]],
	"espelho": [_circ(6, 1, PI / 6), _circ(6, 0.42, PI / 6)],
	"helice": [[[-0.35, -0.55], [0.35, -0.55], [0.5, 0], [0.3, 0.45], [-0.3, 0.45], [-0.5, 0]], [[-0.07, 0.45], [0.07, 0.45], [0.05, 1.12], [-0.05, 1.12]],
		[[-0.2, -0.4], [0.2, -0.4], [0.26, -0.1], [-0.26, -0.1]]],
	"barco": [[[0, -1.05], [0.3, -0.72], [0.44, -0.3], [0.44, 0.85], [-0.44, 0.85], [-0.44, -0.3], [-0.3, -0.72]], [[-0.2, -0.05], [0.2, -0.05], [0.2, 0.38], [-0.2, 0.38]], [[0, -0.05], [0, -0.6]]],
}

static func _crab(up: bool) -> Array:
	var ly := 0.3 if up else 0.8
	var lx := 1.02 if up else 0.74
	return [
		[[-0.52, -0.78], [-0.26, -0.42], [0.26, -0.42], [0.52, -0.78], [0.48, -0.28], [0.92, -0.04], [1.02, 0.4], [lx, ly], [0.56, 0.34],
			[0.32, 0.58], [-0.32, 0.58], [-0.56, 0.34], [-lx, ly], [-1.02, 0.4], [-0.92, -0.04], [-0.48, -0.28]],
		[[-0.42, -0.08], [-0.15, -0.08], [-0.15, 0.17], [-0.42, 0.17]], [[0.42, -0.08], [0.15, -0.08], [0.15, 0.17], [0.42, 0.17]],
	]

# ======================================================================
# camada de detalhe (cor de destaque, fina): painéis, olhos, faixas, partes que dão leitura de "máquina"
# ======================================================================
static var DET := {
	"player": [
		[[0.52, 0.16], [0.86, 0.4], [0.64, 0.42]], [[-0.52, 0.16], [-0.86, 0.4], [-0.64, 0.42]],       # faixas das asas
		[[0.3, -0.26], [0.36, -0.14]], [[-0.3, -0.26], [-0.36, -0.14]],                                 # canards
		[[0, -0.02], [0.08, 0.2], [0, 0.44], [-0.08, 0.2]],                                            # reator central
	],
	"crabA": [[[-0.3, -0.24], [0.3, -0.24]], [[-0.2, 0.38], [0.2, 0.38]], [[-0.62, 0.1], [-0.8, 0.3]], [[0.62, 0.1], [0.8, 0.3]]],
	"crabB": [[[-0.3, -0.24], [0.3, -0.24]], [[-0.2, 0.38], [0.2, 0.38]], [[-0.62, 0.1], [-0.84, 0.18]], [[0.62, 0.1], [0.84, 0.18]]],
	"diver": [[[0.3, -0.25], [0.7, -0.38]], [[-0.3, -0.25], [-0.7, -0.38]], [[0.0, -0.55], [0.0, -0.85]]],
	"zig": [[[0, -0.55], [0, -0.2]], [[0.55, 0], [0.2, 0]], [[0, 0.55], [0, 0.2]], [[-0.55, 0], [-0.2, 0]]],
	"gunner": [[[0.62, 0], [1, 0]], [[-0.62, 0], [-1, 0]], [[0.31, -0.54], [0.5, -0.87]], [[-0.31, -0.54], [-0.5, -0.87]]],
	"mine": [_circ(5, 0.16)],
	"tank": [[[-0.82, -0.4], [-0.82, 0.4]], [[0.82, -0.4], [0.82, 0.4]], [[-0.4, -0.75], [0.4, -0.75]]],
	"split": [[[0, -1], [0, -0.5]], [[0.95, -0.31], [0.48, 0.15]], [[-0.95, -0.31], [-0.48, 0.15]], [[0.59, 0.81], [0.29, 0.4]], [[-0.59, 0.81], [-0.29, 0.4]]],
	"head": [[[0, -0.5], [0, 0.6]], [[-0.15, 0.7], [0, 0.85], [0.15, 0.7]]],
	"seg": [[[0, -0.5], [0, 0.5]]],
	"lzr": [[[-0.75, -0.42], [-0.55, -0.42]], [[0.75, -0.42], [0.55, -0.42]], [[0, 0.2], [0, 0.75]]],
	"cometa": [[[0, -0.6], [0, 0.6]]],
	"orbitador": [_circ(8, 0.45)],
	"fantasma": [[[-0.3, 0.3], [0, 0.45], [0.3, 0.3]]],
	"medusa": [[[-0.3, -0.3], [0, -0.42], [0.3, -0.3]], [[-0.15, -0.1], [0.15, -0.1]]],
	"espelho": [[[0, -1], [0, -0.42]], [[0, 1], [0, 0.42]], [[0.87, 0.5], [0.36, 0.21]], [[-0.87, 0.5], [-0.36, 0.21]], [[0.87, -0.5], [0.36, -0.21]], [[-0.87, -0.5], [-0.36, -0.21]]],
	"helice": [[[-0.12, 0.62], [0.12, 0.62]], [[-0.1, 0.82], [0.1, 0.82]]],
	"barco": [[[-0.3, 0.55], [0.3, 0.55]], [[-0.3, 0.7], [0.3, 0.7]], [[-0.22, -0.5], [0.22, -0.5]]],
}

## tipo da entidade -> chave do DET (crab alterna quadros; o resto usa o próprio tipo)
static func det_for(e: Dictionary) -> Array:
	var ty: String = str(e.get("type", ""))
	if ty == "crab":
		return DET.crabB if e.get("sh") == Neon.SH.get("crabB") else DET.crabA
	if ty == "laser": ty = "lzr"
	if ty == "serpent": ty = "head"
	return DET.get(ty, [])

# ======================================================================
# miolo escuro sob a silhueta (primeiro polígono da forma)
# ======================================================================
static var _tri := {}    # hash da forma -> [PackedVector2Array pontos, PackedInt32Array índices] (ou null)
static func fill(sh, x: float, y: float, r: float, rot: float, k: Color) -> void:
	if not (sh is Array) or sh.is_empty() or k.a <= 0.01: return
	var key: int = sh.hash()
	var t = _tri.get(key, false)
	if t is bool:
		t = null
		var p0 = sh[0]
		if p0 is Array and p0.size() >= 3:
			var pts := PackedVector2Array()
			for q in p0: pts.append(Vector2(float(q[0]), float(q[1])))
			var idx := Geometry2D.triangulate_polygon(pts)
			if idx.size() >= 3:
				var tp := PackedVector2Array()
				for i in idx: tp.append(pts[i])
				t = tp
		if _tri.size() > 400: _tri.clear()
		_tri[key] = t
	if t == null: return
	G.ci.draw_set_transform_matrix(Cx.xf * Transform2D(rot, Vector2(r, r), 0.0, Vector2(x, y)))
	_draw_tris(t, k)
	G.ci.draw_set_transform_matrix(Transform2D.IDENTITY)

static func _draw_tris(t: PackedVector2Array, k: Color) -> void:
	# uma chamada só ao RenderingServer com os triângulos prontos (sem retriangular por quadro)
	var n := t.size()
	var idx := PackedInt32Array(); idx.resize(n)
	for i in n: idx[i] = i
	var cols := PackedColorArray(); cols.resize(n); cols.fill(k)
	RenderingServer.canvas_item_add_triangle_array(G.ci.get_canvas_item(), idx, t, cols)
