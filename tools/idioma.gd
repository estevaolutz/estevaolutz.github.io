extends RefCounted
## Passa por todas as telas e estados da corrida e confere os textos que aparecem de verdade (23/12/2026).
## Uso: xvfb-run -a godot --path . --resolution 1280x720 -- --test=idioma --idioma=en [--touch] [--pasta=/tmp/x] [--lista=/tmp/x.txt]
## Acusa: palavra em português na tela em inglês, frase de Tx.t() sem tradução, texto cortado, tela que precisou encolher abaixo de 85%.
## --pasta grava uma foto por tela; --lista grava os textos (para comparar o português antes e depois).
var tree: SceneTree; var pasta := ''; var lista := {}; var pt := {}; var ruins := {}; var cena := ''
const LETRA := 'abcdefghijklmnopqrstuvwxyzàáâãçéêíóôõúü'

func _palavras(s: String) -> Array:
	var o := []; var c := ''
	for ch in s.to_lower() + ' ':
		if LETRA.contains(ch): c += ch
		elif c != '': o.append(c); c = ''
	return o
func _olha(s: String) -> void:
	if s.strip_edges() == '': return
	lista[cena + '\t' + s] = 1
	if Tx.en(): for p in _palavras(s): if pt.has(p): ruins['PORTUGUÊS [' + p + '] em ' + cena + ': ' + s] = 1
func _anda(n: Node) -> void:
	for c in n.get_children():
		if c is Control and not c.is_visible_in_tree(): continue
		if c is Label or c is Button:
			if not c is OptionButton: _olha(c.text)
			var f: Font = c.get_theme_font('font'); var fs: int = c.get_theme_font_size('font_size'); var w := f.get_string_size(c.text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
			if c is Label and c.autowrap_mode != TextServer.AUTOWRAP_OFF: w = 0
			if w > c.size.x + 1: ruins['CORTADO em ' + cena + ': ' + c.text] = 1
			if c.has_meta('mx') and fs < int(c.get_meta('mx')) * .7: ruins['LETRA PEQUENA (%d de %d) em %s: %s' % [fs, c.get_meta('mx'), cena, c.text]] = 1
		elif c is RichTextLabel: _olha(c.get_parsed_text())
		if c is OptionButton: for i in c.item_count: _olha(c.get_item_text(i))
		_anda(c)
func _foto(n: String, q := 6) -> void:
	cena = n
	for i in q: await tree.process_frame
	_anda(Ui.root)
	if Ui.cur != '':
		var k: float = Ui.screens[Ui.cur].get_child(0).scale.x
		if k < .85: ruins['TELA ENCOLHIDA %.2f em %s' % [k, n]] = 1
	for s in Cv.diario: _olha(s)
	Cv.diario.clear()
	if pasta != '':
		await RenderingServer.frame_post_draw
		G.main.get_viewport().get_texture().get_image().save_png(pasta + '/' + n.replace('/', '-').replace(' ', '_') + '.png')

func _corrida(gm: String, pl := 1, i := 0, def := {}) -> Dictionary:
	G.champ = null; G.cfg.gm = gm; G.cfg.players = pl; G.cfg.ai = 5; G.cfg.laps = 3
	var d := def if def.size() else {name=Trk.PRESETS[i].name, pieces=Trk.PRESETS[i].pieces}
	G.raceDef = d; Race.startRace(d, {from='select'}); return G.race
func _acaba() -> void:
	for r in G.race.racers:
		if not r.fin: r.fin = 1; r.ft = 100.0 + r.id; r.best = 40.0 + r.id; G.race.order.append(r)
	Ui.showResults()

func go() -> void:
	tree = G.main.get_tree(); Cv.diario = {}; var saida := ''
	for a in OS.get_cmdline_user_args():
		if a.begins_with('--pasta='): pasta = a.substr(8)
		if a.begins_with('--lista='): saida = a.substr(8)
	var ing := {}
	for k in Tx.EN: for p in _palavras(Tx.EN[k]): ing[p] = 1
	for k in Tx.EN: for p in _palavras(k): if p.length() > 1 and not ing.has(p): pt[p] = 1
	Q._lido = true; Q._forcado = 0
	await _foto('menu', 20)
	Ui.showScreen('champ'); await _foto('campeonato')
	Ui.openDes(); await _foto('desafio')
	for w in Trk.PRESETS.size():      # uma semana para cada pista, nave e regra
		var d := Desafio.dados(w); var p: Dictionary = Trk.PRESETS[d.pista]; var r := _corrida('race', 1, 0, {name=p.name, pieces=p.pieces, des=d}); G.race.time = -3.0
		if w < 8: _acaba(); await _foto('resultado desafio %d' % w)
	Ui.goMenu(); Ui.openDes(); await _foto('desafio feito')
	G.mode = 'select'
	for i in Trk.PRESETS.size():
		G.selIdx = i; Ui.renderSelect(); Ui.showScreen('select'); await _foto('escolha %02d' % i, 4)
	G.cfg.players = 2
	for q in 10:
		for k in ['gm', 'diff', 'auto', 'tauto', 'ship1', 'col1']: Ui._next(k)
		Ui.renderSelect(); await _foto('escolha cartoes %d' % q, 4)
	G.cfg.players = 1
	for w in 5: Ui.champW = w; Ui.renderSelect(); Ui.showScreen('select'); await _foto('escolha campeonato %d' % w, 4)
	Ui.champW = -1
	for gm in ['race', 'elim', 'battle', 'tt']:
		var R := _corrida(gm); await _foto('largada ' + gm)
		var h: Dictionary = R.racers.filter(func(r): return r.human)[0]; R.time = 20.0; h.best = 41.2; h.shield = 3.0; h.fase = 2.0; h.lt = 1; h.lap = 1
		R.time = .3; await _foto('vai ' + gm); R.time = 20.0
		for it in Race.ITEMK: h.item = it; h.roll = 0.0; await _foto('corrida %s %s' % [gm, it], 2)
		G.cfg.cock = [1, 1]; h.shield = 3.0; h.fase = 2.0; await _foto('cabine ' + gm); h.item = null; h.shield = 0.0; h.fase = 0.0; await _foto('cabine sem item ' + gm); G.cfg.cock = [0, 0]
		Ui.pause(true); await _foto('pausa ' + gm); Ui.pause(false)
		if gm in ['elim', 'battle']: h.out = 1; await _foto('fora ' + gm); h.out = 0
		h.dnf = 1; await _foto('esgotado ' + gm); h.dnf = 0
		for p in 4:
			h.fin = 1; h.ft = 101.5; R.order = R.racers.filter(func(r): return not r.human).slice(0, p) + [h]; R.photo = -99.0 if p else R.time; await _foto('chegada %s %d' % [gm, p], 2)
		if gm == 'race' or gm == 'tt': G.records.clear(); _acaba(); await _foto('resultado recorde ' + gm)
		if gm == 'race':      # o que vai para o save não pode depender do idioma
			var k0: String = G.records.keys()[0] if G.records.size() else ''
			if not k0.begins_with('Anel de Partida|reta,') or G.records[k0].who != 'Você': ruins['RECORDE COM TEXTO TRADUZIDO: ' + k0] = 1
			if R.gkey != 'cf_g_' + Metas.chave(Trk.PRESETS[0]): ruins['FANTASMA COM CHAVE TRADUZIDA'] = 1
		for k in R.racers.size():
			R.racers[k].out = 1 if k < 2 else 0; R.racers[k].dnf = 1 if k == 1 else 0
		R.elim = R.racers.slice(0, 2); R.end = 0.0; Ui.showResults(); await _foto('resultado ' + gm)
		h.dnf = 1; Ui.showResults(); await _foto('resultado sem tempo ' + gm); Ui.leaveRace()
	for m in 4:      # medalhas do Relógio
		var R := _corrida('tt'); var h: Dictionary = R.racers[0]; R.md0 = 0; R.own = {t=Metas.tempo(R.def, m) if m else Metas.tempo(R.def, 1) + 2.0, p=[]}
		if R.ghost != null and m: R.ghost.md = m
		R.time = 5.0; await _foto('relogio fantasma %d' % m); h.dnf = 0; _acaba(); await _foto('resultado medalha %d' % m)
	var r2 := _corrida('race', 2); await _foto('dois jogadores'); _acaba(); await _foto('resultado dois')
	G.cfg.players = 1
	Race.startChamp(1); _acaba(); await _foto('resultado campeonato')
	G.champ.i = 4; Race.startRace(Race.champTracks()[4], {from='champ'}); _acaba(); await _foto('resultado campeao')
	G.champ = null; Ui.goMenu()
	Ui.openCtl('menu'); await _foto('controles')
	if not G.ISTOUCH: Inp.SIM = [0.0, 0.0, 0.0, 0.0]; Ui.renderCtl(); Ui.gpHint(true); await _foto('controles joystick'); Ui.startCap('acc', 0); await _foto('controles captura'); Ui.CT.cap = null; Inp.SIM = null; Ui.gpHint(false)
	Inp.padCfg.p[0].pad = 3; Ui.renderCtl(); await _foto('controles desconectado')
	for i in 17: _olha(Inp.bLabel('b' + str(i)))
	for i in 5: _olha(Inp.bLabel('a%d+' % i))
	Ui.closeCtl(); Ui.toast('No celular o jogo já ocupa a tela inteira'); await _foto('aviso')
	# troca de idioma no menu: refaz as telas nos dois sentidos, com um só conjunto delas, e volta ao mesmo texto
	Ui.toast_t = 0.0; Ui.goMenu(); var b0: String = Ui.W.menuBtns[0].text; var l0 := Tx.lang()
	for q in 2:
		Ui._toggle_lang(); await tree.process_frame; await tree.process_frame
		if (Tx.lang() == l0) != (q == 1) or Ui.cur != 'menu' or not Ui.W.langBtn.is_visible_in_tree() or (Ui.W.menuBtns[0].text == b0) != (q == 1): ruins['TROCA DE IDIOMA falhou (%d)' % q] = 1
	if G.main.get_children().filter(func(n): return n is CanvasLayer and n.layer == 10).size() != 1: ruins['TROCA DE IDIOMA deixou telas repetidas'] = 1
	if saida != '':
		var fl := FileAccess.open(saida, FileAccess.WRITE); fl.store_string('\n'.join(lista.keys()))
	if Tx.en():      # números, tempos e textos já traduzidos passam por t() à toa: só interessa o que tem palavra em português
		for s in Tx.faltam: for p in _palavras(s): if pt.has(p): ruins['SEM TRADUÇÃO: ' + s] = 1
	for x in ruins: print(x)
	print('IDIOMA %s: %d textos, TOTAL de problemas: %d' % [Tx.lang(), lista.size(), ruins.size()]); tree.quit()
