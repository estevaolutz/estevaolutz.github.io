extends Node
## Estado global compartilhado (autoload "G"). Mesmos nomes das variáveis do script principal do original.

static var W := 1280.0          # largura da tela em px "CSS" (innerWidth do original)
static var H := 720.0           # altura (innerHeight)
static var NOW := 0.0           # segundos (performance.now()/1000)
static var dt_ := 1.0 / 60.0
static var mode := "menu"       # menu | select | race | results | builder
static var race = null          # Dictionary da corrida atual (ou null)
static var raceDef = null
static var paused := false
static var sound := 1
static var volM := 7
static var volF := 7
static var music := true
static var champ = null
static var demoI := 0
static var selIdx := 0
static var saved: Array = []    # pistas salvas (cf_pistas)
static var records := {}        # cf_rec
static var cfg := {players=1, ai=5, laps=3, diff=1, auto=0, gm='race', ship1=0, ship2=3, cock=[0, 0], perf='auto'}
static var LEVE := false        # modo gráfico leve (Android barato)
static var ISTOUCH := false
static var main: Node = null

static func allTracks() -> Array:
	var out := []
	for p in Trk.PRESETS:
		var d: Dictionary = p.duplicate(); d.preset = 1; out.append(d)
	for i in saved.size():
		var d: Dictionary = saved[i].duplicate(); d.saved = i; out.append(d)
	return out

static func load_all() -> void:
	saved = Save.get_v("cf_pistas", [])
	var c = Save.get_v("cf_cfg", {})
	if c is Dictionary:
		for k in c: cfg[k] = c[k]
	if not Save.get_v("cf_mig_auto", 0):
		cfg.auto = 0; Save.set_v("cf_cfg", cfg); Save.set_v("cf_mig_auto", 1)
	records = Save.get_v("cf_rec", {})
	sound = int(Save.get_v("cf_snd", 1))
	volM = int(Save.get_v("cf_vm", 7 if Save.get_v("cf_mus", 1) else 0)); volF = int(Save.get_v("cf_vf", 7)); music = volM > 0
	demoI = randi() % 5
	_apply_perf()

static func _apply_perf() -> void:
	var p: String = str(cfg.get("perf", "auto"))
	if p == "leve": LEVE = true
	elif p == "completo": LEVE = false
	else: LEVE = OS.has_feature("mobile")
