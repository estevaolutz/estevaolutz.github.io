extends Node
## Passa pelas telas e situações do jogo e confere os textos que aparecem de verdade (23/12/2026). Não grava nada no aparelho.
## Uso: xvfb-run -a godot --rendering-method gl_compatibility --resolution 1600x900 -- --idiomas --idioma=en [--pasta=/tmp/x] [--lista=/tmp/x.txt]
## Acusa: palavra em português na tela em inglês, texto sem tradução, texto que sai da tela ou do botão, rótulo do HUD por cima da barra.
var pasta := ""; var lista := {}; var pt := {}; var ruins := {}; var cena := ""
const LETRA := "abcdefghijklmnopqrstuvwxyzàáâãçéêíóôõúü"
func _palavras(s: String) -> Array:
	var o := []; var c := ""
	for ch in s.to_lower() + " ":
		if LETRA.contains(ch): c += ch
		elif c != "": o.append(c); c = ""
	return o
func _olha(s: String) -> void:
	if s.strip_edges() == "": return
	lista[cena + "\t" + s] = 1
	if Tx.en():
		for p in _palavras(s):
			if pt.has(p): ruins["PORTUGUÊS [" + p + "] em " + cena + ": " + s] = 1
func _anda(n: Node) -> void:
	for c in n.get_children():
		if c is Control and not c.is_visible_in_tree(): continue
		if c is Label or c is Button:
			_olha(c.text)
			var tela: Vector2 = Ui._vsize()
			var r: Rect2 = c.get_global_rect()
			if c.text != "" and (r.position.x < -1 or r.end.x > tela.x + 1): ruins["FORA DA TELA em %s: %s" % [cena, c.text]] = 1
			var f: Font = c.get_theme_font("font"); var fs: int = c.get_theme_font_size("font_size")
			var solto: bool = c is Button or c.autowrap_mode == TextServer.AUTOWRAP_OFF
			if solto and c.text != "" and f.get_multiline_string_size(c.text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x > c.size.x + 1: ruins["CORTADO em %s: %s" % [cena, c.text]] = 1
		_anda(c)
func _foto(n: String, q := 4) -> void:
	cena = n
	for i in q: await get_tree().process_frame
	await get_tree().create_timer(0.45).timeout
	_anda(Ui.root)
	for s in Neon.diario: _olha(s)
	Neon.diario.clear()
	if pasta != "":
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(pasta + "/" + n.replace(" ", "_") + ".png")
	for g in G.texts: _olha(g.txt)

func _ready() -> void:
	Save.no_disk = true; seed(4242)
	var saida := ""
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--pasta="): pasta = a.substr(8)
		if a.begins_with("--lista="): saida = a.substr(8)
	var ing := {}
	for k in Tx.EN:
		for p in _palavras(Tx.EN[k]): ing[p] = 1
	for k in Tx.EN:
		for p in _palavras(k):
			if p.length() > 1 and not ing.has(p): pt[p] = 1
	await get_tree().process_frame
	Neon.diario = {}
	G.hi = 48250; Trans.splash = -1.0; Ui.panels["menu"].modulate.a = 1.0; Core.setState("menu")
	await _foto("menu", 60)
	G.cfg.easy = true; Ui.syncUI(); Ui.open_sub("ajustes")
	for p in Ui.PERF_ORDEM: G.cfg.perf = p; Ui.syncUI(); await _foto("ajustes " + p)
	G.cfg.perf = "auto"; G.cfg.easy = false; G.cfg.music = false; G.cfg.sound = false; G.cfg.vibrar = false; Ui.syncUI(); await _foto("ajustes desligados")
	G.cfg.music = true; G.cfg.sound = true; G.cfg.vibrar = true; Ui.close_sub()
	Ui.open_sub("ajuda"); await _foto("ajuda"); Ui.close_sub()
	Inp.abrirCtl(); await _foto("controle")
	Ui._ctlAdv = true; Ui._sync_ctl_adv(); await _foto("controle botoes")
	Inp.pad.fire = []; Inp.atualizaBind("fire"); Inp.acaoClick("fire", "trocar", null); await _foto("controle sem joystick"); Inp.padReset(); await _foto("controle padrao")
	for a in Inp.ACOES: _olha(Inp._nomeAcao(a[0]))
	for i in 20: _olha(Inp.nomeBind("b" + str(i)))
	_olha(Inp.nomeBind("a1-")); Inp.fecharCtl()
	Ui.rank = [{"s": 91230, "w": 31, "m": "2J", "e": true, "c": 2, "t": "03/11/26", "n1": "Tinuca", "n2": ""}, {"s": 5230, "w": 7, "m": "1J", "e": false, "c": 0, "t": "23/12/26", "n1": ""}]
	Ui.openRank(); await _foto("recordes"); Ui.rank = []; Ui.openRank(); await _foto("recordes vazio")
	G.cfg.perf = "leve"; G.LEVE = true; Q.apply(); Core.resize()      # daqui em diante só interessam os textos
	for np in [1, 2]:
		for facil in [false, true]:
			G.cfg.easy = facil; Core.newGame(np); await _foto("onda 1 %dj %s" % [np, facil])
			for k in Core.POW: G.pows.append({"k": k, "x": G.W * (0.1 + 0.08 * G.pows.size()), "y": G.H * 0.5, "t": 0.0, "vx": 0.0})
			for p in G.PL: p.rapid = 200.0; p.triple = 140.0; p.weapon = "missil"; p.ammo.missil = 90.0; p.drones = 9.0; p.reflect = 5.0; p.inv = 99.0
			await _foto("poderes %dj %s" % [np, facil])
			Core.setState("pause"); await _foto("pausa %dj" % np); Core.setState("play")
			for c in [1, 2]: G.conts = c; Ui.show_cont(); await _foto("continuar %dj %s %d" % [np, facil, c])
			G.conts = 0; G.score = 12345; Ui.finalOver(); await _foto("fim %dj" % np)
	G.cfg.easy = false; Core.newGame(1)
	for z in 5:      # entrada de cada zona e a primeira onda depois dela
		G.wave = z * 15; G.zone = z - 1; Core.nextWave(); await _foto("zona %d" % (z + 1), 40); Core.nextWave(); await _foto("onda da zona %d" % (z + 1), 10)
	for k in 28:      # nomes das naves-mãe
		var d = Boss.bossDef(k + 1); _olha(Tx.nave(d.nome))
	for k in 256: _olha(Tx.nave(str(Boss.genBoss(k + 7).nome)))
	for w in [5, 35, 50]:
		Core.newGame(1); G.PL[0].inv = 999.0; G.ens = []; G.texts = []; G.wave = w - 1; G.zone = G.zoneOf(w); Core.nextWave(); await _foto("nave-mae %d cartao" % w, 8); await get_tree().create_timer(2.5).timeout
		for e in G.ens: if e.type == "boss": e.fury = 1
		await _foto("nave-mae %d furia" % w)
	for w in Core.WEAP: _olha(Tx.f("%s acabou", [Tx.t(Core.WEAP[w])]))
	for np in [1, 2]:
		for z in 3:
			Core.newGame(np); G.wave = 15 * (z + 1); G.zone = z; G.waveQ = []; G.ens = []; S3.start3d(); G.PL[0].inv = 99.0; await _foto("setor 3d %d %dj" % [z + 1, np], 20)
	for b in S3.CHEFES3D:
		for c in Boss.BEPI: _olha(Tx.nave(b.nome + " " + c))
	for a in ["Pausar (P)", "MODO LEVE", "CONTINUE", "ESCUDO DESTRUÍDO!", "PORTAL DE VOLTA", "PORTAL", "TRAVESSIA COMPLETA", "Chefe do setor", "FÚRIA!", "ESQUADRILHA!"]: _olha(Tx.t(a))
	# rótulos das barras do HUD: começam em 34 e a barra em 150
	for l in ["Rápido 210", "Triplo 150"]: _barra(Tx.f(l.get_slice(" ", 0) + " %s", [l.get_slice(" ", 1)]))
	for w in ["Laser 24s", "Mísseis 90", "Onda 72", "Drones", "Refletor"]: _barra(Tx.t(w.get_slice(" ", 0)) + (" " + w.get_slice(" ", 1) if w.contains(" ") else ""))
	if saida != "":
		var fl := FileAccess.open(saida, FileAccess.WRITE); fl.store_string("\n".join(lista.keys()))
	if Tx.en():
		for s in Tx.faltam:
			for p in _palavras(s): if pt.has(p): ruins["SEM TRADUÇÃO: " + s] = 1
	for x in ruins: print(x)
	print("IDIOMAS %s: %d textos, TOTAL de problemas: %d" % [Tx.lang(), lista.size(), ruins.size()]); get_tree().quit()
func _barra(s: String) -> void:
	var w := Cx.text_width(s, 14)
	if w > 114: ruins["HUD POR CIMA DA BARRA (%d): %s" % [w, s]] = 1
