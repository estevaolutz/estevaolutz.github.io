extends Node
## Estado global compartilhado (autoload "G"). Mesmos nomes das variáveis do script principal do original.

static var W := 1280.0          # largura da tela em px "CSS" (innerWidth do original)
static var H := 720.0           # altura (innerHeight)
static var NOW := 0.0           # segundos (performance.now()/1000)
static var dt_ := 1.0 / 60.0
static var mode := "menu"       # menu | select | race | results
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
static var records := {}        # cf_rec
static var cfg := {players=1, ai=5, laps=3, diff=1, auto=0, gm='race', ship1=0, ship2=3, col1=0, col2=1, cock=[0, 0], perf='auto', dir='tilt', sens=1, tauto=1}      # dir, sens e tauto: só no celular sem joystick
static var LEVE := false        # modo gráfico leve (Android barato)
static var SL := 0.0            # recorte da câmera do celular: margem à esquerda e à direita
static var SR := 0.0
static var ISTOUCH := false
static var main: Node = null

static func allTracks() -> Array:
	var out := []
	for p in Trk.PRESETS:
		var d: Dictionary = p.duplicate(); d.preset = 1; out.append(d)
	return out

static func load_all() -> void:
	var c = Save.get_v("cf_cfg", {})
	if c is Dictionary:
		for k in c: cfg[k] = c[k]
	if not Save.get_v("cf_mig_auto", 0):
		cfg.auto = 0; Save.set_v("cf_cfg", cfg); Save.set_v("cf_mig_auto", 1)
	records = Save.get_v("cf_rec", {})
	sound = int(Save.get_v("cf_snd", 1))
	volM = int(Save.get_v("cf_vm", 7 if Save.get_v("cf_mus", 1) else 0)); volF = int(Save.get_v("cf_vf", 7)); music = volM > 0
	demoI = randi() % Trk.PRESETS.size()
	_apply_perf()

## recordes separados por número de voltas (22/12/2026). Os antigos, sem o número na chave, valem só para as voltas em que foram feitos
static func rec_key(def: Dictionary, gm: String, laps: int) -> String: return _rec_old(def, gm) + '|v' + str(laps)
static func _rec_old(def: Dictionary, gm: String) -> String: return def.name + '|' + ",".join(def.pieces) + ('|tt' if gm == 'tt' else '')
static func rec_get(def: Dictionary, gm: String, laps: int):
	var n = records.get(rec_key(def, gm, laps)); var o = records.get(_rec_old(def, gm))
	if n == null and def.has("antes"): n = records.get(rec_key({name=def.antes, pieces=def.pieces}, gm, laps))      # pista que mudou de nome
	if o is Dictionary and int(o.get("laps", -1)) == laps and (n == null or o.t < n.t): return o
	return n

## dificuldade em vigor (o Desafio da semana é sempre Normal)
static func dif() -> int: return 1 if race != null and race.get('des') != null else int(cfg.diff)

static func _apply_perf() -> void: Q.apply()
