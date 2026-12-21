class_name Q
## Nível de qualidade gráfica (mesma ideia do Patrulha Neon): 0 = leve, 1 = médio, 2 = completo.
## A diferença entre os níveis é CUSTO, não cor: o leve continua colorido e com brilho.
## cfg.perf: "leve" 0 · "medio" 1 · "completo" 2 · "auto" começa em 2 no computador e 1 no celular, mede o tempo de
## quadro durante a corrida e desce um nível quando a média passa de AUTO_MS (nunca sobe sozinho).
## Teste: --q=0|1|2 força o nível.

const AUTO_MS := 24.0
const JANELA := 180
static var _auto := 2
static var _forcado := -1
static var _lido := false
static var _acc := 0.0
static var _n := 0
static var _car := 4.0

static func level() -> int:
	if not _lido:
		_lido = true
		for a in OS.get_cmdline_user_args():
			if a.begins_with("--q="): _forcado = clampi(int(a.substr(4)), 0, 2)
	if _forcado >= 0: return _forcado
	match str(G.cfg.get("perf", "auto")):
		"leve": return 0
		"medio": return 1
		"completo": return 2
	return _auto

static func apply() -> void:
	_auto = 1 if OS.has_feature("mobile") or OS.has_feature("web") else 2
	_acc = 0.0; _n = 0; _car = 4.0
	G.LEVE = level() == 0

static func tick(dt: float) -> void:
	G.LEVE = level() == 0
	if G.mode != 'race' or G.paused or str(G.cfg.get("perf", "auto")) != "auto" or _auto == 0 or _forcado >= 0: return
	if _car > 0.0:
		_car -= dt; return
	if dt <= 0.0 or dt > 0.12: return       # engasgo isolado não conta
	_acc += dt; _n += 1
	if _n >= JANELA:
		if _acc / _n * 1000.0 > AUTO_MS:
			_auto -= 1; _car = 5.0
		_acc = 0.0; _n = 0

static func nome() -> String: return ['leve', 'médio', 'completo'][level()]
