extends SceneTree
## Curvas de cada pista: tamanho e quanto a nave consegue segurar.  godot --headless --path . -s res://tools/curvas.gd [-- --pista=N] [--resumo]
## Curva = trecho virando para o mesmo lado (raio < 500 m); duas emendadas com menos de 60 m de respiro contam como uma só.
## Regras: no máximo 250 m (2,2 s a 115 m/s), menos UMA espiral de até 368 m (3,2 s) por pista; raio >= 110 m tem de se segurar
## a 125 m/s com 80% do comando (até 20 m por volta de borda de curva passam); curva fechada (raio < 95) pede ~85 m de respiro antes e nenhum turbo nos 230 m anteriores.
func _init() -> void: _run.call_deferred()
func _run() -> void:
	var Trk = load("res://core/track.gd"); var Race = load("res://game/race.gd")
	var amax: float = Race.LAT * sin(Race.BANKMAX); var bad := 0; var only := -1; var res := false
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--pista="): only = int(a.substr(8))
		elif a == "--resumo": res = true
	for pi in Trk.PRESETS.size():
		if only >= 0 and pi != only: continue
		var p: Dictionary = Trk.PRESETS[pi]; var T = Trk.buildTrack(p.pieces); var N: int = T.N; var ds: float = T.ds
		var K := PackedFloat32Array(); K.resize(N)
		for i in N:                       # em looping, torção e parede não conta como curva
			var id: String = p.pieces[T.piece[i]] if T.piece[i] >= 0 else "-"
			K[i] = 0.0 if (id.begins_with("loop") or id in ["oitava", "parafusoC", "pareda", "catavento", "badalo"] or T.U[i].y < .55) else T.K[i]
		var out := []; var err := []; var tot := 0; var lon := 0.0; var esp := 0; var i := 0; var aberta := 0; var semfolga := 0; var onde := []; var ult := -99
		for q in N:
			if absf(K[q]) >= .002: tot += 1
			if absf(K[q]) >= .002 and absf(K[q]) <= 1 / 110.0:
				aberta += 1
				# a borda de entrada de uma curva fechada não é curva aberta: só conta se o pico em volta também for aberto
				var pk := 0.0
				for z in range(-60, 61, 4): pk = maxf(pk, absf(K[(q + z + N) % N]) if K[(q + z + N) % N] * K[q] > 0 else 0.0)
				if pk <= 1 / 110.0 and absf(K[q]) * Race.cenK(K[q], T.B[q]) * 125.0 * 125.0 > amax * .8:
					semfolga += 1; var nm := "@%d %s" % [q * ds, p.pieces[T.piece[q]] if T.piece[q] >= 0 else "conexao"]
					if onde.is_empty() or q - ult > 20: onde.append(nm + " R%.0f b%.2f" % [1 / absf(K[q]), T.B[q]])
					ult = q
		while i < N:
			if absf(K[i]) < .002: i += 1; continue
			var j := i; var u := i; var sg := signf(K[i]); var mx := 0.0; var a := 0.0; var ke := 0.0; var rise := false
			while j < N and K[j] * sg > -.002 and (j - u) * ds < 60:
				if K[j] * sg >= .002: u = j; mx = maxf(mx, K[j] * sg); a += K[j] * sg * ds; ke = maxf(ke, absf(K[j]) * Race.cenK(K[j], T.B[j]))
				if T.piece[j] >= 0 and String(p.pieces[T.piece[j]]).begins_with("espiral"): rise = true
				j += 1
			var L := (u - i) * ds; lon = maxf(lon, L); esp += 1 if rise else 0
			var t := "@%d %s: %.0f m %.1f s %.0f° R%.0f segura %.0f m/s" % [i * ds, p.pieces[T.piece[i]] if T.piece[i] >= 0 else "conexao", L, L / 115.0, rad_to_deg(a), 1 / mx, sqrt(amax * .8 / ke)]
			if L > 40: out.append(t)
			if L > (368.0 if rise and esp == 1 else 250.0): err.append("comprida " + t)
			if mx > 1 / 95.0 and L > 110:
				var q := 0.0; var tb := false; var x := 5.0
				while x < 230:
					var z := (i - int(x / ds) + N) % N
					if x < 80: q = maxf(q, absf(K[z]))
					if T.boost[z]: tb = true
					x += 4
				if q > .0045: err.append("fechada sem respiro antes " + t)
				if tb: err.append("fechada com turbo antes " + t)
			i = u + 1
		if semfolga * ds > 20: err.append("curva aberta sem folga a 125 m/s em %.0f m: %s" % [semfolga * ds, ", ".join(PackedStringArray(onde))])
		bad += err.size()
		print("== %d %s  %.1f km  em curva %d%%  maior curva %.0f m (%.1f s)" % [pi, p.name, T.L / 1000, 100 * tot / N, lon, lon / 115.0])
		if not res: for o in out: print("   ", o)
		for o in err: print("   !! ", o)
	print("TOTAL de problemas de curva: ", bad); quit()
