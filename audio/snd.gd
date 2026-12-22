extends Node
## Som e música (autoload "Snd") — áudio PRÓPRIO do jogo desde 22/12/2026.
## Nada é sintetizado durante o jogo: tudo são arquivos prontos, gerados por `tools/audio/sfx.py` (efeitos) e
## `tools/audio/musica.py` (trilha). Aqui ficam só o equilíbrio (tabela MIX), as variações e a lógica de quando tocar.
##
## ---------------- API (a mesma do port) ----------------
##   Snd.sfx(nome, a = null, b = 1.0)      # ver MIX; a = posição x no mundo para o panorâmico (null/−1 = centro)
##   Snd.boom(tam, x = null)               # explosão; tam 0,35…3,5
##   Snd.tone(f1, f2, dur, type, vol)      # chamadas antigas do port: viram "espora", "queda", "investida" ou "portal"
##   Snd.set_laser(on) / Snd.set_engine(i, on, vel, imp, x) / Snd.engines_off()
##   Snd.music_mode(modo)                  # "menu" | "play" | "boss" | "lat" | "latboss" | "3d" | "boss3d"
##   Snd.music_start() / Snd.music_stop()  # pausa: para; volta: continua do mesmo ponto
##   Snd.ui("move" | "ok" | "back")        # menus
##   Snd.M.tr, Snd.M.bossBpm               # ainda gravados pelo Core; a trilha nova não usa (cada tema tem tom e andamento seus)
##
## Regras de som (pedido do Estevão, engenheiro de áudio):
##   - cada efeito tem várias variações gravadas e ainda sorteia afinação e volume: nunca sai igual duas vezes seguidas;
##   - volumes por evento na tabela MIX (dB sobre arquivos todos a −20 LUFS); o tiro, que repete sem parar, é o mais baixo;
##   - o Master só tem um limitador de segurança (−1 dB): o equilíbrio é feito aqui, não esmagando no fim;
##   - a música cede um pouco (e abafa) na bomba e na morte, e volta sozinha.

var M := {"mode": "", "tr": 0, "bossBpm": 140, "zone": -1, "sector": -1}

const SFX_DIR := "res://assets/sfx/"
const MUS_DIR := "res://assets/music/"

## ganho dos barramentos com o volume no padrão (0,8). Medido gravando o jogo (tools/audio/grava.gd): jogo inteiro ≈ −16 LUFS.
const SFX_DB := 6.5
const MUS_DB := -5.0
const VOL_PADRAO := 0.8

## evento → [dB, variação de afinação (±fração), prioridade (maior = não perde a voz), máx. simultâneos]
const MIX := {
	"shot": [-14.0, 0.05, 1, 3], "eshot": [-14.0, 0.06, 1, 3],
	"hit_p": [-15.0, 0.08, 1, 3], "hit_m": [-12.0, 0.07, 2, 3], "hit_g": [-8.0, 0.06, 3, 2],
	"block": [-13.0, 0.06, 1, 2], "reflect": [-12.0, 0.06, 2, 2], "missile": [-11.0, 0.06, 2, 3], "onda": [-9.0, 0.04, 2, 2],
	"power": [-7.0, 0.0, 4, 2], "vida": [-5.0, 0.0, 5, 1], "dash": [-10.0, 0.06, 3, 2],
	"charge": [-9.0, 0.03, 4, 2], "beam": [-6.0, 0.03, 4, 2],
	"boom_p": [-9.0, 0.08, 2, 4], "boom_m": [-6.0, 0.07, 3, 3], "boom_g": [-3.0, 0.06, 4, 2], "boom_x": [-1.0, 0.05, 5, 2],
	"die": [-1.0, 0.03, 6, 1], "bomb": [1.0, 0.03, 6, 1], "wave": [-7.0, 0.03, 4, 1],
	"espora": [-13.0, 0.08, 1, 2], "queda": [-10.0, 0.06, 2, 2], "investida": [-8.0, 0.04, 4, 1], "portal": [-4.0, 0.0, 6, 1], "furia": [-4.0, 0.03, 5, 1],
	"laser_on": [-13.0, 0.05, 2, 1], "laser_off": [-14.0, 0.05, 2, 1],
	"ui_move": [-14.0, 0.03, 3, 1], "ui_ok": [-9.0, 0.0, 5, 1], "ui_back": [-10.0, 0.0, 5, 1],
}
const LASER_DB := -13.0
const JATO_DB := -15.0
## intervalo mínimo entre dois toques do mesmo evento (s)
const OKT := {"shot": 0.045, "eshot": 0.06, "hit_p": 0.035, "hit_m": 0.05, "hit_g": 0.07, "block": 0.04, "reflect": 0.04, "missile": 0.05,
	"beam": 0.05, "boom_p": 0.03, "boom_m": 0.03, "espora": 0.05, "portal": 0.5, "queda": 0.05, "power": 0.05}
const CENTRO := ["power", "vida", "die", "wave", "bomb", "portal", "furia", "ui_move", "ui_ok", "ui_back", "dash"]
## trilha: zona → tema
const TEMA_ZONA := ["orbita", "cinturao", "nebulosa", "canion"]

var _bank := {}          # nome → Array[AudioStream]
var _lastv := {}         # nome → última variação tocada
var _lastT := {}
var _voices: Array = []  # [{p, bus, t, prio, key}]
var _nvox := 16
var _bus_mus := -1
var _bus_sfx := -1
var _mus_vol := 1.0
var _clock := 0.0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_setup_buses()
	_load_bank()
	_setup_laser()
	_setup_engines()
	_setup_music()

# ======================= barramentos =======================
func _bus(nome: String, send: String) -> int:
	var i := AudioServer.get_bus_index(nome)
	if i < 0:
		AudioServer.add_bus()
		i = AudioServer.bus_count - 1
		AudioServer.set_bus_name(i, nome)
	AudioServer.set_bus_send(i, send)
	return i

func _setup_buses() -> void:
	var tem := false
	for k in AudioServer.get_bus_effect_count(0):
		if AudioServer.get_bus_effect(0, k) is AudioEffectHardLimiter: tem = true
	if not tem:
		var l := AudioEffectHardLimiter.new()
		l.ceiling_db = -1.0; l.pre_gain_db = 0.0; l.release = 0.12
		AudioServer.add_bus_effect(0, l)
	_bus_mus = _bus("Musica", "Master")
	_bus_sfx = _bus("Efeitos", "Master")
	if AudioServer.get_bus_effect_count(_bus_mus) == 0:
		var f := AudioEffectLowPassFilter.new()
		f.cutoff_hz = 18000.0; f.resonance = 0.5
		AudioServer.add_bus_effect(_bus_mus, f)
		AudioServer.set_bus_effect_enabled(_bus_mus, 0, false)
	vol_changed.call_deferred()
	_nvox = 8 if G.LEVE else 16
	for v in 16:
		var bi := _bus("SfxV%d" % v, "Efeitos")
		if AudioServer.get_bus_effect_count(bi) == 0:
			AudioServer.add_bus_effect(bi, AudioEffectPanner.new())
		var p := AudioStreamPlayer.new()
		p.bus = "SfxV%d" % v
		add_child(p)
		_voices.append({"p": p, "bus": bi, "t": -99.0, "prio": 0, "key": ""})

# ======================= banco de amostras =======================
func _load_bank() -> void:
	for n: String in MIX:
		var arr: Array = []
		for v in 8:
			var path := SFX_DIR + n + "_%d.ogg" % v
			if not ResourceLoader.exists(path): break
			arr.append(load(path))
		_bank[n] = arr

func _okT(k: String) -> bool:
	var mn: float = OKT.get(k, 0.0)
	if mn <= 0.0: return true
	if _lastT.has(k) and _clock - _lastT[k] < mn: return false
	_lastT[k] = _clock
	return true

func _pick(key: String) -> AudioStream:
	var arr: Array = _bank.get(key, [])
	if arr.is_empty(): return null
	var i := randi() % arr.size()
	if arr.size() > 1 and i == _lastv.get(key, -1): i = (i + 1 + randi() % (arr.size() - 1)) % arr.size()
	_lastv[key] = i
	return arr[i]

## panorâmico pela posição no mundo: x/W → −lim…+lim (0,7: nunca todo de um lado só)
func _pan_of(x, lim := 0.7) -> float:
	if x == null or (typeof(x) != TYPE_FLOAT and typeof(x) != TYPE_INT): return 0.0
	if float(x) == -1.0: return 0.0
	return clampf((float(x) / G.W) * 2.0 - 1.0, -lim, lim)

## toca um evento da tabela MIX numa voz livre; sem voz livre, toma a mais antiga de prioridade menor ou igual (senão desiste)
func _play(key: String, pan := 0.0, extra_db := 0.0, pitch := 1.0) -> void:
	if not MIX.has(key): return
	if not _okT(key): return
	var mx: Array = MIX[key]
	var livre = null; var velha = null; var vt := 1e9; var iguais := 0; var igual_velha = null; var it := 1e9
	for k in mini(_nvox, _voices.size()):
		var v: Dictionary = _voices[k]
		if not v.p.playing:
			if livre == null: livre = v
			continue
		if v.key == key:
			iguais += 1
			if v.t < it: it = v.t; igual_velha = v
		if v.prio <= mx[2] and v.t < vt: vt = v.t; velha = v
	var alvo = livre
	if iguais >= int(mx[3]) and igual_velha != null: alvo = igual_velha   # muitos iguais ao mesmo tempo: o mais antigo cede a vez
	elif alvo == null: alvo = velha
	if alvo == null: return
	var st := _pick(key)
	if st == null: return
	var eff: AudioEffectPanner = AudioServer.get_bus_effect(alvo.bus, 0)
	eff.pan = pan
	var p: AudioStreamPlayer = alvo.p
	p.stop()
	p.stream = st
	p.pitch_scale = clampf(pitch * (1.0 + (randf() * 2.0 - 1.0) * float(mx[1])), 0.5, 2.0)
	p.volume_db = float(mx[0]) + extra_db + (randf() * 2.0 - 1.0) * 0.8
	p.play()
	alvo.t = _clock; alvo.prio = int(mx[2]); alvo.key = key

# ======================= volumes =======================
## G.cfg.volM / volS (0–1, padrão 0,8) → barramentos Musica / Efeitos. Curva quadrática; 1,0 = +3,9 dB sobre o padrão.
func vol_changed() -> void:
	for par in [[_bus_mus, "volM", MUS_DB], [_bus_sfx, "volS", SFX_DB]]:
		if par[0] < 0: continue
		var v := clampf(float(G.cfg.get(par[1], VOL_PADRAO)), 0.0, 1.0)
		AudioServer.set_bus_mute(par[0], v <= 0.001)
		AudioServer.set_bus_volume_db(par[0], float(par[2]) + linear_to_db(maxf(0.001, (v / VOL_PADRAO) * (v / VOL_PADRAO))))

# ======================= menus =======================
var _ui_t := 0.0
## n: "move" (trocar de opção) | "ok" (escolher) | "back" (voltar)
func ui(n: String) -> void:
	if not G.cfg.get("sound", true): return
	var agora := Time.get_ticks_msec() / 1000.0
	# o foco muda sozinho logo depois de escolher/voltar: não toca o "move" por cima
	if n == "move" and agora - _ui_t < 0.22: return
	if n != "move": _ui_t = agora
	_play("ui_" + n)

# ======================= efeitos =======================
func sfx(n: String, a = null, b = 1.0) -> void:
	if not G.cfg.get("sound", true): return
	match n:
		"hit":
			# peso = tamanho do alvo (0,6…5): três timbres (pequeno, médio, grande) e a afinação desce com o peso
			var w := clampf(float(b if b != null else 1.0), 0.6, 5.0)
			var cl := "hit_p" if w < 1.3 else ("hit_m" if w < 3.0 else "hit_g")
			var ref: float = {"hit_p": 0.9, "hit_m": 2.0, "hit_g": 4.0}[cl]
			_play(cl, _pan_of(a), 0.0, pow(ref / w, 0.15))
		"shoot": sfx("shot", a, b)
		"dash":
			var d := 0.0 if a == null else float(a)
			_play("dash", clampf(d, -1.0, 1.0) * 0.45)
		"bomb":
			_play("bomb"); _cede(7.0, 1.6, true)
		"die":
			_play("die"); _cede(5.0, 1.8, true)
		_:
			if not MIX.has(n):
				push_warning("Snd.sfx: efeito desconhecido " + n)
				return
			_play(n, 0.0 if n in CENTRO else _pan_of(a))

## explosão: 4 tamanhos gravados (p 0,5 · m 1,0 · g 1,8 · x 3,0); o tamanho pedido ajusta afinação e volume em volta do mais próximo
func boom(tam: float, x = null) -> void:
	if not G.cfg.get("sound", true): return
	var z := clampf(tam, 0.3, 3.5)
	var cl := "boom_p" if z < 0.75 else ("boom_m" if z < 1.35 else ("boom_g" if z < 2.3 else "boom_x"))
	var ref: float = {"boom_p": 0.5, "boom_m": 1.0, "boom_g": 1.8, "boom_x": 3.0}[cl]
	_play(cl, _pan_of(x, 0.6), 4.0 * log(z / ref) / log(2.0) * 0.5, pow(ref / z, 0.2))
	if z >= 2.3: _cede(4.0, 1.2, false)

## chamadas `tone(f1, f2, dur, tipo, vol)` que vieram do port: cada combinação virou um efeito com nome
func tone(f1: float, f2: float, dur: float, _type := "sine", _vol := 0.1) -> void:
	if not G.cfg.get("sound", true): return
	if f2 > f1: _play("portal")
	elif dur <= 0.32: _play("espora")
	elif dur <= 0.45: _play("queda")
	else: _play("investida")

# ======================= laser contínuo =======================
var _lz: AudioStreamPlayer
var _lz_on := false
var _lz_g := 0.0
var _lz_pitch := 1.0

func _laco(path: String) -> AudioStream:
	if not ResourceLoader.exists(path): return null
	var st = load(path)
	if st is AudioStreamOggVorbis: st.loop = true; st.loop_offset = 0.0
	return st

func _setup_laser() -> void:
	_lz = AudioStreamPlayer.new()
	_lz.bus = "Efeitos"
	_lz.stream = _laco(SFX_DIR + "laser_loop.ogg")
	_lz.volume_db = -80.0
	add_child(_lz)

func set_laser(on: bool) -> void:
	on = on and G.cfg.get("sound", true)
	if on == _lz_on: return
	_lz_on = on
	if on:
		_lz_pitch = 0.6   # ignição: a afinação sobe até o normal
		if not _lz.playing and _lz.stream: _lz.play(randf() * 1.9)
		_play("laser_on")
	elif G.cfg.get("sound", true): _play("laser_off")

# ======================= jatos (um por jogador) =======================
var _eng: Array = []   # [{ps: [parado, rápido, esquiva], bus, g, spd, bo, pan, tg, tspd, tbo, tpan}]

func _setup_engines() -> void:
	var sts := []
	for k in ["idle", "fast", "boost"]: sts.append(_laco(SFX_DIR + "engine_" + str(k) + ".ogg"))
	for i in 2:
		var bi := _bus("Jato%d" % i, "Efeitos")
		if AudioServer.get_bus_effect_count(bi) == 0: AudioServer.add_bus_effect(bi, AudioEffectPanner.new())
		var ps := []
		for k in 3:
			var p := AudioStreamPlayer.new()
			p.bus = "Jato%d" % i
			p.stream = sts[k]
			p.volume_db = -80.0
			add_child(p)
			ps.append(p)
		_eng.append({"ps": ps, "bus": bi, "g": 0.0, "spd": 0.0, "bo": 0.0, "pan": 0.0, "tg": 0.0, "tspd": 0.0, "tbo": 0.0, "tpan": 0.0})

func set_engine(i: int, on: bool, vel = 0.0, imp = 0.0, x = null) -> void:
	if i < 0 or i >= _eng.size(): return
	var e: Dictionary = _eng[i]
	e.tg = 1.0 if (on and G.cfg.get("sound", true) and not G.LEVE) else 0.0
	e.tspd = clampf(float(vel if vel != null else 0.0), 0.0, 1.0)
	e.tbo = clampf(float(imp if imp != null else 0.0), 0.0, 1.0)
	if x != null: e.tpan = clampf((float(x) / G.W) * 2.0 - 1.0, -0.6, 0.6)

func engines_off() -> void:
	for i in _eng.size(): set_engine(i, false)

# ======================= música =======================
var _mp: Array = []        # dois tocadores (troca com fusão)
var _cur := 0
var _mus_on := true
var _key := ""             # tema atual (nome do arquivo)
var _fade := [0.0, 0.0]
var _tgt := [0.0, 0.0]
var _rate := [0.1, 0.1]
var _mus_cache := {}
var _pos := {}             # tema → posição em que parou (os temas de zona continuam de onde estavam depois da nave-mãe)
var _run := 1.0
var _cede_db := 0.0        # quanto a música está cedendo agora (dB)
var _cede_tc := 1.0
var _abafa := 0.0          # 0…1: passa-baixas na música (bomba/morte)

func _setup_music() -> void:
	for k in 2:
		var p := AudioStreamPlayer.new()
		p.bus = "Musica"
		p.volume_db = -80.0
		add_child(p)
		_mp.append(p)

func _mus_stream(nome: String) -> AudioStream:
	if _mus_cache.has(nome): return _mus_cache[nome]
	var st := _laco(MUS_DIR + nome + ".ogg")
	if st == null: push_warning("Snd: música ausente " + nome)
	_mus_cache[nome] = st
	return st

## modo do jogo → tema
func _theme_for(m: String) -> String:
	var zone: int = M.zone if M.zone >= 0 else int(G.zone)
	match m:
		"menu": return "menu"
		"play", "lat": return TEMA_ZONA[posmod(zone, 4)]
		"boss", "latboss": return "guardiao" if (m == "boss" and int(G.wave) % 15 == 0) else "nave_mae"   # a 3ª nave-mãe da zona guarda o portal
		"boss3d": return "chefe3d"
	return "setor3d"

func music_mode(m := "") -> void:
	var th := _theme_for(m)
	M.mode = m
	if th == _key: return
	var antigo := _key
	_key = th
	# guarda onde o tema antigo parou; temas de zona retomam dali (não recomeçam a introdução a cada nave-mãe)
	if antigo != "" and _mp[_cur].playing: _pos[antigo] = _mp[_cur].get_playback_position()
	var retoma: bool = th in TEMA_ZONA and _pos.has(th) and antigo in ["nave_mae", "guardiao"]
	if th in TEMA_ZONA and not retoma: _pos.erase(th)
	_switch(th, float(_pos.get(th, 0.0)) if retoma else 0.0, 0.9 if retoma else 0.5)
	if m == "menu" and not _mus_on: music_start()

## troca de tema: o antigo some em `fade` s; o novo entra do começo quase de imediato, ou em `fade` s quando retoma do meio
func _switch(file: String, pos: float, fade: float) -> void:
	var st := _mus_stream(file)
	var old := _cur
	_cur = 1 - _cur
	_tgt[old] = 0.0; _rate[old] = fade / 3.0
	var p: AudioStreamPlayer = _mp[_cur]
	p.stop()
	p.stream = st
	_fade[_cur] = 0.0; _tgt[_cur] = 1.0; _rate[_cur] = (fade if pos > 0.0 else 0.02) / 3.0
	p.volume_db = -80.0
	if st:
		p.play(pos)
		if not _mus_on:
			p.stream_paused = true
			_mp[old].stop(); _fade[old] = 0.0

func music_start() -> void:
	if _mus_on: return
	_mus_on = true
	_run = 1.0
	for p in _mp:
		if p.stream: p.stream_paused = false

## para (pausa) com saída curta para não estalar; music_start continua do mesmo ponto
func music_stop() -> void:
	_mus_on = false

## a música cede `db_` e volta em ~`tc` s; com `abafa` também fecha um passa-baixas (bomba, morte)
func _cede(db_: float, tc: float, abafa: bool) -> void:
	_cede_db = maxf(_cede_db, db_); _cede_tc = tc
	if abafa: _abafa = 1.0

# ======================= por quadro: fusões e alvos =======================
func _process(dt: float) -> void:
	_clock += dt
	if _nvox != (8 if G.LEVE else 16):
		_nvox = 8 if G.LEVE else 16
		for k in range(_nvox, 16): _voices[k].p.stop()
	var mt := 1.0 if G.cfg.get("music", true) else 0.0
	_mus_vol += (mt - _mus_vol) * (1.0 - exp(-dt / 0.1))
	if not _mus_on and _run > 0.0:
		_run *= exp(-dt / 0.012)
		if _run < 0.002:
			_run = 0.0
			for p in _mp: p.stream_paused = true
	_cede_db *= exp(-dt / maxf(0.2, _cede_tc * 0.5))
	if _abafa > 0.0:
		_abafa = maxf(0.0, _abafa - dt / 1.6)
		var f: AudioEffectLowPassFilter = AudioServer.get_bus_effect(_bus_mus, 0)
		var liga := _abafa > 0.0
		if AudioServer.is_bus_effect_enabled(_bus_mus, 0) != liga: AudioServer.set_bus_effect_enabled(_bus_mus, 0, liga)
		f.cutoff_hz = 18000.0 * pow(700.0 / 18000.0, _abafa * _abafa)
	for k in 2:
		var p: AudioStreamPlayer = _mp[k]
		if _fade[k] != _tgt[k] and not p.stream_paused:
			_fade[k] = _tgt[k] + (_fade[k] - _tgt[k]) * exp(-dt / maxf(0.001, _rate[k]))
			if absf(_fade[k] - _tgt[k]) < 0.001:
				_fade[k] = _tgt[k]
				if _tgt[k] == 0.0: p.stop()
		p.volume_db = linear_to_db(maxf(1e-5, _fade[k] * _mus_vol * _run)) - _cede_db
	# laser: entra em ~15 ms, sai em ~40 ms; a afinação sobe na ignição
	if _lz.stream:
		var lt := 1.0 if _lz_on else 0.0
		_lz_g += (lt - _lz_g) * (1.0 - exp(-dt / (0.015 if _lz_on else 0.04)))
		_lz_pitch += (1.0 - _lz_pitch) * (1.0 - exp(-dt / 0.05))
		_lz.pitch_scale = clampf(_lz_pitch, 0.5, 1.0)
		_lz.volume_db = linear_to_db(maxf(1e-5, _lz_g)) + LASER_DB
		if not _lz_on and _lz_g < 0.001 and _lz.playing: _lz.stop()
	# jatos: mistura de três laços de ar (parado, rápido, esquiva) conforme a velocidade; sem nota fixa
	for e in _eng:
		e.g += (e.tg - e.g) * (1.0 - exp(-dt / (0.08 if e.tg > 0 else 0.12)))
		e.spd += (e.tspd - e.spd) * (1.0 - exp(-dt / 0.08))
		e.bo += (e.tbo - e.bo) * (1.0 - exp(-dt / 0.08))
		e.pan += (e.tpan - e.pan) * (1.0 - exp(-dt / 0.05))
		var w := [(1.0 - e.spd) * (1.0 - e.bo) * 0.7, e.spd * (1.0 - e.bo), e.bo * 1.6]
		var eff: AudioEffectPanner = AudioServer.get_bus_effect(e.bus, 0)
		eff.pan = e.pan
		for k in 3:
			var p: AudioStreamPlayer = e.ps[k]
			if p.stream == null: continue
			var v: float = e.g * w[k]
			if v > 0.0005:
				if not p.playing: p.play(randf() * 3.9)
				p.volume_db = linear_to_db(v) + JATO_DB
				p.pitch_scale = 0.92 + 0.16 * e.spd
			elif p.playing:
				p.stop()
