extends Control
## Nó auxiliar da interface (criado por Ui.build). Trata o que precisa de um nó de verdade:
## botão Voltar do Android / controle remoto, perda de foco do app (pausa), mudança de tamanho
## da tela (relayout) e o bloqueio do joystick na GUI enquanto a tela Controle aprende um botão.

func _ready() -> void:
	get_viewport().size_changed.connect(Ui.relayout)
	# sons dos menus: trocar de opção (foco) e escolher (qualquer botão, inclusive os criados depois)
	get_viewport().gui_focus_changed.connect(func(_c): if G.state != "play": Snd.ui("move"))
	get_tree().node_added.connect(_som_botao)
	_som_arvore.call_deferred(get_tree().root)

func _som_arvore(n: Node) -> void:
	_som_botao(n)
	for c in n.get_children(): _som_arvore(c)

func _som_botao(n: Node) -> void:
	if n is BaseButton and not n.has_meta("som"):
		n.set_meta("som", true)
		n.pressed.connect(func(): Snd.ui("ok"))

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
		# 20/12/2026: Triângulo do joystick nos menus = Voltar (o X é o "enter")
		if ev is InputEventJoypadButton and ev.pressed and ev.button_index == JOY_BUTTON_Y and G.state != "play":
			Ui.voltarApp(false)    # o Triângulo nunca fecha o app (só o Voltar do sistema)
			get_viewport().set_input_as_handled()
			return
		# 21/12/2026: X do joystick nos menus = clique do mouse no que está em foco
		if ev is InputEventJoypadButton and ev.button_index == JOY_BUTTON_A and G.state != "play":
			get_viewport().set_input_as_handled()
			if not ev.pressed: return
			var f := Ui.focused()
			if f == null:
				Ui.focus_default()
			elif f is OptionButton:
				(f as OptionButton).show_popup()
			elif f is BaseButton and not (f as BaseButton).disabled:
				var b := f as BaseButton
				b.button_down.emit()
				if b.toggle_mode: b.button_pressed = not b.button_pressed
				else: b.pressed.emit()
				b.button_up.emit()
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
