class_name Inp
## Entrada: teclado, toque, joystick configurável (KEYSET, inputFor, act, padMove, ACOES, PAD_PADRAO...)
## (stub do esqueleto — será substituído pelo agente dono)

static func on_event(ev: InputEvent) -> void:
	pass

# ===== STUBS gerados: o dono substitui cada um pela versão portada (mantendo nome e ordem dos parâmetros) =====
static var KEYSET = null  # ORIGINAL linha 1260

static var KEY1 = null  # ORIGINAL linha 1262

static func keySet(i=null):
	push_warning('stub: Inp.keySet')
	return null  # ORIGINAL linha 1263 (arrow)

static func kd(list=null):
	push_warning('stub: Inp.kd')
	return null  # ORIGINAL linha 1264 (arrow)

static func getPads():
	push_warning('stub: Inp.getPads')
	return null  # ORIGINAL linha 1265

static func inputFor(i=null):
	push_warning('stub: Inp.inputFor')
	return null  # ORIGINAL linha 1266

static func readInput():
	push_warning('stub: Inp.readInput')
	return null  # ORIGINAL linha 1272

static func toWorld(e=null):
	push_warning('stub: Inp.toWorld')
	return null  # ORIGINAL linha 1610

static var ACOES = null  # ORIGINAL linha 1618

static var PAD_PADRAO = null  # ORIGINAL linha 1619

static var pad = null  # ORIGINAL linha 1620

static func savePad():
	push_warning('stub: Inp.savePad')
	return null  # ORIGINAL linha 1625

static func bindOn(g=null, k=null):
	push_warning('stub: Inp.bindOn')
	return null  # ORIGINAL linha 1626

static func act(g=null, a=null):
	push_warning('stub: Inp.act')
	return null  # ORIGINAL linha 1627

static func actEdge(g=null, a=null, i=null):
	push_warning('stub: Inp.actEdge')
	return null  # ORIGINAL linha 1628

static var actPrev = null  # ORIGINAL linha 1628

static func padMove(g=null):
	push_warning('stub: Inp.padMove')
	return null  # ORIGINAL linha 1629

static var NOMES_BOT = null  # ORIGINAL linha 1632

static func nomeBind(k=null):
	push_warning('stub: Inp.nomeBind')
	return null  # ORIGINAL linha 1633 (arrow)

static var cfgOpen = null  # ORIGINAL linha 1634

static func abrirCtl():
	push_warning('stub: Inp.abrirCtl')
	return null  # ORIGINAL linha 1635

static func fecharCtl():
	push_warning('stub: Inp.fecharCtl')
	return null  # ORIGINAL linha 1636

static func renderAcoes():
	push_warning('stub: Inp.renderAcoes')
	return null  # ORIGINAL linha 1637

static func atualizaBind(a=null):
	push_warning('stub: Inp.atualizaBind')
	return null  # ORIGINAL linha 1647

static func syncPadUI():
	push_warning('stub: Inp.syncPadUI')
	return null  # ORIGINAL linha 1648

static func pollCtl(dt=null):
	push_warning('stub: Inp.pollCtl')
	return null  # ORIGINAL linha 1649

static func getPad():
	push_warning('stub: Inp.getPad')
	return null  # ORIGINAL linha 1671

static func padEdge(g=null, i=null):
	push_warning('stub: Inp.padEdge')
	return null  # ORIGINAL linha 1672

# estado de entrada do original (linha 1585): teclas apertadas e ponteiro (toque/mouse)
static var keys := {}
static var ptr := {"active": false, "x": 0.0, "y": 0.0}
static var padPrev := {}
static var lastTap := 0.0
