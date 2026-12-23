class_name Inp
## Entrada: teclado, toque/mouse e joystick configurável — port do bloco "ENTRADA" do original
## (linhas 1260–1272 e 1584–1672). Dono: agente UI.
##
## Joystick: no JS o "g" era o objeto Gamepad; aqui `g` é o id inteiro do joypad do Godot (0, 1…),
## ou null quando não há. ATENÇÃO: o id 0 é "falso" em GDScript — compare sempre com `!= null`.
## As ligações salvas ("bN", "aN+", "aN-") usam a numeração do Gamepad API do navegador (layout
## "standard"); `_btn(g, n)` / `_axis(g, n)` traduzem para os botões e eixos do Godot.

# ---------------------------------------------------------------- teclado (linhas 1260–1264)
## teclado: 1 jogador = tudo; 2 jogadores = J1 WASD/Espaço/Q·B, J2 setas/Enter/ponto (esquiva só no joystick)
static var KEYSET = [
	{"l": ["KeyA"], "r": ["KeyD"], "u": ["KeyW"], "d": ["KeyS"], "f": ["Space"], "bomb": ["KeyQ", "KeyB"]},
	{"l": ["ArrowLeft"], "r": ["ArrowRight"], "u": ["ArrowUp"], "d": ["ArrowDown"], "f": ["Enter", "NumpadEnter", "Numpad0", "KeyL"], "bomb": ["Period", "Comma", "NumpadDecimal"]},
]
static var KEY1 = {"l": ["ArrowLeft", "KeyA"], "r": ["ArrowRight", "KeyD"], "u": ["ArrowUp", "KeyW"], "d": ["ArrowDown", "KeyS"], "f": ["Space", "KeyJ", "Enter", "NumpadEnter"], "bomb": ["KeyB", "KeyX"]}

# estado de entrada do original (linha 1585): teclas apertadas e ponteiro (toque/mouse)
static var keys := {}
static var ptr := {"active": false, "x": 0.0, "y": 0.0}
static var padPrev := {}
static var lastTap := 0.0
static var _ptr_idx := -1          # dedo que está arrastando (multitoque)

static func keySet(i = null):
	return KEY1 if G.NP == 1 else KEYSET[int(i)]

static func kd(list = null) -> bool:
	for k in list:
		if keys.get(k, false): return true
	return false

# ---------------------------------------------------------------- joystick: tradução navegador → Godot
## botão "standard" do navegador (b0..b16) → JoyButton do Godot. b6/b7 (LT/RT) são eixos no Godot.
const _BMAP := [
	JOY_BUTTON_A, JOY_BUTTON_B, JOY_BUTTON_X, JOY_BUTTON_Y,
	JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_RIGHT_SHOULDER, -1, -1,
	JOY_BUTTON_BACK, JOY_BUTTON_START, JOY_BUTTON_LEFT_STICK, JOY_BUTTON_RIGHT_STICK,
	JOY_BUTTON_DPAD_UP, JOY_BUTTON_DPAD_DOWN, JOY_BUTTON_DPAD_LEFT, JOY_BUTTON_DPAD_RIGHT,
	JOY_BUTTON_GUIDE,
]
const NB := 17      # botões mostrados (layout standard)
const NA := 4       # eixos mostrados (a0..a3: alavanca esquerda x/y, direita x/y)

## valor 0..1 do botão n (numeração do navegador)
static func _bval(g, n: int) -> float:
	if g == null or n < 0: return 0.0
	if n == 6: return maxf(0.0, Input.get_joy_axis(g, JOY_AXIS_TRIGGER_LEFT))
	if n == 7: return maxf(0.0, Input.get_joy_axis(g, JOY_AXIS_TRIGGER_RIGHT))
	var b: int = _BMAP[n] if n < _BMAP.size() else (JOY_BUTTON_MISC1 + n - _BMAP.size())
	if b < 0 or b >= JOY_BUTTON_SDL_MAX: return 0.0
	return 1.0 if Input.is_joy_button_pressed(g, b) else 0.0

## botão n apertado (pressed || value > 0.5)
static func _btn(g, n: int) -> bool:
	return _bval(g, n) > 0.5

## eixo n (numeração do navegador: 0 = LX, 1 = LY, 2 = RX, 3 = RY)
static func _axis(g, n: int) -> float:
	if g == null or n < 0: return 0.0
	var ax := [JOY_AXIS_LEFT_X, JOY_AXIS_LEFT_Y, JOY_AXIS_RIGHT_X, JOY_AXIS_RIGHT_Y]
	if n < 4: return Input.get_joy_axis(g, ax[n])
	return 0.0

static func _pressed_list(g) -> Array:
	var r := []
	for i in NB: r.append(_btn(g, i))
	return r

static func _axes_list(g) -> Array:
	var r := []
	for i in NA: r.append(_axis(g, i))
	return r

## joysticks ligados (como navigator.getGamepads() filtrado): Array de ids
static func getPads():
	var ps: Array = Array(Input.get_connected_joypads())
	ps.sort()
	return ps

# ---------------------------------------------------------------- inputFor (linha 1266)
static var botFn = null   # piloto automático de teste (tools/bot.gd, só com --bot)
static func inputFor(i = null):
	i = int(i)
	if botFn != null: return botFn.call(i)
	var ks = keySet(i)
	var pads: Array = getPads()
	var g = pads[i] if i < pads.size() else null
	var ax := 0.0; var ay := 0.0; var fire := false
	if kd(ks.l): ax -= 1
	if kd(ks.r): ax += 1
	if kd(ks.u): ay -= 1
	if kd(ks.d): ay += 1
	if kd(ks.f): fire = true
	if g != null:
		var m: Array = padMove(g)
		ax += m[0]; ay += m[1]
		if act(g, "fire"): fire = true
		if actEdge(g, "dashL", i): G.want[i].dash = -1
		if actEdge(g, "dashR", i): G.want[i].dash = 1
		if actEdge(g, "bomb", i): G.want[i].bomb = true
	return {"ax": clampf(ax, -1, 1), "ay": clampf(ay, -1, 1), "fire": fire}

static func readInput():
	return inputFor(0)

# ---------------------------------------------------------------- eventos (linhas 1586–1612)
static func _now() -> float: return Time.get_ticks_msec()

static func _audio() -> void:
	if Snd.has_method("audio"): Snd.call("audio")

## nome da tecla como o `e.code` do navegador ("KeyA", "Space", "ArrowLeft", "ShiftLeft"...)
static func code_of(ev: InputEventKey) -> String:
	var k: int = ev.physical_keycode if ev.physical_keycode != KEY_NONE else ev.keycode
	if k >= KEY_A and k <= KEY_Z: return "Key" + char(k)
	if k >= KEY_0 and k <= KEY_9: return "Digit" + char(k)
	if k >= KEY_KP_0 and k <= KEY_KP_9: return "Numpad" + str(k - KEY_KP_0)
	if k >= KEY_F1 and k <= KEY_F12: return "F" + str(k - KEY_F1 + 1)
	match k:
		KEY_SPACE: return "Space"
		KEY_ENTER, KEY_KP_ENTER: return "Enter"   # o JS usa 'Enter' para os dois (e.key==='Enter')
		KEY_ESCAPE: return "Escape"
		KEY_UP: return "ArrowUp"
		KEY_DOWN: return "ArrowDown"
		KEY_LEFT: return "ArrowLeft"
		KEY_RIGHT: return "ArrowRight"
		KEY_SHIFT: return "ShiftRight" if ev.location == KEY_LOCATION_RIGHT else "ShiftLeft"
		KEY_CTRL: return "ControlRight" if ev.location == KEY_LOCATION_RIGHT else "ControlLeft"
		KEY_ALT: return "AltRight" if ev.location == KEY_LOCATION_RIGHT else "AltLeft"
		KEY_PERIOD: return "Period"
		KEY_COMMA: return "Comma"
		KEY_SLASH: return "Slash"
		KEY_SEMICOLON: return "Semicolon"
		KEY_MINUS: return "Minus"
		KEY_EQUAL: return "Equal"
		KEY_TAB: return "Tab"
		KEY_BACKSPACE: return "Backspace"
		KEY_KP_PERIOD: return "NumpadDecimal"
		KEY_BACK: return "GoBack"
	return OS.get_keycode_string(k)

## chamado pelo main.gd (_unhandled_input)
static func on_event(ev: InputEvent) -> void:
	if ev is InputEventKey:
		var code := code_of(ev)
		if ev.pressed: _keydown(code, ev.echo)
		else: keys[code] = false
	elif ev is InputEventScreenTouch:
		if ev.device == InputEvent.DEVICE_ID_EMULATION: return   # toque falso gerado pelo mouse
		if ev.pressed: _pdown(ev.position, true, ev.index)
		elif ev.index == _ptr_idx or _ptr_idx < 0: up()
	elif ev is InputEventScreenDrag:
		if ev.device == InputEvent.DEVICE_ID_EMULATION: return
		if ev.index == _ptr_idx: _pmove(ev.position)
	elif ev is InputEventMouseButton:
		if ev.device == InputEvent.DEVICE_ID_EMULATION: return   # mouse falso gerado pelo toque
		if ev.button_index != MOUSE_BUTTON_LEFT: return
		if ev.pressed: _pdown(ev.position, false, -1)
		else: up()
	elif ev is InputEventMouseMotion:
		if ev.device == InputEvent.DEVICE_ID_EMULATION: return
		if not ptr.get("touch", false): _pmove(ev.position)
	elif ev is InputEventJoypadButton and ev.pressed:
		_audio()
		pass   # X nos menus: tratado em ui_node.gd (clique no botão em foco)

static func _keydown(code: String, rep: bool) -> void:
	if Ui.typing(): return    # digitando um nome: as teclas do jogo não valem
	keys[code] = true
	_audio()
	if rep: return
	if cfgOpen and code == "Escape":
		if learn != null:
			learn = null; Ui.set_learn_btn(null); Ui.aviso("")
		else: fecharCtl()
		return
	if code == "GoBack":
		Ui.voltarApp(); return
	if cfgOpen and not code.begins_with("Arrow"): return
	if code == "KeyP" or code == "Escape":
		if G.state == "play": Core.setState("pause")
		elif G.state == "pause": Core.setState("play")
		elif code == "Escape": Ui.voltarApp()     # Esc nos menus = Voltar
	if code == "KeyM": Ui.toggleSound()
	if code == "KeyN": Ui.toggleMusic()
	if code == "KeyF": Ui.fullscreen()            # F = só tela cheia (regra fixa)
	for i in G.NP:
		var ks = keySet(i)
		if ks.bomb.has(code): G.want[i].bomb = true
	var onCtl := Ui.focused() != null
	if code == "Enter" and (G.state == "menu" or G.state == "over") and not onCtl:
		Core.newGame(G.NP if G.state == "over" else 1)
	# navegação dos menus com as setas do controle remoto: sem foco, as setas acordam o botão padrão
	if G.state != "play" and code.begins_with("Arrow") and not onCtl:
		Ui.focus_default()

## toWorld(e): posição da tela → coordenadas do mundo (altura 900)
static func toWorld(e = null):
	var pos: Vector2 = e if e is Vector2 else e.position
	var r: Vector2 = G.ci.get_viewport_rect().size if G.ci else Vector2(G.W, G.H)
	return {"x": pos.x / r.x * G.W, "y": pos.y / r.y * G.H}

static func _pdown(pos: Vector2, touch: bool, idx: int) -> void:
	_audio()
	if G.state != "play": return
	var p = toWorld(pos)
	if touch:
		Ui.set_touch(true)
		var now := _now()
		# 20/12/2026: dois toques rápidos = bomba (único jeito no toque; o botão Bomba saiu)
		if now - lastTap < 320:
			G.want[0].bomb = true
			lastTap = -100000.0   # um 3º toque não dispara outra bomba
		else:
			lastTap = now
	_ptr_idx = idx
	ptr = {"active": true, "x": p.x, "y": p.y - (90.0 if touch else 0.0), "touch": touch, "ox": p.x, "oy": p.y, "rx": p.x, "ry": p.y}

static func _pmove(pos: Vector2) -> void:
	if not ptr.active: return
	var p = toWorld(pos)
	ptr.x = p.x; ptr.y = p.y - (90.0 if ptr.get("touch", false) else 0.0)
	ptr.rx = p.x; ptr.ry = p.y

static func up() -> void:
	ptr.active = false
	_ptr_idx = -1

# ---------------------------------------------------------------- joystick configurável (linhas 1618–1672)
static var ACOES = [["fire", "Atirar"], ["dashL", "Esquiva ◀ esquerda"], ["dashR", "Esquiva ▶ direita"], ["bomb", "Bomba"], ["pause", "Pausa / Start"], ["up", "Cima"], ["down", "Baixo"], ["left", "Esquerda"], ["right", "Direita"]]
static var PAD_PADRAO = {"fire": ["b0", "b7"], "dashL": ["b4", "b6"], "dashR": ["b5", "b1"], "bomb": ["b2", "b3"], "pause": ["b9"], "up": ["b12"], "down": ["b13"], "left": ["b14"], "right": ["b15"], "ax": 0, "ay": 1, "invX": false, "invY": false, "dz": 0.2, "stick": true}
static var pad = _load_pad()

static func _load_pad() -> Dictionary:
	var p: Dictionary = PAD_PADRAO.duplicate(true)
	var s = Save.get_v("pad", {})
	if s is Dictionary:
		for k in s: p[k] = s[k]
	# 07/12/2026: esquiva única virou duas; configuração antiga ganha o padrão novo, sem botão repetido em outra ação
	if p.get("dash") or not p.get("dashL") or not p.get("dashR"):
		p.erase("dash")
		p.dashL = PAD_PADRAO.dashL.duplicate(); p.dashR = PAD_PADRAO.dashR.duplicate()
		var usados: Array = p.dashL + p.dashR
		for a in ACOES:
			if a[0] != "dashL" and a[0] != "dashR" and p.get(a[0]) is Array:
				p[a[0]] = p[a[0]].filter(func(k): return not usados.has(k))
		Save.set_v("pad", p)
	# 08/12/2026: quem salvou com a ação "troca" tem o Y devolvido à bomba
	if p.get("troca"):
		var y: Array = p.troca
		p.erase("troca")
		for k in y:
			var tem := false
			for a in ACOES:
				if p.get(a[0]) is Array and p[a[0]].has(k): tem = true
			if not tem: p.bomb.append(k)
		Save.set_v("pad", p)
	p.ax = int(p.ax); p.ay = int(p.ay); p.dz = float(p.dz)
	return p

static func savePad():
	Save.set_v("pad", pad)

static func bindOn(g = null, k = null) -> bool:
	if g == null: return false
	if k[0] == "b": return _btn(g, int(k.substr(1)))
	var i := int(k.substr(1).trim_suffix("+").trim_suffix("-"))
	var sg := -1.0 if k.ends_with("-") else 1.0
	return _axis(g, i) * sg > 0.5

static func act(g = null, a = null) -> bool:
	if g == null: return false
	for k in pad.get(a, []):
		if bindOn(g, k): return true
	return false

static var actPrev = {}
static func actEdge(g = null, a = null, i = 0) -> bool:
	var k := str(a) + str(i)
	var v := act(g, a)
	var w: bool = actPrev.get(k, false)
	actPrev[k] = v
	return v and not w

static func _dz(v: float) -> float:
	return (v - signf(v) * pad.dz) / (1.0 - pad.dz) if absf(v) > pad.dz else 0.0

static func padMove(g = null) -> Array:
	var ax := 0.0; var ay := 0.0
	if g == null: return [0.0, 0.0]
	if pad.stick:
		ax = _dz(_axis(g, int(pad.ax))) * (-1.0 if pad.invX else 1.0)
		ay = _dz(_axis(g, int(pad.ay))) * (-1.0 if pad.invY else 1.0)
	if act(g, "left"): ax -= 1
	if act(g, "right"): ax += 1
	if act(g, "up"): ay -= 1
	if act(g, "down"): ay += 1
	return [ax, ay]

static var NOMES_BOT = ["X", "Círculo", "Quadrado", "Triângulo", "LB", "RB", "LT", "RT", "Select", "Start", "L3", "R3", "Direcional ↑", "Direcional ↓", "Direcional ←", "Direcional →", "Home"]

static func nomeBind(k = null) -> String:
	if k[0] == "b":
		var n := int(k.substr(1))
		return Tx.t(NOMES_BOT[n]) if n < NOMES_BOT.size() else Tx.f("Botão %s", [n + 1])
	var i := int(k.substr(1).trim_suffix("+").trim_suffix("-"))
	return Tx.f("Eixo %s", [i + 1]) + (" −" if k.ends_with("-") else " +")

static var cfgOpen = false
static var cfgFrom := "menu"
static var learn = null       # {a, add, base: {b, ax}, t}
static var padSig := ""

## tela "Controle" (os nós são do Ui; aqui fica a lógica do original)
static func abrirCtl():
	cfgFrom = "pause" if G.state == "pause" else "menu"
	cfgOpen = true
	padSig = "-"     # força desenhar o joystick ao vivo e as listas de eixos (mesmo sem controle)
	Ui.show_ctl(true)
	renderAcoes(); syncPadUI()
	Ui.focus_node("ctlOk")

static func fecharCtl():
	learn = null; cfgOpen = false
	Ui.set_learn_btn(null)
	Ui.show_ctl(false, cfgFrom)

static func renderAcoes():
	Ui.build_acoes()
	for a in ACOES: atualizaBind(a[0])

## clique em Trocar / + Outro / Limpar (o onclick do original)
static func acaoClick(a: String, m: String, btn: Control) -> void:
	if m == "limpar":
		pad[a] = []; savePad(); atualizaBind(a); Ui.aviso(""); return
	var g = getPad()
	if g == null:
		Ui.aviso(Tx.t("Ligue o joystick e aperte um botão dele primeiro.")); return
	learn = {"a": a, "add": m == "add", "btn": btn, "base": {"b": _pressed_list(g), "ax": _axes_list(g)}, "t": 0.0}
	Ui.set_learn_btn(btn)
	Ui.aviso(Tx.f("Aperte no joystick o botão (ou direção) para %s…  (Esc cancela)", [_nomeAcao(a)]))

static func padReset() -> void:
	pad = PAD_PADRAO.duplicate(true); savePad(); renderAcoes(); syncPadUI(); padSig = "-"
	Ui.aviso(Tx.t("Configuração padrão restaurada."))

static func _nomeAcao(a: String) -> String:
	for x in ACOES:
		if x[0] == a: return Tx.t(x[1])
	return a

static func atualizaBind(a = null):
	var t := ""
	if pad[a].size():
		t = " · ".join(pad[a].map(func(k): return nomeBind(k)))
	Ui.set_bind(a, t)

static func syncPadUI():
	Ui.sync_pad_ui()

static func pollCtl(dt = null):
	dt = float(dt if dt != null else 0.016)
	Ui.lastPoll = Engine.get_process_frames()
	var g = getPad()
	var sig: String = (Input.get_joy_name(g) + str(NB) + "/" + str(NA)) if g != null else ""
	if sig != padSig:
		padSig = sig
		var nome := Tx.t("Nenhum controle encontrado — ligue o joystick e aperte qualquer botão")
		if g != null:
			var rx := RegEx.create_from_string("\\s*\\(.*?\\)\\s*")
			nome = Tx.f("%s — %s botões, %s eixos", [rx.sub(Input.get_joy_name(g), " ", true).strip_edges(), NB, NA])
		Ui.pad_vivo(nome, NB if g != null else 0, NA if g != null else 0, maxi(2, NA) if g != null else 8)
	if g == null: return
	var bs := _pressed_list(g); var axs := _axes_list(g)
	var on := {}
	for a in ACOES: on[a[0]] = act(g, a[0])
	Ui.pad_vivo_update(bs, axs, on)
	if learn != null:
		learn.t += dt
		var k = null
		for i in bs.size():
			if k == null and bs[i] and not learn.base.b[i]: k = "b" + str(i)
		if k == null:
			for i in axs.size():
				var v: float = axs[i]
				if k == null and absf(v) > 0.6 and absf(v - learn.base.ax[i]) > 0.6: k = "a" + str(i) + ("+" if v > 0 else "-")
		if k != null:
			var a: String = learn.a
			var moved := []
			for o in ACOES:
				if o[0] != a and pad[o[0]].has(k):
					pad[o[0]] = pad[o[0]].filter(func(x): return x != k)
					moved.append(Tx.t(o[1])); atualizaBind(o[0])
			if learn.add:
				if not pad[a].has(k): pad[a].append(k)
			else: pad[a] = [k]
			savePad(); atualizaBind(a); Ui.set_learn_btn(null)
			Ui.aviso(nomeBind(k) + " = " + _nomeAcao(a) + (Tx.f(" (saiu de %s)", [", ".join(moved)]) if moved.size() else ""))
			for o in ACOES:
				actPrev[o[0] + "0"] = act(g, o[0]); actPrev[o[0] + "1"] = act(g, o[0])
			learn = null
		elif learn.t > 10:
			Ui.set_learn_btn(null); learn = null; Ui.aviso(Tx.t("Nada apertado — tente de novo."))

static func getPad():
	var ps: Array = getPads()
	return ps[0] if ps.size() else null

static func padEdge(g = null, i = null) -> bool:
	var v := _btn(g, int(i))
	var was: bool = padPrev.get(i, false)
	padPrev[i] = v
	return v and not was
