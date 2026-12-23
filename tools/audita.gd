extends SceneTree
## Auditoria das pistas prontas:  timeout 250 godot --headless --path . -s res://tools/audita.gd [-- --pista=N] [-- --mapa=DIR]
## Procura: trechos que se encostam ou passam com pouca altura, vista tapada pela própria laje (torções), trancos de curvatura /
## torção / largura, conexão final esquisita, obstáculo sem visão, turbo apontado para curva fechada, caixas em lugar ruim,
## prédios perto demais e trechos parados. "!!" = precisa corrigir; "--" = informação.

const LIVRE := 16.0        # vão livre mínimo sobre a pista (câmera a 8,6 m + teto do voo)
var bad := 0
var Race
var Sg = load("res://tools/segura.gd")

func _init() -> void: _run.call_deferred()
func _run() -> void:
	Race = load("res://game/race.gd")
	var only := -1; var mapa := ""
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--pista="): only = int(a.substr(8))
		elif a.begins_with("--mapa="): mapa = a.substr(7)
	for i in Trk.PRESETS.size():
		if only < 0 or only == i: audit(Trk.PRESETS[i], mapa, i)
	if mapa != "": FileAccess.open(mapa + "/nomes.txt", FileAccess.WRITE).store_string("\n".join(PackedStringArray(Trk.PRESETS.map(func(p): return p.name))))
	print("TOTAL de problemas: ", bad)
	quit()

func e(t: String) -> void: bad += 1; print("  !! ", t)
func n(t: String) -> void: print("  -- ", t)

func at(T: Trk.TrackT, i: int, ids: Array) -> String:
	var p := T.piece[i]; return "%s#%d@%d" % [ids[p] if p >= 0 else "conexao", p, roundi(i * T.ds)]

## velocidade que ainda se segura com 80% do comando (conta com a ajuda da inclinação: Race.cenK)
func vcap(k: float, b: float) -> float: return sqrt(.8 * Race.LAT * sin(Race.BANKMAX) / maxf(absf(k) * Race.cenK(k, b), 1e-4))

func audit(def: Dictionary, mapa: String, idx: int) -> void:
	var ids: Array = def.pieces; var T := Trk.trackDecor(Trk.buildTrack(ids)); var N := T.N; var ds := T.ds
	print("\n== %s: %.0f m, %d peças, altura %.0f..%.0f, conexão %.0f m" % [def.name, T.L, ids.size(), T.minY, T.maxY, T.connLen])
	var w10 := maxi(1, int(round(10 / ds)))
	# --- folga entre trechos
	var cell := 80.0; var grid := {}
	for j in range(0, N, 2):
		var key := Vector2i(floori(T.P[j].x / cell), floori(T.P[j].z / cell))
		if not grid.has(key): grid[key] = PackedInt32Array()
		grid[key].append(j)
	var hits := {}; var cruz := {}
	for i in range(0, N, 3):
		if T.gap[i]: continue
		var p := T.P[i]; var F := T.F[i]; var R := T.R[i]; var U := T.U[i]; var hw := T.W[i] / 2
		var ck := Vector2i(floori(p.x / cell), floori(p.z / cell))
		for cx in range(-1, 2):
			for cz in range(-1, 2):
				var g = grid.get(ck + Vector2i(cx, cz))
				if g == null: continue
				for j: int in g:
					var da := absi(i - j); da = mini(da, N - da)
					if da * ds < 75 or T.gap[j]: continue
					var c := T.P[j] - p
					if absf(c.dot(F)) > 50: continue
					for q in 5:
						var v: Vector3 = c + T.R[j] * (T.W[j] * (q - 2) * .25)
						if absf(v.dot(F)) > 2.5 or absf(v.dot(R)) > hw + 3: continue
						var h := v.dot(U)
						if h < -3 or h > 70: continue
						var pi := T.piece[i]; var pj := T.piece[j]
						if h < LIVRE:
							var k := Vector2i(pi, pj)
							if not hits.has(k) or h < hits[k][0]: hits[k] = [h, i, j]
						elif h > 0 and U.y > .5: cruz[Vector2i(i * 3 / int(120 / ds), 0)] = h
	for k in hits: e("vão livre %.1f m: %s sob/contra %s" % [hits[k][0], at(T, hits[k][1], ids), at(T, hits[k][2], ids)])
	# --- continuidade
	var worst := {k=[0.0, 0], tw=[0.0, 0], w=[0.0, 0], kink=[0.0, 0], kv=[0.0, 0]}
	var tec := 0; var pk := {}
	for i in N:
		var j := (i + w10) % N
		var a := [absf(T.K[j] - T.K[i]) * 1000 if T.U[i].y > .8 and T.U[j].y > .8 else 0.0, 0.0, absf(T.W[j] - T.W[i]), 0.0, 0.0]
		var f1 := T.F[i]; var u1 := T.U[i]; var q := Quaternion(f1, T.F[j]) if f1.dot(T.F[j]) > -.99 else Quaternion.IDENTITY
		a[1] = rad_to_deg((q * u1).angle_to(T.U[j]))
		var kva := (T.F[(i + 1) % N] - T.F[(i - 1 + N) % N]).dot(u1) / (2 * ds); var kvb := (T.F[(i + 3) % N] - T.F[(i + 1) % N]).dot(u1) / (2 * ds)
		a[3] = rad_to_deg(absf(kvb - kva)) * 1.0; a[4] = absf(kva)
		if T.gap[i] or T.gap[j]: a[3] = 0.0
		var ks := ['k', 'tw', 'w', 'kink', 'kv']
		for x in 5: if a[x] > worst[ks[x]][0]: worst[ks[x]] = [a[x], i]
		if vcap(T.K[i], T.B[i]) < 95: tec += 1
	n("maior troca de curvatura em 10 m: %.1f/km em %s" % [worst.k[0], at(T, worst.k[1], ids)])
	if worst.k[0] > 9: e("tranco de curva")
	n("maior torção: %.1f° em 10 m em %s" % [worst.tw[0], at(T, worst.tw[1], ids)])
	if worst.tw[0] > 18: e("torção rápida demais")
	n("maior quina vertical: %.2f°/m em %s · maior curvatura vertical 1/%.0f m em %s" % [worst.kink[0], at(T, worst.kink[1], ids), 1 / maxf(1e-4, worst.kv[0]), at(T, worst.kv[1], ids)])
	if worst.w[0] > 24: e("largura muda %.0f m em 10 m em %s" % [worst.w[0], at(T, worst.w[1], ids)])
	n("trecho técnico (curva que pede menos de 95 m/s): %d%% da volta" % (100 * tec / N))
	# --- conexão final
	var km := 0.0; var fy := 0.0
	for i in N: if T.piece[i] == -1: km = maxf(km, absf(T.K[i])); fy = maxf(fy, absf(T.F[i].y))
	n("conexão: curva mínima R=%.0f m, inclinação máx. %.0f°" % [1 / maxf(km, 1e-4), rad_to_deg(asin(fy))])
	if T.connLen > 420 or km > .008 or fy > .17: e("conexão final comprida, torta ou íngreme")
	# --- laje entre a câmera e a nave (mesma conta de Scene._hidden, câmera com o atraso de Race.camFor a 90 m/s)
	var hid := {}
	for d in [-20.0, 0.0, 20.0]:
		var cam: Vector3 = T.P[0]; var s := 0.0
		while s < T.L:
			var bk := Trk.fr(T, s - 19); cam = cam.lerp(bk.p + bk.U * 8.6 + bk.R * (d * .85), 1 - exp(-9 / 60.0)); s += 1.5
			var f0 := Trk.fr(T, s); var q: Vector3 = f0.p + f0.R * d + f0.U * 3.9
			for k in 12:
				var f := Trk.fr(T, s - 20.0 + k * 1.7); var ha: float = (cam - f.p).dot(f.U); var hb: float = (q - f.p).dot(f.U)
				if ha * hb >= 0: continue
				var x := cam.lerp(q, ha / (ha - hb)) - f.p
				if absf(x.dot(f.R)) < f.w / 2 + 2 and absf(x.dot(f.F)) < 2.5: hid[f0.i] = 1; break
	var hp := {}
	for i in hid: hp[T.piece[i]] = hp.get(T.piece[i], 0) + 1
	for p in hp:
		if hp[p] * ds > 5: e("a laje tapa a nave por %.0f m em %s#%d" % [hp[p] * ds, ids[p] if p >= 0 else 'conexao', p])
	# --- obstáculos, caixas, turbo
	var gapS := func(s: float, back: float) -> bool:
		var x := 0.0
		while x < back:
			if Trk.fr(T, s - x).gap: return true
			x += 3
		return false
	for ob in T.obs:
		var f := Trk.fr(T, ob.s); var f2 := Trk.fr(T, ob.s - 120); var ang := rad_to_deg(f.F.angle_to(f2.F))
		if ang > 22: e("%s sem visão: a pista vira %.0f° nos 120 m antes (%s)" % [ob.type, ang, at(T, f.i, ids)])
		if absf(f.k) > .004: e("%s dentro de curva (%s)" % [ob.type, at(T, f.i, ids)])
		if gapS.call(ob.s, 110): e("%s logo depois de salto (%s)" % [ob.type, at(T, f.i, ids)])
	for s: float in T.items:
		var f := Trk.fr(T, s)
		if f.gap or f.U.y < .85 or absf(f.k) > .007: e("caixa de item em lugar ruim (%s)" % at(T, f.i, ids))
		var x := 0.0
		while x < 95:         # as caixas das pontas (±20 m) puxariam a nave para fora da ponte
			if Trk.fr(T, s + x).fl & 8: e("caixa de item logo antes de ponte sem grade (%s)" % at(T, f.i, ids)); break
			x += 5
		if gapS.call(s, 60): e("caixa de item onde a nave ainda voa (%s)" % at(T, f.i, ids))
		for ob in T.obs:
			if ob.s - s > -10 and ob.s - s < 40: e("caixa de item colada em obstáculo (%s)" % at(T, f.i, ids))
	for i in N:
		if T.boost[i] and not T.boost[(i - 1 + N) % N]:
			# a ponta da curva de onde a nave está SAINDO (mesmo lado, só abrindo) não conta como curva à frente (23/12/2026); quem confere essa saída é o voo abaixo
			var vm := 1e9; var x := 0
			while x * ds < 170 and absf(T.K[(i + x) % N]) > .001 and T.K[(i + x + 1) % N] * T.K[i] > 0 and absf(T.K[(i + x + 1) % N]) <= absf(T.K[(i + x) % N]) + 2e-5: x += 1
			while x * ds < 170: vm = minf(vm, vcap(T.K[(i + x) % N], T.B[(i + x) % N])); x += 3
			if vm < 110: e("turbo apontado para curva de %.0f m/s (%s)" % [vm, at(T, i, ids)])
			var vo: Dictionary = Sg.voa(Trk, Race, T, i * ds, i * ds + 230, 98.0)      # voa com a física do jogador: pega o turbo e segue de pé no fundo, 80% do comando
			if vo.folga < 5.0: e("turbo que joga a nave na mureta %.0f m depois, sobram %.1f m (%s)" % [vo.s - i * ds, vo.folga, at(T, i, ids)])
	# --- prédios
	var tb := 0; var tm := 1e9
	for t in T.towers:
		for i in range(0, N, 3):
			var g: float = Vector2(maxf(0, absf(T.P[i].x - t.x) - t.w), maxf(0, absf(T.P[i].z - t.z) - t.w)).length() - T.W[i] / 2
			tm = minf(tm, g)
			if g < 6: tb += 1; break
	if tb: e("%d prédios a menos de 6 m da pista (menor folga %.1f m)" % [tb, tm])
	# --- monotonia e distribuição
	var run := 0; var best := 0; var bi := 0; var evs := {}
	for o in T.obs: evs[int(o.s / ds)] = 1
	for o in T.items: evs[int(o / ds)] = 1
	for i in N * 2:
		var j := i % N
		var ev: bool = T.gap[j] or T.boost[j] or T.tunnel[j] or T.arch[j] or T.fl[j] or evs.has(j) or absf(T.K[j]) > .0025 or T.U[j].y < .9 or absf(T.F[j].y) > .08 or T.W[j] < 60
		run = 0 if ev else run + 1
		if run > best: best = run; bi = j
	n("maior trecho sem nada acontecendo: %.0f m, até %s" % [best * ds, at(T, bi, ids)])
	if best * ds > 330: e("trecho parado longo")
	var gapmax := func(A: Array) -> float:
		if A.is_empty(): return T.L
		var B := A.duplicate(); B.sort(); var m: float = B[0] + T.L - B[-1]
		for q in range(1, B.size()): m = maxf(m, B[q] - B[q - 1])
		return m
	var rec := []
	for i in N: if (T.fl[i] & 16) and not (T.fl[(i - 1 + N) % N] & 16): rec.append(i * ds)
	n("caixas: %d linhas (maior intervalo %.0f m) · recargas: %d (maior intervalo %.0f m) · obstáculos: %d · passagens por cima: %d" % [T.items.size(), gapmax.call(T.items), rec.size(), gapmax.call(rec), T.obs.size(), cruz.size()])
	if gapmax.call(T.items) > 1600: e("muito tempo sem caixas de item")
	if gapmax.call(rec) > 4300: e("muito tempo sem recarga")
	if mapa != "":
		var o := FileAccess.open(mapa + "/pista%d.csv" % idx, FileAccess.WRITE)
		for i in range(0, N, 2): o.store_line("%.1f,%.1f,%.1f,%.1f,%.5f,%d,%s,%d" % [T.P[i].x, T.P[i].y, T.P[i].z, T.W[i], T.K[i], T.gap[i] + 2 * T.boost[i] + 4 * T.tunnel[i], ids[T.piece[i]] if T.piece[i] >= 0 else '-', T.fl[i]])
