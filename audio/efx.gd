class_name Efx
## Efeitos: vozes com prioridade, equilíbrio (MIX), espacialização, motores em camadas, rivais, mísseis, túnel e ambiência.
## A porta de entrada continua sendo o autoload Snd (sfx/boom/engineOn/engineOff/engineUpd). Os arquivos nascem em tools/audio/sfx.py:
## one-shots a -16 LUFS e laços a -20 LUFS; quem manda no equilíbrio é este arquivo.
## Barramentos: Eng0/Eng1 (motor de cada jogador), World (rivais, mísseis, ambiência), Shots (one-shots; Far = os de longe, sem agudos) → Fx → Master.
## No navegador (amostras do Web Audio) os efeitos de barramento não rodam: tudo que importa (volume, pan dos rivais, altura) é feito
## no próprio player, e limitador/reverberação/filtro são só acabamento.

# ganho em dB de cada one-shot, com v = 1
const MIX := {thr=-8.0, lift=-12.0, brk=-7.0, laser=-5.0, missile=-5.0, mine=-8.0, emp=-3.0, shield=-7.0, shieldHit=-4.0, turbo=-5.0, boostPad=-7.0, knife=-10.0, passa=-12.0, tun=-10.0,
	scrape=-10.0, field=-8.0, fall=-5.0, pickup=-9.0, itemReady=-8.0, alert=-7.0, warn=-6.0, charge=-13.0, count=-6.0, go=-4.0, lap=-7.0, finish=-4.0, boom=-4.0, boom_big=-1.0,
	uiMove=-3.0, uiOk=-3.0, uiBack=-3.0, thunder=-17.0, fase=-5.0, zap=-4.0, lock=-9.0, lock2=-6.0, evade=-4.0}
const VAR := {thr=3, lift=2, brk=2, laser=3, missile=2, shieldHit=2, turbo=2, knife=3, scrape=3, field=2, charge=3, boom=3, boom_big=3, uiMove=2, thunder=3}      # quantas gravações existem (pass_ = 3 e tun_ = 2 são escolhidos em _world)
const PRIO := {lock=3, lock2=3, evade=3, thr=1, lift=0, brk=1, fall=3, finish=3, go=3, count=3, warn=3, alert=3, uiMove=3, uiOk=3, uiBack=3, lap=3, thunder=0, scrape=1, charge=1, tun=1}
const TUNED := ['count', 'go', 'lap', 'finish', 'itemReady', 'warn', 'alert', 'uiOk', 'uiBack', 'pickup', 'lock', 'lock2']      # sem variação de altura
const GAP := {lock=.07, lock2=.07, thr=.45, lift=.5, brk=.45, scrape=.22, charge=.16, boom=.05, boom_big=.08}      # intervalo mínimo entre repetições (s)
const NV := 14            # vozes centrais
const NP := 8             # vozes com pan (rivais)
const NR := 3             # laços de nave rival
const NM := 2             # laços de míssil
const AMB := [.09, .10, .10, .10, .12, .10, .10]      # ganho da ambiência de cada lugar (Tema.cur)

static var V: Array = []            # vozes: {p, pr, db, n, t, pan}
static var now := 0.0
static var last := {}               # nome → último instante
static var lastv := {}              # nome → última variação
static var L := {}                  # laços do mundo: {p, g, tg}
static var riv := {}                # id da nave → {ds, t}
static var prev := {}               # pi → {slot, kn, tun}
static var duck := 0.0; static var duckT := 0.0; static var cede := 0.0
static var _rev: AudioEffectReverb; static var _wet := 0.0; static var _tunT := 0.0
## de dentro da cabine (23/12/2026): 0 fora, 1 dentro. Motor mais grave e perto, casco vibrando (eng_cab), vento no vidro, rivais e lugar abafados.
## Os alarmes (lock, warn) não mudam. Os filtros são só acabamento: no navegador o efeito vem do volume, da altura e da camada nova.
static var cab := 0.0
static var _ix := {}; static var _fe: Array = []; static var _fw: AudioEffectLowPassFilter
static func _filtro(bus: String) -> AudioEffectLowPassFilter:
	var f := AudioEffectLowPassFilter.new(); f.cutoff_hz = 18000; f.resonance = .4; f.db = AudioEffectFilter.FILTER_6DB
	var i := AudioServer.get_bus_index(bus); AudioServer.add_bus_effect(i, f); _ix[bus] = AudioServer.get_bus_effect_count(i) - 1; AudioServer.set_bus_effect_enabled(i, _ix[bus], false); return f
static func _abafa(f: AudioEffectLowPassFilter, bus: String, hz: float, k: float) -> void:
	f.cutoff_hz = 18000.0 * pow(hz / 18000.0, k); var i := AudioServer.get_bus_index(bus); var n: int = _ix[bus]; var en := k > .02
	if AudioServer.is_bus_effect_enabled(i, n) != en: AudioServer.set_bus_effect_enabled(i, n, en)
static func dentro(r: Dictionary) -> bool: return Race.cockOf(r.pi) and r.fall <= 0 and not r.out
static var scrT := 0.0; static var chgT := 0.0; static var thT := 6.0; static var ambK := -1

static func setup(host: Node) -> void:
	var fx := Snd._bus("Fx", "Master"); Snd._bus("World", "Fx"); Snd._bus("Shots", "Fx"); var far := Snd._bus("Far", "Shots")
	var lp := AudioEffectLowPassFilter.new(); lp.cutoff_hz = 1700; lp.resonance = .5; AudioServer.add_bus_effect(far, lp)
	_rev = AudioEffectReverb.new(); _rev.room_size = .62; _rev.damping = .55; _rev.spread = .8; _rev.hipass = .12; _rev.predelay_msec = 24; _rev.predelay_feedback = .25; _rev.dry = 1.0; _rev.wet = 0.0
	AudioServer.add_bus_effect(fx, _rev); AudioServer.set_bus_effect_enabled(fx, 0, false)
	var comp := AudioEffectCompressor.new(); comp.threshold = -12; comp.ratio = 2.5; comp.attack_us = 4000; comp.release_ms = 180; AudioServer.add_bus_effect(fx, comp)      # cola dos efeitos
	var lim := AudioEffectHardLimiter.new(); lim.ceiling_db = -1.5; lim.release = .12; AudioServer.add_bus_effect(0, lim)
	_fw = _filtro('World'); _fe = [_filtro('Eng0'), _filtro('Eng1')]
	for i in NV + NP:
		var pan := i >= NV; var p: Node = AudioStreamPlayer2D.new() if pan else AudioStreamPlayer.new()
		if pan: _flat(p)
		p.bus = "Shots"; host.add_child(p); V.append({p=p, pr=0, db=-80.0, n='', t=0.0, pan=pan})
	for i in NR + NM:
		var p := AudioStreamPlayer2D.new(); _flat(p); p.bus = "World"; host.add_child(p); p.stream = Snd._st('riv' if i < NR else 'msl')
		L[('riv' if i < NR else 'msl') + str(i if i < NR else i - NR)] = {p=p, g=0.0, tg=0.0, pan=0.0, ps=1.0, id=-1}
	for k in ['amb', 'scr', 'chg']:
		var p := AudioStreamPlayer.new(); p.bus = "World"; host.add_child(p); L[k] = {p=p, g=0.0, tg=0.0, pan=null, ps=1.0, id=-1}
		if k != 'amb': p.stream = Snd._st(k)

static func _flat(p: AudioStreamPlayer2D) -> void:      # usado só como pan: sem queda por distância na tela
	p.max_distance = 1e6; p.attenuation = 0.0001; p.panning_strength = 2.0; p.area_mask = 0

## põe o player 2D na posição que dá o pan pedido (-1..1) e devolve a compensação de ganho (a lei de pan da Godot é linear)
static func _pan(p: AudioStreamPlayer2D, x: float) -> float:
	x = clampf(x, -.75, .75); var s := p.get_viewport().get_visible_rect().size
	p.global_position = p.get_viewport().canvas_transform.affine_inverse() * Vector2(s.x * (.5 + x), s.y * .5)
	var r := .5 + x * .5; return sqrt(2.0 / (r * r + (1 - r) * (1 - r)))

# ---------- vozes ----------
## prioridade: evento do jogador (2) > rival (1) > cenário (0); avisos e placar (3) nunca são roubados por tiro. Sem voz livre, sai a menos importante.
static func _voice(pan: bool, pr: int, db: float):
	var best = null; var bs := 1e9
	for v in V:
		if v.pan != pan: continue
		if not v.p.playing: return v
		var sc: float = v.pr * 40.0 + v.db - (now - v.t) * 14.0
		if sc < bs: bs = sc; best = v
	return best if bs <= pr * 40.0 + db else null

static func shot(n: String, v := 1.0, pan = null, pr := -1, pitch := 1.0, k := '') -> void:
	if not Snd.ok() or v <= .003: return
	if now - last.get(n, -9.0) < GAP.get(n, .03): return
	var ui := n.begins_with('ui')
	if ui:
		if now - last.get('ui', -9.0) < .07: return
		last.ui = now
	if k == '':
		k = n
		if VAR.has(n):      # nunca a mesma gravação duas vezes seguidas
			var i: int = (int(lastv.get(n, 0)) + 1 + randi() % maxi(1, VAR[n] - 1)) % int(VAR[n]); lastv[n] = i; k = n + '_' + str(i)
	var s: AudioStream = Snd._st(k)
	if s == null: return
	if pr < 0: pr = PRIO.get(n, 2 if pan == null else 1)
	var same := 0
	for x in V: if x.n == n and x.p.playing: same += 1
	if same >= 4: return
	var db: float = MIX.get(n, -8.0) + linear_to_db(v)
	if not n in TUNED:
		pitch *= 1 + (randf() - .5) * .07
		if not ui: db += (randf() - .5) * 2.0
	var o = _voice(pan != null, pr, db)
	if o == null: return
	last[n] = now; o.pr = pr; o.db = db; o.n = n; o.t = now
	var p: Node = o.p; p.stream = s; p.pitch_scale = pitch
	if pan != null: db += linear_to_db(_pan(p, pan)) - 5.0 * cab; p.bus = "Far" if v < .3 or cab > .5 else "Shots"
	p.volume_db = db; p.play()

static func duck_music(db: float, hold: float) -> void: duck = maxf(duck, db); duckT = maxf(duckT, hold)

## quem fez o barulho? Race manda só o volume (1 = jogador; senão 1 - distância/240): acha a nave por ele e devolve o pan
static func _from(v: float, s = null):
	var R = G.race
	if R == null or R.demo: return null
	if s != null: return _side(s[0], s[1])
	if v >= .9999: return null
	for r in R.racers:
		if not r.human and absf(Race.nearS(r.s) - v) < 1e-5: return _side(r.s, r.d)
	return 0.0

## pan pela posição lateral relativa ao jogador mais próximo
static func _side(s: float, d: float) -> float:
	var R: Dictionary = G.race; var best = null; var bd := 1e9; var bs := 0.0
	for h in R.racers:
		if not h.human: continue
		var x := _ds(s - h.s, R.T.L)
		if absf(x) < bd: bd = absf(x); best = h; bs = x
	if best == null: return 0.0
	var lat: float = d - best.d; var px := lat / (absf(lat) + absf(bs) * .45 + 7)
	return px * .55 + (.35 if best.pi else -.35) if R.humans > 1 else px

static func _ds(x: float, tl: float) -> float:
	if x > tl / 2: x -= tl
	elif x < -tl / 2: x += tl
	return x

## Snd.sfx(nome, volume por proximidade)
static func event(n: String, a) -> void:
	var v: float = 1.0 if a == null else float(a)
	if G.race != null and G.race.demo and n in ['go', 'count']: return      # corrida de fundo do menu
	match n:
		'click': shot('uiOk')
		'land': shot('field', v)
		'scrape': scrT = .16; shot('scrape')
		'charge': chgT = .22; shot('charge')
		'knife': _knife()
		'field':
			var hum := false; var src = null
			for r in G.race.racers:
				if r.field >= .6:
					if r.human: hum = true
					else: src = [r.s, r.d]
			shot('field', v if hum or src == null else pow(v, 1.4), null if hum or src == null else _from(0, src))
		'laser', 'missile', 'fase', 'zap', 'emp', 'mine', 'turbo':
			var p = _from(v) if not (n == 'turbo' and v in [.6, .75, .9]) else null      # .6/.75/.9 = mini-turbos do jogador
			shot(n, v if p == null else pow(v, 1.5), p)
			if n == 'emp' and v > .7: duck_music(2.0, .2)
		_: shot(n, v)

## o mesmo pedido de som serve para o giro de 90° e para a fenda; o estado da nave diz qual foi
static func _knife() -> void:
	for r in G.race.racers:
		if not r.human: continue
		var q: Dictionary = prev.get(r.pi, {})
		if r.slotOk and not q.get("slot", 0): q.slot = 1; prev[r.pi] = q; shot('knife', .8, null, 2, .82); return
	shot('knife')

static func boom(v: float, big) -> void:
	var pan = null; var R = G.race
	if v < .9999 and not is_equal_approx(v, .22) and not is_equal_approx(v, .5) and not is_equal_approx(v, .8):
		pan = _from(v)
		if pan == 0.0: pan = _from(v / .8)
	if is_equal_approx(v, .22): shot('boom', .3, null, 2, 1.25); return      # batida na mureta
	var w := v if pan == null else pow(v, 1.4)
	shot('boom_big' if big else 'boom', w, pan, 2 if v > .6 else 1)
	if R != null and w > .35: duck_music((3.0 if big else 1.6) * minf(1, w * 1.1), .35 if big else .12)

# ---------- quadro a quadro ----------
static func process(dt: float) -> void:
	now += dt
	# nas explosões a música cede só no grave, e não no volume todo (Musica lê Efx.cede)
	if duckT > 0: duckT -= dt
	var td := duck if duckT > 0 else 0.0; cede += (td - cede) * minf(1, dt / (.03 if td > cede else .45))
	if duckT <= 0: duck = 0.0
	var R = G.race; var on: bool = Snd.ok() and G.mode == 'race' and R != null and not R.demo
	if on and Snd.engines.is_empty() and not G.paused and R.humans > 0: Snd.engineOn(R.humans)      # som religado no meio da corrida
	var kc := 0.0
	if on:
		var hs: Array = R.racers.filter(func(r): return r.human)
		for r in hs: kc += (1.0 if dentro(r) else 0.0) / hs.size()
	cab += (kc - cab) * (1 - exp(-dt / .12)); _abafa(_fw, 'World', 1100.0, cab)
	for k in L: L[k].tg = 0.0
	if on: _world(R, dt)
	else: _tunT = 0.0; riv.clear(); prev.clear(); ambK = -1
	for k in L:
		var o: Dictionary = L[k]; _loop(o, o.tg if Snd.ok() else 0.0, o.ps, dt, .5 if k == 'amb' else .07)
	# túnel: reverberação curta em tudo que é efeito
	_wet += ((.2 if _tunT > 0 else 0.0) - _wet) * minf(1, dt / .18); var fx := AudioServer.get_bus_index("Fx"); var en := _wet > .002
	_rev.wet = _wet
	if AudioServer.is_bus_effect_enabled(fx, 0) != en: AudioServer.set_bus_effect_enabled(fx, 0, en)

## laço com ganho suavizado; parado quando inaudível (não gasta decodificação)
static func _loop(o: Dictionary, g: float, pitch: float, dt: float, tc: float) -> void:
	o.g += (g - o.g) * minf(1, dt / tc); var p: Node = o.p
	if o.g < .0012 and g <= .0012:
		if p.playing: p.stop()
		o.g = 0.0; return
	pitch = clampf(pitch, .25, 3.0); var c := 1.0
	if o.get("pan") != null: c = _pan(p, o.pan)
	p.volume_db = linear_to_db(maxf(.00001, o.g * c))
	if not p.playing:
		p.pitch_scale = pitch
		if p.stream != null: p.play(randf() * maxf(0, p.stream.get_length() - .1))
	else: p.pitch_scale = p.pitch_scale + (pitch - p.pitch_scale) * minf(1, dt / .05)

static func _world(R: Dictionary, dt: float) -> void:
	var T: Trk.TrackT = R.T; var hs: Array = R.racers.filter(func(r): return r.human)
	if hs.is_empty(): return
	var go: bool = R.time > -.5
	# ---- túnel, giro e memória dos eventos de cada jogador
	_tunT -= dt; var inT := 0.0
	for r in hs:
		var q: Dictionary = prev.get(r.pi, {}); var tu: int = T.tunnel[int(r.s / T.ds) % T.tunnel.size()] if (r.fall <= 0 and not r.out) else 0
		if tu: inT = 1.0; _tunT = .1
		if q.has("tun") and tu != q.tun and r.v > 25 and now - last.get('tun', -9.0) > .5: shot('tun', clampf(r.v / 90, .3, 1), null, 1, 1.0, 'tun_0' if tu else 'tun_1')
		if q.get("kn", 0) and not r.knW and r.v > 15: shot('knife', .45, null, 1, .88)      # volta do giro
		q.tun = tu; q.kn = r.knW; q.slot = r.slotOk; prev[r.pi] = q
	# ---- contagem: a corrida ainda não chama engineUpd; motor em marcha lenta, e acelerar faz roncar
	if R.time < 0:
		for r in hs:
			if r.pi < Snd.engines.size(): engine_upd(Snd.engines[r.pi], r, R, .85 if Inp.inputFor(r.pi).ac else 0.0)
	# ---- rivais: os NR mais próximos ganham voz própria, com pan, distância e Doppler
	var near := []
	for o in R.racers:
		if o.human or o.out or o.fall > 0 or not go: continue
		var h: Dictionary = hs[0]; var ds := _ds(o.s - h.s, T.L)
		if hs.size() > 1:
			var d2 := _ds(o.s - hs[1].s, T.L)
			if absf(d2) < absf(ds): h = hs[1]; ds = d2
		var m: Dictionary = riv.get(o.id, {ds=ds, t=-9.0})
		m.ds = ds; riv[o.id] = m
		if absf(ds) < 70: near.append({o=o, h=h, ds=ds, a=absf(ds)})
	near.sort_custom(func(a, b): return a.a < b.a); near = near.slice(0, NR)
	var used := []
	for i in NR:      # mantém a mesma voz na mesma nave
		var o: Dictionary = L['riv' + str(i)]
		for n in near: if n.o.id == o.id: used.append(o.id); _rival(o, n)
	for n in near:
		if used.has(n.o.id): continue
		for i in NR:
			var o: Dictionary = L['riv' + str(i)]
			if o.tg == 0.0 and o.g < .02: o.id = n.o.id; o.g = 0.0; _rival(o, n); break
	# ---- mísseis no ar
	var j := 0
	for m in R.missiles:
		if j >= NM: break
		var v: float = Race.nearS(m.s)
		if v < .4: continue
		var o: Dictionary = L['msl' + str(j)]; j += 1; var h: Dictionary = hs[0]; var ds := _ds(m.s - h.s, T.L); var app: float = (h.v - m.v) if ds > 0 else (m.v - h.v)
		o.tg = pow(v, 3) * .3; o.pan = _side(m.s, m.d); o.ps = clampf(340 / (340 - clampf(app, -150, 150) * 1.2), .6, 1.7)
	# ---- contato contínuo
	scrT -= dt; chgT -= dt; var h0: Dictionary = hs[0]
	if scrT > 0: L.scr.tg = .34 * clampf(h0.v / 60, .3, 1); L.scr.ps = .75 + h0.v / 260
	if chgT > 0: L.chg.tg = .2; L.chg.ps = .8 + .6 * clampf(h0.en / Race.EMAX, 0, 1)
	# ---- lugar
	var c := clampi(int(Tema.t.get('amb', Tema.cur)), 0, AMB.size() - 1)
	if ambK != c and L.amb.g < .01: ambK = c; L.amb.p.stop(); L.amb.p.stream = Snd._st('amb_' + str(c))
	L.amb.tg = (AMB[c] * (1 - .75 * inT) * (1 - .65 * cab)) if ambK == c else 0.0
	if Tema.t.has('bolt'):
		thT -= dt
		if thT <= 0: thT = 9 + randf() * 14; shot('thunder', .5 + randf() * .5, null, 0, .85 + randf() * .25)

static func _rival(o: Dictionary, n: Dictionary) -> void:
	var r: Dictionary = n.o; var app: float = (n.h.v - r.v) if n.ds > 0 else (r.v - n.h.v); var k: float = maxf(0, 1 - n.a / 70)
	o.tg = k * k * .12 * clampf(.25 + r.v / 95, 0, 1.1) * (1.35 if r.boost > 0 else 1.0) * (1 - .5 * cab); o.pan = _side(r.s, r.d)
	o.ps = Snd.TONE[r.model % Snd.TONE.size()].b * (.55 + r.v / 170) * clampf(340 / (340 - app * 1.8), .65, 1.5)

# ---------- motor do jogador ----------
const LAY := ['brk', 'lo', 'hi', 'wh', 'jet', 'off', 'ab', 'drift', 'wind', 'tun', 'cab']
static func engine_new(i: int, base: float) -> Dictionary:
	var e := {base=base, rpm=.12, cab=0.0, i=i, load=0.0, sur=0.0, pt=0, pb=0, j=0.0, P={}, model=-1}
	for k in LAY:
		var p := AudioStreamPlayer.new(); p.bus = "Eng" + str(i); p.volume_db = -80; Snd.inst.add_child(p)
		if not k in ['lo', 'hi', 'wh']: p.stream = Snd._st('eng_' + k)
		e.P[k] = {p=p, g=0.0}
	return e

## rotação e carga seguem a conta do engineUpd original; as camadas são novas (fundamental de 45 a 130 Hz; o subarmônico fica uma oitava abaixo)
static func engine_upd(e: Dictionary, r: Dictionary, R: Dictionary, rev := -1.0) -> void:
	var dt := clampf(G.dt_, .001, .1); var on := 0.0 if (r.fall > 0 or r.out) else 1.0; var v: float = r.v * on; var T: Dictionary = Snd.TONE[r.model % Snd.TONE.size()]
	if e.model != r.model:
		e.model = r.model
		for k in ['lo', 'hi', 'wh']: e.P[k].p.stop(); e.P[k].p.stream = Snd._st('eng_' + k + str(r.model % 5))
	var thr := (1.0 if (on and r.thrL > .5) else 0.0) if rev < 0 else rev; var bst: bool = r.boost > 0 and on > 0; var air: bool = r.air and on > 0
	# pisar, soltar e frear têm som próprio (22/12/2026); o empurrão (sur) enche o jato logo depois de pisar e some em ~1 s
	var br: float = r.brL if on else 0.0; var pt := 1 if thr > .5 else 0; var pb := 1 if br > .5 else 0; var sv: float = e.base / .92
	if on > 0:
		if pt and not e.pt and e.load < .45: e.sur = 1.0; shot('thr', sv * (.55 + .45 * clampf(1 - v / 120, 0, 1)), null, 1, Snd.TONE[r.model % Snd.TONE.size()].b)
		elif e.pt and not pt and e.load > .6 and v > 30: shot('lift', sv * clampf(v / 95, .3, 1))
		if pb and not e.pb and v > 25: shot('brk', sv * clampf(v / 90, .35, 1))
	e.pt = pt; e.pb = pb; e.sur = maxf(0, e.sur - dt * 1.1); var push := clampf(1 - v / 105, 0, 1) * thr      # push: quanto a nave ainda está ganhando velocidade
	var tg := on * (.12 + .5 * minf(1, v / 150) + (.25 if thr else 0.0) + (.22 if bst else 0.0) + (.12 if (air and thr) else 0.0))
	e.rpm += (tg - e.rpm) * minf(1, dt * (4.4 if tg > e.rpm else (3.2 if br > .5 else 1.9)))
	e.load += ((thr + (.4 if bst else 0.0)) - e.load) * minf(1, dt * 7); var rpm: float = e.rpm; var ld: float = e.load; var lc := clampf(ld, 0, 1)
	e.j += (randf() - .5) * dt * .6; e.j *= 1 - dt * 2; var jt: float = 1 + e.j * .04
	var f0: float = T.b * (42 + rpm * 84) * jt / 60.0; var g: float = on * lerpf(1, T.g, .5); var kn: float = absf(sin(r.knA)); var sp := minf(1.4, v / 100)
	e.cab += ((1.0 if dentro(r) else 0.0) - e.cab) * (1 - exp(-dt / .12)); var c: float = e.cab; _abafa(_fe[e.i], 'Eng' + str(e.i), 1900.0, c); f0 *= 1 - .12 * c
	_lay(e, 'cab', on * c * (.17 + .19 * rpm + .10 * minf(1, sp)), .78 + .5 * rpm + (.08 if bst else 0.0), dt, .08)
	_lay(e, 'lo', g * (1 + .3 * c) * (.17 + .10 * rpm) * sqrt(1 - lc) * (.7 if air else 1.0), f0, dt, .06)
	_lay(e, 'hi', g * (1 + .2 * c) * (.15 + .13 * rpm) * sqrt(lc) * (.6 if air else 1.0), f0, dt, .05)
	_lay(e, 'wh', on * (1 - .65 * c) * (.012 + .075 * rpm * rpm) * (1.4 if air else 1.0) * (1 + .4 * kn), T.w * (.24 + rpm * 1.0) * jt, dt, .06)
	_lay(e, 'jet', on * (1 - .55 * c) * minf(1.3, ld) * (.05 + .17 * sp + .10 * push + .09 * e.sur), .5 + rpm * .6 + .10 * e.sur + (.22 if air else 0.0) - .12 * c, dt, .06)
	_lay(e, 'off', on * (1 - .4 * c) * (1 - lc) * .16 * minf(1, v / 60), .6 + .5 * sp, dt, .14)
	_lay(e, 'brk', br * (.10 + .22 * minf(1, v / 90)), .72 + .5 * minf(1.3, v / 100), dt, .05 if br > .3 else .16)      # retropropulsor: desce de tom junto com a velocidade
	_lay(e, 'ab', .25 * (1 - .25 * c) if bst else 0.0, .92 + .16 * rpm - .14 * c, dt, .07 if bst else .22)
	_lay(e, 'drift', (.16 + minf(.14, r.dc * .045)) if (r.drift and on) else 0.0, .85 + .12 * minf(3.5, r.dc), dt, .06)
	_lay(e, 'wind', on * pow(clampf((v - 35) / 95, 0, 1.2), 1.6) * .17 * (1.5 if air else 1.0) * (1 + .5 * kn) * (1 + .55 * c), (.7 + .45 * sp) * (1 - .22 * c), dt, .15)
	var tu: int = R.T.tunnel[int(r.s / R.T.ds) % R.T.tunnel.size()] if on else 0
	_lay(e, 'tun', .3 * (.25 + .75 * minf(1, sp)) if tu else 0.0, .8 + rpm * .45, dt, .12)

static func _lay(e: Dictionary, k: String, g: float, pitch: float, dt: float, tc: float) -> void: _loop(e.P[k], g * e.base, pitch, dt, tc)
