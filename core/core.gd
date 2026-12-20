class_name Core
## Núcleo do jogo: laço (frame/update/draw), jogador, tiros, colisões, bônus, vidas/continues, HUD.
## Dono: agente CORE. (stub do esqueleto — será substituído)

static func boot(main: Node) -> void:
	pass

static func frame(dt: float) -> void:
	G.time += dt

static func draw() -> void:
	Neon.glow_text("PATRULHA NEON", G.W / 2.0, G.H / 2.0, 72, "#29f3ff", "center")

# ===== STUBS gerados: o dono substitui cada um pela versão portada (mantendo nome e ordem dos parâmetros) =====
static func resize():
	push_warning('stub: Core.resize')
	return null  # ORIGINAL linha 190

static var POW = null  # ORIGINAL linha 500

static var WEAP = null  # ORIGINAL linha 502

static var AMMO = null  # ORIGINAL linha 504

static func wcol(w=null):
	push_warning('stub: Core.wcol')
	return null  # ORIGINAL linha 505 (arrow)

static func fmtAmmo(q=null, w=null):
	push_warning('stub: Core.fmtAmmo')
	return null  # ORIGINAL linha 506 (arrow)

static func addAmmo(q=null, w=null):
	push_warning('stub: Core.addAmmo')
	return null  # ORIGINAL linha 507

static func useAmmo(q=null, w=null, n=null):
	push_warning('stub: Core.useAmmo')
	return null  # ORIGINAL linha 509

static func useMods(q=null, n=null):
	push_warning('stub: Core.useMods')
	return null  # ORIGINAL linha 510

static func sumLives():
	push_warning('stub: Core.sumLives')
	return null  # ORIGINAL linha 551

static func addLife():
	push_warning('stub: Core.addLife')
	return null  # ORIGINAL linha 552

static func settle(p=null):
	push_warning('stub: Core.settle')
	return null  # ORIGINAL linha 554

static func nearestPl(x=null, y=null):
	push_warning('stub: Core.nearestPl')
	return null  # ORIGINAL linha 556

static func hurtWhere(test=null):
	push_warning('stub: Core.hurtWhere')
	return null  # ORIGINAL linha 557

static func newPlayer(i=null):
	push_warning('stub: Core.newPlayer')
	return null  # ORIGINAL linha 661

static func newGame(n=null):
	push_warning('stub: Core.newGame')
	return null  # ORIGINAL linha 662

static func nextWave():
	push_warning('stub: Core.nextWave')
	return null  # ORIGINAL linha 667

static func makeWave(n=null):
	push_warning('stub: Core.makeWave')
	return null  # ORIGINAL linha 668

static func hits(e=null, x=null, y=null, m=null):
	push_warning('stub: Core.hits')
	return null  # ORIGINAL linha 877

static func hitEnemy(e=null, d=null, quiet=null):
	push_warning('stub: Core.hitEnemy')
	return null  # ORIGINAL linha 878

static func kill(e=null):
	push_warning('stub: Core.kill')
	return null  # ORIGINAL linha 879

static func separar(list=null, minD=null, ky=null, keyZ=null):
	push_warning('stub: Core.separar')
	return null  # ORIGINAL linha 891

static func dropPow(x=null, y=null, k=null):
	push_warning('stub: Core.dropPow')
	return null  # ORIGINAL linha 894

static func hurt():
	push_warning('stub: Core.hurt')
	return null  # ORIGINAL linha 895

static func bomb():
	push_warning('stub: Core.bomb')
	return null  # ORIGINAL linha 906

static func droneXY(i=null, p=null):
	push_warning('stub: Core.droneXY')
	return null  # ORIGINAL linha 912 (arrow)

static func update(dt=null):
	push_warning('stub: Core.update')
	return null  # ORIGINAL linha 1675

static func collect(k=null):
	push_warning('stub: Core.collect')
	return null  # ORIGINAL linha 1785

static func collect1(k=null):
	push_warning('stub: Core.collect1')
	return null  # ORIGINAL linha 1789

static func firePlayer(dt=null):
	push_warning('stub: Core.firePlayer')
	return null  # ORIGINAL linha 1794

static func fireShot():
	push_warning('stub: Core.fireShot')
	return null  # ORIGINAL linha 1799

static func armasHud(q=null):
	push_warning('stub: Core.armasHud')
	return null  # ORIGINAL linha 1834

static func bombHud(x=null, y=null, n=null, col=null, al=null):
	push_warning('stub: Core.bombHud')
	return null  # ORIGINAL linha 1837

static func bar(label=null, v=null, max=null, col=null, y=null, rt=null):
	push_warning('stub: Core.bar')
	return null  # ORIGINAL linha 1838

static func frameBody(dt=null, raw=null):
	push_warning('stub: Core.frameBody')
	return null  # ORIGINAL linha 1909

static func setState(s=null):
	push_warning('stub: Core.setState')
	return null  # ORIGINAL linha 1927

static func livesHud():
	push_warning('stub: Core.livesHud')
	return null  # ORIGINAL linha 1936

static func gameOver():
	push_warning('stub: Core.gameOver')
	return null  # ORIGINAL linha 1941

static func showCont():
	push_warning('stub: Core.showCont')
	return null  # ORIGINAL linha 1942

static func doContinue():
	push_warning('stub: Core.doContinue')
	return null  # ORIGINAL linha 1945
