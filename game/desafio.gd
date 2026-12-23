class_name Desafio
## Desafio da semana (23/12/2026): pista, nave e regra sorteadas pela data, iguais em qualquer aparelho e sem internet. Vira toda
## segunda-feira (data local). Dificuldade Normal, 3 voltas e 5 rivais para todo mundo, para os tempos serem comparáveis.
## Guardado em cf_desafio: {semana: {l=melhor lugar, t=melhor tempo, n=tentativas}}.
const REGRAS := {missil=['Só mísseis', 'Toda caixa dá míssil, para você e para os rivais.'], semitem=['Sem itens', 'Nenhuma caixa na pista: vale só a pilotagem.'], turbao=['Turbo longo', 'Cada faixa de turbo empurra pelo dobro do tempo.'],
	fragil=['Casco fino', 'Toda batida e todo tiro tiram o dobro de energia.'], cabine=['De dentro', 'A corrida inteira na visão da cabine.'], lotado=['Pista cheia', 'Sete rivais em vez de cinco.'], curta=['Volta única', 'Uma volta só: não há tempo para se recuperar.']}
static func dias() -> int:
	var d := Time.get_date_dict_from_system(); return int(Time.get_unix_time_from_datetime_dict({year=d.year, month=d.month, day=d.day, hour=0, minute=0, second=0})) / 86400
static func semana() -> int: return (dias() + 3) / 7      # 01/01/1970 foi quinta: +3 faz a semana virar na segunda
static func faltam() -> int: return 7 - (dias() + 3) % 7
## embaralha 0..n-1 sempre do mesmo jeito para a mesma semente. Cada lista roda no seu próprio passo: uma pista só volta depois de 25
## semanas, uma nave depois de 10, uma regra depois de 7, e a mesma combinação só depois de 350
static func _emb(n: int, sem: int) -> Array:
	var x := (sem * 2654435 + 97531) % 2147483647; var a := range(n)
	for i in range(n - 1, 0, -1):
		x = (x * 48271) % 2147483647; var j := x % (i + 1); var t: int = a[i]; a[i] = a[j]; a[j] = t
	return a
static func _tira(n: int, w: int, sal: int) -> int: return _emb(n, 40 + sal)[w % n]
static func dados(w := -1) -> Dictionary:
	if w < 0: w = semana()
	var rk := REGRAS.keys(); return {sem=w, pista=_tira(Trk.PRESETS.size(), w, 1), nave=_tira(Ships.N, w, 2), rg=rk[_tira(rk.size(), w, 3)]}
static func voltas(d: Dictionary) -> int: return 1 if d.rg == 'curta' else 3
static func rivais(d: Dictionary) -> int: return 7 if d.rg == 'lotado' else 5
static func largar() -> void:
	var d := dados(); var p: Dictionary = Trk.PRESETS[d.pista]; G.champ = null
	G.raceDef = {name=p.name, pieces=p.pieces, des=d}; Race.startRace(G.raceDef, {from='des'})
static func hist() -> Dictionary: var h = Save.get_v('cf_desafio', {}); return h if h is Dictionary else {}
static func feito(w := -1): return hist().get(semana() if w < 0 else w)
static func medalha(l: int) -> int: return 4 - l if l >= 1 and l <= 3 else 0
## guarda o resultado; devolve true se melhorou o que havia nesta semana
static func guarda(d: Dictionary, lugar: int, t: float) -> bool:
	var h := hist().duplicate(true); var o = h.get(d.sem); var novo: bool = o == null or lugar < int(o.l) or (lugar == int(o.l) and t < float(o.t))
	h[d.sem] = {l=lugar if novo else o.l, t=t if novo else o.t, n=(0 if o == null else int(o.n)) + 1}; Save.set_v('cf_desafio', h); return novo
## semanas seguidas com medalha (a atual ainda sem medalha não quebra a sequência)
static func seguidas() -> int:
	var h := hist(); var w := semana(); var n := 0
	if h.has(w) and medalha(int(h[w].l)) > 0: n = 1
	w -= 1
	while h.has(w) and medalha(int(h[w].l)) > 0: n += 1; w -= 1
	return n
