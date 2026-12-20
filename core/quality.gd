class_name Q
## Nível de qualidade gráfica (dono: agente POST). 0 = leve, 1 = médio, 2 = alto.
## Todos os efeitos novos devem consultar Q.level() e se adaptar (é barato: só lê variáveis).
##
## Escolha (G.cfg.perf):
##   "leve"     → 0 (o Core/Ui também ligam G.LEVE: Neon sem halo)
##   "medio"    → 1 (bloom mais barato, sem grão/varredura, ondas de distorção limitadas)
##   "completo" → 2
##   "auto"     → começa em 2; durante a partida mede o tempo médio de quadro em janelas de ~2,5 s
##                e cai um nível quando a média passa de AUTO_MS (2 → 1 → 0). Nunca sobe sozinho
##                (só volta a 2 com Q.apply(), quando o jogador muda a opção, ou ao reabrir o app).
##                Além disso, se o Core ligar G.LEVE (média > 24 ms), o nível vira 0.
##   "off"      → 2 sem detecção (usado pelo piloto de teste)
## Q.apply(): chame depois de mudar G.cfg.perf (zera o automático e reaplica o pós-processamento).
## Teste: argumento --q=0|1|2 força o nível; --leve liga G.LEVE (como a opção "leve" do jogador).

const AUTO_MS := 30.0        # média de quadro (ms) acima da qual o automático cai um nível
const JANELA := 300          # quadros por janela de medição
const CARENCIA := 20.0       # segundos ignorados depois de entrar em "play" (carregamentos, troca de fase)

static var _auto := 2
static var _forcado := -1
static var _acc := 0.0
static var _n := 0
static var _carencia := 0.0
static var _estado := ""
static var _lido_args := false
static var _leve_arg := false   # --leve: simula a opção "leve" do jogador (G.LEVE ligado)

static func level() -> int:
	if not _lido_args: _ler_args()
	if _leve_arg: G.LEVE = true
	if _forcado >= 0: return _forcado
	if G.LEVE: return 0
	match str(G.cfg.get("perf", "auto")):
		"leve": return 0
		"medio": return 1
		"completo", "off": return 2
	return _auto

## nível que o automático alcançou (para a tela de ajustes mostrar "automático (médio)")
static func auto_level() -> int: return _auto

## reaplica depois que o jogador muda G.cfg.perf: o automático volta a 2 e o pós-processamento se ajusta já
static func apply() -> void:
	_auto = 2; _acc = 0.0; _n = 0; _carencia = CARENCIA
	Post.refresh()

## chamado por core/main.gd todo quadro com o dt bruto
static func tick(dt: float) -> void:
	if G.state != _estado:
		_estado = G.state; _carencia = CARENCIA; _acc = 0.0; _n = 0
	if G.state != "play" or str(G.cfg.get("perf", "auto")) != "auto" or G.LEVE or _auto == 0: return
	if _carencia > 0.0:
		_carencia -= dt; return
	if dt <= 0.0 or dt > 0.1: return          # engasgos isolados (carregar, alt-tab) não contam
	_acc += dt; _n += 1
	if _n >= JANELA:
		if _acc / _n * 1000.0 > AUTO_MS:
			_auto -= 1
			_carencia = 10.0                   # dá tempo do novo nível fazer efeito antes de medir de novo
		_acc = 0.0; _n = 0

static func _ler_args() -> void:
	_lido_args = true
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--q="): _forcado = clampi(int(a.substr(4)), 0, 2)
		elif a == "--leve": _leve_arg = true
