extends RefCounted
## o que se vê através da pista? Anda com a câmera da corrida a cada 12 m, nas pistas todas, e para cada caixa atrás do próprio piso
## pergunta se ela seria desenhada (Rd.frente) e se o avanço de profundidade antigo a faria aparecer. Também procura buracos no piso fora dos vãos.
## Uso: --test=atraves   (tem de dar 0 em "agora" e em "buracos")
func go() -> void:
	var tree := G.main.get_tree(); var A := 0; var D := 0; var H := 0
	for i in 4: await tree.process_frame
	for ti in Trk.PRESETS.size():
		G.cfg.players = 1; G.cfg.ai = 0; G.cfg.gm = 'race'; Race.startRace(Trk.PRESETS[ti], {from='select'}); var R = G.race; var T: Trk.TrackT = R.T; var antes := 0; var agora := 0; var bur := 0
		for q in int(T.L / 12):
			var s := q * 12.0; var fm := Trk.fr(T, s); var b := Trk.fr(T, fposmod(s - 24, T.L)); var cam := {pos=b.p + b.U * 8.6}; var lk: Vector3 = (fm.p + fm.F * 12 + fm.U * 4 - cam.pos).normalized()
			for x in R.boxes:
				var f := Trk.fr(T, x.s); var p: Vector3 = f.p + f.R * x.d; var c: Vector3 = p + f.U * 3.6; var v: Vector3 = c - cam.pos; var z := v.length()
				if z > 900 or v.dot(lk) < z * .5 or (cam.pos - p).dot(f.U) >= 0: continue
				var cs := absf(v.dot(f.U)) / z      # metros atrás do piso, na direção do olhar
				if (3.6 - 3.5) / maxf(cs, .02) < .6 + z * .06: antes += 1
				if Rd.frente(cam, p, f.U): agora += 1
		# piso: dois anéis vizinhos sem vão entre eles têm de estar ligados
		for i in T.N:
			var j := (i + 1) % T.N
			if not T.gap[i] and not T.gap[j] and T.P[i].distance_to(T.P[j]) > T.ds * 1.8: bur += 1
		A += antes; D += agora; H += bur
		print('ATRAVES pista ', ti, ' ', Trk.PRESETS[ti].name, ': antes ', antes, ' agora ', agora, ' buracos ', bur)
	print('ATRAVES total: antes ', A, ' agora ', D, ' buracos ', H); OS.kill(OS.get_process_id())
