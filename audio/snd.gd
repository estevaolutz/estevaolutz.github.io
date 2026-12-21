extends Node
## Som e música (autoload "Snd"). Mesmos sons do original: tudo foi RENDERIZADO do código Web Audio do
## index.html (tools/audio/render.py → OfflineAudioContext no Chromium) em assets/sfx e assets/music.
## - sfx(nome, a, b) = S.nome(a, b) do JS (o 1º argumento, quando existe, é o volume v, como no original);
## - boom(v, big) = S.boom(v, big);
## - motor a jato por jogador (engineOn/engineOff/engineUpd): as 7 camadas do original viram laços gravados
##   (ronco com/sem carga, turbina por timbre TONE.h, rugido, chiado, pós-combustor, estalos, derrapagem e passagem),
##   com volume e altura (pitch) calculados quadro a quadro pela MESMA conta do engineUpd do JS;
## - trilha synth: laço de 64 passos gravado a 128 e a 146 BPM (TEMPO sobe na última volta).

static var TEMPO := 128
static var engines: Array = []
static var inst: Node = null
static var _streams := {}
static var _pool: Array = []
static var _pi := 0
static var _music: AudioStreamPlayer = null
static var _mtempo := 128
static var _mvol := 0.0
static var _mtarget := 0.0
const TONE := [{b=1.0, w=1.0, h=1.5, g=1.0}, {b=.8, w=.82, h=2.0, g=1.2}, {b=1.25, w=1.3, h=1.5, g=.8}, {b=.9, w=1.05, h=1.33, g=1.0}, {b=.7, w=.7, h=2.5, g=1.35}]
const WHINE := {1.5: 'eng_whine0', 2.0: 'eng_whine1', 1.33: 'eng_whine3', 2.5: 'eng_whine4'}

func _ready() -> void:
	inst = self
	process_mode = Node.PROCESS_MODE_ALWAYS
	_bus("Fx", "Master"); _bus("Music", "Master")
	for i in 2:
		var b := _bus("Eng" + str(i), "Fx")
		var pn := AudioEffectPanner.new(); AudioServer.add_bus_effect(b, pn)
	var comp := AudioEffectCompressor.new(); comp.threshold = -16; comp.ratio = 4
	AudioServer.add_bus_effect(0, comp)
	for i in 18:
		var p := AudioStreamPlayer.new(); p.bus = "Fx"; add_child(p); _pool.append(p)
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
	if s is AudioStreamOggVorbis and (k.begins_with("eng_") or k.begins_with("music/")): (s as AudioStreamOggVorbis).loop = true
	_streams[k] = s
	return s

static func ok() -> bool: return G.sound != 0 and inst != null

static func play(k: String, v := 1.0) -> void:
	if not ok() or v <= 0: return
	var s := _st(k)
	if s == null: return
	var p: AudioStreamPlayer = _pool[_pi % _pool.size()]; _pi += 1
	p.stream = s; p.volume_db = linear_to_db(v); p.pitch_scale = 1.0; p.play()

## S.nome(a, b) do original
static func sfx(n: String, a = null, _b = null) -> void:
	var v := 1.0
	match n:
		'laser', 'missile', 'emp', 'mine', 'field', 'turbo':
			v = 1.0 if a == null else float(a)
		'scrape', 'charge', 'click':
			play(n + '_' + str(randi() % 3)); return
	play(n, v)

static func boom(v: float, big = 0) -> void:
	play('boom_big' if big else 'boom', v)

static func setFx() -> void:
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Fx"), linear_to_db(maxf(.0001, G.volF / 7.0)))

static func musicLevel() -> void:
	var v := 0.0
	if G.music and G.sound: v = (.2 if (G.mode == 'race' and not G.paused) else .32) * G.volM / 7.0
	_mtarget = v

static func pauseEngines(on: bool) -> void:
	for i in 2: AudioServer.set_bus_mute(AudioServer.get_bus_index("Eng" + str(i)), on)

func _process(dt: float) -> void:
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
	for i in n:
		var base := .42 if n > 1 else .58
		var bi := AudioServer.get_bus_index("Eng" + str(i))
		(AudioServer.get_bus_effect(bi, 0) as AudioEffectPanner).pan = (.35 if i else -.35) if n > 1 else 0.0
		AudioServer.set_bus_mute(bi, false)
		var e := {base=base, rpm=.15, load=0.0, lt=Time.get_ticks_msec() / 1000.0, j=0.0, P={}, G={}, model=-1}
		for k in ['hum0', 'hum1', 'whine', 'jet', 'off', 'ab', 'cr', 'drift', 'flyby']:
			var p := AudioStreamPlayer.new(); p.bus = "Eng" + str(i); p.volume_db = -80; inst.add_child(p)
			e.P[k] = p; e.G[k] = 0.0
		for k in ['hum0', 'hum1', 'jet', 'off', 'ab', 'cr', 'drift', 'flyby']:
			e.P[k].stream = _st('eng_' + k)
		for k in e.P: e.P[k].play(randf() * 1.5)
		engines.append(e)

static func engineOff() -> void:
	for e in engines:
		for k in e.P: e.P[k].queue_free()
	engines.clear()

## mesma conta do engineUpd do original; cada ganho/frequência segue o alvo com a constante de tempo do JS
static func engineUpd(e: Dictionary, r: Dictionary, R: Dictionary) -> void:
	var t := Time.get_ticks_msec() / 1000.0; var dt := maxf(.001, minf(.1, t - e.lt)); e.lt = t
	var k := .05; var on := 0.0 if r.fall > 0 else 1.0; var v: float = r.v * on; var T: Dictionary = TONE[r.model % TONE.size()]
	if e.model != r.model:
		e.model = r.model; e.P.whine.stream = _st(WHINE.get(T.h, 'eng_whine0')); e.P.whine.play()
	var thr := 1.0 if (on and r.thrL > .5) else 0.0; var bst: bool = r.boost > 0 and on > 0; var air: bool = r.air and on > 0
	var tg := on * (.12 + .5 * minf(1, v / 150) + (.25 if thr else 0.0) + (.22 if bst else 0.0) + (.12 if (air and thr) else 0.0))
	e.rpm += (tg - e.rpm) * minf(1, dt * (3.2 if tg > e.rpm else 1.6))
	e.load += ((thr + (.4 if bst else 0.0)) - e.load) * minf(1, dt * 7); var rpm: float = e.rpm; var ld: float = e.load
	e.j += (randf() - .5) * dt * .6; e.j *= 1 - dt * 2; var jt: float = 1 + e.j * .04
	var f0: float = T.b * (30 + rpm * 72) * jt
	var humG = on * T.g * (.1 + .09 * ld) * (.55 if air else 1.0)
	var lc := clampf(ld, 0, 1)
	_lay(e, 'hum0', humG * (1 - lc), f0 / 100.0, dt, k); _lay(e, 'hum1', humG * lc, f0 / 100.0, dt, k)
	var wf: float = T.w * (220 + rpm * 1500) * jt
	_lay(e, 'whine', on * (.012 + .05 * rpm * rpm) * (1.6 if air else 1.0) * (1.4 if absf(sin(r.knA)) > .5 else 1.0), wf / 1000.0, dt, k)
	var jg: float = on * ld * (.05 + v / 480)
	_lay(e, 'jet', jg, (220 + rpm * 1700 + ld * 400 + (600 if air else 0)) / 1000.0, dt, k)
	_lay(e, 'off', on * (1 - minf(1, ld)) * .045 * minf(1, v / 50), 1.0, dt, .12)
	_lay(e, 'ab', .22 if bst else 0.0, 1.0, dt, .08)
	_lay(e, 'cr', (.2 + randf() * .35 if (bst and randf() < .4) else (.08 if (thr and rpm > .75 and randf() < .06) else 0.0)), 1.0, dt, .012)
	_lay(e, 'drift', (.12 + minf(.15, r.dc * .04)) if (r.drift and on) else 0.0, 1.0, dt, .05)
	var best = null; var bd := 1e9
	for o in R.racers:
		if o == r or o.fall > 0 or o.out: continue
		var d: float = absf(o.s - r.s); d = minf(d, R.T.L - d)
		if d < bd: bd = d; best = o
	var by: float = maxf(0, 1 - bd / 45) * on if best != null else 0.0
	var fp := 1.0
	if best != null:
		var ds: float = best.s - r.s
		if ds > R.T.L / 2: ds -= R.T.L
		if ds < -R.T.L / 2: ds += R.T.L
		var app: float = (r.v - best.v) if ds > 0 else (best.v - r.v); var dop := maxf(.6, minf(1.6, 340 / (340 - app * 2.2)))
		fp = maxf(150, 700 * dop * TONE[best.model % TONE.size()].w) / 700.0
	_lay(e, 'flyby', by * .32, fp, dt, .05)

static func _lay(e: Dictionary, k: String, g: float, pitch: float, dt: float, tc: float) -> void:
	var a := minf(1, dt / tc)
	e.G[k] += (g - e.G[k]) * a
	var p: AudioStreamPlayer = e.P[k]
	p.volume_db = linear_to_db(maxf(.00001, e.G[k] * e.base))
	var ps := clampf(pitch, .05, 8.0)
	p.pitch_scale = p.pitch_scale + (ps - p.pitch_scale) * minf(1, dt / .05)
