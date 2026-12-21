class_name Tests
## Cenas de teste para capturas: main.gd -- --test=CENA --shot=arquivo.png --frames=N
## São as mesmas cenas de tools/web_shots.py (o jogo web), para comparar lado a lado.
## Quadros com dt fixo de 1/60 s; o número de quadros (--frames) deve ser o da cena + 2.

static var name := ""
static var f := 0
const SC := {
	'modo_race': [0, 0], 'modo_elim': [1, 0], 'modo_tt': [3, 0], 'modo_battle': [2, 0], 'modo_champ': [0, 0], 'modo_2j': [4, 0],
	'pause': [0, 200], 'results': [2, 10],
	'largada': [0, 140], 'reta': [0, 600], 'loop': [1, 150], 'tubo': [2, 90], 'cockpit': [0, 400], 'espiral': [3, 120],
}

static func start(n: String) -> void:
	name = n; seed(12345); Save.no_disk = true
	if n == 'menu': return
	match n:
		'select': G.mode = 'select'; Ui.renderSelect(); Ui.showScreen('select'); return
		'help': Ui.showScreen('help'); return
		'ctl': Ui.openCtl('menu'); return
		'builder': Bld.openBuilder({name='Cópia de Vale dos Loopings', pieces=Trk.PRESETS[1].pieces}); return
		'builder0': Bld.openBuilder(); return
	var sc: Array = SC.get(n, [0, 100]); var tr: int = sc[0]
	G.cfg.players = 1; G.cfg.gm = 'race'; G.cfg.ai = 5; G.cfg.cock = [0, 0]; G.cfg.auto = 0
	if n.begins_with('modo_'):
		Inp.autopilot = true; G.cfg.laps = 1
		var gm := n.substr(5)
		if gm == '2j': G.cfg.players = 2
		elif gm == 'champ':
			Race.startChamp(); return
		else: G.cfg.gm = gm
	Race.startRace({name=Trk.PRESETS[tr].name, pieces=Trk.PRESETS[tr].pieces}, {from='select'})
	var R: Dictionary = G.race
	var h: Dictionary = {}
	for r in R.racers:
		if r.human: h = r
	match n:
		'reta': Inp.KEYS['KeyW'] = 1
		'cockpit':
			Inp.KEYS['KeyW'] = 1; G.cfg.cock = [1, 0]
		'loop', 'tubo', 'espiral':
			Inp.KEYS['KeyW'] = 1
			var piece := {loop='loopG', tubo='tubo', espiral='espiralS'}[n] as String
			var off := {loop=-60.0, tubo=-30.0, espiral=60.0}[n] as float
			h.s = R.T.pieceS[Trk.PRESETS[tr].pieces.find(piece)] + off; h.lap = 0; h.v = {loop=90.0, tubo=80.0, espiral=80.0}[n]; R.time = 0.5

static func tick() -> void:
	f += 1
	if name.begins_with('modo_') and f % 600 == 0:
		var R = G.race
		var hs := []
		for r in R.racers:
			if r.human: hs.append("%s lap=%d s=%.0f fin=%d out=%d en=%.0f falls=%d" % [r.name, r.lap, r.s, r.fin, r.out, r.en, r.falls])
		print("t=%.1f modo=%s tela=%s %s" % [R.time, R.gm, Ui.cur, hs])
		if Ui.cur == 'results':
			print("RESULTADO: ", Ui.W.resT.text, " | ", Ui.W.resRec.text)
			if name == 'modo_champ' and G.champ != null and not G.champ.done: Ui.W.rAgain.pressed.emit()
			elif name != 'modo_champ' or G.champ.done: G.main.get_tree().quit()
	if f == 200 and name == 'pause': Ui.pause(true)
	if f == 30 and name == 'results':
		for r in G.race.racers:
			r.fin = 1; r.ft = 100.0 + r.id; G.race.order.append(r)
		Ui.showResults()
	if OS.get_cmdline_user_args().has("--log") and f % 30 == 0 and G.race != null:
		for h in G.race.racers:
			if h.human: print("%.2f %.1f %.2f %.2f %.2f %d %d %.2f" % [G.race.time, h.s, h.d, h.v, h.boost, h.lap, h.air, h.h])
