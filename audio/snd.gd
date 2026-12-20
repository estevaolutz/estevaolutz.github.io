extends Node
## Som (autoload "Snd"). Stub do esqueleto — o agente de ÁUDIO substitui.
## API usada pelos outros módulos (nomes iguais aos do original):
##   Snd.sfx(nome: String, x := -1.0, peso := 1.0)   # x = posição no mundo (panorâmico); -1 = centro
##   Snd.boom(tam: float, x := -1.0)                    # explosão
##   Snd.music_mode(modo: String)                       # como musicMode() do original
##   Snd.set_laser(on: bool)
##   Snd.set_engine(i: int, on: bool, vel: float, imp: float, x: float)
##   Snd.engines_off()
##   Snd.music_start() / Snd.music_stop()
## Nomes de sfx do original: shoot, eshoot, hit, block, pow, die, bomb, missile, wave, dash, charge, beam,
## shield, mine, life, boss, warp ... (o agente de áudio documenta a lista completa)

var M := {"mode": "menu", "tr": 0, "bossBpm": 140, "zone": 0, "sector": 0}

func sfx(_n: String, _x := -1.0, _peso := 1.0) -> void: pass
func boom(_tam: float, _x := -1.0) -> void: pass
func music_mode(_m := "") -> void: pass
func music_start() -> void: pass
func music_stop() -> void: pass
func set_laser(_on: bool) -> void: pass
func set_engine(_i: int, _on: bool, _v := 0.0, _imp := 0.0, _x := 0.0) -> void: pass
func engines_off() -> void: pass
