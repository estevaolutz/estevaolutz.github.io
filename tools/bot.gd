extends Node
## Piloto automático de TESTE (só carregado com --bot; ver core/main.gd).
## Joga sozinho: desvia de tiros/inimigos de forma simples, atira sempre, usa bomba e esquiva às vezes.
## Argumentos (depois de "--"):
##   --bot            liga o piloto
##   --imortal        repõe as vidas (atravessa o jogo inteiro)
##   --turbo=K        K atualizações extras por quadro (dt fixo 1/60) — acelera o tempo de jogo
##   --ate=N          sai quando chegar à onda N (padrão 999)
##   --tempo=S        sai depois de S segundos de jogo (padrão 1e9)
##   --resets=N       no fim de jogo (sem --imortal) recomeça até N vezes (padrão 0 → sai)
##   --bench          imprime a cada 120 quadros o tempo médio do update (turbo) e contagens de entidades
##   --medir=N        espera 2 s de jogo e mede N quadros: update (1/60), desenho (CPU do _draw) e quadro inteiro; imprime e sai
## Saída: linhas "BOT ..." no stdout (progresso) e "BOT FIM ..." no final.

var imortal := false
var turbo := 0
var ate := 999
var tempo := 1e9
var resets := 0
var bench := false
var j := 1

var gt := 0.0            # tempo de jogo acumulado
var lastWave := -1
var lastLT := false
var lastV3 := false
var lastPortal := false
var waveT0 := 0.0
var maxWave := 0
var marcos: Array = []
var bosses := {}
var t_upd := 0.0
var t_draw := 0.0
var n_upd := 0
var n_frames := 0
var benchT := 0.0
var wallT0 := 0
var dashCd := [0.0, 0.0]
var n_draws := 0
var medir := 0
var m_wait := 120
var espera := 2.0
var larg := 0
var perfil := false
var pf := {}
var m_n := 0
var m_upd := 0.0
var m_draw := 0.0
var m_frame := 0.0
var m_last := 0
var m_max := 0.0
var mortes := 0
var _gonePrev := [0.0, 0.0]

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var kv := str(a).trim_prefix("--").split("=", true, 1)
		var k := kv[0]; var v := kv[1] if kv.size() > 1 else "1"
		match k:
			"imortal": imortal = true
			"turbo": turbo = int(v)
			"ate": ate = int(v)
			"tempo": tempo = float(v)
			"resets": resets = int(v)
			"bench": bench = true
			"medir": medir = int(v)
			"espera": espera = float(v)
			"largura": larg = int(v)
			"perfil": perfil = true
			"j": j = 2 if v == "2" else 1
	Inp.botFn = Callable(self, "_input_for")
	Save.no_disk = true
	if larg > 0:   # força a largura do mundo (no headless a janela não tem tamanho real)
		G.W = larg
		get_window().size_changed.connect(func(): G.W = larg)
	m_wait = int(espera * 60)
	G.cfg.perf = "off"   # não deixar o headless lento ligar o modo leve sozinho
	wallT0 = Time.get_ticks_msec()
	get_parent().get_node("Stage").draw.connect(func():
		n_draws += 1
		if perfil and G.V3.get("on") and m_wait <= 0: _perfil3d())
	print("BOT início imortal=%s turbo=%d ate=%d j=%d facil=%s W=%.0f" % [imortal, turbo, ate, j, G.cfg.easy, G.W])

func _process(dt: float) -> void:
	_estados()
	if medir > 0: _medir(); return
	if G.state == "play":
		for k in turbo:
			var t0 := Time.get_ticks_usec()
			Core.frameBody(1.0 / 60.0, 1.0 / 60.0)
			t_upd += Time.get_ticks_usec() - t0; n_upd += 1
			gt += 1.0 / 60.0
			_pos_update()
			if G.state != "play": break
		gt += minf(0.1, dt)
	_pos_update()
	n_frames += 1
	_marcos()
	if gt > tempo or G.wave >= ate:
		_fim("limite")

func _pos_update() -> void:
	for i in G.PL.size():
		var g: float = float(G.PL[i].get("gone", 0))
		if g > 1.0 and _gonePrev[i] <= 0.0: mortes += 1
		_gonePrev[i] = g
	if not imortal or G.state != "play": return
	if G.SPLIT():
		for p in G.PL:
			if p.get("lv", 0) < 3: p.lv = 3
			if p.gone > 1e8: p.gone = 0.01
		Core.sumLives()
	elif G.lives < 3: G.lives = 3
	G.overT = 0

func _estados() -> void:
	match G.state:
		"menu": Core.newGame(j)
		"pause": Core.setState("play")
		"cont":
			print("BOT continue (conts=%d) onda %d" % [G.conts, G.wave])
			Core.doContinue()
		"over", "rank":
			print("BOT GAME OVER onda %d pontos %d continues usados %d" % [G.wave, G.score, G.contUsed])
			if resets > 0:
				resets -= 1; Core.newGame(j)
			else: _fim("game over")

func _marcos() -> void:
	if G.wave != lastWave:
		print("BOT onda %d (zona %d) t=%.0fs  [%.0fs nessa onda]  ens=%d pontos=%d vidas=%d" % [G.wave, G.zone + 1, gt, gt - waveT0, G.ens.size(), G.score, G.lives])
		lastWave = G.wave; waveT0 = gt; maxWave = maxi(maxWave, G.wave)
	var lt := bool(G.LT.get("on"))
	if lt != lastLT:
		print("BOT travessia %s fase=%s t=%.0fs" % ["INÍCIO" if lt else "FIM", G.LT.get("phase"), gt]); lastLT = lt
		marcos.append("lat%s@%d" % ["+" if lt else "-", G.wave])
	var v3 := bool(G.V3.get("on"))
	if v3 != lastV3:
		print("BOT setor 3D %s t=%.0fs" % ["INÍCIO" if v3 else "FIM", gt]); lastV3 = v3
		marcos.append("3d%s@%d" % ["+" if v3 else "-", G.wave])
	var po: bool = G.portal != null
	if po != lastPortal:
		print("BOT portal %s %s" % ["abre" if po else "fecha", str(G.portal.get("kind", "3d")) if po else ""]); lastPortal = po
	for e in G.ens:
		if e.type == "boss" and not bosses.has(str(e.get("nome", "?")) + str(G.wave)):
			bosses[str(e.get("nome", "?")) + str(G.wave)] = 1
			print("BOT nave-mãe '%s' hp=%s onda %d lt=%s" % [e.get("nome", "?"), e.get("hp"), G.wave, e.get("lt", false)])
	if v3 and G.V3.get("boss") and not bosses.has("3d" + str(G.wave)):
		bosses["3d" + str(G.wave)] = 1
		print("BOT chefe 3D '%s' onda %d" % [G.V3.boss.get("nome", "?"), G.wave])
	if gt - waveT0 > 400 and int(gt) % 60 == 0 and n_frames % 30 == 0:
		print("BOT PARADO? onda %d há %.0fs  ens=%d waveQ=%d portal=%s LT=%s V3=%s lives=%d" % [G.wave, gt - waveT0, G.ens.size(), G.waveQ.size(), G.portal != null, G.LT.get("phase"), G.V3.get("phase"), G.lives])
	if bench:
		benchT += 1
		if n_frames % 120 == 0:
			print("BOT bench onda %d LT=%s V3=%s: update %.2f ms (n=%d)  ens=%d ebul=%d parts=%d" % [G.wave, lt, v3, t_upd / 1000.0 / maxi(1, n_upd), n_upd, G.ens.size(), G.ebul.size(), G.parts.size()])
			t_upd = 0; n_upd = 0

func _medir() -> void:
	var now := Time.get_ticks_usec()
	if m_wait > 0:
		if OS.has_environment("BOTDBG") and (m_wait % 20 == 0 or m_wait < 50): print("dbg t=%.2f crabs=%d ens=%d score=%d gone=%s shake=%.2f ebul=%d lives=%d formy=%s" % [G.time, G.ens.filter(func(e): return e.type == "crab").size(), G.ens.size(), G.score, G.P.gone, G.shake, G.ebul.size(), G.lives, G.form.y if G.form else -1])
		m_wait -= 1; Core.frameBody(1.0 / 60.0, 1.0 / 60.0); m_last = Time.get_ticks_usec(); _pos_update(); return
	if m_n > 0:
		var fr := float(now - m_last)
		m_frame += fr; m_max = maxf(m_max, fr)
		m_draw += get_parent().get_node("Stage").last_us
	m_last = now
	if OS.has_environment("BOTDBG"): print("dbgm t=%.2f crabs=%d bombs=%d flash=%.2f portal=%s" % [G.time, G.ens.filter(func(e): return e.type == "crab").size(), G.P.bombs, G.flash, G.portal])
	# o update do quadro é o do main (Core.frame); aqui medimos um update de 1/60 extra para isolar o custo
	var t0 := Time.get_ticks_usec()
	Core.update(1.0 / 60.0)
	m_upd += Time.get_ticks_usec() - t0
	_pos_update()
	m_n += 1
	if m_n > medir:
		var n := float(medir)
		print("BOT MEDIDA onda %d LT=%s V3=%s fase3d=%s: update %.2f ms | desenho(CPU) %.2f ms | quadro %.2f ms (máx %.1f) | ens=%d ebul=%d bul=%d parts=%d" % [G.wave, G.LT.get("on"), G.V3.get("on"), G.V3.get("phase"), m_upd / n / 1000.0, m_draw / n / 1000.0, m_frame / n / 1000.0, m_max / 1000.0, G.ens.size(), G.ebul.size(), G.bul.size(), G.parts.size()])
		if perfil:
			for k in pf: print("BOT perfil %s: %.2f ms" % [k, pf[k] / n / 1000.0])
		var tipos := {}
		for e in G.ens: tipos[e.type] = tipos.get(e.type, 0) + 1
		print("BOT tipos ", tipos)
		set_process(false); get_tree().quit()

## mede (desenhando de novo, por cima) partes do draw3d — só para achar gargalos
func _perfil3d() -> void:
	var V: Dictionary = G.V3
	var t := Time.get_ticks_usec()
	Cx.reset(); S3.cockpitStatic()
	pf["cockpitStatic"] = pf.get("cockpitStatic", 0.0) + Time.get_ticks_usec() - t; t = Time.get_ticks_usec()
	Cx.reset(); S3.drawCockpit(V.en.duplicate())
	pf["drawCockpit(all)"] = pf.get("drawCockpit(all)", 0.0) + Time.get_ticks_usec() - t; t = Time.get_ticks_usec()
	Cx.reset()
	for e in V.en:
		if e.z > 60: S3.drawModel(e, e.col, 2.5)
	pf["modelos"] = pf.get("modelos", 0.0) + Time.get_ticks_usec() - t; t = Time.get_ticks_usec()
	if V.boss: S3.drawBoss3dX(V.boss)
	pf["chefe"] = pf.get("chefe", 0.0) + Time.get_ticks_usec() - t; t = Time.get_ticks_usec()
	Cx.reset(); Core.livesHud()
	pf["livesHud"] = pf.get("livesHud", 0.0) + Time.get_ticks_usec() - t

func _fim(por: String) -> void:
	print("BOT FIM (%s) onda máx %d, onda %d, t_jogo=%.0fs, t_real=%.0fs, quadros=%d desenhos=%d mortes=%d marcos=%s" % [por, maxWave, G.wave, gt, (Time.get_ticks_msec() - wallT0) / 1000.0, n_frames, n_draws, mortes, str(marcos)])
	set_process(false)
	get_tree().quit()

# ------------------------------------------------------------- piloto
func _input_for(i: int) -> Dictionary:
	var out := {"ax": 0.0, "ay": 0.0, "fire": true}
	if i >= G.PL.size(): return out
	var P: Dictionary = G.PL[i]
	if G.V3.get("on"): return _in3d(i, P)
	var LT := bool(G.LT.get("on"))
	var px: float = P.x; var py: float = P.y
	var fx := 0.0; var fy := 0.0
	# repulsão: tiros e inimigos próximos (posição prevista 0,25 s à frente)
	var perto := 0
	for b in G.ebul:
		var bx: float = b.x + b.get("vx", 0.0) * 0.2; var by: float = b.y + b.get("vy", 0.0) * 0.2
		var dx := px - bx; var dy := py - by; var d2 := dx * dx + dy * dy
		if d2 < 200 * 200:
			perto += 1
			var d := sqrt(d2) + 1
			fx += dx / d * (200 - d) / 200 * 2.2; fy += dy / d * (200 - d) / 200 * 2.2
	var alvo = null; var ad := 1e12
	for e in G.ens:
		if e.get("dead"): continue
		var r: float = e.get("r", 20) + 60
		var ex: float = e.x + e.get("vx", 0.0) * 0.25; var ey: float = e.y + e.get("vy", 0.0) * 0.25
		var dx := px - ex; var dy := py - ey; var d := Vector2(dx, dy).length() + 1
		if d < r + 120:
			fx += dx / d * (r + 120 - d) / (r + 120) * 2.5; fy += dy / d * (r + 120 - d) / (r + 120) * 2.5
		if e.get("ghost"): continue
		var sc := absf(e.y - py) if LT else absf(e.x - px)
		if LT and e.x < px: sc += 3000
		if not LT and e.y > py: sc += 3000
		if sc < ad: ad = sc; alvo = e
	# atração: alinhar com o alvo e manter a posição de tiro
	if LT:
		if alvo: fy += clampf((alvo.y - py) / 120.0, -1, 1) * 0.9
		fx += clampf((G.W * 0.22 - px) / 200.0, -1, 1) * 0.6
		var la = Lat.latAt(px)
		if la != null:
			var mid: float = (la[0] + la[1]) / 2.0; var half: float = (la[1] - la[0]) / 2.0
			if half > 0 and absf(py - mid) > half * 0.45: fy += clampf((mid - py) / maxf(40.0, half), -1.5, 1.5) * 1.5
			var la2 = Lat.latAt(px + 120)
			if la2 != null: fy += clampf(((la2[0] + la2[1]) / 2.0 - py) / 300.0, -1, 1) * 0.6
	else:
		if alvo: fx += clampf((alvo.x - px) / 120.0, -1, 1) * 0.9
		fy += clampf((G.H - 140 - py) / 150.0, -1, 1) * 0.6
		if G.cany:
			var ca = Foes.canyonAt(py)
			if ca != null:
				var mid: float = (ca[0] + ca[1]) / 2.0; var half: float = (ca[1] - ca[0]) / 2.0
				if half > 0 and absf(px - mid) > half * 0.4: fx += clampf((mid - px) / maxf(40.0, half), -1.5, 1.5) * 1.6
			var ca2 = Foes.canyonAt(py - 150)
			if ca2 != null: fx += clampf(((ca2[0] + ca2[1]) / 2.0 - px) / 300.0, -1, 1) * 0.5
	# feixes das naves-mãe
	for e in G.ens:
		if e.get("beams"):
			for b in e.beams:
				if absf(b.x - px) < 90: fx += signf(px - b.x + 0.01) * 1.5
	# esquiva e bomba
	dashCd[i] -= 1.0 / 60.0
	if perto >= 3 and dashCd[i] <= 0 and randf() < 0.3:
		G.want[i].dash = 1 if fx > 0 else -1; dashCd[i] = 1.5
	if medir == 0:
		if perto >= 9 and randf() < 0.02: G.want[i].bomb = true
		if randf() < 0.0008: G.want[i].bomb = true
	out.ax = clampf(fx, -1, 1); out.ay = clampf(fy, -1, 1)
	return out

func _in3d(i: int, P: Dictionary) -> Dictionary:
	var V: Dictionary = G.V3
	var out := {"ax": 0.0, "ay": 0.0, "fire": true}
	var c: Dictionary = V.cam
	var alvo = null; var az := 1e12
	for e in V.get("en", []):
		if e.get("alive", true) == false: continue
		if e.z < az and e.z > 200: az = e.z; alvo = e
	if V.get("boss") and (alvo == null or randf() < 0.5): alvo = V.boss
	if i == 0:
		var fx := 0.0; var fy := 0.0
		if alvo:
			fx = clampf((alvo.x - c.x) / 300.0, -1, 1); fy = clampf((alvo.y - c.y) / 300.0, -1, 1)
		for o in V.get("orbs", []):
			if o.z < 900 and o.z > 0:
				var dx: float = c.x - o.x; var dy: float = c.y - o.y; var d := Vector2(dx, dy).length() + 1
				if d < 350: fx += dx / d * 1.5; fy += dy / d * 1.5
		out.ax = clampf(fx, -1, 1); out.ay = clampf(fy, -1, 1)
		dashCd[0] -= 1.0 / 60.0
		if dashCd[0] <= 0 and randf() < 0.01: G.want[0].dash = 1 if randf() < 0.5 else -1; dashCd[0] = 2.0
		if randf() < 0.001 and medir == 0: G.want[0].bomb = true
	else:
		var a = V.get("aim2")
		if alvo and a != null:
			var p: Vector2 = S3.proj(alvo.x, alvo.y, alvo.z)
			out.ax = clampf((p.x - G.W / 2.0 - a.x) / 80.0, -1, 1); out.ay = clampf((p.y - G.H / 2.0 - a.y) / 80.0, -1, 1)
	return out
