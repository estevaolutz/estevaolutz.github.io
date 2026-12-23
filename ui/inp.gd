class_name Inp
## "ENTRADAS" e "CONTROLES DO JOYSTICK" do original: KEYS, TOUCH, inputFor, pads, padFor, bVal, aVal, bLabel,
## ACTS, DEFMAP, BN, padCfg (cf_pad), navegação dos menus pelo controle (pollPads → Ui.navMove/navOk/navBack).
## Índices dos botões/eixos = mapeamento "standard" do navegador (o mesmo do original e dos mapas salvos):
## X = baixo (0), Círculo = direita (1), Quadrado = esquerda (2), Triângulo = cima (3), LB 4, RB 5, LT 6, RT 7,
## Select 8, Start 9, L3 10, R3 11, Direcional ↑ 12 ↓ 13 ← 14 → 15, Home 16; eixos 0/1 analógico esquerdo, 2/3 direito.

static var KEYS := {}
static var TOUCH := {l=0, r=0, b=0, i=0, a=0, t=0, k1=0, k2=0, c=0}

const ACTS := [['left', 'Virar à esquerda'], ['right', 'Virar à direita'], ['acc', 'Acelerar'], ['brake', 'Freio'], ['abL', 'Freio aerodinâmico esq.'], ['abR', 'Freio aerodinâmico dir.'], ['item', 'Usar item'], ['knL', 'Girar 90° à esquerda'], ['knR', 'Girar 90° à direita'], ['turbo', 'Turbo da volta'], ['cam', 'Câmera (cockpit)'], ['pause', 'Pausa']]
## padrão = a configuração que o Estevão montou em 22/12/2026 (lida do jogo dele)
static func DEFMAP() -> Dictionary:
	return {left=['a0-', 'b14'], right=['a0+', 'b15'], acc=['b0', ''], brake=['b13', 'b6'], abL=['b6', ''], abR=['b7', ''], item=['b2', ''], turbo=['b1', ''], knL=['b4', ''], knR=['b5', ''], cam=['b8', ''], pause=['b9', '']}
## padrão antigo: quem ainda o tem salvo, sem ter mexido, passa para o novo
const OLDMAP := {left='a0-,b14', right='a0+,b15', acc='b0,b7', brake='b1,b6', abL='b4,', abR='b5,', item='b2,', turbo='b3,', knL='a2-,', knR='a2+,', cam='b8,', pause='b9,'}
const BN := ['X', 'Círculo', 'Quadrado', 'Triângulo', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', 'Direcional ↑', 'Direcional ↓', 'Direcional ←', 'Direcional →', 'Home']
## índice "standard" do navegador → botão do Godot (LT/RT são eixos no Godot)
const WEB2JOY := [JOY_BUTTON_A, JOY_BUTTON_B, JOY_BUTTON_X, JOY_BUTTON_Y, JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_RIGHT_SHOULDER, -1, -1, JOY_BUTTON_BACK, JOY_BUTTON_START, JOY_BUTTON_LEFT_STICK, JOY_BUTTON_RIGHT_STICK, JOY_BUTTON_DPAD_UP, JOY_BUTTON_DPAD_DOWN, JOY_BUTTON_DPAD_LEFT, JOY_BUTTON_DPAD_RIGHT, JOY_BUTTON_GUIDE]

static var padCfg := {}
static func load_pad() -> void:
	var pc = Save.get_v('cf_pad', null)
	if not (pc is Dictionary) or not pc.has("p") or pc.p.size() < 2:
		pc = {p=[{pad=-1, dz=.2, map=DEFMAP()}, {pad=-1, dz=.2, map=DEFMAP()}]}
	for p in pc.p:
		var d := DEFMAP()
		for k in d:
			if not p.map.has(k): p.map[k] = d[k]
		if p.map.has("item") and ",".join(p.map.item) == 'b2,b5': p.map.item = ['b2', '']
		if OLDMAP.keys().all(func(k): return ",".join(p.map[k]) == OLDMAP[k]): p.map = DEFMAP()
	padCfg = pc
static func savePad() -> void: Save.set_v('cf_pad', padCfg)

## controles conectados (como navigator.getGamepads(): só os que existem)
static var SIM = null   # testes: eixos de um analógico simulado [x, y, x2, y2]
static func pads() -> Array: return Input.get_connected_joypads() if SIM == null else [0]

static func btn(dev: int, n: int) -> float:
	if n == 6: return Input.get_joy_axis(dev, JOY_AXIS_TRIGGER_LEFT)
	if n == 7: return Input.get_joy_axis(dev, JOY_AXIS_TRIGGER_RIGHT)
	if n < 0 or n >= WEB2JOY.size(): return 0.0
	return 1.0 if Input.is_joy_button_pressed(dev, WEB2JOY[n]) else 0.0
static func pressed(dev: int, n: int) -> bool: return btn(dev, n) > .12
static func axis(dev: int, n: int) -> float:
	if SIM != null: return SIM[n] if n < 4 else 0.0
	return Input.get_joy_axis(dev, n) if n < 4 else 0.0

static func bLabel(b: String) -> String:
	if b == '': return '—'
	var n := int(b.substr(1).replace("+", "").replace("-", ""))
	if b[0] == 'b': return (Tx.t(BN[n]) + ' · ' + str(n)) if n < BN.size() else Tx.f('Botão %s', [n])
	var nm: String = ['Analóg. esq. ↔', 'Analóg. esq. ↕', 'Analóg. dir. ↔', 'Analóg. dir. ↕'][n] if n < 4 else Tx.f('Eixo %s', [n])
	return (Tx.t(nm) if n < 4 else nm) + ' ' + ('(−)' if b.ends_with('-') else '(+)')

## nome curto do botão do giro de 90° (aviso de míssil): o do joystick, a tecla, ou nada no celular (lá o próprio botão acende)
static func knName(pi: int, q: int) -> String:
	if phone() and pi == 0: return ''
	if padFor(pi) >= 0:
		for b in padCfg.p[pi].map['knL' if q < 0 else 'knR']:
			if b != '': return bLabel(b).get_slice(' · ', 0)
	return ('Z' if q < 0 else 'C') if pi == 0 else ('[' if q < 0 else ']')

static func bVal(gp: int, b: String, dz: float) -> float:
	if gp < 0 or b == '': return 0.0
	var n := int(b.substr(1).replace("+", "").replace("-", ""))
	if b[0] == 'b':
		var x := btn(gp, n)
		return maxf(.6, x) if x > .12 else 0.0
	var v := axis(gp, n) * (-1.0 if b.ends_with('-') else 1.0)
	return minf(1, (v - dz) / (1 - dz)) if v > dz else 0.0

static func aVal(gp: int, act: String, pc: Dictionary) -> float:
	var m := 0.0
	for b in pc.map.get(act, []): m = maxf(m, bVal(gp, b, pc.dz))
	return m

static func padFor(pi: int) -> int:
	var all := pads(); var pc: Dictionary = padCfg.p[pi]
	if pc.pad >= 0: return pc.pad if all.has(int(pc.pad)) else -1
	if G.race != null and G.race.humans == 1 and pi == 0: return all[0] if all.size() else -1
	return all[pi] if pi < all.size() else -1

## curva do analógico na direção: fina no centro, cheia na ponta (botões e direcional dão 1 e não mudam)
static func expo(x: float) -> float: return x * (.6 + .4 * x * x)

## vibração (21/12/2026): só se este jogador mexeu no joystick nos últimos 6 s; sem suporte, o Godot simplesmente ignora
static var padT := [-1e9, -1e9]
static func rumble(pi: int, weak: float, strong: float, dur: float) -> void:
	if pi < 0 or pi > 1 or autopilot or SIM != null or G.NOW - padT[pi] > 6: return
	var gp := padFor(pi)
	if gp >= 0: Input.start_joy_vibration(gp, clampf(weak, 0, 1), clampf(strong, 0, 1), dur)

# ---------- celular: inclinação do aparelho e acelerador automático (22/12/2026) ----------
static func phone() -> bool: return G.ISTOUCH and pads().is_empty()      # celular sem joystick
static var WEB := OS.has_feature("web")      # no navegador não há sensor de inclinação: sobram as setas na tela
static func tilting() -> bool: return phone() and not WEB and str(G.cfg.get("dir", 'tilt')) == 'tilt'
static func phoneAuto() -> bool: return phone() and int(G.cfg.get("tauto", 1)) == 1
const TILTMAX := [38.0, 28.0, 20.0]      # graus até o comando cheio: sensibilidade baixa, média, alta
static var tiltA := 0.0                  # ângulo filtrado (graus; + = lado direito para baixo)
static var SIMTILT = null                # testes
## gira como um volante: vale o ângulo em relação ao horizonte, com o celular em pé ou deitado para trás
static func pollTilt(dt: float) -> void:
	if not tilting(): return
	var g := Input.get_gravity(); var tau := .04
	if g.length() < 1.0: g = Input.get_accelerometer(); tau = .1      # aparelho sem sensor de gravidade: filtra mais
	if g.length() < 1.0: tiltA = 0.0; return
	tiltA += (rad_to_deg(asin(clampf(g.x / g.length(), -1, 1))) - tiltA) * (1 - exp(-dt / tau))
static func tilt() -> float:
	var a: float = tiltA if SIMTILT == null else SIMTILT; var mx: float = TILTMAX[clampi(int(G.cfg.get("sens", 1)), 0, 2)]
	return signf(a) * expo(clampf((absf(a) - 1.5) / (mx - 1.5), 0, 1))

static func K(c: String) -> bool: return KEYS.get(c, 0) == 1

static var autopilot := false   # testes: o humano pilota com a IA do original (aiInput)
static func inputFor(pi: int) -> Dictionary:
	if autopilot:
		for r in G.race.racers:
			if r.human and r.pi == pi:
				var a := Race.aiInput(r); a.cm = 0; a.tb = 1 if randf() < .01 else 0; return a
	var one: bool = G.race.humans == 1
	var st := 0.0; var ac := 0; var br := 0; var fi := 0; var ab := 0.0; var tb := 0; var kn := 0; var cm := 0
	if pi == 0 or one:
		if K('KeyA'): st -= 1
		if K('KeyD'): st += 1
		if K('KeyW'): ac = 1
		if K('KeyS'): br = 1
		if K('Space'): fi = 1
		if K('KeyQ'): ab -= 1
		if K('KeyE'): ab += 1
		if K('KeyR') or K('ShiftLeft'): tb = 1
		if K('KeyZ'): kn -= 1
		if K('KeyC'): kn += 1
		if K('KeyV'): cm = 1
	if pi == 1 or one:
		if K('ArrowLeft'): st -= 1
		if K('ArrowRight'): st += 1
		if K('ArrowUp'): ac = 1
		if K('ArrowDown'): br = 1
		if K('Enter') or K('Slash') or K('NumpadEnter') or K('Numpad0'): fi = 1
		if K('Comma'): ab -= 1
		if K('Period'): ab += 1
		if K('ShiftRight') or K('ControlRight'): tb = 1
		if K('BracketLeft') or K('Numpad1'): kn -= 1
		if K('BracketRight') or K('Numpad3'): kn += 1
		if K('Quote') or K('Numpad5'): cm = 1
	if pi == 0:
		if TOUCH.l: st -= 1
		if TOUCH.r: st += 1
		if TOUCH.b: br = 1
		if TOUCH.i: fi = 1
		if TOUCH.a: ac = 1
		if TOUCH.t: tb = 1
		if TOUCH.k1: kn -= 1
		if TOUCH.k2: kn += 1
		if TOUCH.c: cm = 1
		# direção analógica do toque (arrastar no lado esquerdo): soma como o analógico
		st += Touch.steer
		if tilting(): st += tilt()
		if phoneAuto() and not TOUCH.b:
			var q := Race.autoGas(pi); ac = q.x; br = q.y
	var gp := padFor(pi); var pc: Dictionary = padCfg.p[pi]
	if gp >= 0:
		var sx := expo(aVal(gp, 'right', pc)) - expo(aVal(gp, 'left', pc)); st += sx
		if aVal(gp, 'acc', pc) > .3: ac = 1; padT[pi] = G.NOW
		if aVal(gp, 'brake', pc) > .3: br = 1
		if absf(sx) > .1: padT[pi] = G.NOW
		if aVal(gp, 'item', pc) > .5: fi = 1
		ab += aVal(gp, 'abR', pc) - aVal(gp, 'abL', pc)
		if aVal(gp, 'turbo', pc) > .5: tb = 1
		if aVal(gp, 'knL', pc) > .5: kn -= 1
		if aVal(gp, 'knR', pc) > .5: kn += 1
		if aVal(gp, 'cam', pc) > .5: cm = 1
	if G.cfg.auto and not phone(): ac = 1
	if br: ac = 0
	return {st=maxf(-1, minf(1, st)), ac=ac, br=br, fi=fi, ab=maxf(-1, minf(1, ab)), tb=tb, kn=clampi(kn, -1, 1), cm=cm}

# ---------- teclado ----------
static func code_of(e: InputEventKey) -> String:
	var k := e.physical_keycode if e.physical_keycode else e.keycode
	match k:
		KEY_A: return 'KeyA'
		KEY_D: return 'KeyD'
		KEY_W: return 'KeyW'
		KEY_S: return 'KeyS'
		KEY_Q: return 'KeyQ'
		KEY_E: return 'KeyE'
		KEY_R: return 'KeyR'
		KEY_Z: return 'KeyZ'
		KEY_C: return 'KeyC'
		KEY_V: return 'KeyV'
		KEY_P: return 'KeyP'
		KEY_T: return 'KeyT'
		KEY_F: return 'KeyF'
		KEY_SPACE: return 'Space'
		KEY_LEFT: return 'ArrowLeft'
		KEY_RIGHT: return 'ArrowRight'
		KEY_UP: return 'ArrowUp'
		KEY_DOWN: return 'ArrowDown'
		KEY_ENTER: return 'Enter'
		KEY_KP_ENTER: return 'NumpadEnter'
		KEY_SLASH: return 'Slash'
		KEY_KP_0: return 'Numpad0'
		KEY_KP_1: return 'Numpad1'
		KEY_KP_3: return 'Numpad3'
		KEY_KP_5: return 'Numpad5'
		KEY_COMMA: return 'Comma'
		KEY_PERIOD: return 'Period'
		KEY_BRACKETLEFT: return 'BracketLeft'
		KEY_BRACKETRIGHT: return 'BracketRight'
		KEY_APOSTROPHE: return 'Quote'
		KEY_ESCAPE: return 'Escape'
		KEY_BACKSPACE: return 'Backspace'
		KEY_DELETE: return 'Delete'
		KEY_SHIFT: return 'ShiftRight' if e.location == KEY_LOCATION_RIGHT else 'ShiftLeft'
		KEY_CTRL: return 'ControlRight' if e.location == KEY_LOCATION_RIGHT else 'ControlLeft'
	return 'K' + str(k)

static func on_key(e: InputEventKey) -> void:
	var code := code_of(e)
	if not e.pressed:
		KEYS[code] = 0; return
	if e.echo and not (code.begins_with('Arrow') and not (Ui.CT.open and Ui.CT.cap != null) and (G.mode != 'race' or G.paused)): return      # seta segurada repete só nos menus
	if Ui.typing(): return
	if code == 'KeyF':   # regra do Estevão em todos os projetos: F = tela cheia
		Ui.toggleFs(); return
	if Ui.CT.open and Ui.CT.cap != null:
		if code == 'Escape': Ui.CT.cap = null; Ui.renderCtl()
		elif code == 'Backspace' or code == 'Delete':
			padCfg.p[Ui.CT.pi].map[Ui.CT.cap.act][Ui.CT.cap.slot] = ''; Ui.CT.cap = null; savePad(); Ui.renderCtl()
		return
	if Ui.CT.open and code == 'Escape': Ui.closeCtl(); return
	if code == 'KeyT' and G.mode != 'race': Ui.toggleFs(); return
	KEYS[code] = 1
	if G.mode == 'race' and (code == 'Escape' or code == 'KeyP'): Ui.pause(not G.paused); return
	if G.mode != 'race' or G.paused:
		if code == 'ArrowDown' or code == 'ArrowUp': Ui.navMove(0, 1 if code == 'ArrowDown' else -1)
		elif code == 'ArrowLeft' or code == 'ArrowRight': Ui.navMove(-1 if code == 'ArrowLeft' else 1, 0)
		elif code == 'Enter' or code == 'Space' or code == 'NumpadEnter': Ui.navOk()
		elif code == 'Escape' or code == 'Backspace': Ui.navBack()

static func blur() -> void:
	for k in KEYS: KEYS[k] = 0

# ---------- joystick nos menus ----------
static var padPrev := {ok=0, back=0, init=0}
static var pausePrev := [false, false]
static var navRep := {k='', t=0.0, n=0}      # n: leituras com o direcional segurado (num engasgo de quadro o tempo sozinho repetiria um toque simples)

static var _ph := false
static func pollPads() -> void:
	if phone() != _ph:      # ligou ou desligou o joystick no celular: troca os controles
		_ph = phone(); Ui.controls_changed()
	if Ui.CT.open:
		Ui.capPoll(); Ui.ctlLive()
		if Ui.CT.cap != null: return
	if G.mode == 'race' and G.race != null and not G.race.demo and not Ui.CT.open:
		for pi in G.race.humans:
			var p := aVal(padFor(pi), 'pause', padCfg.p[pi]) > .5
			if p and not pausePrev[pi]: Ui.pause(not G.paused)
			pausePrev[pi] = p
	var all := pads()
	Ui.gpHint(all.size() > 0 and (G.mode != 'race' or G.paused or G.race.demo))
	if all.is_empty(): return
	if not padPrev.init:
		padPrev.init = 1; Ui.navFix()
	var pc: Dictionary = padCfg.p[0]; var dx := 0; var dy := 0; var ok := 0; var back := 0
	for p in all:
		var ax := axis(p, 0); var ay := axis(p, 1)
		if pressed(p, 14) or ax < -.55 or aVal(p, 'left', pc) > .6: dx = -1
		if pressed(p, 15) or ax > .55 or aVal(p, 'right', pc) > .6: dx = 1
		if pressed(p, 12) or ay < -.55: dy = -1
		if pressed(p, 13) or ay > .55: dy = 1
		# menus (21/12/2026): X (índice 0) é o clique do mouse no que está em foco; Start também; Triângulo volta
		if pressed(p, 0) or pressed(p, 9): ok = 1
		if pressed(p, 3): back = 1
	var inRace: bool = G.mode == 'race' and not G.race.demo and not G.paused and not Ui.CT.open
	if inRace:
		navRep.k = ''; padPrev.ok = ok; padPrev.back = back; return
	var key := (str(dx) + ',' + str(dy)) if (dx or dy) else ''
	var t := Time.get_ticks_msec()
	if key != '':
		if navRep.k != key:
			navRep = {k=key, t=t + 380, n=0}; Ui.navMove(dx, dy)
		else:
			navRep.n += 1
			if t > navRep.t and navRep.n >= 8: navRep.t = t + 130; Ui.navMove(dx, dy)
	else: navRep.k = ''
	if ok and not padPrev.ok: Ui.navOk()
	if back and not padPrev.back: Ui.navBack()
	padPrev.ok = ok; padPrev.back = back
