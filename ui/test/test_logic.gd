extends "res://ui/test/test_main.gd"
func _ready() -> void:
	super._ready()
	Core.newGame(1)
	var k := InputEventKey.new(); k.physical_keycode = KEY_P; k.pressed = true
	Inp.on_event(k); print("T P->", G.state)
	k.pressed = false; Inp.on_event(k)
	var e := InputEventKey.new(); e.physical_keycode = KEY_ESCAPE; e.pressed = true
	Inp.on_event(e); print("T Esc->", G.state)
	Ui.voltarApp(); print("T voltar->", G.state)
	Core.setState("play")
	var t := InputEventScreenTouch.new(); t.pressed = true; t.position = Vector2(200, 600); t.index = 0; t.device = 0
	Inp.on_event(t); print("T touch ptr=", Inp.ptr, " bombBtn=", Ui.N["tbomb"].visible)
	Inp.on_event(t); print("T double tap bomb=", G.want[0].bomb)
	var m := InputEventMouseButton.new(); m.button_index = MOUSE_BUTTON_LEFT; m.pressed = true; m.device = InputEvent.DEVICE_ID_EMULATION
	t.pressed = false; Inp.on_event(t); print("T up active=", Inp.ptr.active)
	var a := InputEventKey.new(); a.physical_keycode = KEY_A; a.pressed = true; Inp.on_event(a)
	print("T inputFor=", Inp.inputFor(0), " keys=", Inp.keys)
	print("T nomeBind ", Inp.nomeBind("b6"), " ", Inp.nomeBind("a1-"), " ", Inp.nomeBind("b20"))
	print("T pad ", Inp.pad)
	Ui.openRank(); print("T rank state ", G.state)
	Ui.voltarApp(); print("T rank voltar ", G.state)
	Inp.abrirCtl(); print("T ctl ", Inp.cfgOpen, " ", Ui.sections["ctl"].visible)
	Ui.voltarApp(); print("T ctl voltar ", Inp.cfgOpen, " menu=", Ui.sections["menu"].visible)
	get_tree().quit()
