extends Node
## Som e música (autoload "Snd"). Efeitos: síntese própria (tools/audio/sfx.py → assets/sfx); toda a lógica deles está em audio/efx.gd (Efx).
## - sfx(nome, a, b) = S.nome(a, b) do JS (o 1º argumento, quando existe, é o volume por proximidade); boom(v, big) = S.boom(v, big);
## - motor por jogador: engineOn/engineOff/engineUpd (camadas em laço com volume e altura calculados quadro a quadro, em Efx);
## - trilha synth: laço de 64 passos gravado a 128 e a 146 BPM (TEMPO sobe na última volta).

static var TEMPO := 128
static var engines: Array = []
static var inst: Node = null
static var _streams := {}
static var _music: AudioStreamPlayer = null
static var _mtempo := 128
static var _mvol := 0.0
static var _mtarget := 0.0
const TONE := [{b=1.0, w=1.0, h=1.5, g=1.0}, {b=.8, w=.82, h=2.0, g=1.2}, {b=1.25, w=1.3, h=1.5, g=.8}, {b=.9, w=1.05, h=1.33, g=1.0}, {b=.7, w=.7, h=2.5, g=1.35}]

func _ready() -> void:
	inst = self
	process_mode = Node.PROCESS_MODE_ALWAYS
	_bus("Fx", "Master"); _bus("Music", "Master")
	for i in 2:
		var b := _bus("Eng" + str(i), "Fx")
		var pn := AudioEffectPanner.new(); AudioServer.add_bus_effect(b, pn)
	Efx.setup(self)
	_music = AudioStreamPlayer.new(); _music.bus = "Music"; add_child(_music)
	_music.stream = _st("music/trilha_128")
	_music.volume_db = -80
	_music.play()
	setFx.call_deferred()

static func _bus(n: String, send: String) -> int:
	var i := AudioServer.get_bus_index(n)
	if i < 0:
		AudioServer.add_bus(); i = AudioServer.bus_count - 1; AudioServer.set_bus_name(i, n)
	AudioServer.set_bus_send(i, send)
	return i

static func _st(k: String) -> AudioStream:
	if _streams.has(k): return _streams[k]
	var p := "res://assets/" + (k if k.contains("/") else "sfx/" + k) + ".ogg"
	var s: AudioStream = load(p) if ResourceLoader.exists(p) else null
	if s is AudioStreamOggVorbis and (_isloop(k) or k.begins_with("music/")): (s as AudioStreamOggVorbis).loop = true
	_streams[k] = s
	return s

static func _isloop(k: String) -> bool: return k.begins_with("eng_") or k.begins_with("amb_") or k in ['riv', 'msl', 'scr', 'chg']

static func ok() -> bool: return G.sound != 0 and inst != null

## S.nome(a, b) do original
static func sfx(n: String, a = null, _b = null) -> void: Efx.event(n, a)
static func boom(v: float, big = 0) -> void: Efx.boom(v, big)

static func setFx() -> void:
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Fx"), linear_to_db(maxf(.0001, G.volF / 7.0)))

static func musicLevel() -> void:
	var v := 0.0
	if G.music and G.sound: v = (.2 if (G.mode == 'race' and not G.paused) else .32) * G.volM / 7.0
	_mtarget = v

static func pauseEngines(on: bool) -> void:
	for n in ["Eng0", "Eng1", "World"]: AudioServer.set_bus_mute(AudioServer.get_bus_index(n), on)

func _process(dt: float) -> void:
	Efx.process(dt)
	# setTargetAtTime(v, t, .3)
	_mvol += (_mtarget - _mvol) * minf(1, dt / .3)
	_music.volume_db = linear_to_db(maxf(.00001, _mvol))
	if TEMPO != _mtempo and _music.stream != null:
		var pos := _music.get_playback_position() * _mtempo / float(TEMPO)
		_mtempo = TEMPO; _music.stream = _st("music/trilha_" + str(TEMPO)); _music.play(pos)

# ---------- motor ----------
static func engineOn(n: int) -> void:
	engineOff()
	if not ok(): return
	pauseEngines(G.paused)
	for i in n:
		var bi := AudioServer.get_bus_index("Eng" + str(i))
		(AudioServer.get_bus_effect(bi, 0) as AudioEffectPanner).pan = (.35 if i else -.35) if n > 1 else 0.0
		engines.append(Efx.engine_new(i, .66 if n > 1 else .92))

static func engineOff() -> void:
	for e in engines:
		for k in e.P: e.P[k].p.queue_free()
	engines.clear()

static func engineUpd(e: Dictionary, r: Dictionary, R: Dictionary) -> void: Efx.engine_upd(e, r, R)
