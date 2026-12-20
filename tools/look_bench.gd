extends Node2D
## Mede o custo (CPU) do acabamento do Look numa cena fixa: 1 nave, 40 tiros do jogador, 50 tiros inimigos,
## 4 bônus, 12 inimigos. Cada linha "old" é o desenho original equivalente.
## godot --headless res://tools/look_bench.tscn
var fr := 0
var acc := {}
func _ready() -> void:
	G.ci = self
func _process(_d: float) -> void:
	queue_redraw()
	fr += 1
	if fr > 130:
		for k in acc: print("LOOKBENCH %s: %.3f ms" % [k, acc[k] / 120.0 / 1000.0])
		get_tree().quit()
func _draw() -> void:
	_bench()
func _t(k: String, f: Callable) -> void:
	var t := Time.get_ticks_usec()
	f.call()
	if fr > 10: acc[k] = acc.get(k, 0.0) + Time.get_ticks_usec() - t
func _bench() -> void:
	Cx.reset()
	G.time = fr / 60.0
	var P := {"idx": 0, "col": "#29f3ff", "x": 500.0, "y": 700.0, "vx": 300.0, "vy": -200.0, "r": 30.0, "rot": 0.2, "inv": 0.0, "dash": 0.0}
	var pb := []
	for i in 40: pb.append({"t": "b", "x": 300.0 + i * 10, "y": 100.0 + i * 12, "vx": 0.0, "vy": -1150.0})
	var eb := []
	for i in 50: eb.append({"x": 100.0 + i * 15, "y": 200.0 + i * 8, "vx": 30.0, "vy": 320.0})
	var ens := []
	for i in 12: ens.append({"type": ["crab", "gunner", "tank", "diver"][i % 4], "x": 100.0 + i * 60, "y": 300.0, "r": 28.0, "t": fr / 60.0, "rot": 0.0, "col": "#ff3df2", "vx": 100.0, "vy": 300.0, "fire": 0.2 - fr * 0.001, "sh": Neon.SH.crabA})
	_t("old player", func():
		Neon.neon(Neon.C.flame, 2.5, func(): Cx.move_to(495, 725); Cx.line_to(500, 750); Cx.line_to(505, 725))
		Neon.neon_sh(P.col, 3, Neon.SH.player, P.x, P.y, P.r, P.rot))
	_t("new player", func(): Look.player(P, false))
	_t("old pbul", func():
		Neon.neon(Neon.C.pbul, 3, func():
			for b in pb: Cx.move_to(b.x, b.y); Cx.line_to(b.x, b.y + 22)))
	_t("new pbul", func(): Look.player_bullets(pb, Neon.C.pbul, Neon.C.player))
	_t("old ebul", func():
		Neon.neon(Neon.C.ebul, 2.5, func():
			for b in eb: Cx.move_to(b.x + 7, b.y); Cx.arc(b.x, b.y, 7, 0, TAU)))
	_t("new ebul", func(): Look.enemy_bullets(eb))
	_t("old pows x4", func():
		for i in 4:
			Neon.neon_sh("#ffe14a", 2.5, Neon.SH.ring, 100 + i * 80, 600, 22, 0.0)
			Neon.glow_text("R", 100 + i * 80, 601, 22, "#ffe14a", "center"))
	_t("new pows x4", func():
		for i in 4: Look.powerup({"t": fr / 60.0 + i, "x": 100.0 + i * 80, "y": 600.0, "k": "R"}, "#ffe14a"))
	_t("enemy extras x12", func():
		for e in ens: Look.enemy(e))
