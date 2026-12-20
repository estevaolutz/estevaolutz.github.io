extends Node2D
## Cena de teste do agente NEON: todas as formas SH em grade, partículas, textos e recursos do Cx.
## xvfb-run -a godot --rendering-method gl_compatibility --resolution 1600x900 res://tools/neon_test.tscn -- --shot=/tmp/neon.png --frames=30

const COLS := {"player":"player","crabA":"crab","crabB":"crab2","diver":"diver","zig":"zig","gunner":"gun","mine":"mine",
	"tank":"tank","split":"split","head":"serp","seg":"serp","lzr":"lzr","boss":"boss","colmeia":"diver","fortaleza":"tank",
	"arraia":"gun","drone":"player","missile":"flame","ring":"beam","hexa":"split","cometa":"cometa","orbitador":"orbitador",
	"fantasma":"fantasma","medusa":"medusa","espelho":"espelho","helice":"helice","barco":"barco","mineradora":"rocha","hidra":"medusa"}

var _shot := ""
var _frames := 30
var _nf := 0
var t := 0.0
var _bench := 0
var _us := 0
var _cnt := 0

func _ready() -> void:
	G.ci = self
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--shot="): _shot = a.substr(7)
		elif a.begins_with("--frames="): _frames = int(a.substr(9))
		elif a == "--leve": G.LEVE = true
		elif a.begins_with("--glow="): G.cfg.glow = float(a.substr(7))
		elif a == "--nocache": Neon.cache_on = false
		elif a == "--mb": _mb()
		elif a.begins_with("--dumpsh="):
			var f := FileAccess.open(a.substr(9), FileAccess.WRITE)
			f.store_string(JSON.stringify({"SH": Neon.SH, "C": Neon.C}))
		elif a.begins_with("--bench="): _bench = int(a.substr(8))
		elif a.begins_with("--line="): G.cfg.line = float(a.substr(7))
		elif a.begins_with("--th="): $Env.environment.glow_hdr_threshold = float(a.substr(5))
		elif a.begins_with("--hs="): $Env.environment.glow_hdr_scale = float(a.substr(5))
		elif a.begins_with("--gi="): $Env.environment.glow_intensity = float(a.substr(5))
		elif a.begins_with("--noglow"): $Env.environment.glow_enabled = false
	Neon.shatter(Neon.SH.diver, 1350, 760, 40, 0.3, Neon.C.diver, 0, 0)
	Neon.spark(1500, 760, Neon.C.player, 12)

func _process(dt: float) -> void:
	t += dt
	if _nf < 12: Neon.updateFx(1.0 / 60.0)
	queue_redraw()

func _draw() -> void:
	var t0 := Time.get_ticks_usec()
	Cx.reset()
	Cx.fill_screen("#000")
	if _bench > 0:
		# carga parecida com uma onda cheia: N naves (neon_sh girando) + N tiros (neon de 1 segmento)
		var ks := Neon.SH.keys()
		for i in _bench:
			var x := 40.0 + (i * 53) % 1520; var y := 40.0 + ((i * 97) % 800)
			Neon.neon_sh(Neon.C.crab, 2.5, Neon.SH[ks[i % ks.size()]], x, y, 26.0, t + i, 1.0)
		var t1 := Time.get_ticks_usec()
		for i in _bench:
			var x := 40.0 + (i * 53) % 1520; var y := 40.0 + ((i * 97) % 800)
			Neon.neon(Neon.C.ebul, 3, func(): Cx.move_to(x + 20, y); Cx.line_to(x + 20, y + 14))
		var t2 := Time.get_ticks_usec()
		var pr := Neon._profile(3.0, 1.0)
		for i in _bench:
			Cx.begin_path(); Cx.move_to(100, 100); Cx.line_to(100, 114)
		var t3 := Time.get_ticks_usec()
		for i in _bench:
			Cx.begin_path(); Cx.move_to(100, 100); Cx.line_to(100, 114); Cx.stroke_profile(Neon.C.ebul, pr[0], pr[1])
		var t4 := Time.get_ticks_usec()
		for i in _bench:
			Cx.begin_path(); Cx.move_to(100, 100); Cx.line_to(100, 114); Cx.stroke(Color.WHITE, 1.0)
		var t5 := Time.get_ticks_usec()
		print("BENCH formas %d µs, tiros %d µs | caminho %d, perfil %d, núcleo %d" % [t1 - t0, t2 - t1, t3 - t2, t4 - t3, t5 - t4])
		return
	var keys := Neon.SH.keys()
	var i := 0
	for k in keys:
		var cx := 90.0 + (i % 10) * 150.0
		var cy := 80.0 + int(i / 10) * 170.0
		var r := 46.0 if k != "boss" and k != "mineradora" and k != "hidra" else 58.0
		Neon.neon_sh(Neon.C[COLS.get(k, "player")], 2.5 if r < 50 else 3.0, Neon.SH[k], cx, cy, r, 0.0, 1.0)
		Neon.glow_text(k, cx, cy + 70, 13, "#9ffcff", "center")
		i += 1
	# partículas e anéis (mesmo desenho do draw() do original, linha 1879)
	for p in G.parts:
		var c: float = cos(p.a) * p.len / 2; var s: float = sin(p.a) * p.len / 2
		Cx.begin_path(); Cx.move_to(p.x - c, p.y - s); Cx.line_to(p.x + c, p.y + s)
		if not G.LEVE:
			Cx.alpha = maxf(0, p.life) * 0.25 * minf(1, G.cfg.glow); Cx.stroke(p.col, 9 * G.cfg.line)
		Cx.alpha = maxf(0, p.life); Cx.stroke(p.col, 2.5 * G.cfg.line)
	Cx.alpha = 1; Cx.begin_path()
	for r in G.rings: Neon.neon(r.col, 2, func(): Cx.arc(r.x, r.y, r.r, 0, TAU), maxf(0, minf(1, r.life)))
	# textos
	Neon.glow_text("PATRULHA NEON", 800, 560, 64, "#ff3df2", "center")
	Neon.glow_text("ONDA 12", 800, 625, 28, "#29f3ff", "center", true)
	Neon.glow_text("RECORDE 004520", 40, 870, 18, "#ffe14a", "left")
	Neon.glow_text("×3", 1560, 870, 22, "#6cff5a", "right")
	# recursos do Cx: arco ccw, elipse parcial (onda), curva quadrática, recorte, fill
	Neon.neon("#00ffb3", 3.5, func(): Cx.ellipse(200, 760, 40, 18, PI / 2, -PI * 0.5 - 0.9, -PI * 0.5 + 0.9))
	Neon.neon("#ffffff", 3, func(): Cx.move_to(280, 740); Cx.quadratic_curve_to(330, 800, 380, 740))
	Neon.neon("#ff8a2a", 2, func(): Cx.move_to(470, 760); Cx.arc(440, 760, 30, 0, PI * 1.5, true))
	Cx.save(); Cx.begin_path(); Cx.arc(580, 760, 40, 0, TAU); Cx.clip()
	Neon.neon("#29f3ff", 2, func():
		for k in [-1, 0, 1]: Cx.move_to(520, 760 + k * 20 + sin(t) * 10); Cx.line_to(640, 760 + k * 20 - 15))
	Cx.restore()
	Neon.neon("#29f3ff", 2, func(): Cx.move_to(620, 760); Cx.arc(580, 760, 40, 0, TAU), 0.5)
	Cx.alpha = 0.85; Cx.fill_rect(680, 750, 130, 6, "#ffe14a"); Cx.alpha = 0.3; Cx.fill_rect(680, 750, 180, 6, "#ffe14a"); Cx.alpha = 1.0
	Cx.save(); Cx.translate(950, 760); Cx.rotate(t); Cx.begin_path(); Cx.rect(-20, -20, 40, 40); Cx.fill("rgba(255,61,242,0.4)"); Cx.restore()
	Cx.shadow_blur = 10; Cx.fill_rect(1030, 750, 12, 5, "#ff3b4e"); Cx.shadow_blur = 0
	Neon.neon(Neon.C.beam, 6, func(): Cx.move_to(1100, 700); Cx.line_to(1100, 830))

func _physics_process(_dt: float) -> void:
	if _shot == "": return
	_nf += 1
	if _nf == _frames:
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(_shot)
		get_tree().quit()

func _mb() -> void:
	for nm in ["boss", "crabA"]:
		var sh = Neon.SH[nm]
		var t0 := Time.get_ticks_usec()
		for i in 1000: var _k = [sh.hash(), 26.0, "#ff3df2", 2.5, 1.0, 1.0, false].hash()
		print("MB chave %s: %.2f us" % [nm, (Time.get_ticks_usec() - t0) / 1000.0])
