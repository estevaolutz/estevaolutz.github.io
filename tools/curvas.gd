extends SceneTree
## Curvas de cada pista: quanto a nave consegue segurar. godot --headless --path . -s tools/curvas.gd
## margem = aceleração lateral máxima / força para fora, a 125 m/s (cruzeiro) e 150 (turbo). < 1 = empurra para a mureta.
func _init() -> void: _run.call_deferred()
func _run() -> void:
	var Trk = load("res://core/track.gd"); var Race = load("res://game/race.gd")
	var amax: float = Race.LAT * sin(Race.BANKMAX)
	Trk = load("res://core/track.gd")
	for p in Trk.PRESETS:
		var T = Trk.buildTrack(p.pieces); var N: int = T.N; var K := []; for i0 in N: K.append(T.K[i0] * Race.cenK(T.K[i0], T.B[i0]) / Race.CENT)     # curvatura que sobra depois da ajuda da inclinação
		var out := []; var i := 0; var tot := 0; var bad := 0
		while i < N:
			var k: float = K[i]
			if absf(k) < .002: i += 1; continue
			var j := i; var a := 0.0; var mx := 0.0; var sg := signf(k)
			while j < N and signf(K[j]) == sg and absf(K[j]) >= .002: a += absf(K[j]) * T.ds; mx = maxf(mx, absf(K[j])); j += 1
			var L: float = (j - i) * T.ds; tot += j - i
			for q in range(i, j): if absf(K[q]) * 125.0 * 125.0 * Race.CENT > amax * .8: bad += 1
			if L > 60: out.append("%4d m %5.1f s %4.0f° R%4.0f vseg %3.0f" % [L, L / 115.0, rad_to_deg(a), 1 / mx, sqrt(amax / Race.CENT / mx)])
			i = j
		print("== %s  %.1f km  em curva %d%%  sem folga a 125 m/s %d%%" % [p.name, T.L / 1000, 100 * tot / N, 100 * bad / N])
		for o in out: print("   ", o)
	quit()
