class_name Tests
## Cenas de teste para capturas: main.gd -- --test=CENA --shot=arquivo.png --frames=N
## São as mesmas cenas de tools/web_shots.py (o jogo web), para comparar lado a lado.
## Quadros com dt fixo de 1/60 s; o número de quadros (--frames) deve ser o da cena + 2.

static var name := ""
static var f := 0
const SC := {
	'modo_race': [0, 0], 'modo_elim': [1, 0], 'modo_tt': [3, 0], 'modo_battle': [2, 0], 'modo_champ': [0, 0], 'modo_2j': [4, 0],
	'pause': [0, 200], 'results': [2, 10],
	'fx': [2, 0], 'giro90': [0, 90], 'asa': [0, 3], 'portoes': [0, 60], 'fendas': [4, 60], 'pendulos': [1, 60], 'pista0': [0, 0], 'pista1': [1, 0], 'pista2': [2, 0], 'pista3': [3, 0], 'pista4': [4, 0],
	'largada': [0, 140], 'reta': [0, 600], 'loop': [1, 150], 'tubo': [2, 90], 'cockpit': [0, 400], 'espiral': [3, 120],
}

## ia0..ia19: 2 voltas só com a IA; no fim, por nave: melhor volta, quedas, explosões, batidas, tempo quase parada e onde caiu
static var _slow := {}
static func _ia() -> void:
	var R: Dictionary = G.race
	for r in R.racers:
		if R.time > 6 and r.fall <= 0 and r.v < 25 and not r.fin: _slow[r.id] = _slow.get(r.id, 0) + 1
	if R.end: R.end = 1e9             # espera todo mundo chegar
	var done: bool = R.racers.all(func(r): return r.fin)
	if not done and R.time < 420: return
	var ids: Array = R.def.pieces
	print("IA %s (%.0f m)" % [R.def.name, R.T.L])
	for r in R.racers:
		print("  %-14s fim=%s melhor=%.1f quedas=%d paredes=%d parada=%.1fs %s" % [r.name, "%.1f" % r.ft if r.fin else "NAO (volta %d, s=%.0f)" % [r.lap, r.s], r.best, r.falls, r.wh, _slow.get(r.id, 0) / 60.0,
			r.fl.map(func(x: String): var k := int(x.rstrip('0123456789').split('a')[0].split('s')[0].split('X')[0].split('h')[0]); return (ids[k] if k >= 0 else "conexao") + x)])
	G.main.get_tree().quit()

## verN --s=METROS: a nave (com o piloto automático e rivais em volta) num ponto qualquer da pista N.  aereaN: a pista N vista do alto
static func _arg(k: String, d: float) -> float:
	for a in OS.get_cmdline_user_args(): if a.begins_with("--" + k + "="): return float(a.substr(k.length() + 3))
	return d
static func _aerea() -> void:
	var T: Trk.TrackT = G.race.T; var c := Vector3((T.box[0] + T.box[1]) / 2, (T.minY + T.maxY) / 2, (T.box[2] + T.box[3]) / 2)
	var d := maxf(T.box[1] - T.box[0], (T.box[3] - T.box[2]) * .9) * _arg("d", .8); var a := _arg("yaw", 3.6)
	var cam := Rd.mkCam(c + Vector3(cos(a) * d, d * .7, sin(a) * d), c, Vector3.UP, 0, 0, G.W, G.H, .9); cam.far = d * 3
	Scene.views[0].set_cam(cam); Scene.frame([cam], cam.far)

## consN --k=I [--alt=.5 --dd=2.2 --yaw=.7]: a I-ésima construção (ou --planta=nome) da pista N, vista de perto
static func _cons() -> void:
	var L := []; var want := ""
	for a in OS.get_cmdline_user_args(): if a.begins_with("--planta="): want = a.substr(9)
	for mi in Scene.world.find_children("*", "MultiMeshInstance3D", true, false):
		if mi.material_override != Scene.mats.tower: continue
		for q in Cons._c: if Cons._c[q].m == mi.multimesh.mesh and (want == "" or want == q): for i in mi.multimesh.instance_count: L.append(mi.multimesh.get_instance_transform(i))
	if L.is_empty(): return
	var X: Transform3D = L[int(_arg("k", 0)) % L.size()]; var s := X.basis.get_scale(); var c := X.origin + Vector3(0, s.y * (.5 if not Tema.t.has('vazio') else 0.0), 0); var d := maxf(s.x * 1.4, s.y * .75) * _arg("dd", 2.2); var a := _arg("yaw", .7)
	var cam := Rd.mkCam(c + Vector3(cos(a) * d, s.y * _arg("alt", .15), sin(a) * d), c, Vector3.UP, 0, 0, G.W, G.H, .9); cam.far = 1100; Scene.hud_layer.visible = false
	Scene.views[0].set_cam(cam); Scene.frame([cam], cam.far)

static func start(n: String) -> void:
	name = n; seed(12345); Save.no_disk = true
	if n == 'menu': return
	if n == 'atraves': var o = load('res://tools/atraves.gd').new(); G.set_meta('nv', o); o.go(); return
	if n == 'invade': var o = load('res://tools/invade.gd').new(); G.set_meta('nv', o); o.go(); return
	if n == 'idioma': var o = load('res://tools/idioma.gd').new(); G.set_meta('nv', o); o.go(); return
	if n == 'metas': load('res://tools/metas.gd').new().go(''); OS.kill(OS.get_process_id()); return
	if n.begins_with('fis_'): load('res://tools/piloto.gd').new().go(n.substr(4)); OS.kill(OS.get_process_id()); return   # medições de voo (sai na hora)
	match n:
		'select', 'select2':
			if n == 'select2': G.cfg.players = 2; G.cfg.ship1 = 1; G.cfg.ship2 = 4
			G.mode = 'select'; G.selIdx = int(_arg('sel', 0)); Ui.renderSelect(); Ui.showScreen('select'); return
		'telachamp': Ui.showScreen('champ'); return
		'ctl': Ui.openCtl('menu'); return
	var sc: Array = SC.get(n, [0, 100]); var tr: int = sc[0]
	G.cfg.players = 1; G.cfg.gm = 'race'; G.cfg.ai = 5; G.cfg.cock = [int(_arg('cock', 0)), int(_arg('cock', 0))]; G.cfg.auto = 0      # --cock=1 [--nave=N --cor=N --j2=1 --est=1..3]: vista de dentro
	if _arg('j2', 0) > 0: G.cfg.players = 2
	if _arg('tt', 0) > 0: G.cfg.gm = 'tt'
	if _arg('nave', -1) >= 0: G.cfg.ship1 = int(_arg('nave', 0)); G.cfg.col1 = int(_arg('cor', _arg('nave', 0)))
	if n.begins_with('ia'): tr = int(n.substr(2)); G.cfg.laps = 2; G.cfg.ai = 6
	if n.begins_with('ver'): tr = int(n.substr(3))
	if n.begins_with('cons'): tr = int(n.substr(4))
	if n.begins_with('aerea'): tr = int(n.substr(5))
	if n.begins_with('pista'): tr = int(n.substr(5))        # pista0..pista19
	if n.begins_with('ver') or n.begins_with('pista') or n.begins_with('ia') or n == 'fx': Inp.autopilot = true        # lugar de cada pista, com o piloto automático
	if n.begins_with('modo_'):
		Inp.autopilot = true; G.cfg.laps = 1
		var gm := n.substr(5)
		if gm == '2j': G.cfg.players = 2
		elif gm == 'des':      # Desafio da semana de uma semana qualquer: --sem=N
			var d := Desafio.dados(int(_arg('sem', Desafio.semana()))); var p: Dictionary = Trk.PRESETS[d.pista]; print('desafio ', d, ' ', p.name)
			G.raceDef = {name=p.name, pieces=p.pieces, des=d}; Race.startRace(G.raceDef, {from='des'}); return
		elif gm == 'champ':
			Race.startChamp(); return
		else: G.cfg.gm = gm
	Race.startRace({name=Trk.PRESETS[tr].name, pieces=Trk.PRESETS[tr].pieces}, {from='select'})
	var R: Dictionary = G.race
	var h: Dictionary = {}
	for r in R.racers:
		if r.human: h = r
	if n.begins_with('clip'):          # clipes para vídeo (--write-movie): todas as naves já em velocidade num trecho bonito
		Inp.autopilot = true; tr = int(n.substr(4)); var T2: Dictionary = Trk.PRESETS[tr]
		Race.startRace({name=T2.name, pieces=T2.pieces}, {from='select'}); R = G.race; R.time = 1.0
		var s0: float = R.T.pieceS[T2.pieces.find(['serpentina', 'loopG', 'chicane', 'curvaLD', 'mergulho'][tr])] + [-120.0, -230.0, -120.0, -40.0, -60.0][tr]
		for r in R.racers:
			r.lap = 0; r.v = 88.0; r.s = s0 + (-16.0 if r.human else r.id * 9.0 - 8.0); r.d = 0.0 if r.human else [-19.0, 14.0, -10.0, 20.0, -4.0, 9.0][r.id % 6]
		return
	if n.begins_with('ver'):
		R.time = 1.0
		for r in R.racers:
			r.lap = 0; r.v = 85.0; r.s = fposmod(_arg("s", 0) + (0.0 if r.human else r.id * 16.0 + 14.0), R.T.L); r.d = 0.0 if r.human else [-14.0, 12.0, -6.0, 16.0, 4.0][r.id % 5]
	match n:
		'reta', 'giro90': Inp.KEYS['KeyW'] = 1
		'cockpit':
			Inp.KEYS['KeyW'] = 1; G.cfg.cock = [1, 1]
		'loop', 'tubo', 'espiral', 'portoes', 'fendas', 'pendulos':
			Inp.KEYS['KeyW'] = 1
			var piece := {loop='loopG', tubo='tubo', espiral='espiralS', portoes='portoes', fendas='fendas', pendulos='pendulos'}[n] as String
			var off := {loop=-60.0, tubo=-30.0, espiral=60.0, portoes=-30.0, fendas=-60.0, pendulos=-30.0}[n] as float
			h.s = R.T.pieceS[Trk.PRESETS[tr].pieces.find(piece)] + off; h.lap = 0; h.v = {loop=90.0, tubo=80.0, espiral=80.0, portoes=60.0, fendas=60.0, pendulos=60.0}[n]; R.time = 0.5

## nenhuma nave pode furar o piso, em nenhuma inclinação (--test=asa imprime a menor folga de cada uma)
static func _asa() -> void:
	var r: Dictionary = G.race.racers[0].duplicate(); r.sc = 1.35; r.drift = 0; r.spin = 0.0
	for m in Ships.N:
		r.model = m; var lo := 1e9
		for q in range(-24, 25):
			r.knA = 0.0; r.bankA = q * PI / 48; var B := Rd.shipBasis(r, G.race.T); var X := Transform3D(Basis(B.F, B.U, B.R) * 1.45 * r.sc, B.pos)
			var V: PackedVector3Array = X * (Ships.models()[m].mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX] as PackedVector3Array)
			for v in V: lo = minf(lo, (v - B.fm.p).dot(B.fm.U))
		print("%s: folga minima %.2f m" % [Rd.MNAMES[m], lo])

static func tick() -> void:
	f += 1
	var es := int(_arg('est', 0))      # 1 = inclinada com turbo e fase, 2 = míssil chegando e pouca energia, 3 = escudo, turbo da volta e item
	if es > 0 and G.race != null:
		for r in G.race.racers:
			if not r.human: continue
			if es == 1: r.bankA = .7; r.boost = .5; r.fase = 3.0; r.item = 'missil'; r.drift = 1; r.dc = 2.5
			elif es == 2: r.lock = .6; r.en = 30.0; r.item = null; r.bankA = -.5
			else: r.shield = 4.0; r.lt = 1; r.item = 'mina'; r.en = 80.0
	if OS.get_cmdline_user_args().has("--custo") and f % 100 == 0:      # chamadas de desenho e triângulos do quadro inteiro
		print("custo res://: ", " chamadas=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " primitivas=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	if name == 'giro90' and f > 20: Inp.KEYS['KeyC'] = 1
	if name == 'asa' and f == 2: _asa()
	if name.begins_with('aerea'): _aerea()
	if name.begins_with('cons'): _cons()
	if name.begins_with('ia') and G.race != null: _ia()
	if name == 'fx' and f in [230, 234, 238]:       # explosão, pulso e pouso, todos à vista
		var R: Dictionary = G.race; var h: Dictionary
		for r in R.racers: if r.human: h = r
		if f == 230:
			var o: Dictionary = R.racers[0]; o.s = fmod(h.s + 55, R.T.L); o.d = -8.0; Race.explode(o); h.shield = 5.0; h.boost = 1.0
		elif f == 234: h.item = 'laser'; h.roll = 0.0; Race.useItem(h)
		else:
			var o: Dictionary = R.racers[1]; o.s = fmod(h.s + 40, R.T.L); o.d = 9.0; h.item = 'laser'; Race.useItem(h)
	if name.begins_with('modo_') and f % 600 == 0:
		var R = G.race
		var hs := []
		for r in R.racers:
			if r.human: hs.append("%s lap=%d s=%.0f fin=%d out=%d en=%.0f falls=%d %s" % [r.name, r.lap, r.s, r.fin, r.out, r.en, r.falls, r.fl])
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
