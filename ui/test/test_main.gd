extends "res://core/main.gd"
## Teste do agente UI: igual ao main, mas garante Ui.build e permite escolher a tela (--tela=menu|pause|over|cont|rank|ctl|play)
func _ready() -> void:
	super._ready()
	print("TESTMAIN ready")
	if $UI.get_child_count() == 0: Ui.build($UI)
	var tela := "menu"
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--tela="): tela = a.substr(7)
		if a.begins_with("--win="):
			var p := a.substr(6).split("x")
			DisplayServer.window_set_size(Vector2i(int(p[0]), int(p[1])))
	match tela:
		"ctl": Ui.on_state("menu"); Inp.abrirCtl()
		"over":
			G.score = 12345; G.wave = 7; G.hi = 20000
			Ui.finalOver()
		"cont":
			G.score = 5000; G.wave = 9; G.conts = 2
			Ui.show_cont()
		"rank": Ui.openRank()
		"ajustes", "ajuda": Ui.on_state("menu"); Ui.open_sub(tela)
		_:
			G.state = tela; Ui.on_state(tela)
var _pf := 0
func _process(dt: float) -> void:
	super._process(dt)
	_pf += 1
	if _pf == 20: print("TESTSIZE win=", DisplayServer.window_get_size(), " vp=", get_viewport().size, " vis=", get_viewport().get_visible_rect().size, " screen=", DisplayServer.screen_get_size())
