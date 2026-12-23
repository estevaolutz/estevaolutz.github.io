class_name Musica
extends Node
## Trilha: um tema para o menu e um para cada lugar (Tema.cur), compostos e sintetizados por tools/audio/musica.py.
## Cada tema de corrida são dois laços em fase (AudioStreamSynchronized): a base e a camada "_x", que entra no compasso
## seguinte ao aviso de última volta (Snd.TEMPO = 146) e sai devagar quando TEMPO volta a 128. A camada tem 16 compassos e
## a base 48: por isso as duas nunca saem do lugar. A troca de tema é sempre com passagem cruzada (dois toca-discos).
## No navegador (sem threads) um player em modo STREAM é misturado pelo laço do jogo e falha a cada engasgo de quadro; lá a
## base e a camada são dois players em modo SAMPLE (tocados pelo próprio navegador), iniciados na mesma chamada = em fase.

const LUGAR := ['metropole', 'canion', 'selva', 'abismo', 'tempestade', 'brasa', 'magma']   # mesma ordem de Tema.T
const COMPASSOS := 48
const V_CORRIDA := .25          # +2 dB sobre a trilha antiga: motores e efeitos seguem ~9 a 10 dB acima
const V_MENU := .32
const V_PAUSA := .13
const MUDO := -60.0

static var inst: Musica = null
static var alvo := 0.0            # volume pedido por level()
static var _cache := {}
static var WEB := OS.has_feature("web")

var _deck: Array = []             # {p=player, x=player da camada (só no navegador), s=AudioStream em uso, g=ganho 0..1, tg=alvo, v=por segundo, t=tema, c=camada 0..1 (-1 = tema sem camada), dur=segundos do laço}
var _on := 0
var _tema := ''
var _vol := 0.0
var _x := 0.0                     # camada da última volta, 0..1
var _espera := -1.0               # posição (s) do compasso em que a camada entra
var _pos0 := 0.0
var _lp: AudioEffectLowPassFilter
var _corte := 20000.0
var _bus := 0
## O grave é um arquivo à parte (<tema>_g, abaixo de ~180 Hz), tocado em fase com a base: funciona igual no navegador, sem filtro.
## No ar o grave some e a música fica suspensa; no toque ele volta com um empurrão. Nas explosões só ele cede (Efx.cede, em dB).
var _voo := 0.0                   # 0 no chão, 1 no ar
var _pouso := 0.0                 # empurrão do pouso, 1 → 0
static var ar := 0.0              # há quanto tempo o jogador está no ar

static func start(pai: Node) -> void:
	inst = Musica.new(); inst.name = "Musica"; pai.add_child(inst)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_bus = AudioServer.get_bus_index("Music")
	_lp = AudioEffectLowPassFilter.new(); _lp.cutoff_hz = 20000.0; _lp.resonance = .3; _lp.db = AudioEffectFilter.FILTER_12DB
	AudioServer.add_bus_effect(_bus, _lp); AudioServer.set_bus_effect_enabled(_bus, 0, false)
	for i in 2:
		var p := AudioStreamPlayer.new(); p.bus = "Music"; p.playback_type = AudioServer.PLAYBACK_TYPE_SAMPLE if WEB else AudioServer.PLAYBACK_TYPE_STREAM; p.volume_db = MUDO; add_child(p)
		var x: AudioStreamPlayer = null
		var b: AudioStreamPlayer = null
		if WEB: x = p.duplicate(); add_child(x); b = p.duplicate(); add_child(b)
		_deck.append({p=p, x=x, b=b, grv=false, s=null, g=0.0, tg=0.0, v=1.0, t='', c=0.0, dur=0.0})

static func _ogg(k: String) -> AudioStream:
	if _cache.has(k): return _cache[k]
	var f := "res://assets/music/" + k + ".ogg"
	var s: AudioStream = load(f) if ResourceLoader.exists(f) else null
	if s is AudioStreamOggVorbis: (s as AudioStreamOggVorbis).loop = true
	_cache[k] = s
	return s

## volume conforme a tela; chamado por Snd.musicLevel()
static func level() -> void:
	alvo = 0.0
	if G.music and G.sound:
		alvo = (V_CORRIDA if G.mode == 'race' else V_MENU) * G.volM / 7.0
		if G.paused and G.mode == 'race': alvo = V_PAUSA * G.volM / 7.0

static func tema_atual() -> String:
	return LUGAR[int(Tema.t.get('mus', Tema.cur)) % LUGAR.size()] if G.mode == 'race' or G.mode == 'results' else 'menu'

func _trocar(t: String) -> void:
	if _deck[1 - _on].s != null:              # ainda saindo de uma troca anterior: apressa e tenta no próximo quadro
		_deck[1 - _on].v = 6.0
		return
	var de: Dictionary = _deck[_on]; _on = 1 - _on; var d: Dictionary = _deck[_on]
	de.tg = 0.0; de.v = 1.0 / 1.4
	_tema = t; _x = 0.0; _espera = -1.0
	# só ficam na memória o menu e o tema que toca agora (e o que está saindo)
	for k in _cache.keys():
		if k != 'menu' and not k.begins_with(t) and (de.t == '' or not k.begins_with(de.t)): _cache.erase(k)
	var b := _ogg(t)
	if b == null: return
	var x: AudioStream = _ogg(t + '_x') if t != 'menu' else null
	var gr: AudioStream = _ogg(t + '_g') if t != 'menu' else null
	d.grv = gr != null; d.t = t; d.g = 0.0; d.tg = 1.0; d.v = 1.0 / (.9 if t == 'menu' else .15)     # a corrida já entra na cabeça do compasso
	d.c = 0.0 if x else -1.0; d.dur = b.get_length(); d.p.stop(); d.p.volume_db = MUDO; d.p.stream_paused = false
	if WEB:
		# decodifica tudo antes: a primeira vez de cada arquivo leva tempo e, feita dentro do play(), atrasava um em relação ao outro
		for q in [b, gr, x]:
			if q != null and not AudioServer.is_stream_registered_as_sample(q): AudioServer.register_stream_as_sample(q)
		d.s = b; d.p.stream = b; d.x.stop(); d.x.stream = x; d.x.volume_db = MUDO; d.x.stream_paused = false
		d.b.stop(); d.b.stream = gr; d.b.volume_db = MUDO; d.b.stream_paused = false
		d.p.play()
		if gr: d.b.play()
		if x: d.x.play()
		return
	var s := AudioStreamSynchronized.new(); s.stream_count = 3
	s.set_sync_stream(0, b)
	if x: s.set_sync_stream(1, x); s.set_sync_stream_volume(1, MUDO)
	if gr: s.set_sync_stream(2, gr)
	d.s = s; d.p.stream = s; d.p.play()

static func _db(v: float) -> float: return maxf(MUDO, linear_to_db(maxf(.00001, v)))

func _process(dt: float) -> void:
	_vol += (alvo - _vol) * minf(1, dt / .3)
	var mudo := alvo <= 0 and _vol < .0005
	if not mudo:
		var t := tema_atual()
		if t != _tema: _trocar(t)
	_reage(dt)
	for d in _deck:
		if d.s == null: continue
		d.g = move_toward(d.g, d.tg, d.v * dt)
		if d.g <= 0 and d.tg <= 0:
			d.p.stop(); d.p.stream = null; d.s = null; d.t = ''
			if d.x: d.x.stop(); d.x.stream = null; d.b.stop(); d.b.stream = null
			continue
		if d.p.stream_paused != mudo:                              # música desligada não gasta processador
			d.p.stream_paused = mudo
			if d.x: d.x.stream_paused = mudo; d.b.stream_paused = mudo
		var v: float = _vol * sin(d.g * PI / 2)
		var alto := (1 - .16 * _voo) * db_to_linear(-Efx.cede * .25); var gra := (1 - _voo) * (1 + .5 * _pouso) * db_to_linear(-Efx.cede * 2.0)      # base sem o grave; só o grave
		d.p.volume_db = _db(v * alto)
		if d.grv:
			if d.b: d.b.volume_db = _db(v * gra)
			else: d.s.set_sync_stream_volume(2, _db(gra / alto))
		if d.x: d.x.volume_db = _db(v * sin(maxf(0, d.c) * PI / 2))
	_camada(dt)
	# na pausa a música fica abafada, atrás do menu (efeitos de barramento não agem em SAMPLE: no navegador só abaixa)
	var c := 650.0 if (G.paused and G.mode == 'race') else 20000.0
	if not is_equal_approx(_corte, c):
		_corte = c if absf(log(_corte / c)) < .02 else _corte * pow(c / _corte, minf(1, dt / .16))
		_lp.cutoff_hz = _corte; AudioServer.set_bus_effect_enabled(_bus, 0, _corte < 19000)

func _reage(dt: float) -> void:
	if G.paused: return
	var n := 0; var h := 0; var R = G.race
	if R != null and G.mode == 'race' and not R.demo:
		for r in R.racers:
			if r.human: h += 1; n += 1 if (r.air or r.fall > 0) else 0
	if h > 0 and n == h: ar += dt
	else:
		if ar > .3 and h > 0: _pouso = clampf(ar, .5, 1.0)
		ar = 0.0
	var tg := 1.0 if ar > .12 else 0.0      # os pulinhos das cristas não contam
	_voo += (tg - _voo) * (1 - exp(-dt / (.10 if tg > 0 else .02))); _pouso = move_toward(_pouso, 0.0, dt / .55)

func _camada(dt: float) -> void:
	var d: Dictionary = _deck[_on]
	if d.s == null or d.c < 0: return
	var quer := Snd.TEMPO > 128 and G.mode == 'race'
	if quer and _x <= 0:                      # espera a cabeça do próximo compasso
		var pos: float = d.p.get_playback_position()
		if _espera < 0:
			var cp: float = d.dur / COMPASSOS; _espera = (floorf(pos / cp) + 1) * cp - .06; _pos0 = pos
		if pos < _espera and pos >= _pos0: return        # (pos < _pos0: o laço deu a volta)
		_espera = -1.0
	if not quer: _espera = -1.0
	var a := _x; _x = move_toward(_x, 1.0 if quer else 0.0, dt / (.2 if quer else 2.8))
	d.c = _x
	if a != _x and not WEB: d.s.set_sync_stream_volume(1, _db(sin(_x * PI / 2)))

func _exit_tree() -> void:
	for d in _deck:
		d.p.stop(); d.p.stream = null; d.s = null
		if d.x: d.x.stop(); d.x.stream = null; d.b.stop(); d.b.stream = null
	_cache.clear(); inst = null
