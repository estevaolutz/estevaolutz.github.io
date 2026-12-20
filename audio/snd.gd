extends Node
## Som e música (autoload "Snd").
## Tudo aqui toca AMOSTRAS renderizadas offline a partir do código de áudio ORIGINAL (Web Audio do index.html),
## com a cadeia de saída do jogo (compressor geral −14 dB 4:1, reverb curto dos efeitos, eco da música).
## Render: `tools/audio/render.sh` (Chrome headless + OfflineAudioContext 48 kHz) → assets/sfx/*.ogg, assets/music/*.ogg.
## Níveis medidos de cada arquivo: tools/audio/niveis.json.
##
## ---------------- API (nomes e argumentos iguais aos do JS) ----------------
##   Snd.sfx(nome, a = null, b = 1.0)      # sfx.nome(a, b) do original — ver tabela abaixo
##   Snd.boom(tam, x = null)               # boom(size, x): explosão; tam 0,4…3,5 (acima de 3,5 = 3,5)
##   Snd.tone(f1, f2, dur, type, vol)      # tone(...) do original (as 7 combinações usadas no jogo)
##   Snd.set_laser(on)                     # setLaser(v)
##   Snd.set_engine(i, on, vel, imp, x)    # setEngine(i, ligado, velocidade 0–1, impulso 0–1, x)
##   Snd.engines_off()                     # enginesOff()
##   Snd.music_mode(modo)                  # musicMode(m): "menu" | "play" | "boss" | "lat" | "latboss" | "3d" | "boss3d"
##   Snd.music_start() / Snd.music_stop()  # musicStart/musicStop (pausa: para; volta: continua do mesmo ponto)
##   Snd.M.tr, Snd.M.bossBpm               # tom e andamento da nave-mãe 2D (nextWave grava antes de music_mode("boss"))
##   Snd.M.zone, Snd.M.sector              # opcionais: se não forem gravados, vêm de G.zone e G.V3.sector
## x = posição no mundo (0…G.W) para o panorâmico, como no JS; null (ou −1) = centro (o `undefined` do JS).
##
## Nomes de sfx e o significado dos argumentos (iguais ao JS):
##   shot(x)        tiro do jogador (limite 45 ms)          eshot(x)    tiro inimigo (60 ms)
##   hit(x, peso)   impacto; peso = tamanho do alvo (2D r/28, 3D s/40, nave-mãe ≈ 5), limitado a 0,6–5;
##                  35 ms (peso > 2: 70 ms, chave separada)
##   block(x)       barreira/escudo (40 ms)                  reflect(x)  tiro refletido (40 ms)
##   missile(x)     míssil (50 ms)                           onda(x)     arma de onda
##   power()        bônus pego                               wave()      nova onda/fase
##   die()          morte do jogador (já inclui boom(2,4))   bomb()      bomba (já inclui boom(3,5))
##   dash(dir)      esquiva; dir = −1 esquerda, 0, +1 direita (o panorâmico vai para o lado da esquiva)
##   charge(x)      carga do raio inimigo (1,1 s)            beam(x)     disparo do raio (0,9 s; 50 ms)
## Cada efeito tem 2–4 variações renderizadas com sementes diferentes (o original sorteia afinação/ruído);
## a variação é sorteada sem repetir a anterior.

var M := {"mode": "", "tr": 0, "bossBpm": 140, "zone": -1, "sector": -1}

const SFX_DIR := "res://assets/sfx/"
const MUS_DIR := "res://assets/music/"
const SR := 48000.0
const HIT_W := [0.6, 1.0, 1.6, 2.5, 3.5, 5.0]
const BOOM_Z := [0.4, 0.6, 0.8, 1.1, 1.5, 2.0, 2.4, 2.8, 3.5]
const TONES := [[300, 120, 0.3, "sine", 0.05], [300, 90, 0.4, "sine", 0.08], [180, 60, 0.6, "sawtooth", 0.06],
	[200, 1200, 1.8, "sine", 0.08], [90, 700, 1.8, "sawtooth", 0.05], [120, 900, 2.2, "sine", 0.1], [60, 500, 2.2, "sawtooth", 0.04]]
# okT do original: chave e intervalo mínimo
const OKT := {"shot": ["shot", 0.045], "eshot": ["eshot", 0.06], "block": ["block", 0.04], "reflect": ["refl", 0.04],
	"missile": ["mis", 0.05], "beam": ["beam", 0.05]}
# temas com introdução (1ª volta com a melodia entrando no compasso 5): arquivo = intro + forma, laço a partir da 2ª volta
const BPM := {"mus_menu": 96, "mus_z0": 122, "mus_z1": 108, "mus_z2": 100, "mus_z3": 138, "mus_s0": 128, "mus_s1": 140, "mus_s2": 116,
	"mus_s0boss": 140, "mus_s1boss": 152, "mus_s2boss": 128, "mus_lat0": 132, "mus_lat1": 126, "mus_lat2": 122, "mus_lat3": 140,
	"mus_latboss": 146}
const INTRO := ["mus_z0", "mus_z1", "mus_z2", "mus_z3", "mus_s0", "mus_s1", "mus_s2", "mus_lat0", "mus_lat1", "mus_lat2", "mus_lat3"]
const NOMES := ["shot", "eshot", "block", "reflect", "missile", "onda", "power", "die", "wave", "bomb", "charge", "beam"]

var _bank := {}          # nome → Array[AudioStream]
var _lastv := {}         # nome → última variação tocada
var _lastT := {}         # okT
var _voices: Array = []  # [{p: AudioStreamPlayer, bus: int, t: float}]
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
func _bus(name: String, send: String) -> int:
	var i := AudioServer.get_bus_index(name)
	if i < 0:
		AudioServer.add_bus()
		i = AudioServer.bus_count - 1
		AudioServer.set_bus_name(i, name)
	AudioServer.set_bus_send(i, send)
	return i

func _setup_buses() -> void:
	# Master: compressor suave (cola efeitos + música, como o compressor geral único do original) + limitador de pico
	var m := 0
	var has_lim := false
	for k in AudioServer.get_bus_effect_count(m):
		if AudioServer.get_bus_effect(m, k) is AudioEffectHardLimiter: has_lim = true
	if not has_lim:
		var c := AudioEffectCompressor.new()
		c.threshold = -6.0; c.ratio = 3.0; c.attack_us = 3000.0; c.release_ms = 250.0; c.gain = 0.0
		AudioServer.add_bus_effect(m, c)
		var l := AudioEffectHardLimiter.new()
		l.ceiling_db = -0.5; l.pre_gain_db = 0.0; l.release = 0.1
		AudioServer.add_bus_effect(m, l)
	_bus_mus = _bus("Musica", "Master")
	_bus_sfx = _bus("Efeitos", "Master")
	vol_changed.call_deferred()
	_nvox = 8 if G.LEVE else 16
	for v in 16:
		var bi := _bus("SfxV%d" % v, "Efeitos")
		if AudioServer.get_bus_effect_count(bi) == 0:
			AudioServer.add_bus_effect(bi, AudioEffectPanner.new())
		var p := AudioStreamPlayer.new()
		p.bus = "SfxV%d" % v
		add_child(p)
		_voices.append({"p": p, "bus": bi, "t": -99.0})

# ======================= banco de amostras =======================
func _load_var(key: String) -> Array:
	var arr: Array = []
	for v in 8:
		var path := SFX_DIR + key + "_%d.ogg" % v
		if not ResourceLoader.exists(path): break
		arr.append(load(path))
	return arr

func _load_bank() -> void:
	for n in NOMES: _bank[n] = _load_var(n)
	for w in HIT_W: _bank["hit_w" + _num(w)] = _load_var("hit_w" + _num(w))
	for z in BOOM_Z: _bank["boom_" + _num(z)] = _load_var("boom_" + _num(z))
	for d: String in ["m1", "0", "p1"]: _bank["dash_" + d] = _load_var("dash_" + d)
	for t in TONES:
		var k := _tone_key(t)
		var path := SFX_DIR + k + ".ogg"
		_bank[k] = [load(path)] if ResourceLoader.exists(path) else []
	for k: String in ["laser_on", "laser_off"]:
		_bank[k] = [load(SFX_DIR + k + ".ogg")] if ResourceLoader.exists(SFX_DIR + k + ".ogg") else []

func _num(v: float) -> String:
	# mesmo formato do JS: 1 → "1", 0.6 → "0.6"
	return str(int(v)) if v == floorf(v) else str(v)

func _tone_key(t: Array) -> String:
	return "tone_%s_%s_%s_%s_%s" % [_num(t[0]), _num(t[1]), _num(t[2]), t[3], _num(t[4])]

func _now() -> float: return _clock

func _okT(k: String, mn: float) -> bool:
	var t := _now()
	if _lastT.has(k) and t - _lastT[k] < mn: return false
	_lastT[k] = t
	return true

func _pick(key: String) -> AudioStream:
	var arr: Array = _bank.get(key, [])
	if arr.is_empty(): return null
	var i := randi() % arr.size()
	if arr.size() > 1 and i == _lastv.get(key, -1): i = (i + 1 + randi() % (arr.size() - 1)) % arr.size()
	_lastv[key] = i
	return arr[i]

## panorâmico do original: clamp((x/W)*2-1, -0.75, 0.75)
func _pan_of(x, lim := 0.75) -> float:
	if x == null or (typeof(x) != TYPE_FLOAT and typeof(x) != TYPE_INT): return 0.0
	if float(x) == -1.0: return 0.0
	return clampf((float(x) / G.W) * 2.0 - 1.0, -lim, lim)

## toca uma amostra numa voz livre (ou rouba a mais antiga), com panorâmico de potência constante
## (o render é o centro de um StereoPanner do Web Audio: −3 dB por canal; aqui o lado forte sobe e o fraco desce como lá)
func _play(st: AudioStream, pan := 0.0, gain := 1.0) -> void:
	if st == null: return
	var best = null
	var bt := 1e9
	for k in _nvox:
		var v: Dictionary = _voices[k]
		if not v.p.playing: best = v; break
		if v.t < bt: bt = v.t; best = v
	var a := (absf(pan) + 1.0) * PI / 4.0
	var strong := sin(a) / 0.70710678
	var weak := cos(a) / 0.70710678
	var eff: AudioEffectPanner = AudioServer.get_bus_effect(best.bus, 0)
	eff.pan = signf(pan) * (1.0 - weak / strong)
	best.p.stop()
	best.p.stream = st
	best.p.volume_db = linear_to_db(maxf(1e-5, strong * gain))
	best.p.play()
	best.t = _now()

# ======================= volumes (20/12/2026) =======================
## G.cfg.volM / volS (0–1) → barramentos Musica / Efeitos. 1,0 = +7 dB sobre o nível antigo (o geral estava baixo;
## o limitador do Master segura os picos). Padrão 0,8.
const VOL_MAX_DB := 7.0
func vol_changed() -> void:
	for par in [[_bus_mus, "volM"], [_bus_sfx, "volS"]]:
		if par[0] < 0: continue
		var v := clampf(float(G.cfg.get(par[1], 0.8)), 0.0, 1.0)
		AudioServer.set_bus_mute(par[0], v <= 0.001)
		AudioServer.set_bus_volume_db(par[0], VOL_MAX_DB + linear_to_db(maxf(0.001, v * v)))

# ======================= sons dos menus (20/12/2026) =======================
var _ui_p: AudioStreamPlayer
var _ui_st := {}
var _ui_t := 0.0
## n: "move" (trocar de opção) | "ok" (escolher) | "back" (voltar)
func ui(n: String) -> void:
	if not G.cfg.get("sound", true): return
	var agora := Time.get_ticks_msec() / 1000.0
	# o foco muda sozinho logo depois de escolher/voltar: não toca o "move" por cima
	if n == "move" and agora - _ui_t < 0.22: return
	if n != "move": _ui_t = agora
	if _ui_p == null:
		_ui_p = AudioStreamPlayer.new(); _ui_p.volume_db = -9.0; _ui_p.bus = "Efeitos"; add_child(_ui_p)
		for k in ["move", "ok", "back"]: _ui_st[k] = load("res://assets/ui/ui_" + k + ".wav")
	if not _ui_st.has(n): return
	_ui_p.stream = _ui_st[n]; _ui_p.play()

# ======================= efeitos =======================
func sfx(n: String, a = null, b = 1.0) -> void:
	if not G.cfg.get("sound", true): return
	match n:
		"hit":
			var w := clampf(float(b if b != null else 1.0), 0.6, 5.0)
			if not (_okT("hitH", 0.07) if w > 2 else _okT("hit", 0.035)): return
			# variação do peso mais próxima (escala logarítmica)
			var bw: float = HIT_W[0]
			for h in HIT_W:
				if absf(log(h / w)) < absf(log(bw / w)): bw = h
			_play(_pick("hit_w" + _num(bw)), _pan_of(a))
		"dash":
			var d := 0.0 if a == null else float(a)
			_play(_pick("dash_" + ("m1" if d < -0.5 else "p1" if d > 0.5 else "0")), 0.0)
		"shoot": sfx("shot", a, b)
		_:
			if OKT.has(n) and not _okT(OKT[n][0], OKT[n][1]): return
			if not _bank.has(n):
				push_warning("Snd.sfx: efeito desconhecido " + n)
				return
			var centro := n in ["power", "die", "wave", "bomb"]
			_play(_pick(n), 0.0 if centro else _pan_of(a))

func boom(tam: float, x = null) -> void:
	if not G.cfg.get("sound", true): return
	if tam < 1.2 and not _okT("boom", 0.03): return
	var z := minf(tam, 3.5)
	var bz: float = BOOM_Z[0]
	for q in BOOM_Z:
		if absf(log(q / z)) < absf(log(bz / z)): bz = q
	# volume do original 0,6/(1+0,45·z): corrige a diferença entre o tamanho pedido e o renderizado
	var g := (1.0 + 0.45 * bz) / (1.0 + 0.45 * z)
	_play(_pick("boom_" + _num(bz)), _pan_of(x), g)

func tone(f1: float, f2: float, dur: float, type := "sine", vol := 0.1) -> void:
	if not G.cfg.get("sound", true): return
	var best: Array = TONES[0]
	var bd := 1e9
	for t in TONES:
		var d: float = absf(log(float(t[0]) / f1)) + absf(log(float(t[1]) / f2)) + absf(float(t[2]) - dur) + (0.0 if t[3] == type else 2.0)
		if d < bd: bd = d; best = t
	_play(_pick(_tone_key(best)), 0.0, vol / float(best[4]))

# ======================= laser contínuo =======================
var _lz: AudioStreamPlayer
var _lz_on := false
var _lz_g := 0.0     # ganho atual (0–1 = nível do original 0,055)
var _lz_pitch := 1.0

func _setup_laser() -> void:
	_lz = AudioStreamPlayer.new()
	_lz.bus = "Efeitos"
	var p := SFX_DIR + "laser_loop.ogg"
	if ResourceLoader.exists(p):
		var st = load(p)
		if st is AudioStreamOggVorbis: st.loop = true; st.loop_offset = 0.0
		_lz.stream = st
	_lz.volume_db = -80.0
	add_child(_lz)

func set_laser(on: bool) -> void:
	on = on and G.cfg.get("sound", true)
	if on == _lz_on: return
	_lz_on = on
	if on:
		_lz_pitch = 0.55   # ignição: afinação sobe de 55% ao normal (setTargetAtTime 0,05 s)
		if not _lz.playing and _lz.stream: _lz.play(randf() * 9.0)
		_play(_pick("laser_on"), 0.0)
	else:
		if G.cfg.get("sound", true): _play(_pick("laser_off"), 0.0)

# ======================= jatos (um por jogador) =======================
var _eng: Array = []   # [{ps: [idle, fast, boost], bus, g, spd, bo, pan, tg, tspd, tbo, tpan}]

func _setup_engines() -> void:
	var sts := []
	for k in ["idle", "fast", "boost"]:
		var p: String = SFX_DIR + "engine_" + str(k) + ".ogg"
		var st = load(p) if ResourceLoader.exists(p) else null
		if st is AudioStreamOggVorbis: st.loop = true; st.loop_offset = 0.0
		sts.append(st)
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
	var spd := clampf(float(vel if vel != null else 0.0), 0.0, 1.0)
	var bo := clampf(float(imp if imp != null else 0.0), 0.0, 1.0)
	e.tg = 1.0 if (on and G.cfg.get("sound", true) and not G.LEVE) else 0.0
	e.tspd = spd; e.tbo = bo
	if x != null: e.tpan = clampf((float(x) / G.W) * 2.0 - 1.0, -0.6, 0.6)

func engines_off() -> void:
	for i in _eng.size(): set_engine(i, false)

# ======================= música =======================
var _mp: Array = []        # dois tocadores (troca com fade)
var _cur := 0              # índice do tocador atual
var _mus_on := true        # musicStart/Stop
var _key := ""             # identidade do tema atual (modo|arquivo|bpm), como M.mode/M.th.nome/M.th.bpm
var _file := ""
var _fade := [1.0, 0.0]    # ganho atual de cada tocador
var _tgt := [1.0, 0.0]     # alvo
var _rate := [0.0, 0.0]    # constante de tempo do fade
var _mus_cache := {}
var _boss_bpm := 140.0     # andamento fixado no music_mode("boss") (no original M.th só muda no musicMode)
var _run := 1.0            # ganho de parada (music_stop desce a 0 e pausa)

func _setup_music() -> void:
	for k in 2:
		var p := AudioStreamPlayer.new()
		p.bus = "Musica"
		p.volume_db = -80.0
		add_child(p)
		_mp.append(p)

func _mus_stream(name: String) -> AudioStream:
	if _mus_cache.has(name): return _mus_cache[name]
	var path := MUS_DIR + name + ".ogg"
	if not ResourceLoader.exists(path):
		push_warning("Snd: música ausente " + path)
		return null
	var st = load(path)
	if st is AudioStreamOggVorbis:
		st.loop = true
		var bpm := 140.0 if name.begins_with("mus_boss_tr") else float(BPM.get(name, 120))
		# 1ª volta (intro) = 256 semicolcheias; o laço volta para o compasso 1 da 2ª volta
		st.loop_offset = round(3840.0 / bpm * SR) / SR if name in INTRO else 0.0
	_mus_cache[name] = st
	return st

## themeFor(m) do original → [arquivo, pitch_scale, chave de identidade]
func _theme_for(m: String, boss_bpm := -1.0) -> Array:
	var zone: int = M.zone if M.zone >= 0 else int(G.zone)
	var sector: int = M.sector if M.sector >= 0 else int(G.V3.get("sector", 0))
	match m:
		"menu": return ["mus_menu", 1.0, "menu|96"]
		"play": return ["mus_z%d" % posmod(zone, 4), 1.0, "play|z%d" % posmod(zone, 4)]
		"boss":
			# nave-mãe 2D: tom M.tr e andamento M.bossBpm. Renders em 140 bpm, tr −8…7; o andamento vem do pitch_scale
			# (bpm/140) e o arquivo é escolhido com o tom compensado: sobra no máximo ±0,5 semitom no tom absoluto.
			var bpm := float(M.bossBpm) if boss_bpm < 0.0 else boss_bpm
			var ps := bpm / 140.0
			var d := 12.0 * log(ps) / log(2.0)
			var tr := clampi(int(M.tr) - int(round(d)), -8, 7)
			return ["mus_boss_tr%d" % tr, ps, "boss|%d" % int(bpm)]
		"lat": return ["mus_lat%d" % posmod(zone, 4), 1.0, "lat|%d" % posmod(zone, 4)]
		"latboss": return ["mus_latboss", 1.0, "latboss"]
		"boss3d": return ["mus_s%dboss" % posmod(sector, 3), 1.0, "boss3d|%d" % posmod(sector, 3)]
	return ["mus_s%d" % posmod(sector, 3), 1.0, "%s|s%d" % [m, posmod(sector, 3)]]

func music_mode(m := "") -> void:
	var th := _theme_for(m)
	if th[2] == _key: return
	_key = th[2]; M.mode = m
	_boss_bpm = float(M.bossBpm)
	_switch(th[0], th[1], 0.0, 0.25)
	if m == "menu" and not _mus_on: music_start()   # no original o menu voltava mudo depois de sair pela pausa até o próximo clique

## troca de tema: o novo começa do compasso 1 na hora (como M.step=0); o antigo some em `fade` s (as caudas do original)
func _switch(file: String, ps: float, pos: float, fade: float) -> void:
	var st := _mus_stream(file)
	_file = file
	var old := _cur
	_cur = 1 - _cur
	_tgt[old] = 0.0; _rate[old] = fade / 3.0
	var p: AudioStreamPlayer = _mp[_cur]
	p.stop()
	p.stream = st
	p.pitch_scale = ps
	# entrada: 3 ms no começo do tema (o arquivo já começa do silêncio); na troca de tom no meio, cruza em `fade`
	_fade[_cur] = 0.0; _tgt[_cur] = 1.0; _rate[_cur] = (fade if pos > 0.0 else 0.003) / 3.0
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

## para (pausa) com 40 ms de saída para não estalar; music_start continua do mesmo ponto (como M.step no original)
func music_stop() -> void:
	if not _mus_on: return
	_mus_on = false

# ======================= por quadro: fades e alvos =======================
func _process(dt: float) -> void:
	_clock += dt
	if _nvox != (8 if G.LEVE else 16):
		_nvox = 8 if G.LEVE else 16
		for k in range(_nvox, 16): _voices[k].p.stop()
	# música ligada/desligada (musBus 0,55 ↔ 0, setTargetAtTime 0,1 s; o 0,55 já está no render)
	var mt := 1.0 if G.cfg.get("music", true) else 0.0
	_mus_vol += (mt - _mus_vol) * (1.0 - exp(-dt / 0.1))
	if not _mus_on and _run > 0.0:
		_run *= exp(-dt / 0.012)
		if _run < 0.002:
			_run = 0.0
			for p in _mp: p.stream_paused = true
	for k in 2:
		var p: AudioStreamPlayer = _mp[k]
		if _fade[k] != _tgt[k] and not p.stream_paused:
			_fade[k] = _tgt[k] + (_fade[k] - _tgt[k]) * exp(-dt / maxf(0.001, _rate[k]))
			if absf(_fade[k] - _tgt[k]) < 0.001:
				_fade[k] = _tgt[k]
				if _tgt[k] == 0.0: p.stop()
		p.volume_db = linear_to_db(maxf(1e-5, _fade[k] * _mus_vol * _run))
	# nave-mãe: o original lê M.tr a cada semicolcheia — se mudar com o tema tocando, troca o arquivo no mesmo ponto
	if M.mode == "boss" and _mus_on and _mp[_cur].playing:
		var th := _theme_for("boss", _boss_bpm)
		if th[0] != _file:
			_switch(th[0], th[1], _mp[_cur].get_playback_position(), 0.03)
	# laser: ganho tc 0,015 s ao ligar / 0,04 s ao desligar; afinação tc 0,05 s
	if _lz.stream:
		var lt := 1.0 if _lz_on else 0.0
		_lz_g += (lt - _lz_g) * (1.0 - exp(-dt / (0.015 if _lz_on else 0.04)))
		_lz_pitch += (1.0 - _lz_pitch) * (1.0 - exp(-dt / 0.05))
		_lz.pitch_scale = clampf(_lz_pitch, 0.5, 1.0)
		_lz.volume_db = linear_to_db(maxf(1e-5, _lz_g))
		if not _lz_on and _lz_g < 0.001 and _lz.playing: _lz.stop()
	# jatos: ganho tc 0,08 (0,12 ao desligar), timbre tc 0,08, panorâmico tc 0,05 — mistura de 3 laços estáveis
	for e in _eng:
		e.g += (e.tg - e.g) * (1.0 - exp(-dt / (0.08 if e.tg > 0 else 0.12)))
		e.spd += (e.tspd - e.spd) * (1.0 - exp(-dt / 0.08))
		e.bo += (e.tbo - e.bo) * (1.0 - exp(-dt / 0.08))
		e.pan += (e.tpan - e.pan) * (1.0 - exp(-dt / 0.05))
		var w := [(1.0 - e.spd) * (1.0 - e.bo), e.spd * (1.0 - e.bo), e.bo]
		var eff: AudioEffectPanner = AudioServer.get_bus_effect(e.bus, 0)
		eff.pan = e.pan
		for k in 3:
			var p: AudioStreamPlayer = e.ps[k]
			if p.stream == null: continue
			var v: float = e.g * w[k]
			if v > 0.0005:
				if not p.playing: p.play(randf() * 3.9)
				p.volume_db = linear_to_db(v)
			elif p.playing:
				p.stop()
