class_name Tx
## Idiomas do jogo (23/12/2026). O texto em PORTUGUÊS é a chave: o código continua em português e só na hora de MOSTRAR passa
## por Tx.t(). Em português t() devolve o próprio texto; em inglês procura em EN (core/tx_en.gd).
## Nunca guardar nem comparar o texto traduzido (o placar guarda "1J"/"2J" e a data dd/mm/aa nos dois idiomas).
## Conferir: `python3 tools/idioma.py` (literais do código) e `-- --idiomas --idioma=en` (telas de verdade, tools/idiomas.gd).

const TITULO := ["PATRULHA", "NEON"]      # título do menu e da abertura, igual nos dois idiomas; para trocar o nome, só aqui
const EN := preload("res://core/tx_en.gd").EN
const NOMES := {"pt": "Português", "en": "English"}
static var _l := ""
static var faltam := {}      # textos que passaram por t() em inglês e não estão na tabela (para o teste)

static func lang() -> String:
	if _l == "":
		_l = str(Save.get_v("idioma", ""))
		for a in OS.get_cmdline_user_args():
			if a.begins_with("--idioma="): _l = a.substr(9)
		if not NOMES.has(_l): _l = "pt" if OS.get_locale_language() == "pt" else "en"      # sem escolha guardada: idioma do aparelho
	return _l
static func en() -> bool: return lang() == "en"
static func troca() -> void:
	_l = "pt" if en() else "en"; Save.set_v("idioma", _l)

static func t(s: String) -> String:
	if s == "" or not en(): return s
	if EN.has(s): return EN[s]
	faltam[s] = 1; return s
## frase com %s: a frase inteira é a chave, porque a ordem das palavras muda de um idioma para o outro
static func f(s: String, a: Array) -> String: return t(s) % a
## nome de nave-mãe: nome + complemento ("Kraken do Vazio" → "Kraken of the Void")
static func nave(s: String) -> String:
	if not en() or EN.has(s): return t(s)
	var i := s.find(" ")
	return t(s) if i < 0 else t(s.substr(0, i)) + " " + t(s.substr(i + 1))
## letra desenhada no bônus: a inicial do nome em cada idioma (a chave do bônus continua a mesma)
static func letra(k: String) -> String: return {"O": "W", "E": "S", "V": "+"}.get(k, k) if en() else k
## data do placar, guardada como dd/mm/aa: em inglês o mês vai por extenso, para não confundir com mm/dd
static func data(s: String) -> String:
	var p := s.split("/")
	if not en() or p.size() != 3: return s
	return p[0] + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][clampi(int(p[1]) - 1, 0, 11)] + " 20" + p[2]
