extends SceneTree
## Curvas de cada pista: tamanho e quanto a nave consegue segurar.  godot --headless --path . -s res://tools/curvas.gd [-- --pista=N] [--resumo]
## Curva = trecho virando para o mesmo lado (raio < 500 m); duas emendadas com menos de 60 m de respiro contam como uma só.
## Regras: no máximo 250 m (2,2 s a 115 m/s), menos UMA espiral de até 368 m (3,2 s) por pista; curva fechada (raio < 95) pede ~85 m de respiro
## antes e nenhum turbo nos 230 m anteriores; curva aberta (raio >= 110 m) tem de se segurar entrando a 125 m/s com no máximo 80% do comando e o pé no
## fundo, sobrando FOLGA metros até a mureta. "Segurar" é medido voando a curva com a física do JOGADOR (tools/segura.gd).
## 23/12/2026: antes a conta era parada (raio x força) e com a ajuda da inclinação da IA (Race.cenK, HELP). Quando HELP caiu de .58 para .46, a pedido do
## Estevão ("a nave dirige sozinha"), ela passou a acusar 23 pistas sem nenhuma peça ter mudado, e o jogador nem usa essa conta (usa Race.cenP).
const FOLGA := 5.0
func _init() -> void: _run.call_deferred()
func _run() -> void:
	var Trk = load("res://core/track.gd"); var Race = load("res://game/race.gd"); var Sg = load("res://tools/segura.gd")
	var amax: float = Race.LAT * sin(Race.BANKMAX); var bad := 0; var only := -1; var res := false
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--pista="): only = int(a.substr(8))
		elif a == "--resumo": res = true
		elif a.begins_with("--cent="): Race.CENT = float(a.substr(7))      # prova de que a regra reprova: com a força para fora aumentada têm de aparecer problemas
	for pi in Trk.PRESETS.size():
		if only >= 0 and pi != only: continue
		var p: Dictionary = Trk.PRESETS[pi]; var T = Trk.buildTrack(p.pieces); var N: int = T.N; var ds: float = T.ds
		var K := PackedFloat32Array(); K.resize(N)
		for i in N:                       # em looping, torção e parede não conta como curva
			var id: String = p.pieces[T.piece[i]] if T.piece[i] >= 0 else "-"
			K[i] = 0.0 if (id.begins_with("loop") or id in ["oitava", "parafusoC", "pareda", "catavento", "badalo"] or T.U[i].y < .55) else T.K[i]
		var out := []; var err := []; var tot := 0; var lon := 0.0; var esp := 0; var i := 0; var pior := 1e9; var onde := ''
		for q in N:
			if absf(K[q]) >= .002: tot += 1
		while i < N:
			if absf(K[i]) < .002: i += 1; continue
			var j := i; var u := i; var sg := signf(K[i]); var mx := 0.0; var a := 0.0; var ke := 0.0; var rise := false
			while j < N and K[j] * sg > -.002 and (j - u) * ds < 60:
				if K[j] * sg >= .002: u = j; mx = maxf(mx, K[j] * sg); a += K[j] * sg * ds; ke = maxf(ke, absf(K[j]) * Race.cenP(K[j], T.B[j]))
				if T.piece[j] >= 0 and String(p.pieces[T.piece[j]]).begins_with("espiral"): rise = true
				j += 1
			var L := (u - i) * ds; lon = maxf(lon, L); esp += 1 if rise else 0
			var t := "@%d %s: %.0f m %.1f s %.0f° R%.0f aguenta %.0f m/s sem parar" % [i * ds, p.pieces[T.piece[i]] if T.piece[i] >= 0 else "conexao", L, L / 115.0, rad_to_deg(a), 1 / mx, sqrt(amax * .8 / ke)]
			if L > 40: out.append(t)
			if mx <= 1 / 110.0 and L > 25:      # curva aberta: voa até 45 m depois dela (ou até começar uma mais fechada)
				var fim := u
				while fim < u + int(45 / ds) and absf(K[fim % N]) <= 1 / 110.0: fim += 1
				var vo: Dictionary = Sg.voa(Trk, Race, T, i * ds, fim * ds, 125.0)
				if vo.folga < pior: pior = vo.folga; onde = "@%d" % [i * ds]
				if vo.folga < FOLGA: err.append("curva aberta que não se segura entrando a 125 m/s: sobram %.1f m até a mureta, %s" % [vo.folga, t])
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
		bad += err.size()
		print("== %d %s  %.1f km  em curva %d%%  maior curva %.0f m (%.1f s)  curva aberta mais justa: sobram %.1f m (%s)" % [pi, p.name, T.L / 1000, 100 * tot / N, lon, lon / 115.0, pior, onde])
		if not res: for o in out: print("   ", o)
		for o in err: print("   !! ", o)
	print("TOTAL de problemas de curva: ", bad); quit()
