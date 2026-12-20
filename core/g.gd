extends Node
## Estado global do jogo (autoload "G"). Espelha as variáveis globais do index.html original,
## com OS MESMOS NOMES, para que cada módulo possa ser portado linha a linha.
## Regra: estado usado por mais de um módulo mora aqui. Estado só de um módulo fica
## como `static var` dentro do próprio módulo.

# ---------- tela ----------
var H := 900.0           # altura do mundo: 900; no celular deitado (toque) fica menor = tudo maior (20/12/2026)
var W := 1600.0          # largura do mundo (altura fixa 900; muda com a tela)
var S := 1.0             # escala (sempre 1 no Godot: o stretch keep_height já entrega 900 de altura)
var LEVE := false        # modo leve (aparelho fraco)
var ci: CanvasItem       # o nó onde tudo é desenhado (Stage). Use G.ci.draw_* (ou as funções do Neon).

# ---------- persistência e ajustes (cfg do original) ----------
var cfg := {"glow": 1.0, "line": 1.0, "easy": false, "sound": true, "music": true, "perf": "auto"}
var hi := 0
var state := "menu"      # menu | play | pause | over | cont

# ---------- tempo e efeitos de tela ----------
var time := 0.0
var shake := 0.0
var flash := 0.0

# ---------- partida ----------
var bannerCol := "#ff3df2"
var P: Dictionary = {}           # jogador da vez (aponta para um item de PL)
var PL: Array = []               # jogadores (Dictionary)
var NP := 1                      # nº de jogadores
const PCOL := ["#29f3ff", "#ff6bd6"]
var want := [{"dash": 0, "bomb": false}, {"dash": 0, "bomb": false}]
var bul: Array = []              # tiros do jogador
var ebul: Array = []             # tiros inimigos
var ens: Array = []              # inimigos (inclui naves-mãe)
var parts: Array = []            # partículas
var rings: Array = []            # anéis de explosão
var pows: Array = []             # bônus caindo
var texts: Array = []            # letreiros flutuantes
var ghosts: Array = []           # rastros
var form = null                  # formação (crab) ou null
var score := 0
var lives := 0
var wave := 0
var waveQ: Array = []
var waveT := 0.0
var banner := 0.0
var bannerTxt := ""
var bannerSub := ""
var overT := 0.0
var conts := 0
var contUsed := 0
var stT := 0.0
const OUT := 1e9
const VIDAS_F := 5

# ---------- zonas 2D ----------
var zone := 0
var bgRocks: Array = []
var cany = null
var nebFlash := 0.0
var nebBolt = null
var stars: Array = []            # 3 camadas de {x (0..1), y}

# ---------- fases especiais ----------
var LT := {"on": false}          # travessia lateral (módulo Lat)
var V3 := {"on": false}          # setor 3D (módulo S3)
var portal = null                # portal 2D (null ou Dictionary)

# ---------- utilidades do original ----------
func D() -> float: return 0.65 if cfg.easy else 1.0
func SPLIT() -> bool: return cfg.easy and NP == 2
func slotX(i: int) -> float: return W / 2.0 if NP == 1 else W * (0.64 if i else 0.36)
func anyAlive() -> bool:
	if lives <= 0: return false
	for p in PL:
		if not p.get("gone", 0): return true
	return false
func zoneOf(n: int) -> int: return int(floor((max(1, n) - 1) / 15.0))

func rnd(a: float = 1.0, b = null) -> float:
	## Math.random() * a   ou   a + random*(b-a)
	if b == null: return randf() * a
	return a + randf() * (float(b) - a)

func _ready() -> void:
	randomize()
	for l in 3:
		var n: int = [110, 55, 26][l]
		var arr := []
		for i in n: arr.append({"x": randf(), "y": randf() * H})
		stars.append(arr)
	Save.load_all()
