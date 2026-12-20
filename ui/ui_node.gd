extends Control
## Nó auxiliar da interface (criado por Ui.build). Trata o que precisa de um nó de verdade:
## botão Voltar do Android / controle remoto, perda de foco do app (pausa), mudança de tamanho
## da tela (relayout) e o bloqueio do joystick na GUI enquanto a tela Controle aprende um botão.

func _ready() -> void:
	get_viewport().size_changed.connect(Ui.relayout)

func _notification(what: int) -> void:
	match what:
		NOTIFICATION_WM_GO_BACK_REQUEST:
			Ui.voltarApp()
		NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED:
			Ui.pausarApp()

func _input(ev: InputEvent) -> void:
	if ev is InputEventJoypadButton or ev is InputEventJoypadMotion:
		# aprendendo um botão na tela Controle: o joystick não pode clicar/navegar na GUI
		if Inp.cfgOpen and Inp.learn != null:
			get_viewport().set_input_as_handled()
			return
		# B / Círculo do joystick nos menus = Voltar (na TV às vezes é o único "voltar")
		if ev is InputEventJoypadButton and ev.pressed and ev.button_index == JOY_BUTTON_B and G.state != "play":
			Ui.voltarApp(false)    # B nunca fecha o app (só o Voltar do sistema)
			get_viewport().set_input_as_handled()
			return
		# menus sem nada em foco: direcional/alavanca acordam o botão padrão
		if G.state != "play" and Ui.focused() == null and (ev.is_action_pressed("ui_up") or ev.is_action_pressed("ui_down") or ev.is_action_pressed("ui_left") or ev.is_action_pressed("ui_right")):
			Ui.focus_default()
			get_viewport().set_input_as_handled()

func _process(dt: float) -> void:
	# a tela Controle é atualizada pelo Core (frameBody → Inp.pollCtl); se ninguém chamou neste quadro, chama aqui
	if Inp.cfgOpen and Engine.get_process_frames() - Ui.lastPoll > 1:
		Inp.pollCtl(dt)
		Ui.lastPoll = Engine.get_process_frames() - 1
	# brilho pulsante no botão em foco (navegação por joystick / controle remoto)
	if G.state != "play":
		var f := Ui.focused()
		if f is Button:
			var k := 1.0 + 0.16 * (0.5 + 0.5 * sin(Time.get_ticks_msec() * 0.006))
			f.modulate = Color(k, k, k, f.modulate.a)
