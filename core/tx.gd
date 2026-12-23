class_name Tx
## Idiomas do jogo (23/12/2026). O texto em PORTUGUÊS é a chave: o código continua escrito em português e só na hora de MOSTRAR
## passa por Tx.t(). Em português t() devolve o próprio texto; em inglês procura em EN (core/tx_en.gd).
## Nunca guardar nem comparar o texto traduzido: recordes, fantasmas, temas e campeonato continuam usando o nome em português.
## Conferir: `python3 tools/idioma.py` (literais) e `--test=idioma --idioma=en` (telas de verdade).

const TITULO := ['CIRCUITO', 'FANTASMA']      # título do menu, igual nos dois idiomas; para trocar o nome do jogo no menu, só aqui
const EN := preload('res://core/tx_en.gd').EN
const NOMES := {pt='Português', en='English'}
static var _l := ''
static var faltam := {}      # chaves com letras que passaram por t() em inglês e não estão na tabela (para o teste)

static func lang() -> String:
	if _l == '':
		_l = str(Save.get_v('cf_idioma', ''))
		for a in OS.get_cmdline_user_args(): if a.begins_with('--idioma='): _l = a.substr(9)
		if not NOMES.has(_l): _l = 'pt' if OS.get_locale_language() == 'pt' else 'en'      # sem escolha guardada, vale o idioma do aparelho
	return _l
static func en() -> bool: return lang() == 'en'
static func troca() -> void:
	_l = 'pt' if en() else 'en'; Save.set_v('cf_idioma', _l)

static func t(s: String) -> String:
	if s == '' or not en(): return s
	if EN.has(s): return EN[s]
	faltam[s] = 1; return s
## frase com %s: a frase inteira é a chave, porque a ordem das palavras muda de um idioma para o outro
static func f(s: String, a: Array) -> String: return t(s) % a
## 1º, 2º… / 1st, 2nd…
static func pos(n: int) -> String:
	if not en(): return str(n) + 'º'
	return str(n) + ('th' if n % 100 in [11, 12, 13] else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th'))
## número já formatado com ponto: em português vai com vírgula
static func dec(s: String) -> String: return s if en() else s.replace('.', ',')
