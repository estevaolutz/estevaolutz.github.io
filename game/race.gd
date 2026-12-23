class_name Race
## "CORRIDA" do original: startRace, obsState(em Trk), prog, advance, onLap, toggleCock, boom, hit, damage,
## explode, knockOut, eliminate, landHit, crashObs, ahead, pickItem, useLapTurbo, useItem, startFall, respawn,
## aiInput, updRace, camFor, drawRace, showResults (dados), startChamp, demoNext.
## A corrida (race) e cada nave (r) são Dictionary com os MESMOS campos do JS (todos criados em startRace).

const AIN := ['Vulto', 'Faísca', 'Cometa', 'Órbita', 'Prisma', 'Neblina', 'Zênite']
const AIC := [4, 2, 6, 7, 3, 9, 5]      # cor preferida de cada rival (índice em CORES); se o jogador pegou, usa uma livre
const AIM := [9, 5, 2, 7, 6, 3, 8]      # nave preferida de cada rival
## primeiro da lista de preferência que ainda está livre
static func _livre(pref: int, used: Array, n: int) -> int:
	if not used.has(pref): used.append(pref); return pref
	for k in [8, 1, 0, 9, 5, 7, 6, 3, 2, 4]:
		if k < n and not used.has(k): used.append(k); return k
	return pref
## cores das naves: o jogador escolhe a dele; ninguém repete cor nem modelo na mesma corrida (23/12/2026)
const CORES := [['Verde', '#9dff3b'], ['Ciano', '#3de0ff'], ['Vermelho', '#ff4040'], ['Laranja', '#ff8a2a'], ['Dourado', '#ffd700'], ['Rosa', '#ff6cc4'], ['Roxo', '#a85cff'], ['Branco', '#f4f4f4'], ['Azul', '#4a7dff'], ['Menta', '#1fd9a0']]
static func hcol(p: int) -> String: return CORES[int(G.cfg.get('col' + str(p + 1), p)) % CORES.size()][1]
const ITEMS := {missil=['Míssil', '#ff4d6d'], mina=['Mina', '#ff9a2e'], escudo=['Escudo', '#7df9ff'], turbo=['Turbo', '#ffe14d'], laser=['Laser', '#ff6bff'], fase=['Fase', '#cfe4ff']}
const ITEMK := ['missil', 'mina', 'escudo', 'turbo', 'laser', 'fase']
# 22/12/2026: o Estevão achou o Normal muito fácil; o Normal passou a ser um pouco mais duro que o Difícil antigo, e o Difícil subiu junto
const DIFF := [0.92, 0.95, 0.985]      # 1 = a mesma velocidade de base do jogador (todas as naves têm a mesma aceleração)
const AICURVE := [0.78, 0.92, 0.94]     # quanto da aderência a IA usa nas curvas
static var TURN := 2.6
static var ASSIST := .55
static var BANKMAX := .8
# LAT, LDRAG e CENT subiram juntos (×1,33, 21/12/2026): mesma velocidade lateral e mesma inclinação nas curvas, resposta mais rápida
static var LAT := 125.0
static var LDRAG := 3.2
static var CENT := 1.2
static var HELP := .46             # ajuda da inclinação na curva aberta (era .58: em curva aberta quase não era preciso virar)
## força para fora na curva, já descontada a ajuda da pista inclinada (22/12/2026). Curva aberta e inclinada (raio >= 120 m) se segura de
## acelerador no fundo com ~80% do comando; curva fechada (raio <= 60) pede tirar o pé ou drift. Antes a inclinação ajudava só ~13%
## e a nave ficava presa na mureta de fora em qualquer curva aberta.
## 23/12/2026 (o Estevão pediu a nave "mais solta na mão"): só para o jogador, a derrapada lateral demora a morrer (PDRAG), a pista inclinada
## quase não ajuda (PHELP), as asas demoram mais a nivelar ao soltar (PSTDN) e o ar empurra a nave de leve o tempo todo (PWIND)
static var PDRAG := 1.6
static var PHELP := .16
static var PWIND := 6.5
static var PSTDN := 7.0
static func cenP(k: float, b: float) -> float: return cenK(k, b, PHELP) * 1.1
static func cenK(k: float, b: float, hp := HELP) -> float:
	var R := 1.0 / maxf(absf(k), 1e-4)
	var help := lerpf(minf(.25, hp), hp, clampf((R - 60.0) / 60.0, 0, 1)) * clampf(b * signf(k) / .16, 0, 1)
	return CENT * (1.0 - help)
const ROLLW := 13.0          # rolagem das asas (mola): rapidez no chão, no ar e amortecimento (<1 = passa um tiquinho do ponto)
const ROLLA := 7.0
const ROLLZ := .7
const STUP := 9.0            # rampa do comando por segundo: apertar ~0,11 s; soltar ou inverter ~0,07 s (toque curto = correção fina)
const STDN := 14.0
static var WALLHIT := .2     # mureta: perda da pancada, arrasto por segundo e energia por segundo de quem fica esfregando
static var WALLDRAG := 3.2
static var WALLEN := 20.0
const SLOPE := .3            # ladeira: até ±12% de velocidade máxima
const BANKDRAG := .07        # asa inclinada perde até 7% da máxima (no drift não)
const CALM := 10.0           # na largada as caixas só dão turbo ou escudo
const MERCY := [18.0, 11.0, 7.0]   # por dificuldade: depois de atirar num jogador, os rivais esperam isto para mirar nele de novo
const AIDRIFT := [.2, .5, .8]         # mini-turbo da IA na saída das curvas
# elástico por dificuldade: [distância em que começa, distância em que está cheio, fator da velocidade]
const RBFRONT := [[10.0, 200.0, .82], [50.0, 220.0, .88], [60.0, 240.0, .88]]     # rival à frente do jogador espera um pouco
const RBBACK := [[70.0, 260.0, 1.03], [60.0, 260.0, 1.05], [50.0, 240.0, 1.08]]   # rival atrás: só um empurrãozinho, e nada perto do jogador (era até 1.2: ultrapassava de graça)
const GRAV := 55.0
const EMAX := 150.0
const PTS := [10, 8, 6, 5, 4, 3, 2, 1]
static var PROF := {ship=0, boxes=0, obs=0, submit=0}

const MINER := 4.5        # meia-largura de colisão da mina, uma esfera de energia (23/12/2026: era 2,7; a mina de metal com espinhos ficou exagerada)
const BOOSTW := 9.0      # meia-largura da faixa de turbo (a mesma do deck.gdshader)
static func _rnd(a: float, b: float) -> float: return a + randf() * (b - a)

static func startRace(def: Dictionary, opt := {}) -> void:
	var T := Trk.trackDecor(Trk.buildTrack(def.pieces))
	var gm: String = 'race' if opt.get("demo") else ('race' if G.champ != null else str(G.cfg.get("gm", 'race')))
	var des = def.get('des') if not opt.get('demo') else null      # Desafio da semana
	if des != null: gm = 'race'
	var humans: int = 0 if opt.get("demo") else (1 if des != null else int(G.cfg.players))
	var nAI: int = 6 if opt.get("demo") else (0 if gm == 'tt' else (Desafio.rivais(des) if des != null else int(G.cfg.ai)))
	if gm == 'elim' and humans + nAI < 2: nAI = 1
	if gm == 'battle' and humans + nAI < 2: nAI = 3
	var gkey := 'cf_g_' + Trk.thash(str(def.get('antes', def.name)) + '|' + ",".join(def.pieces))
	var own = Save.get_v(gkey, null) if (humans == 1 and not opt.get("demo") and gm == 'tt') else null      # a melhor volta do jogador
	var R := {T=T, def=def, gm=gm, gkey=gkey, des=des, rg=(des.rg if des != null else ''), own=own, ghost=(Metas.fantasma(def, own) if (humans == 1 and not opt.get("demo") and gm == 'tt') else null), md0=Metas.medalha(def, float(own.t) if own != null else 0.0), elim=[], maxLap=0, slowT=0.0, tempoUp=0,
		cps=([T.L * 1 / 6, T.L * 2 / 6, T.L * 3 / 6, T.L * 4 / 6, T.L * 5 / 6] if gm == 'tt' else []), demo=bool(opt.get("demo", false)), from=opt.get("from", 'select'), humans=humans,
		laps=(99 if opt.get("demo") else (999 if (gm == 'elim' or gm == 'battle') else (Desafio.voltas(des) if des != null else int(G.cfg.laps)))), time=(0.0 if opt.get("demo") else -3.6), racers=[], boxes=[], missiles=[], mines=[], fx=[], beams=[], rings=[], blasts=[], lands=[], order=[], end=0.0,
		cams=[], focus=0, beeps=4, trT=0.0, photo=-99.0}
	G.race = R
	var order := []; var usedM := []; var usedC := []
	for p in humans: usedM.append(int(des.nave if des != null else G.cfg.get('ship' + str(p + 1), 0)) % Ships.N); usedC.append(int(G.cfg.get('col' + str(p + 1), p)) % CORES.size())
	for k in nAI: order.append({ai=k})
	for k in humans: order.append({h=k})
	for k in order.size():
		var o: Dictionary = order[k]
		var row := k / 3; var s: float = T.L - 8 - row * 14; var d: float = [-19, 0, 19][k % 3]
		var isAI := o.has("ai")
		var pers: String = (['', 'agressivo', 'bloqueio'][o.ai] if o.ai < 3 else '') if (isAI and nAI >= 3 and not opt.get("demo")) else ''
		var hi: int = o.get("h", -1)
		var r := {id=k, s=s, lap=-1, d=d, v=0.0, h=0.0, vh=0.0, air=0, fall=0.0, spin=0.0, spinA=0.0, stun=0.0, shield=0.0, boost=0.0, inv=0.0, item=null, roll=0.0, sv=0.0, bob=randf() * 6,
			pers=pers, en=EMAX, lt=0, w=0.0, ab=0.0, bankA=0.0, vd=0.0, drift=0, dc=0.0, lives=3, out=0, tl=(T.L / 6 / 58 + 10 if gm == 'tt' else 0.0), cpi=0, gh=[], ghT=0.0, pd=0,
			psi=0.0, human=not isAI, pi=hi, model=(int(des.nave if des != null else G.cfg.get('ship' + str(hi + 1), 0)) % Ships.N if not isAI else _livre(AIM[o.ai % 7], usedM, Ships.N)), trail=[], shake=0.0, flash=0.0,
			name=(('Jogador ' + str(hi + 1)) if humans > 1 else 'Você') if not isAI else AIN[o.ai % 7], col=hcol(hi) if not isAI else CORES[_livre(AIC[o.ai % 7], usedC, CORES.size())][1],
			skill=(.97 if opt.get("demo") else DIFF[G.dif()]) * (.965 + randf() * .05), off=(randf() * 2 - 1) * 15, useT=0.0, fin=0, ft=0.0, lapT=0.0, best=0.0, rank=k + 1, prevFire=0,
			sc=1.0, hb=0.0, hbv=0.0, pit=0.0, wob=0.0, wobT=0.0, bnc=0, field=0.0, gapK=0, thrL=0.0, knA=0.0, knW=0, lane=0, slotOk=0, wallF=0.0, wh=0, falls=0, fl=[], expl=0,
			cmW=0, prevTb=0, bst=0, lowW=0, prank=0, ghd=null, fp=Vector3.ZERO, fF=Vector3(1, 0, 0), fU=Vector3(0, 1, 0), fv=Vector3.ZERO, outT=0.0, dnf=0, bank=0.0,
			bankW=0.0, stS=0.0, slS=0.0, drT=0.0, dlv=0, calm=0.0, goT=9.0, acP=0, goD=randf() * .45, offT=0.0, hw=2.0, bmpT=0.0, rumT=0.0, cvT=0.0, gv=0.0, mxl=-1, wT=0.0, brL=0.0, gho=0.0, fase=0.0, hk='', hT=1.0, hs=1, evT=0.0, evD=0, evOk=0.0, prevKn=0, lock=-1.0, lockB=0.0}
		r.hw = Ships.models()[r.model % Ships.N].span * 1.45 * r.sc
		R.racers.append(r)
	if gm != 'tt':
		var its: Array = T.items.duplicate()
		if gm == 'battle':
			var q := 80.0
			while q < T.L - 40: its.append(q); q += 160
		else: its = _more_items(T, its)
		if R.rg == 'semitem': its = []
		for s in its:
			var bw := minf(24.0, Trk.fr(T, s).w / 2 - 6)      # cinco por fileira, de uma ponta à outra da pista
			for k in 5: R.boxes.append({s=s, d=(k - 2) * bw / 2, t=0.0, a=randf() * 6})
	for p in maxi(1, humans): R.cams.append(null)
	G.paused = false
	if not opt.get("demo"):
		Snd.engineOn(humans); Ui.showScreen(''); G.mode = 'race'; Ui.setTouch()
	Snd.TEMPO = 128; Snd.musicLevel()
	Scene.track_changed()

const ROWGAP := 1000.0      # distância mínima entre fileiras (23/12/2026: com cinco caixas por fileira, menos fileiras; era 380)
## fileiras de caixas: trechos retos e livres, longe de outra fileira, de vão e de obstáculo
static func _more_items(T: Trk.TrackT, its: Array) -> Array:
	var out := []; var s := 200.0
	for o in its:      # das que vêm nas peças, ficam as que respeitam a distância
		if not out.any(func(q): return minf(absf(q - o), T.L - absf(q - o)) < ROWGAP * .8): out.append(o)
	while s < T.L - 120:
		var ok := true
		for o in out:
			var a := absf(o - s); if minf(a, T.L - a) < ROWGAP: ok = false; break
		if ok:
			for ob in T.obs:
				var a: float = ob.s - s
				if a > -25 and a < 110: ok = false; break
		if ok:
			for q in range(-20, 61, 5):
				var f := Trk.fr(T, fposmod(s + q, T.L))
				if absf(f.k) > .0045 or f.gap or (f.fl & 11) or f.U.y < .75 or f.w < 46: ok = false; break
		if ok: out.append(s); s += ROWGAP
		else: s += 6
	return out

static func prog(r: Dictionary) -> float: return r.lap * G.race.T.L + r.s
static func advance(r: Dictionary, ds: float) -> void:
	r.s += ds; var L: float = G.race.T.L
	while r.s >= L:
		r.s -= L; r.lap += 1; onLap(r)
	while r.s < 0: r.s += L

static func onLap(r: Dictionary) -> void:
	var R: Dictionary = G.race
	if r.lap <= r.mxl: return      # recuou numa explosão e cruzou a linha de novo: esta volta já foi contada
	r.mxl = r.lap
	if r.lap >= 1:
		var lt: float = R.time - r.lapT
		if not r.best or lt < r.best: r.best = lt
		if r.human and R.gm == 'tt' and R.humans == 1 and r.gh.size() > 10 and (R.own == null or lt < R.own.t):
			R.own = {t=lt, p=r.gh, m=r.model}; Save.set_v(R.gkey, R.own); R.ghost = Metas.fantasma(R.def, R.own)      # o fantasma seguinte já entra nesta volta
	r.lapT = R.time; r.gh = []; r.ghT = 0.0
	if R.gm == 'tt' and r.human and r.lap >= 1:
		r.cpi = 0; r.tl += R.T.L / 6 / 58 + 3
	if r.lap > R.maxLap and r.lap >= 1:
		R.maxLap = r.lap
		if R.gm == 'elim': eliminate()
	if r.lap >= 1 and not r.fin:
		r.lt = 1
	if R.gm == 'elim' or R.gm == 'battle': return
	if r.lap >= R.laps and not r.fin:
		r.fin = 1; r.ft = R.time; R.order.append(r)
		var close := false
		for o in R.racers:
			if o != r and not o.out and ((o.fin and R.time - o.ft < .7) or (not o.fin and o.lap == R.laps - 1 and R.T.L - o.s < 35)): close = true; break
		var hum := false
		for o in R.racers:
			if o.human and (o == r or not o.fin or R.time - o.ft < .7): hum = true; break
		if close and hum:
			R.slowT = 2.2; R.photo = R.time
		elif r.human: R.slowT = maxf(R.slowT, .9)
		if r.human:
			Snd.sfx('finish')
	elif r.human and r.lap == R.laps - 1 and R.laps > 1:
		if not R.tempoUp:
			R.tempoUp = 1; Snd.TEMPO = 146
	if r.human and r.lap > 0 and not r.fin: Snd.sfx('lap')

## este jogador está na visão de dentro? (a regra "De dentro" do Desafio obriga)
static func cockOf(pi: int) -> bool:
	if G.race != null and G.race.get('rg', '') == 'cabine': return true
	return G.cfg.get("cock") is Array and int(G.cfg.cock[pi]) == 1
static func toggleCock(pi: int) -> void:
	if G.race != null and G.race.get('rg', '') == 'cabine': return
	if not (G.cfg.get("cock") is Array): G.cfg.cock = [0, 0]
	G.cfg.cock[pi] = 0 if G.cfg.cock[pi] else 1; Save.set_v('cf_cfg', G.cfg)
	if G.race != null:
		for x in G.race.racers:
			if x.human and x.pi == pi:
				break
	Ui.camLabel()

static func boom(p: Vector3, col := 'spark', n := 18) -> void:
	for i in n: Fx.add({p=p, v=Vector3((randf() - .5) * 40, (randf() - .3) * 30, (randf() - .5) * 40), l=.6 + randf() * .5, c=col})

static func nearS(s: float) -> float:
	var R = G.race
	if R == null or R.demo: return 0.0
	var d := 1e9
	for h in R.racers:
		if not h.human: continue
		var x: float = absf(s - h.s); x = minf(x, R.T.L - x); d = minf(d, x)
	return maxf(0, 1 - d / 240)
static func nearR(r: Dictionary) -> float: return 1.0 if r.human else nearS(r.s)

static func hit(r: Dictionary, big: int, by = null, dmg := 0.0, kind := 'missil') -> void:
	var R: Dictionary = G.race
	if r.fall > 0 or r.inv > 0 or r.out or r.fase > 0: return
	if r.shield > 0:
		r.shield = 0.0; boom(Rd.shipBasis(r, R.T).pos, 'shield', 14)
		if nearR(r) > 0: Snd.sfx('shieldHit')
		return
	r.hk = kind; r.hs = 1 if randf() < .5 else -1; r.spin = {missil=1.4, mina=1.25, laser=1.0}[kind]; r.hT = r.spin; r.v *= .3; var hp: Vector3 = Rd.shipBasis(r, R.T).pos; boom(hp, 'spark', 26); R.blasts.append({p=hp, t=0.0, c={missil='missile', mina='mine', laser='laser'}[kind]})
	if kind == 'laser': Snd.sfx('zap', nearR(r))
	else: Snd.boom(nearR(r), big)
	if kind == 'mina':
		var fg := Trk.fr(R.T, r.s); R.lands.append({p=fg.p + fg.R * r.d + fg.U * .3, F=fg.F, R=fg.R, t=0.0, col='mine', k=1.4})
	if r.human: r.shake = .5; r.flash = .5
	r.gho = r.spin + 1.0
	r.inv = r.spin + 1.0   # fôlego: não leva dois tiros seguidos
	rumble(r, .6, 1.0, .45)
	if by != null and not by.human: r.calm = R.time + MERCY[G.dif()]
	if R.gm == 'battle':
		r.lives -= 1
		if r.lives <= 0: knockOut(r, 'Fora da batalha!'); return
	damage(r, dmg if dmg else (30.0 if big else 22.0))

## vibração do joystick: só para quem está jogando com ele (Inp.rumble ignora quem usa teclado ou toque)
## rastro de cada tipo de estrago: fogo e fumaça, estilhaços da mina ou faíscas elétricas
static func _hurt(r: Dictionary) -> void:
	var p: Vector3 = Rd.shipBasis(r, G.race.T).pos; var j := Vector3(randf() - .5, randf() - .3, randf() - .5)
	if r.hk == 'missil': Fx.part(p + j * 3, j * 10, .9, Color(1, .5, .18), 1, 1.4, 0.0, 2.6); Fx.part(p + j * 2, j * 26, .5, Color(1, .75, .35), 0, 2.0, .05, 1.3)
	elif r.hk == 'mina': Fx.part(p - Vector3(0, 2, 0) + j * 3, Vector3(j.x * 40, 10 + randf() * 26, j.z * 40), .8, Color(1, .42, .12), 2, .8, randf_range(.8, 2.0), 1.0)
	else: Fx.part(p + j * 4, j * 34, .3, Color(1, .45, 1), 0, 3.0, .04, .9)

static func rumble(r: Dictionary, weak: float, strong: float, dur: float) -> void:
	if r.human and not r.fin and not G.race.demo: Inp.rumble(r.pi, weak, strong, dur)

static func damage(r: Dictionary, a: float) -> void:
	if r.out or r.fall > 0: return
	r.en -= a * (2.0 if G.race.rg == 'fragil' else 1.0)
	if r.en <= 0: explode(r)
	elif r.human and r.en < 45 and not r.lowW:
		r.lowW = 1; Snd.sfx('warn')

static func explode(r: Dictionary) -> void:
	var B := Rd.shipBasis(r, G.race.T); boom(B.pos, 'missile', 50); G.race.blasts.append({p=B.pos, t=0.0, c='missile'}); G.race.blasts.append({p=B.pos + Vector3(0, 3, 0), t=-.15, c='flame'}); Snd.boom(nearR(r), 1)
	if r.human: r.shake = .8; r.flash = .8
	rumble(r, 1.0, 1.0, .5)
	startFall(r, 1)

static func knockOut(r: Dictionary, t: String) -> void:
	var R: Dictionary = G.race
	var B := Rd.shipBasis(r, R.T); boom(B.pos, 'missile', 50); R.blasts.append({p=B.pos, t=0.0, c='missile'}); Snd.boom(nearR(r), 1); r.out = 1; r.outT = R.time; R.elim.append(r)

static func eliminate() -> void:
	var act = G.race.racers.filter(func(o): return not o.out)
	if act.size() <= 1: return
	act.sort_custom(func(a, b): return prog(a) < prog(b))
	knockOut(act[0], 'Eliminado!')

static func landHit(r: Dictionary, imp: float, fm: Trk.Fm) -> void:
	# pouso amortecido pelo campo eletromagnético: sem pancada, só uma ondulação de energia e uma leve compressão
	var k := minf(1, imp / 30); r.hbv = -minf(6, 1.5 + imp * .2); r.pit = r.pit - k * .06; r.wob = maxf(r.wob, k * .06); r.wobT = 0.0; r.bnc = 0; r.field = .6
	var c0: Vector3 = fm.p + fm.R * r.d + fm.U * .3
	G.race.lands.append({p=c0, F=fm.F, R=fm.R, t=0.0, col='field', k=.3 + k * .5})
	for i in 8:
		var a := randf() * PI * 2
		Fx.add({p=c0, v=fm.F * (cos(a) * 8 + r.v * .5) + fm.R * (sin(a) * 8) + fm.U * (1 + randf() * 3), l=.3, c='field'})
	Snd.sfx('field', nearR(r) * (.4 + k * .6))

## obstáculo (pêndulo, portão, pistão, parede da fenda). Castigo maior desde 22/12/2026: quase para, roda e perde um quinto da energia
static func crashObs(r: Dictionary) -> void:
	if r.inv > 0 or r.out or r.fall > 0 or r.fase > 0: return
	rumble(r, .6, 1.0, .45); r.v *= .3; r.hk = ''; r.spin = .8; r.inv = 1.6; r.gho = 1.8; r.boost = 0.0; r.drift = 0; r.dc = 0.0; var B := Rd.shipBasis(r, G.race.T); boom(B.pos, 'spark', 22); G.race.blasts.append({p=B.pos, t=0.0, c='warn'}); Snd.boom(nearR(r) * .8)
	if r.human: r.shake = .6; r.flash = .45
	damage(r, 30)

static func ahead(r: Dictionary, mx: float, mn := 0.0):
	var best = null; var bd := 1e9
	for o in G.race.racers:
		if o == r or o.fall > 0 or o.fin or o.out: continue
		var d := prog(o) - prog(r)
		if d > mn and d < mx and absf(d) < bd: bd = absf(d); best = o
	return best

static func pickItem(r: Dictionary) -> String:
	if G.race.rg == 'missil': return 'missil'
	if G.race.time < CALM and G.race.gm != 'battle': return 'turbo' if randf() < .5 else 'escudo'   # largada sem tiroteio
	var n: int = G.race.racers.size(); var q: float = float(r.rank - 1) / (n - 1) if n > 1 else .5
	var ag := 2.0 if (r.pers == 'agressivo' or G.race.gm == 'battle') else 1.0
	var w := {missil=(2 + 2 * q) * ag, mina=3 - 2 * q, escudo=2.0, turbo=(.5 if G.race.gm == 'battle' else 1 + 3 * q), laser=(1 + 1.5 * q) * ag, fase=1.7}
	var t := 0.0
	for k in w: t += w[k]
	var x := randf() * t
	for k in w:
		x -= w[k]
		if x <= 0: return k
	return 'turbo'

static func useLapTurbo(r: Dictionary) -> void:
	if not r.lt or r.fall > 0 or r.out: return
	r.lt = 0; r.boost = maxf(r.boost, 2.4); r.v += 18; rumble(r, .5, .3, .4)
	if nearR(r) > 0: Snd.sfx('turbo', maxf(.5, nearR(r)))
	var B := Rd.shipBasis(r, G.race.T); G.race.blasts.append({p=B.pos + B.F * -3, t=.2, c='boost'})

static func useItem(r: Dictionary) -> void:
	if r.item == null or r.roll > 0 or r.fall > 0: return
	var it: String = r.item; r.item = null; var R: Dictionary = G.race; var T: Trk.TrackT = R.T
	if it == 'missil':
		var tg = null
		if r.pers == 'agressivo':
			for h in R.racers:
				if h.human and R.time >= h.calm and prog(h) > prog(r) and prog(h) - prog(r) < 500: tg = h; break
		if tg == null: tg = ahead(r, 400, -5.0)      # vale também a nave que está ao lado
		if tg != null and tg.human and not r.human: tg.calm = R.time + MERCY[G.dif()]
		R.missiles.append({s=r.s + 3, d=r.d, v=r.v + 40, t=tg, life=8.0, own=r, age=0.0}); Snd.sfx('missile', nearR(r))
	elif it == 'mina':
		R.mines.append({s=fmod(fmod(r.s - 5, T.L) + T.L, T.L), d=r.d, arm=.6, life=45.0, own=r, a=0.0}); Snd.sfx('mine', nearR(r))
	elif it == 'escudo':
		r.shield = 10.0
		if nearR(r) > .5: Snd.sfx('shield')
	elif it == 'turbo':
		r.boost = 2.6; r.v += 20; rumble(r, .5, .3, .4)
		if nearR(r) > 0: Snd.sfx('turbo', nearR(r))
	elif it == 'fase':      # 3 s de espectro: atravessa paredes, obstáculos, naves e tiros; não recarrega energia
		r.fase = 3.0; r.inv = 0.0; r.spin = 0.0; Snd.sfx('fase', nearR(r)); rumble(r, .3, .1, .3)
		for m in R.missiles:
			if m.t == r: m.t = null; m.miss = r; m.life = minf(m.life, 1.2)
	elif it == 'laser':
		var t = ahead(r, 160); var a: Vector3 = Rd.shipBasis(r, T).pos; Snd.sfx('laser', nearR(r))
		if t != null:
			R.beams.append({a=a, b=Rd.shipBasis(t, T).pos, t=.25}); hit(t, 0, r, 20, 'laser')
		else: R.beams.append({a=a, b=a + Trk.fr(T, r.s).F * 120, t=.25})

## manobra de evasão (pedido de 23/12/2026): o giro de 90° apertado com um míssil chegando vira um parafuso para o lado e o míssil perde a nave
const EVWIN := [1.5, 1.15, .85]      # quantos segundos antes do impacto já vale (Fácil, Normal, Difícil)
const AIEVADE := [.2, .33, .45]      # chance de um rival escapar
static func evade(r: Dictionary, dir: int) -> void:
	if r.lock < 0 or r.lock > EVWIN[G.dif()] or r.evT > 0 or r.spin > 0 or r.fall > 0: return
	var hs: float = G.race.T.W[Trk.fr(G.race.T, r.s).i] / 2.0
	if absf(r.d + dir * 9) > hs - 4: r.vd -= dir * 4      # sem espaço daquele lado: gira no lugar
	else: r.vd += dir * 24
	r.evT = EVDUR; r.evD = dir; r.evOk = G.race.time; r.lock = -1.0; r.inv = maxf(r.inv, .35)
	for m in G.race.missiles:
		if m.t == r: m.t = null; m.miss = r; m.life = minf(m.life, .9)
	if r.human: Snd.sfx('evade'); rumble(r, .5, .2, .25)
const EVDUR := .55

static func startFall(r: Dictionary, ex := 0) -> void:
	var T: Trk.TrackT = G.race.T
	var B := Rd.shipBasis(r, T); r.expl = 1 if ex else 0; r.drift = 0; r.dc = 0.0; r.falls += 1
	r.fl.append(str(T.piece[Trk.fr(T, r.s).i]) + ("a" if r.air else "") + ("s" if r.spin > 0 else "") + ("X" if ex else "") + "h" + str(roundi(r.h)) + "d" + str(roundi(r.d)) + "v" + str(roundi(r.v)))
	r.fall = 1.6; r.fp = B.pos; r.fF = B.F; r.fU = B.U; r.fv = B.fm.F * (r.v * .7) + Vector3(0, r.vh if r.air else 0.0, 0); r.air = 0; r.h = 0.0
	if not ex:
		if r.human: Snd.sfx('fall')
	else:
		r.fall = 2.0; r.fv = Vector3(0, 6, 0)
	r.trail = []

static func respawn(r: Dictionary) -> void:
	var T: Trk.TrackT = G.race.T
	if r.expl:
		r.s -= 70
		if r.s < 0: r.s += T.L; r.lap -= 1
	var i := int(floor(r.s / T.ds)) + 12
	for q in T.N:
		var j := (i + q) % T.N
		if not T.gap[j] and T.U[j].y > .88 and not T.gap[(j + 6) % T.N]:
			var ns := j * T.ds; var dd: float = ns - r.s
			if dd < 0: dd += T.L
			advance(r, dd); break
	r.trail = []; r.psi = 0.0; r.w = 0.0; r.bankA = 0.0; r.bankW = 0.0; r.stS = 0.0; r.slS = 0.0; r.gapK = 0; r.vd = 0.0; r.hb = 0.0; r.hbv = 0.0; r.pit = 0.0; r.wob = 0.0; r.bnc = 0; r.fall = 0.0; r.d = 0.0
	r.en = EMAX if r.expl else maxf(r.en, 60); r.lowW = 0; r.expl = 0; r.v = 26.0; r.h = 0.0; r.vh = 0.0; r.inv = 1.6; r.gho = 1.6; r.spin = 0.0

static func _clamp1(x: float) -> float: return maxf(-1, minf(1, x))

## distância na pista de r até o (metros, + = o está à frente)
static func _dsOf(r: Dictionary, o: Dictionary) -> float:
	var x: float = o.s - r.s; var L: float = G.race.T.L
	return x - L if x > L / 2 else (x + L if x < -L / 2 else x)
## linha mais vazia entre algumas sorteadas
static func _free_line(r: Dictionary, lim: float) -> float:
	var best := 0.0; var bs := -1.0
	for k in 5:
		var c := (randf() * 2 - 1) * lim; var m := 99.0
		for o in G.race.racers:
			if o != r and not o.out and absf(_dsOf(r, o)) < 45: m = minf(m, absf(o.d - c))
		if m > bs: bs = m; best = c
	return best
## outra nave está mais perto desta caixa e indo para ela
static func _taken(r: Dictionary, d: float) -> bool:
	for o in G.race.racers:
		if o == r or o.out: continue
		var x := _dsOf(r, o)
		if x > -3 and x < 35 and absf(o.d - d) < 5: return true
	return false
static func _apart(r: Dictionary, tgt: float, lim: float) -> float:
	for o in G.race.racers:
		if o == r or o.out or o.fall > 0 or o.gho > 0 or absf(_dsOf(r, o)) > 13: continue
		var gap: float = r.hw + o.hw + 2.5; var sd := signf(r.d - o.d)
		if sd == 0: sd = 1.0 if r.id > o.id else -1.0
		if (tgt - o.d) * sd < gap: tgt = clampf(o.d + sd * gap, -lim, lim)
	return tgt
static func _inside(r: Dictionary) -> bool:
	for o in G.race.racers:
		if o != r and not o.out and o.fall <= 0 and absf(_dsOf(r, o)) < 6 and absf(o.d - r.d) < (r.hw + o.hw) * .8: return true
	return false
static func _tail(r: Dictionary) -> bool:
	for o in G.race.racers:
		if o == r or o.out or o.fall > 0 or o.gho > 0 or r.gho > 0: continue
		var x := _dsOf(r, o)
		if x > 0 and x < 9 + maxf(0, r.v - o.v) * .5 and r.v > o.v - 1 and absf(o.d - r.d) < (r.hw + o.hw) * .85: return true
	return false

static func aiInput(r: Dictionary) -> Dictionary:
	var R: Dictionary = G.race; var T: Trk.TrackT = R.T; var ah := Trk.fr(T, r.s + 22 + r.v * .15)
	var tgt := maxf(-ah.w / 2 + 4, minf(ah.w / 2 - 4, ah.k * 420 + r.off))
	if r.item == null:      # a caixa mais perto da sua linha (antes todos iam para a mesma)
		var bd := 1e9
		for b in R.boxes:
			if b.t > 0: continue
			var dd: float = b.s - r.s
			if dd < 0: dd += T.L
			if dd > 4 and dd < 70 and absf(b.d - r.d - r.off * .5) < bd and not _taken(r, b.d): bd = absf(b.d - r.d - r.off * .5); tgt = b.d
	for m in R.mines:
		var dd: float = m.s - r.s
		if dd < 0: dd += T.L
		if dd > 0 and dd < 55 and absf(m.d - tgt) < MINER + 3: tgt = m.d + (-MINER - 4 if m.d > 0 else MINER + 4)
	for o in R.racers:
		if o == r or o.out or o.gho > 0: continue
		var dd: float = o.s - r.s
		if dd < 0: dd += T.L
		# ultrapassagem: sai de trás com antecedência, pelo lado que tem mais pista
		var cw: float = r.hw + o.hw + 2.5
		if dd > 0 and dd < 18 + maxf(0, r.v - o.v) * 1.8 and absf(o.d - tgt) < cw:
			var side := signf(r.d - o.d) if absf(r.d - o.d) > 1.5 else (-1.0 if o.d > 0 else 1.0)
			if absf(o.d + side * cw) > ah.w / 2 - 4: side = -side
			tgt = o.d + side * cw
	# personalidades
	if not R.demo and (r.pers == 'bloqueio' or r.pers == 'agressivo'):
		for h in R.racers:
			if not h.human or h.out: continue
			var dd: float = r.s - h.s
			if dd < -T.L / 2: dd += T.L
			if dd > T.L / 2: dd -= T.L
			if r.pers == 'bloqueio' and dd > 22 and dd < 60: tgt = h.d      # fecha a porta de longe; perto, sai da frente (o agressivo só atira mais: não joga mais a nave em cima)
	# lado a lado: ninguém fecha em cima de ninguém (22/12/2026)
	tgt = _apart(r, tgt, ah.w / 2 - 3.5)
	# energia baixa: busca a faixa de recarga
	if r.en < 90:
		for q in range(0, 121, 20):
			if not (T.fl[int(fposmod(r.s + q, T.L) / T.ds) % T.N] & 16): continue
			var f := Trk.fr(T, r.s + q)
			if f.fl & 16: tgt = f.w / 2 - 8; break
	# faixa de turbo à frente: vale desviar para passar por cima dela
	if r.item != null or r.off * 7 > -60:
		for q in range(5, 66, 12):
			if T.boost[int(fposmod(r.s + q, T.L) / T.ds) % T.N]: tgt = clampf(tgt, -BOOSTW + 3, BOOSTW - 3); break
	# bifurcação, ponte sem grade e obstáculos à frente
	for q in range(0, 71, 10):
		if not (T.fl[int(fposmod(r.s + q, T.L) / T.ds) % T.N] & 9): continue
		var f := Trk.fr(T, r.s + q)
		if f.fl & 1:
			if not r.lane: r.lane = -1 if (r.v > 82 and randf() < r.skill - .4) else 1      # escolhe uma vez, de longe
			if q <= 40 and absf(r.d) > 1 and r.lane != int(signf(r.d)) and absf(r.d) > (q - 10) * .25: r.lane = int(signf(r.d))   # não dá mais tempo de cruzar: fica do lado em que está
			tgt = r.lane * (f.w / 4); break
		if f.fl & 8: tgt = maxf(-3, minf(3, tgt)); break
	if not (Trk.fr(T, r.s + 80).fl & 1) and not (Trk.fr(T, r.s).fl & 1): r.lane = 0
	for ob in T.obs:
		var dd: float = ob.s - r.s
		if dd < 0: dd += T.L
		if dd < 3 or dd > 55: continue
		var ta := dd / maxf(30, r.v); var o := Trk.obsState(ob, R.time + ta, ah.w)
		if ob.type == 'gate': tgt = (o.c - o.hw - 4) if o.c > 0 else (o.c + o.hw + 4)
		elif ob.type == 'pend': tgt = (o.c - 8) if o.c > 0 else (o.c + 8)
		elif ob.type == 'slot': tgt = Trk.slotC(o, r.d)
		else: tgt = (o.face - ob.side * ah.w / 2) / 2      # meio do espaço que sobra
		tgt = maxf(-ah.w / 2 + 3, minf(ah.w / 2 - 3, tgt)); break
	var fm := Trk.fr(T, r.s)
	var vdDes := maxf(-24, minf(24, (tgt - r.d) * 1.1)); var need: float = (vdDes - r.vd) * 3.5 + r.vd * LDRAG + fm.k * r.v * r.v * cenK(fm.k, fm.b)
	var st := _clamp1(asin(maxf(-.99, minf(.99, need / LAT))) / BANKMAX)
	var mk := 0.0
	for q in range(10, 91, 10):
		var qi := int(fposmod(r.s + q, T.L) / T.ds) % T.N; mk = maxf(mk, absf(T.K[qi]) * cenK(T.K[qi], T.B[qi]))
	var vcap := sqrt(AICURVE[G.dif()] * LAT * sin(BANKMAX) / maxf(mk, 1e-4))
	var ac := 1; var br := 0
	if r.v > vcap + 4:
		ac = 0; br = 1 if r.v > vcap + 12 else 0
	elif r.v > vcap: ac = 0
	if _tail(r): ac = 0      # sem espaço para passar: alivia em vez de bater atrás
	var kn := 0
	for ob in T.obs:
		var dd: float = ob.s - r.s
		if dd < 0: dd += T.L
		if dd > 60: continue
		var o := Trk.obsState(ob, R.time + dd / maxf(30, r.v), ah.w)
		if ob.type == 'slot':
			tgt = Trk.slotC(o, r.d)
			if dd < 30: kn = 1 if tgt > r.d else -1
			break
		if ob.type == 'gate' and dd < 14 and absf(r.d - o.c) < o.hw + 3: kn = 1
	if kn:
		var vdD := maxf(-24, minf(24, (tgt - r.d) * 1.6)); var nd: float = (vdD - r.vd) * 3.5 + r.vd * LDRAG + fm.k * r.v * r.v * cenK(fm.k, fm.b)
		st = _clamp1(asin(maxf(-.99, minf(.99, nd / (LAT * .65)))) / BANKMAX)
	var fi := 0; r.useT -= stepT
	if r.item != null and r.roll <= 0 and r.useT <= 0:
		var it: String = r.item
		if it == 'escudo': fi = 1
		elif it == 'missil' or it == 'laser':
			var tg = ahead(r, 140 if it == 'laser' else (500 if r.pers == 'agressivo' else 300))
			fi = 1 if (tg != null and not (tg.human and R.time < tg.calm)) else 0
		elif it == 'mina':
			var any := false
			for o in R.racers:
				if o != r and not o.out and prog(r) - prog(o) > 0 and prog(r) - prog(o) < (90 if r.pers == 'agressivo' else 50): any = true; break
			fi = 1 if any else (1 if randf() < .24 * stepT else 0)
		elif it == 'fase':
			if r.lock > 0 and r.lock < .8: fi = 1 if randf() < 3 * stepT else 0
			else:
				for ob in T.obs:
					var dd := fposmod(ob.s - r.s, T.L)
					if dd > 8 and dd < 45: fi = 1; break
				if not fi: fi = 1 if randf() < .06 * stepT else 0
		elif it == 'turbo': fi = 1 if (absf(ah.k) < .006 and not ah.gap) else 0
		if fi: r.useT = .2 if r.pers == 'agressivo' else .5 + randf() * 1.5
	return {st=st, ac=ac, br=br, fi=fi, kn=kn, ab=0.0, tb=0, cm=0}

## acelerador automático do celular (não há botão de freio): alivia e freia sozinho quando a curva à frente não dá para fazer de
## acelerador no fundo. Freando com a nave inclinada entra o drift de sempre, com o mini-turbo na saída.
static func autoGas(pi: int) -> Vector2i:
	for r in G.race.racers:
		if not r.human or r.pi != pi: continue
		var T: Trk.TrackT = G.race.T; var mk := 0.0
		for q in range(0, int(r.v * .9) + 10, 9):
			var i := int(fposmod(r.s + q, T.L) / T.ds) % T.N; mk = maxf(mk, absf(T.K[i]) * cenP(T.K[i], T.B[i]))
		var vc := sqrt(.88 * LAT * sin(BANKMAX) / maxf(mk, 1e-4))
		if r.v > vc * (1.0 if r.drift else 1.08): return Vector2i(0, 1)
		return Vector2i(0 if r.v > vc else 1, 0)
	return Vector2i(1, 0)

static func _cmp_rank(a: Dictionary, b: Dictionary) -> float:
	var R: Dictionary = G.race
	var x: float = a.out - b.out
	if x: return x
	x = (a.ft - b.ft) if (b.fin and a.fin) else float(b.fin - a.fin)
	if x: return x
	if R.gm == 'battle':
		x = b.lives - a.lives
		if x: return x
	return prog(b) - prog(a)

static func gapNow(T: Trk.TrackT, s2: float, d2: float) -> bool:
	var f2 := Trk.fr(T, s2); return f2.gap or ((f2.fl & 2) and d2 < 0)

static var stepT := 1.0 / 60      # duração do passo atual: a IA decide por segundo, não por quadro (telas de 90/120 Hz)
static func updRace(dt: float) -> void:
	stepT = dt
	var R: Dictionary = G.race; var T: Trk.TrackT = R.T; R.time += dt
	if R.time < 0:
		var n := int(ceil(-R.time))
		if n < R.beeps and n <= 3: R.beeps = n; Snd.sfx('count')
		for r in R.racers:      # largada: guarda o instante em que o acelerador foi apertado pela última vez
			if not r.human: continue
			var a: int = Inp.inputFor(r.pi).ac
			if a and not r.acP: r.goT = R.time
			r.acP = a
		return
	if R.beeps > 0:
		R.beeps = 0; Snd.sfx('go')
		for r in R.racers:
			if r.human:
				if r.acP and r.goT > -.6 and r.goT < 0 and not G.cfg.auto and not Inp.phoneAuto():      # apertou no último instante da contagem
					r.boost = 1.3; r.v = 26.0; Snd.sfx('turbo', .7); rumble(r, .5, .4, .4)
			elif randf() < [.1, .45, .6][G.dif()]: r.boost = .8; r.goD = 0.0
	# ranking e elástico
	var sorted: Array = R.racers.duplicate(); sorted.sort_custom(func(a, b): return _cmp_rank(a, b) < 0)
	for i in sorted.size(): sorted[i].rank = i + 1
	var hs = R.racers.filter(func(r): return r.human and not r.out)
	var hiP := -1e18; var loP := 1e18
	for h in hs: hiP = maxf(hiP, prog(h)); loP = minf(loP, prog(h))
	if hs.is_empty(): hiP = 0; loP = 0
	for r in R.racers:
		if r.out: continue
		var fm := Trk.fr(T, r.s); r.bob += dt * 4
		if r.inv > 0: r.inv -= dt
		if r.gho > 0:      # atingida ou batida: as outras passam por dentro; só volta a ser sólida quando não houver ninguém em cima
			r.gho -= dt
			if r.gho <= 0 and _inside(r): r.gho = .1
		if r.evT > 0: r.evT -= dt
		if r.fase > 0:
			r.fase -= dt; r.gho = maxf(r.gho, .15)      # ao voltar, espera não haver ninguém em cima
		if r.spin > 0 and r.hk != '' and randf() < 40 * dt: _hurt(r)
		if r.shield > 0: r.shield -= dt
		if r.boost > 0: r.boost -= dt
		if r.roll > 0:
			r.roll -= dt
			if r.roll <= 0 and r.human: Snd.sfx('itemReady')
		if r.shake > 0: r.shake -= dt
		if r.flash > 0: r.flash -= dt
		if r.fall > 0:
			r.fall -= dt; r.fv = r.fv + Vector3(0, -70 * dt, 0); r.fp = r.fp + r.fv * dt; r.fF = Trk.vnorm(Trk.vrot(r.fF, r.fU, dt * 3))
			if r.fall <= 0: respawn(r)
			continue
		var auto: bool = not r.human or r.fin
		var inp: Dictionary = aiInput(r) if auto else Inp.inputFor(r.pi)
		if not r.human:
			if R.time < r.goD: inp.ac = 0
			r.offT -= dt
			if r.offT <= 0: r.offT = 4 + randf() * 5; r.off = _free_line(r, minf(20, fm.w / 2 - 9))   # cada um na sua linha, e muda de vez em quando para a mais vazia
		if not r.human and not R.demo:      # a IA também ganha o mini-turbo de quem fez bem a curva (como o drift do jogador)
			if absf(fm.k) > .006: r.cvT += dt
			elif absf(fm.k) < .003:
				if r.cvT > .9 and r.spin <= 0: r.boost = maxf(r.boost, minf(1.6, r.cvT * .5) * AIDRIFT[G.dif()])
				r.cvT = 0.0
		r.stS = move_toward(r.stS, inp.st, (STUP if (inp.st * r.stS >= 0 and absf(inp.st) > absf(r.stS)) else PSTDN) * dt) if not auto else inp.st
		var st: float = r.stS
		if r.human:
			var ci: int = Inp.inputFor(r.pi).cm if auto else inp.cm
			if ci and not r.cmW: toggleCock(r.pi)
			r.cmW = ci
		if r.human and inp.fi and not r.prevFire: useItem(r)
		if r.human: r.prevFire = inp.fi
		if r.human and inp.tb and not r.prevTb: useLapTurbo(r)
		if r.human: r.prevTb = inp.tb
		var kq: int = inp.get('kn', 0)
		if kq and kq != r.prevKn and r.human: evade(r, kq)
		r.prevKn = kq
		if not r.human and r.lt and absf(Trk.fr(T, r.s + 40).k) < .004 and not Trk.fr(T, r.s + 30).gap and randf() < 1.2 * dt: useLapTurbo(r)
		if auto and inp.fi: useItem(r)
		var laneL: bool = r.d < 0; var lgap: bool = (fm.fl & 2) and laneL; var rough: bool = (fm.fl & 4) and not laneL; var lboost: bool = (fm.fl & 32) and laneL
		var maxV: float = 98 * (1.45 if r.boost > 0 else 1.0) * (.72 if rough else 1.0)
		# ladeira e asa inclinada: ganha na descida, perde na subida e um pouco na curva fechada
		r.slS += (clampf(fm.F.y, -.4, .4) - r.slS) * minf(1, dt * 2.5)
		maxV *= (1 - SLOPE * r.slS) * (1.0 if (r.drift or r.air) else 1 - BANKDRAG * pow(sin(r.bankA), 2))
		if auto and not R.demo:
			var rb := 1.0; var p := prog(r)
			if hs.size():
				# elástico gradual (RBFRONT/RBBACK)
				var dfi := G.dif()
				var q: Array = RBFRONT[dfi] if p > hiP else RBBACK[dfi]; var far: float = p - hiP if p > hiP else loP - p
				if p > hiP or p < loP: rb = lerpf(1, q[2], clampf((far - q[0]) / (q[1] - q[0]), 0, 1))
			maxV *= r.skill * rb
		elif auto: maxV *= r.skill
		if ((fm.boost and absf(r.d) <= BOOSTW) or (lboost and absf(r.d + fm.w / 4) <= 5.0)) and not r.air:      # só em cima da faixa desenhada
			r.boost = maxf(r.boost, 2.2 if R.rg == 'turbao' else 1.1)
			if r.human and not r.bst: Snd.sfx('boostPad'); rumble(r, .35, .25, .25)
			r.bst = 1
		else: r.bst = 0
		if rough and not r.air:
			r.v -= r.v * .5 * dt
			if randf() < .3: Fx.add({p=Rd.shipBasis(r, T).pos, v=Vector3((randf() - .5) * 10, randf() * 8, (randf() - .5) * 10), l=.25, c='warn'})
		# recarga de energia
		if (fm.fl & 16) and r.d > fm.w / 2 - 17 and not r.air and r.fase <= 0:
			if r.en < EMAX:
				r.en = minf(EMAX, r.en + 90 * dt)
				if r.en >= 45: r.lowW = 0
				if r.human and randf() < .15: Snd.sfx('charge')
				if randf() < .5: Fx.add({p=Rd.shipBasis(r, T).pos, v=Vector3((randf() - .5) * 6, 6 + randf() * 8, (randf() - .5) * 6), l=.4, c='charge'})
		# drift com turbo (jogadores): freio + curva
		var canDrift: bool = r.human and not auto and inp.br and absf(inp.st) > .35 and r.v > 38 and not r.air and r.spin <= 0 and not (r.drift and signf(inp.st) != r.drift)
		r.drT = .2 if canDrift else r.drT - dt      # um dedo que escapa por 0,2 s não perde o drift
		if canDrift or (r.drift and r.drT > 0 and r.human and not auto and r.spin <= 0 and r.v > 38 and not r.air and inp.br):
			if not r.drift: r.drift = int(signf(inp.st)); r.dc = 0.0; r.dlv = 0
			# carrega mais rápido fazendo uma curva de verdade (para dentro dela) do que à toa na reta
			r.dc += dt * (.55 + absf(st) * .75) * (.75 + .55 * clampf(fm.k * r.drift * 160, 0, 1))
			var lv := 3 if r.dc > 3.4 else (2 if r.dc > 2 else (1 if r.dc > .9 else 0))
			if lv > r.dlv: r.dlv = lv; Snd.sfx('itemReady'); rumble(r, .2 + lv * .15, 0.0, .12)   # avisa cada nível
			if lv and randf() < .7:
				var B := Rd.shipBasis(r, T)
				Fx.add({p=B.pos + B.F * -2, v=B.R * (-r.drift * (6 + randf() * 8)) + Vector3(0, 4 + randf() * 6, 0), l=.3, c=['spark', 'driftB', 'driftO', 'driftP'][lv]})
		elif r.drift:
			var lv := 3 if r.dc > 3.4 else (2 if r.dc > 2 else (1 if r.dc > .9 else 0))
			if lv:
				r.boost = maxf(r.boost, [0, .7, 1.3, 2.1][lv]); r.v += [0, 6, 11, 17][lv]; Snd.sfx('turbo', .45 + lv * .15); rumble(r, .3 + lv * .15, .2 + lv * .1, .2 + lv * .1)
			r.drift = 0; r.dc = 0.0
		if r.spin > 0:
			r.spin -= dt; r.spinA += dt * 14; r.v *= 1 - 1.2 * dt
		else:
			r.spinA = 0.0
			if r.stun > 0: r.stun -= dt
			else:
				var acc := (150.0 if r.boost > 0 else 95.0)
				if inp.ac and r.v < maxV: r.v += acc * dt * (1 - .55 * r.v / maxV)
				if inp.br: r.v -= (12.0 if r.drift else (6.0 if r.air else 85.0)) * dt      # no ar o freio só levanta o bico: plana mais longe
				if r.drift:      # drift segura a velocidade, mas freia de verdade quando a curva é mais fechada do que ele aguenta
					var vh: float = sqrt(.95 * LAT * sin(1.3 * BANKMAX) / (cenP(fm.k, fm.b) * maxf(absf(fm.k), 1e-4)))
					if r.v > vh: r.v -= minf(70, (r.v - vh) * 6) * dt
					elif r.v < maxV: r.v += 30 * dt
			var ab: float = inp.get("ab", 0.0); var tgtB := maxf(-1.3, minf(1.3, st * (1.3 if r.drift else 1.0) + ab * .6)) * BANKMAX
			var rw := ROLLA if r.air else ROLLW      # as asas têm inércia: mola amortecida, com um leve passar do ponto
			r.bankW += ((tgtB - r.bankA) * rw * rw - 2 * ROLLZ * rw * r.bankW) * dt; r.bankA += r.bankW * dt; r.ab = ab
			var kn: int = inp.get("kn", 0); r.knA = r.knA + (kn * PI / 2 - r.knA) * minf(1, 10 * dt)
			if kn and not r.knW and r.human: Snd.sfx('knife')
			r.knW = kn
			if ab and not r.air: r.v -= r.v * .5 * dt
		if r.spin > 0 or r.stun > 0: r.bankW *= 1 - 6 * dt
		if r.spin > 0: r.bankA *= 1 - 3 * dt
		if r.v > maxV: r.v -= 45 * dt
		r.v -= r.v * .04 * dt
		if not r.air: r.v -= fm.F.y * 30 * dt
		r.v = maxf(0, r.v)
		r.sv += ((0.0 if r.spin > 0 else st) - r.sv) * minf(1, dt * 6)
		# voo: o bico segue a pista; virar = inclinar as asas, e a inclinação empurra a nave para o lado. Nas curvas a nave é jogada para fora e é preciso inclinar para dentro.
		var cen: float = -fm.k * r.v * r.v * (cenK(fm.k, fm.b) if auto else cenP(fm.k, fm.b))
		if not auto and not r.air: cen += PWIND * clampf(r.v / 90, 0, 1) * (sin(R.time * .83 + r.id) + .7 * sin(R.time * 1.71 + 2.0 * r.id))
		var aLat: float = (0.0 if r.spin > 0 else sin(r.bankA) * LAT * (.6 if r.air else 1.0) * (1 - .35 * absf(sin(r.knA)))) + cen
		r.vd = r.vd + (aLat - r.vd * (LDRAG if auto else PDRAG)) * dt; r.psi = atan2(r.vd, maxf(15, r.v))
		var pd: float = r.d; r.d += r.vd * dt
		# divisória da bifurcação
		if (fm.fl & 1) and not r.air:
			if absf(r.d) < 2 or signf(r.d) != signf(pd):
				var sd := signf(pd)
				if sd == 0: sd = signf(r.psi)
				if sd == 0: sd = 1
				r.d = sd * 2.1; r.vd = sd * absf(r.vd) * .3
				if signf(r.psi) != sd:
					# a batida cobra uma vez; esfregar na divisória só arrasta (antes cobrava a cada quadro e a nave parava)
					if r.inv <= 0: r.v *= 1 - minf(.25, absf(sin(r.psi)) * 1.1); damage(r, 6); r.inv = .4; rumble(r, .3, .5, .2)
					else: r.v *= 1 - 1.0 * dt
					r.psi *= -.25
					if r.human: Snd.sfx('scrape'); r.shake = .2
		# saltos e vãos (inclui o vão da pista da esquerda na bifurcação)
		# salto calibrado: sobe só o bastante para cruzar UM vão e pousar logo depois dele
		var jumpV := func() -> float:
			var x := 0.0
			while x < 220 and gapNow(T, r.s + x, r.d): x += 1.5
			# a rampa lança: quem chega devagar (tiro, batida) sai com o mínimo para cruzar o vão com a subida máxima de 24 m/s
			r.v = maxf(r.v, minf(95, (x + 10) * GRAV * maxf(.5, fm.U.y) / 48)); r.gv = r.v
			var tf: float = (x + 12) / maxf(35, r.v)
			return maxf(7, minf(24, GRAV * maxf(.5, fm.U.y) * tf * .5))
		var fa := Trk.fr(T, r.s - 3); var fb := Trk.fr(T, r.s + 3); var kv := (fb.F - fa.F).dot(fm.U) / 6
		# aceleração relativa à pista: em lombadas e topos a pista cai e a nave segue no ar
		var lift: float = -GRAV * (.75 if (r.air and r.human and not auto and inp.br) else 1.0) * maxf(.3, fm.U.y) - (0.0 if (r.gapK and r.air) else kv * r.v * r.v * (.55 if r.air else 1.0)) - (GRAV * .8 * minf(1, (r.h - 3) / 3) if (r.air and not r.gapK and r.h > 3) else 0.0)
		# embalo do salto: tiro ou batida em cima do vão tira velocidade, mas não condena a nave a cair
		if r.air and r.gapK and gapNow(T, r.s, r.d): r.v = maxf(r.v, r.gv * .98)
		if r.air and not r.gapK and (fm.gap or lgap):
			r.gapK = 1; r.vh = maxf(minf(r.vh, 8), jumpV.call())
		if r.air and r.vh < 0 and r.h < 14 and r.h > -2 and not gapNow(T, r.s + r.v * .12, r.d):
			var fk: float = 1 - maxf(0, r.h) / 14; var tg: float = -(2 + maxf(0, r.h) * 1.6)
			if r.vh < tg: r.vh += (tg - r.vh) * minf(1, (5 + fk * 25) * dt)
			r.field = maxf(r.field, .25 + fk * .6)
		if r.field > 0: r.field -= dt * 1.8
		var cl := 7.0 if r.gapK else 3.0
		if r.air and r.h > cl and r.vh > 0: r.vh -= r.vh * minf(1, (r.h - cl) * dt * 4)  # teto: não se afasta demais da pista
		if r.air:
			r.vh += lift * dt; r.h += r.vh * dt; var g := gapNow(T, r.s, r.d)
			if not g: r.gapK = 0
			if not g and (r.h <= 0 or (r.h < 1.2 and r.vh < 0)):
				var imp: float = -r.vh; r.h = 0.0; r.air = 0; r.vh = 0.0
				if imp > 4: landHit(r, imp, fm)
				else: r.v *= .995
			elif r.h < -2.5 and g:
				startFall(r); continue
		elif fm.gap or lgap:
			r.air = 1; r.gapK = 1; r.h = 0.0; r.vh = jumpV.call()
		elif lift > 25 and fm.U.y > .7 and r.v > 55:
			r.air = 1; r.gapK = 0; r.h = 0.0; r.vh = minf(5, lift * .04)      # gapK preso de uma queda anterior fazia cair no vão seguinte
		# suspensão antigravidade: quique suave e nariz que sobe/desce
		r.hbv = r.hbv + (-38 * r.hb - 5 * r.hbv - (0.0 if r.air else minf(0, kv) * r.v * r.v * .02)) * dt; r.hb = maxf(-2.3, minf(2.2, r.hb + r.hbv * dt))
		if r.wob > 0: r.wobT += dt; r.wob = maxf(0, r.wob - dt * .9)
		r.brL += ((1.0 if (inp.br and not r.air and not r.drift and r.v > 12) else 0.0) - r.brL) * minf(1, dt * 12)
		r.thrL = r.thrL + ((1.0 if inp.ac else 0.0) + (.4 if r.boost > 0 else 0.0) - r.thrL) * minf(1, dt * 5)
		r.pit = r.pit + ((.07 if (inp.ac and r.v < maxV * .9) else 0.0) + (.06 if r.boost > 0 else 0.0) - ((-.14 if r.air else (.04 if r.drift else .09)) if inp.br else 0.0) + (maxf(-.25, minf(.25, r.vh * .012)) if r.air else 0.0) - r.pit) * minf(1, dt * 4)
		# atingida num looping: o campo segura a nave na pista (tiro não pode virar queda certa); quem para sozinho ainda cai
		if not r.air and fm.U.y < .3 and (r.spin > 0 or r.stun > 0): r.v = maxf(r.v, 45.0)
		if not r.air and fm.U.y < -.15 and r.v < 30:
			startFall(r); continue
		# paredes (ou queda na ponte sem grade)
		var half := fm.w / 2 - 1.6
		if not (fm.fl & 8) and not r.air:
			var zone := 3.5; var ex: float = absf(r.d) - (half - zone)
			if ex > 0:
				var sd := signf(r.d); var f := ex / zone
				if auto and signf(r.vd) == sd: r.vd = r.vd - sd * f * f * 40.0 * dt      # só a IA: no jogador este campo segurava a nave na curva sem ninguém virar
				r.wallF = f
			else: r.wallF = 0.0
		if (fm.fl & 8) and not r.air and r.spin > 0: r.d = clampf(r.d, -half, half)      # girando por um tiro ninguém controla: não cai da ponte por isso
		if (fm.fl & 8) and not r.air and absf(r.d) > fm.w / 2:
			startFall(r); continue
		if not (fm.fl & 8) and absf(r.d) > half and not r.air:
			r.d = signf(r.d) * half
			if signf(r.vd) == signf(r.d): r.vd *= -.3 if auto else -.04      # jogador: quase não quica, senão a mureta devolvia a nave para a pista de graça
			if signf(r.psi) == signf(r.d):
				var imp := absf(sin(r.psi))
				if imp > .15: r.wh += 1
				r.psi *= -.2
				if not auto:      # jogador: a pancada custa velocidade e energia (uma vez a cada 0,7 s); esfregar custa sem parar, logo abaixo
					if R.time > r.wT:
						r.v *= 1 - clampf(WALLHIT + imp * 1.3, 0, .5); damage(r, 7 + imp * 45); r.boost = 0.0
						Snd.boom(.3 + minf(.4, imp * 2)); r.shake = .25 + imp; rumble(r, .4, .7, .25)
					r.wT = R.time + .7; r.gho = maxf(r.gho, 1.0)
				else: r.v *= 1 - minf(.22, imp * .6)
				if auto and imp > .2:
					damage(r, imp * 20)
					if r.human: Snd.boom(.22); r.shake = .15; rumble(r, .3, .5 + imp * .5, .2)
			if auto: r.v *= 1 - 1.0 * dt
			else:
				r.v *= 1 - WALLDRAG * dt; damage(r, WALLEN * dt)
				if r.fall > 0: continue
			if r.human and randf() < .12: Snd.sfx('scrape')
			if r.human and R.time > r.rumT: r.rumT = R.time + .15; rumble(r, .35, 0.0, .18)
			if randf() < .4: Fx.add({p=Rd.shipBasis(r, T).pos, v=Vector3((randf() - .5) * 20, randf() * 15, (randf() - .5) * 20), l=.3, c='spark'})
		elif absf(r.d) > fm.w / 2 + 1 and r.air: r.d = signf(r.d) * (fm.w / 2 + 1)
		if r.fall > 0: continue
		# obstáculos móveis
		if r.slotOk:
			var near := false
			for ob in T.obs:
				var dd: float = ob.s - r.s
				if dd < -T.L / 2: dd += T.L
				if absf(dd) < 4: near = true; break
			if not near: r.slotOk = 0
		for ob in T.obs:
			var dd: float = ob.s - r.s
			if dd < -T.L / 2: dd += T.L
			if absf(dd) > 2.6: continue
			var o := Trk.obsState(ob, R.time, fm.w)
			var kf := absf(sin(r.knA)); var mg := 1.2 - 2.4 * kf
			if ob.type == 'slot':
				if not (kf > .8 and absf(r.d - Trk.slotC(o, r.d)) < o.hw) and r.h < 14: crashObs(r)
				elif not r.slotOk:
					r.slotOk = 1
					if r.human: Snd.sfx('knife')
			elif ob.type == 'gate' and absf(r.d - o.c) < o.hw + mg and r.h < 5: crashObs(r)
			elif ob.type == 'pend' and absf(r.d - o.c) < 3.6 - 2 * kf and r.h < 4: crashObs(r)
			elif ob.type == 'piston' and ((ob.side > 0 and r.d > o.face - mg) or (ob.side < 0 and r.d < o.face + mg)) and r.h < 4: crashObs(r)
		advance(r, r.v * dt)
		# fantasma: gravação da volta (jogador 1)
		if r.human and r.pi == 0 and R.humans == 1 and r.lap >= 0:
			r.ghT += dt
			while r.ghT >= .1:
				r.ghT -= .1; r.gh.append([round(r.s * 10) / 10, round(r.d * 10) / 10, round(r.h * 10) / 10, round(r.bank * 100) / 100])
		# contra o relógio
		if R.gm == 'tt' and r.human and not r.fin:
			r.tl -= dt
			if r.cpi < R.cps.size():
				var nc: float = R.cps[r.cpi]
				if r.lap >= 0 and r.s >= nc and r.s < nc + 200:
					r.cpi += 1; var bonus: float = T.L / 6 / 58 + 2; r.tl += bonus; Snd.sfx('lap')
			if r.tl <= 0:
				r.tl = 0.0; r.fin = 1; r.dnf = 1; r.ft = R.time; Snd.boom(.5)
		# caixas
		if not r.air:
			for b in R.boxes:
				if b.t > 0: continue
				var dd: float = absf(b.s - r.s); dd = minf(dd, T.L - dd)
				if dd < 4.2 and absf(b.d - r.d) < 4.6:
					b.t = 2.5
					if r.item == null:
						r.item = pickItem(r); r.roll = .8 if r.human else .3
						if r.human: Snd.sfx('pickup')
	# colisão entre naves
	var rs: Array = R.racers
	for i in rs.size():
		for j in range(i + 1, rs.size()):
			var a: Dictionary = rs[i]; var b: Dictionary = rs[j]
			if a.out or b.out or a.fall > 0 or b.fall > 0 or a.air or b.air or a.gho > 0 or b.gho > 0: continue
			var ds: float = b.s - a.s
			if ds > T.L / 2: ds -= T.L
			if ds < -T.L / 2: ds += T.L
			if absf(ds) > 7: continue
			# contato: largura pela asa de verdade (de lado ela afina); troca de velocidade lateral, sem atravessar nem grudar
			var cw: float = .8 * (a.hw * maxf(.3, absf(cos(a.bankA + a.knA))) + b.hw * maxf(.3, absf(cos(b.bankA + b.knA))))
			var ln: float = 2.6 * (a.sc + b.sc); var ov: float = cw - absf(a.d - b.d)
			if absf(ds) >= ln or ov <= 0: continue
			var sd := -1.0 if a.d < b.d else 1.0
			var back: Dictionary = a if ds > 0 else b; var front: Dictionary = b if ds > 0 else a; var dv: float = back.v - front.v
			var rear: bool = absf(ds) > ln * .55 and ov > cw * .45      # encostou no bocal de quem vai à frente
			if rear and dv > 0:
				var im := minf(dv * .5, 14.0); back.v -= im * 1.1; front.v += im * .7
			var rel: float = (a.vd - b.vd) * sd      # < 0: estão se aproximando de lado
			if rel < 5:
				var im := (5 - rel) * (.12 if rear else .5) * 1.0
				a.vd += sd * im; b.vd -= sd * im
			var pu := minf(ov * 6, 5.0 if rear else 14.0) * dt * sd; a.d += pu; b.d -= pu
			var f := maxf(absf(minf(0, rel)) / 20, dv / 40 if rear else 0.0)
			for q in [a, b]:
				if q.bmpT > R.time: continue
				q.bmpT = R.time + .5; q.bankW += (sd if q == a else -sd) * (1 + 3 * minf(1, f))
				if q.human:
					q.shake = maxf(q.shake, .08 + .1 * minf(1, f)); Snd.sfx('scrape'); rumble(q, .3, .3 + .4 * minf(1, f), .15)
	# mísseis
	for r in R.racers: r.lock = -1.0
	for m in R.missiles:
		m.life -= dt; m.age = m.get('age', 1.0) + dt; m.v = minf(190, m.v + 90 * dt); m.s = fposmod(m.s + m.v * dt, T.L)
		if m.t != null and (m.t.fall > 0 or m.t.out): m.t = null
		if m.t != null:
			# teleguiado (23/12/2026): a curva lateral é calculada para chegar junto com a nave, e de perto ele não passa reto:
			# segura atrás do alvo até alinhar. Contra um jogador, dá sempre pelo menos 0,9 s de aviso.
			var dd: float = m.t.s - m.s
			if dd < -T.L / 2: dd += T.L
			if dd > T.L / 2: dd -= T.L
			var off: float = m.t.d - m.d; var tm: float = maxf(.12, dd / maxf(30, m.v - m.t.v))
			m.d += clampf(off, -1, 1) * minf(clampf(absf(off) / tm * 1.4, 34, 110) * dt, absf(off))
			var hold := 7.0 if (m.t.human and m.age < .9) else 2.0
			if dd < hold and (absf(m.t.d - m.d) >= 3 or hold > 3): m.s = fposmod(m.t.s - hold, T.L); m.v = maxf(m.v - 200 * dt, m.t.v + 25); dd = hold
			if absf(dd) < 3.2 and absf(m.t.d - m.d) < 3: hit(m.t, 1, m.own); m.life = 0.0
			elif dd > 0:      # quanto falta para acertar: alimenta o aviso na tela e a janela da evasão
				var tti: float = dd / maxf(12, m.v - m.t.v)
				if m.t.lock < 0 or tti < m.t.lock: m.t.lock = tti
				if not m.t.human and tti < .7 and not m.get('ai', 0):
					m.ai = 1
					if randf() < AIEVADE[G.dif()]: evade(m.t, 1 if m.t.d < 0 else -1)
		else:
			for o in rs:
				if o == m.own or o == m.get('miss') or o.fall > 0 or o.out: continue
				var dd: float = absf(o.s - m.s); dd = minf(dd, T.L - dd)
				if dd < 2.5 and absf(o.d - m.d) < 2.6: hit(o, 1, m.own); m.life = 0.0; break
		if m.life <= 0:
			var f := Trk.fr(T, m.s); var mp = f.p + f.R * m.d; boom(mp, 'missile', 16); R.blasts.append({p=mp, t=0.0, c='missile'})
	R.missiles = R.missiles.filter(func(m): return m.life > 0)
	for m in R.mines:
		m.arm -= dt; m.life -= dt; m.a += dt * 3
		if m.arm > 0: continue
		for o in rs:
			if o.fall > 0 or o.air or o.out: continue
			var dd: float = absf(o.s - m.s); dd = minf(dd, T.L - dd)
			if o.fase <= 0 and dd < 3.2 and absf(o.d - m.d) < MINER + 1.5 - 2.5 * absf(sin(o.knA)):
				hit(o, 0, m.own, 0.0, 'mina'); m.life = 0.0; var f := Trk.fr(T, m.s); boom(f.p + f.R * m.d, 'mine', 20); break
	R.mines = R.mines.filter(func(m): return m.life > 0)
	for b in R.boxes:
		b.a += dt * 2
		if b.t > 0: b.t -= dt
	Fx.tick(dt)
	for b in R.beams: b.t -= dt
	R.beams = R.beams.filter(func(b): return b.t > 0)
	for g in R.rings: g.t += dt
	R.rings = R.rings.filter(func(g): return g.t < .7)
	for b in R.blasts: b.t += dt
	R.blasts = R.blasts.filter(func(b): return b.t < .7)
	for l in R.lands: l.t += dt
	R.lands = R.lands.filter(func(l): return l.t < .5)
	R.trT += dt
	if R.trT > .035:
		R.trT = 0.0
		for r in R.racers:
			if r.fall > 0 or r.out: continue
			var B := Rd.shipBasis(r, T); r.trail.append(B.pos + B.F * -2.2); var ml := 14 if r.boost > 0 else 7
			while r.trail.size() > ml: r.trail.pop_front()
	# alarme de míssil (o de quem vem atrás saiu em 23/12/2026)
	for h in R.racers:
		if not h.human or h.out or h.fin: continue
		h.lockB -= dt
		if h.lock >= 0 and h.lockB <= 0 and h.shield <= 0: h.lockB = clampf(h.lock * .28, .085, .5); Snd.sfx('lock2' if h.lock < EVWIN[G.dif()] else 'lock')
	# fim por modo
	if not R.demo and not R.end:
		var act = R.racers.filter(func(o): return not o.out)
		if (R.gm == 'elim' or R.gm == 'battle') and (act.size() <= 1 or not act.any(func(o): return o.human)): R.end = R.time + 2.5
		if R.gm == 'battle' and R.time >= 180: R.end = R.time + .5
	# fim
	if R.demo:
		if R.racers.any(func(r): return r.lap >= 2): demoNext(); return
	elif not R.end and R.gm != 'elim' and R.gm != 'battle' and R.racers.filter(func(r): return r.human).all(func(r): return r.fin):
		R.end = R.time + 2.5
	if R.end and R.time > R.end and G.mode == 'race': Ui.showResults()
	# motor
	for i in Snd.engines.size():
		for r in R.racers:
			if r.human and r.pi == i: Snd.engineUpd(Snd.engines[i], r, R); break

static func camFor(r: Dictionary, vx: float, vy: float, vw: float, vh: float, idx: int) -> Rd.Cam:
	# Câmera externa (21/12/2026): anda presa à pista, não ao mundo. Recua ao acelerar, chega perto ao frear, segue de lado com
	# atraso, olha um pouco para dentro da curva que vem e abre o campo com a velocidade, tudo suavizado.
	var R: Dictionary = G.race; var T: Trk.TrackT = R.T; var cam = R.cams[idx]; var dt: float = G.dt_
	var tgtP: Vector3; var look: Vector3; var up: Vector3; var dist := 19.0; var free: bool = r.fall > 0 or r.out
	if cam != null and not cam.has("d"): cam = null      # vinha do cockpit
	if free:
		tgtP = cam.p if cam != null else (r.fp if r.fall > 0 else Trk.fr(T, r.s).p); look = Trk.fr(T, r.s).p if r.out else r.fp; up = cam.u if cam != null else Vector3(0, 1, 0)
	else:
		var fm := Trk.fr(T, r.s); var ff := Trk.fr(T, r.s + 30 + r.v * .2)
		if cam == null: cam = {p=null, u=fm.U, d=r.d * .88, vs=r.v, lx=0.0, ly=0.0, y=0.0, fov=1.05}
		cam.vs += (r.v - cam.vs) * (1 - exp(-dt * 2.2))
		dist = 19 + r.v * .06 + clampf((r.v - cam.vs) * .16, -4.5, 5)
		cam.d += (r.d * .88 - cam.d) * (1 - exp(-dt * 8)); cam.y += (r.h - cam.y) * (1 - exp(-dt * 8))
		var ap := ff.p - fm.p
		cam.lx += (clampf(ap.dot(fm.R) * .3, -7, 7) - cam.lx) * (1 - exp(-dt * 4)); cam.ly += (clampf(ap.dot(fm.U) * .2, -2.5, 2.5) - cam.ly) * (1 - exp(-dt * 4))
		var back := Trk.fr(T, r.s - dist)
		tgtP = back.p + back.U * (8.6 + cam.y * .6) + back.R * cam.d
		if r.shake > 0: tgtP = tgtP + Vector3((randf() - .5) * r.shake * 5, (randf() - .5) * r.shake * 5, (randf() - .5) * r.shake * 5)
		look = fm.p + fm.R * r.d + fm.U * (Rd.HOVER + 2 + cam.y + cam.ly) + fm.F * 12 + fm.R * cam.lx; up = Trk.vrot(fm.U, fm.F, r.bank * .18)
	if r.human and cockOf(r.pi) and not (r.fall > 0 or r.out):
		var B := Rd.shipBasis(r, T); var sc: float = r.sc * 1.45; var M: Dictionary = Rd.models()[r.model % Ships.N]; var cz: float = M.cz
		var p: Vector3 = B.pos + B.U * ((cz * .85 + .35) * sc) + B.F * (.6 * sc); var sh: float = r.shake * 1.2 + minf(.06, r.v / 2500)
		if sh > 0: p = p + B.U * ((randf() - .5) * sh) + B.R * ((randf() - .5) * sh)
		var cu := Trk.vrot(B.fm.U, B.F, r.bankA * .45 + r.knA); cam = {p=p, u=cu}; R.cams[idx] = cam
		var c := Rd.mkCam(p, p + B.F * 40, cu, vx, vy, vw, vh, 1.18 + (.2 if r.boost > 0 else 0.0) + minf(.1, r.v / 1000)); c.far = farOf(); c.cock = 1; return c
	if cam == null: cam = {p=tgtP, u=up, d=r.d, vs=r.v, lx=0.0, ly=0.0, y=0.0, fov=1.05}
	if cam.p == null: cam.p = tgtP; cam.u = up
	R.cams[idx] = cam
	var far: bool = (tgtP - cam.p).length() > 16      # voltando de uma queda: viaja mais devagar
	cam.p = cam.p.lerp(tgtP, 1 - exp(-dt * (9 if far else 20))); cam.u = Trk.vnorm(cam.u.lerp(up, 1 - exp(-dt * 6)))
	if not free and not far:      # nunca abaixo do piso
		var b0 := Trk.fr(T, r.s - dist); var b1 := Trk.fr(T, r.s - dist + (cam.p - b0.p).dot(b0.F)); var cl: float = (cam.p - b1.p).dot(b1.U)
		if cl < 5: cam.p += b1.U * (5 - cl)
	cam.fov += (1.05 + (.17 if r.boost > 0 else 0.0) + minf(.14, r.v / 800) - cam.fov) * (1 - exp(-dt * 5))
	var c := Rd.mkCam(cam.p, look, cam.u, vx, vy, vw, vh, cam.fov); c.far = farOf(); return c

## alcance da vista por nível de qualidade (era 760 fixo)
static func farOf() -> float: return [720.0, 900.0, 1150.0][Q.level()]

## drawRace: monta as vistas e tudo o que é desenhado em 3D; a camada 2D de cima vai em drawOverlay
static func drawRace() -> void:
	var R: Dictionary = G.race; var T: Trk.TrackT = R.T; var views := []
	var W := G.W; var H := G.H
	if R.demo:
		var lead: Dictionary = R.racers[0]
		for r in R.racers:
			if prog(r) > prog(lead): lead = r
		views.append({r=lead, x=0.0, y=0.0, w=W, h=H, i=0})
	elif R.humans == 2:
		var hs = R.racers.filter(func(r): return r.human); hs.sort_custom(func(a, b): return a.pi < b.pi)
		if W > H * 1.9: views.append_array([{r=hs[0], x=0.0, y=0.0, w=W / 2, h=H, i=0}, {r=hs[1], x=W / 2, y=0.0, w=W / 2, h=H, i=1}])
		else: views.append_array([{r=hs[0], x=0.0, y=0.0, w=W, h=H / 2, i=0}, {r=hs[1], x=0.0, y=H / 2, w=W, h=H / 2, i=1}])
	else:
		for r in R.racers:
			if r.human: views.append({r=r, x=0.0, y=0.0, w=W, h=H, i=0}); break
	Scene.set_views(views.size())
	# explosões novas: partículas e onda de choque (uma vez só)
	for b in R.blasts:
		if b.has("fx") or b.t < 0: continue
		b.fx = 1; var big: bool = b.c == 'missile' or b.c == 'flame'
		if b.c != 'boost': Fx.explosion(b.p, Rd.sty(b.c)[0], big)
		Post.shock(b.p, .9 if big else .45)
	for g in R.rings:
		if not g.has("fx"): g.fx = 1; Post.shock(g.p, 1.1)
	var cams := []
	for v in views:
		var view = Scene.views[v.i]
		view.data = v
		view.set_rect(Rect2(v.x, v.y, v.w, v.h))
		var c := camFor(v.r, v.x, v.y, v.w, v.h, v.i)
		view.set_cam(c); view.begin(); cams.append(c)
		var _t0 := Time.get_ticks_usec()
		var ci: Color = Rd.sty('item')[0]
		for b in R.boxes:
			if b.t > 0: continue
			var f := Trk.fr(T, b.s); var bp = f.p + f.R * b.d + f.U * (3.6 + sin(b.a * 1.3) * .4)
			var dz: float = (bp - c.pos).length()
			if dz > c.far * .8 or not Rd.frente(c, f.p + f.R * b.d, f.U): continue      # apoiada no avesso de um looping: a pista a esconde
			Rd.drawOct(c, bp, f.F, f.U, f.R, b.a, 'item', 2.2); Rd.glow(bp, bp, 4.6, 2, ci, .55, .25)
			if dz < 260:
				Rd.drawOct(c, bp, f.F, f.U, f.R, -b.a * 1.7, 'core', .95); Rd.ring(f.p + f.R * b.d + f.U * .2, f.F, f.R, 3.4, 20, 'item', 1)
		for m in R.mines:
			var f := Trk.fr(T, m.s); var p = f.p + f.R * m.d + f.U * (2.6 + sin(m.a * .7) * .25)
			if (p - c.pos).length() > c.far * .8 or not Rd.frente(c, f.p + f.R * m.d, f.U): continue
			var pl := .5 + .5 * sin(m.a * 2.2); var on: bool = m.arm <= 0
			view.bolha(Transform3D(Basis(f.F, f.U, f.R).rotated(f.U, m.a * .3).scaled_local(Vector3.ONE * (2.1 + .15 * pl)), p), true, 1.0 if on else .45)
			Rd.glow(p, p, 2.2, 3, Color(1, .8, .45), .8 if on else .3, 1); Rd.glow(p, p, 4.6 + 1.2 * pl, 2, Rd.sty('mine')[0], .5 if on else .2, .2)
		for m in R.missiles:
			var f := Trk.fr(T, m.s); var p = f.p + f.R * m.d + f.U * 1.4
			if not Rd.frente(c, f.p + f.R * m.d, f.U): continue
			Rd.wseg(c, p - f.F * 1.8, p + f.F * 1.8, 'missile'); Rd.glow(p - f.F * 1.6, p - f.F * 9, .9, 0, Rd.sty('flame')[0], 1.0, .9); Rd.glow(p, p, 3.2, 3, Rd.sty('missile')[0], .8, .7)
			if randf() < .5: Fx.add({p=p - f.F * 2, v=Vector3((randf() - .5) * 6, randf() * 5, (randf() - .5) * 6), l=.4, c='flame'})
		for l in R.lands: Rd.ring(l.p, l.F * 1.3, l.R, 2 + l.t * (18 + l.k * 30), 28, l.col, 0 if l.t < .2 else (1 if l.t < .35 else 2))
		PROF.boxes += Time.get_ticks_usec() - _t0; _t0 = Time.get_ticks_usec()
		Rd.drawObs(c, T, R.time)
		PROF.obs += Time.get_ticks_usec() - _t0
		for cp in R.cps: Rd.drawArchAt(c, T, cp, 'cp')
		var vr: Dictionary = v.r
		if R.ghost != null and vr.human and vr.lap >= 0 and not vr.fin:
			var gt: float = (R.time - vr.lapT) / .1 / R.ghost.get('k', 1.0); var gi := int(floor(gt)); var g: Array = R.ghost.p
			if gi < g.size() - 1:
				var a: Array = g[gi]; var b: Array = g[gi + 1]; var f2 := gt - gi
				var gs: float = a[0] + (fmod(fmod(b[0] - a[0], T.L) + T.L * 1.5, T.L) - T.L / 2) * f2
				var gd: float = a[1] + (b[1] - a[1]) * f2; var gh: float = a[2] + (b[2] - a[2]) * f2
				var f := Trk.fr(T, gs); var pos := f.p + f.R * gd + f.U * (Rd.HOVER + gh)
				# o contorno da nave que fez a volta, com a inclinação dela (gravações antigas não têm nem uma coisa nem outra)
				var bk: float = lerpf(a[3], b[3], f2) if a.size() > 3 and b.size() > 3 else 0.0
				var gm2: Dictionary = Ships.models()[int(R.ghost.get('m', vr.model)) % Ships.N]
				var X := Transform3D(Basis(f.F, Trk.vrot(f.U, f.F, bk), Trk.vrot(f.R, f.F, bk)) * 1.45, pos)
				for l in gm2.L:
					if l[2] != 1: Rd.wseg(c, X * l[0], X * l[1], Metas.ESTILO[int(R.ghost.get('md', 0))], 0)
				var dd: float = vr.s - gs
				if dd > T.L / 2: dd -= T.L
				if dd < -T.L / 2: dd += T.L
				vr.ghd = -dd / maxf(30, vr.v)
			else: vr.ghd = null
		var _ts := Time.get_ticks_usec()
		for r in R.racers:
			if r.out or (c.cock and r == vr): continue
			if r != vr and r.fall <= 0 and not r.air:
				var fr2 := Trk.fr(T, r.s)
				if not Rd.frente(c, fr2.p + fr2.R * r.d, fr2.U): continue      # do outro lado do piso: escondida
			Rd.drawTrail(c, r); Rd.drawShip(c, r, T)
		PROF.ship += Time.get_ticks_usec() - _ts
		for b in R.blasts:
			if b.t < 0: continue
			var k: Color = Rd.sty(b.c)[0]; var u: float = b.t / .7
			var bg := 1.0 if (b.c == 'missile' or b.c == 'flame') else .5
			Rd.glow(b.p, b.p, (7 + 26 * u) * bg, 3 if u < .3 else 2, k, pow(1 - u, 2.0) * 1.1, .8 - u)
			Rd.glow(b.p, b.p, (9 + 16 * u) * bg, 4, k.lerp(Color(1, .5, .2), .4), (1 - u) * .9, 0.0, 0.0, b.p.x)
			Rd.ring(b.p, Vector3(1, 0, 0), Vector3(0, 0, 1), 4 + b.t * 60, 36, b.c, 0 if b.t < .25 else (1 if b.t < .5 else 2))
		for b in R.beams:
			Rd.wseg(c, b.a, b.b, 'laser', 0); Rd.glow(b.a, b.b, 1.5 * b.t / .25, 1, Rd.sty('laser')[0], 1.0, 1.0, 1.5 * b.t / .25); Rd.glow(b.b, b.b, 6, 3, Rd.sty('laser')[0], b.t * 4, 1)
		for g in R.rings:
			Rd.ring(g.p, g.F, g.R, g.t * 110, 40, 'emp', 0 if g.t < .4 else 1); Rd.ring(g.p + Vector3(0, 1.5, 0), g.F, g.R, g.t * 98, 40, 'emp', 2)
		var _t2 := Time.get_ticks_usec(); view.submit(); PROF.submit += Time.get_ticks_usec() - _t2
	Scene.frame(cams, farOf())

## parte 2D de cada vista (depois do flush no original): nomes, linhas de velocidade, cockpit, flash e HUD
static func drawOverlay(view) -> void:
	var R: Dictionary = G.race; var v: Dictionary = view.data; var c: Rd.Cam = view.cam
	var rr: Dictionary = v.r
	if c.cock: Hud.telas(rr, view)
	if rr.flash > 0 and R.humans > 1:       # com uma vista só, o clarão é do Post
		Cv.fill_style = Color(1, 70 / 255.0, 110 / 255.0, rr.flash * .22); Cv.fill_rect(v.x, v.y, v.w, v.h)
	if not R.demo: Hud.hud(rr, v, c.cock == 1)

static func champTracks(w := -1) -> Array:
	if w < 0: w = int(G.champ.w)
	return Trk.PRESETS.filter(func(p): return Tema.mundo(p) == w)

static func startChamp(w := 0) -> void:
	G.champ = {w=w, i=0, pts={}, done=0}; G.raceDef = champTracks(w)[0]; startRace(G.raceDef, {from='champ'})

static func demoNext() -> void:
	G.demoI = (G.demoI + 1) % Trk.PRESETS.size(); startRace(Trk.PRESETS[G.demoI], {demo=1})
