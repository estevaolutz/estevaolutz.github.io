extends RefCounted
## Piloto simulado "humano" e medições de voo. Uso (sem janela):
##   godot --headless --audio-driver Dummy --path . -- --test=fis_MODO [--pistas=0,1] [--pil=tecl,anal,cel] [--dif=0,1,2] [--sem=2] [--voltas=2]
## MODO: solo (sem rivais) | corrida (5 rivais) | solta (só acelera, sem virar) | resp (degrau de comando) | camera | ia
## O piloto vê o mundo com atraso de reação (0,18–0,22 s), erra a leitura das curvas (±20%), tem mão trêmula, e aperta
## teclas de verdade (Inp.KEYS) ou move um analógico simulado (Inp.SIM): tudo passa pela leitura de comandos do jogo.

const DT := 1.0 / 60
var kind := 'tecl'; var buf := []; var react := 12; var errK := 1.0; var errV := 1.0; var wander := 0.0; var noise := 0.0
var tErr := 0.0; var key := 0; var tKey := 0.0; var itT := 1.0; var ltT := 0.0; var brk := 0; var tBrk := 0.0; var kn := 0
var skill := float(arg("hab", "1"))      # 1 = pessoa mediana; menor = mais erros

func arg(n: String, d: String) -> String:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--" + n + "="): return a.substr(n.length() + 3)
	return d
func ints(s: String) -> Array: return Array(s.split(",")).map(func(x): return int(x))

func reset() -> void:
	buf = []; react = 12; errK = 1.0; errV = 1.0; wander = 0.0; noise = 0.0; tErr = 0.0; key = 0; tKey = 0.0; itT = 1.0; ltT = 0.0; brk = 0; tBrk = 0.0; kn = 0
	Inp.KEYS.clear(); Inp.SIM = null; G.ISTOUCH = kind == 'cel'; Inp.SIMTILT = 0.0 if kind == 'cel' else null      # cel: inclinação do celular, acelerador automático, sem freio

func pilot(r: Dictionary) -> void:
	var R: Dictionary = G.race; var T: Trk.TrackT = R.T
	buf.append({s=r.s, d=r.d, vd=r.vd, v=r.v, t=R.time})
	while buf.size() > react + 1: buf.pop_front()
	var o: Dictionary = buf[0]; var lag: float = R.time - o.t
	tErr -= DT
	if tErr <= 0:
		tErr = .8 + randf() * 1.2; react = 11 + randi() % 3; errK = randfn(.95, .17 / skill); errV = randfn(1.0, .08 / skill); wander = randfn(0.0, 6.0)
	noise += (randfn(0.0, .5) - noise) * .12
	# o que se vê: posição de lag s atrás, projetada de cabeça para agora
	var s: float = o.s + o.v * lag; var d: float = o.d + o.vd * lag * .7; var v: float = maxf(25, o.v)
	var ah := Trk.fr(T, s + v * .55); var here := Trk.fr(T, s + v * .22)
	var lim: float = ah.w / 2 - 7
	var tgt: float = clampf(ah.k * 420 + wander, -lim, lim)
	for q in range(0, 91, 15):
		var f := Trk.fr(T, s + q)
		if f.fl & 1: tgt = (1 if d >= 0 else -1) * f.w / 4; break
		if f.fl & 8: tgt = clampf(wander * .3, -3, 3); break
		if (f.fl & 16) and r.en < 100: tgt = f.w / 2 - 9
	kn = 0
	for ob in T.obs:
		var dd: float = ob.s - s
		if dd < -T.L / 2: dd += T.L
		if dd < 0 or dd > v * 1.1: continue
		var st := Trk.obsState(ob, o.t + (dd / v) * .6, ah.w)
		if ob.type == 'slot':
			tgt = Trk.slotC(st, d)
			if dd < v * .5: kn = 1
		elif ob.type == 'gate': tgt = (st.c - st.hw - 7) if st.c > 0 else (st.c + st.hw + 7)
		elif ob.type == 'pend': tgt = (st.c - 13) if st.c > 0 else (st.c + 13)
		else: tgt = (st.face - ob.side * ah.w / 2) / 2
		tgt = clampf(tgt, -ah.w / 2 + 4, ah.w / 2 - 4); break
	for m in R.mines:
		var dd: float = m.s - s
		if dd > 0 and dd < 70 and absf(m.d - tgt) < 9: tgt = m.d + (-11 if m.d > 0 else 11)
	# comando: a pessoa sente quanto a curva empurra e quanto falta para o lugar que quer
	var des: float = clampf((tgt - d) * 1.0, -20, 20)
	var need: float = (des - o.vd) * 2.2 + o.vd * Race.PDRAG + here.k * errK * v * v * Race.cenP(here.k, here.b)
	var st0: float = clampf(asin(clampf(need / Race.LAT, -.99, .99)) / Race.BANKMAX, -1, 1)
	if kind == 'tecl':
		tKey -= DT
		if tKey <= 0:
			var nk := key
			if key == 0: nk = int(signf(st0)) if absf(st0) > .3 else 0
			elif st0 * key < .12: nk = 0 if st0 * key > -.4 else -key
			if nk != key: key = nk; tKey = .07 + randf() * .05
		Inp.KEYS['KeyA'] = 1 if key < 0 else 0; Inp.KEYS['KeyD'] = 1 if key > 0 else 0
	elif kind == 'cel':
		var x := clampf(st0 + noise * .3, -1, 1); var g: float = signf(x) * (1.5 + 26.5 * inv_expo(absf(x))) if absf(x) > .03 else 0.0
		Inp.SIMTILT += (g - Inp.SIMTILT) * (1 - exp(-DT / .11))      # girar o aparelho é mais lento que mexer o polegar
	else:
		# mão humana: 120 ms de atraso muscular e tremor; compensa a curva do analógico (aprende em minutos)
		var x := clampf(st0 + noise * .25, -1, 1)
		if Inp.SIM == null: Inp.SIM = [0.0, 0.0, 0.0, 0.0]
		var raw: float = signf(x) * (.2 + .8 * inv_expo(absf(x))) if absf(x) > .03 else 0.0
		Inp.SIM[0] += (raw - Inp.SIM[0]) * (1 - exp(-DT / .06))
	Inp.KEYS['KeyC'] = 1 if kn else 0
	# velocidade: olha 1,1 s à frente e solta/freia se a curva parecer fechada demais
	var mk := 0.0
	for q in range(10, int(v * 1.1), 10):
		var fq := Trk.fr(T, s + q); mk = maxf(mk, absf(fq.k) * Race.cenP(fq.k, fq.b))
	var vc: float = sqrt(.85 * Race.LAT * sin(Race.BANKMAX) / maxf(mk, 1e-4)) * errV
	tBrk -= DT
	if tBrk <= 0:
		var nb := 2 if v > vc * 1.1 else (1 if v > vc * 1.0 else 0)
		if nb != brk: brk = nb; tBrk = .12
	if kind != 'cel': Inp.KEYS['KeyW'] = 1 if brk == 0 else 0; Inp.KEYS['KeyS'] = 1 if brk == 2 else 0
	# itens e turbo da volta com calma
	Inp.KEYS['Space'] = 0; Inp.KEYS['KeyR'] = 0
	if r.item != null and r.roll <= 0:
		itT -= DT
		if itT <= 0: Inp.KEYS['Space'] = 1; itT = .5 + randf() * 2.5
	if r.lt and mk < .004:
		ltT += DT
		if ltT > .8: Inp.KEYS['KeyR'] = 1; ltT = 0.0

func inv_expo(y: float) -> float:
	if not EXPO: return y
	var a := 0.0; var b := 1.0
	for i in 12:
		var m := (a + b) / 2
		if load('res://ui/inp.gd').call('expo', m) < y: a = m
		else: b = m
	return (a + b) / 2
var EXPO := false

func setup(tr: int, ai: int, dif: int, laps: int, sd: int) -> Dictionary:
	seed(sd); reset(); G.cfg.players = 1; G.cfg.gm = 'race'; G.cfg.ai = ai; G.cfg.diff = dif; G.cfg.laps = laps; G.cfg.auto = 0; G.cfg.cock = [0, 0]
	Race.startRace({name=Trk.PRESETS[tr].name, pieces=Trk.PRESETS[tr].pieces}, {from='select'})
	for r in G.race.racers:
		if r.human: return r
	return {}

## corre até o jogador terminar (ou maxT); devolve as medidas
func run(r: Dictionary, laps: int, maxT := 600.0, mode := 'pil') -> Dictionary:
	var R: Dictionary = G.race; var T: Trk.TrackT = R.T; var m := {t=0.0, obs=0, tiro=0, mur=0.0, sol=0.0, solN=0.0, en=0.0, gap=0.0, gapN=0, near=0, lead=0, vm=0.0, n=0, bat=0, drf=0.0, largT=0, spread=0.0, bh=0, ba=0}; var bt := {}
	var pe: float = r.en; var ps := 0.0; var px := 0; var wasW := 0
	while not r.fin and R.time < maxT and not R.end:
		if mode == 'pil': pilot(r)
		else: Inp.KEYS['KeyW'] = 1
		var sp0: float = r.spin
		Race.updRace(DT)
		if G.mode != 'race': break
		if R.time < 0: continue
		m.n += 1; m.vm += r.v
		for o in R.racers:      # batidas entre naves
			if o.bmpT > float(bt.get(o.id, 0.0)):
				if o.human: m.bh += 1
				else: m.ba += 1
			bt[o.id] = o.bmpT
		if r.spin > sp0 + .2:
			if r.spin > .9:
				m.tiro += 1
				if R.time < 12: m.largT += 1
			else: m.obs += 1
		if r.en < pe: m.en += pe - r.en
		pe = r.en
		if r.drift: m.drf += DT
		var fm := Trk.fr(T, r.s); var w := 1 if (absf(r.d) >= fm.w / 2 - 1.75 and not r.air and r.fall <= 0) else 0
		m.mur += w * DT
		if w and not wasW: m.bat += 1
		wasW = w
		if absf(fm.k) > .004: m.solN += 1; m.sol += w
		if R.racers.size() > 1:
			var hi := -1e9; var lo := 1e9; var hp: float = Race.prog(r); var ah := -1e9
			for o in R.racers:
				if o.human: continue
				var p: float = Race.prog(o); hi = maxf(hi, p); lo = minf(lo, p)
				if absf(p - hp) < 60: m.near += 1
			m.gap += hi - lo; m.gapN += 1
			if hp > hi: m.lead += 1
	m.t = (r.ft if r.fin else R.time) / maxi(1, laps); m.falls = r.falls - (0 if not r.expl else 0); m.wh = r.wh; m.rank = r.rank
	if r.fin: m.rank = R.order.find(r) + 1
	return m

func go(mode: String) -> void:
	var pis := ints(arg('pistas', '0,1,2,3,4')); var pil: Array = Array(arg('pil', 'tecl,anal').split(",")); var dif := ints(arg('dif', '0,1,2'))
	var sem := int(arg('sem', '2')); var vol := int(arg('voltas', '2')); skill = float(arg('hab', '1'))
	for mm in (load('res://ui/inp.gd') as Script).get_script_method_list(): EXPO = EXPO or mm.name == 'expo'
	var t0 := Time.get_ticks_msec()
	match mode:
		'solo':
			for p in pil:
				var S := {t=0.0, wh=0.0, bat=0.0, mur=0.0, obs=0.0, en=0.0, falls=0.0}; var N := 0
				for tr in pis:
					var A := {t=0.0, wh=0.0, bat=0.0, mur=0.0, obs=0.0, en=0.0, falls=0.0, vm=0.0, drf=0.0}
					for k in sem:
						kind = p; var r := setup(tr, 0, 1, vol, 100 + k); var m := run(r, vol)
						for q in A: A[q] += (m[q] if q != 'vm' else m.vm / m.n * vol) / float(vol if q != 't' else 1) / sem
					print("SOLO %s pista%d volta=%.1fs v=%.0f impactos=%.1f toques=%.1f mureta=%.1fs obst=%.1f quedas=%.1f energia=%.0f drift=%.1fs" % [p, tr, A.t, A.vm, A.wh, A.bat, A.mur, A.obs, A.falls, A.en, A.drf])
					for q in S: S[q] += A[q]
					N += 1
				print("MEDIA %s volta=%.1fs impactos=%.2f toques=%.2f mureta=%.2fs obst=%.2f quedas=%.2f energia=%.1f  (%d ms)" % [p, S.t / N, S.wh / N, S.bat / N, S.mur / N, S.obs / N, S.falls / N, S.en / N, Time.get_ticks_msec() - t0])
		'corrida':
			for df in dif:
				for p in pil:
					var rk := []; var g := 0.0; var near := 0.0; var lead := 0.0; var tir := 0.0; var lt := 0.0; var fl := 0.0; var tt := 0.0; var al := 0.0; var bh := 0; var ba := 0
					for tr in pis:
						for k in sem:
							kind = p; var r := setup(tr, 5, df, vol, 200 + k); var m := run(r, vol)
							if arg('v', '') != '': print('  pista%d lugar %d volta %.1f tiros %d toques %d obst %d dif 1o-ult %.0f %s' % [tr, m.rank, m.t, m.tiro, m.bat, m.obs, m.gap / m.gapN, r.fl])
							bh += m.bh; ba += m.ba; rk.append(m.rank); g += m.gap / m.gapN; near += float(m.near) / m.n; lead += float(m.lead) / m.n; tir += m.tiro; lt += m.largT; fl += m.falls; tt += m.t
					var n := float(rk.size()); var mr := 0.0
					for x in rk: mr += x / n
					print('BATIDAS por corrida: com o jogador %.1f, entre rivais %.1f' % [bh / n, ba / n])
					print("CORRIDA dif=%d %s lugares=%s medio=%.1f vitorias=%d%% espalhamento=%.0fm rivais<60m=%.1f lidera=%d%% tiros/corrida=%.1f tiros<12s=%.2f quedas=%.1f volta=%.1f (%d ms)" % [df, p, rk, mr, rk.count(1) * 100 / rk.size(), g / n, near / n, int(lead * 100 / n), tir / n, lt / n, fl / n, tt / n, Time.get_ticks_msec() - t0])
		'solta':
			for tr in pis:
				var r := setup(tr, 0, 1, 1, 5); var m := run(r, 1, 200.0, 'solta')
				print("SOLTA pista%d: na mureta %.0f%% do tempo em curva, impactos %d, volta %.1f" % [tr, 100.0 * m.sol / maxf(1, m.solN), m.wh, m.t])
		'abertas': abertas(pis, pil, sem, vol)
		'segura': segura(pis)
		'resp': resp()
		'camera': camera(pis)
		'unid': unid()
		'elim': elim(sem)
		'ia': ia(pis, dif)

## curvas abertas (110 m <= raio < 200 m; as mesmas que tools/curvas.gd confere): o piloto simulado encosta na mureta nelas? Compara com as
## curvas fechadas e diz a que velocidade e com quanto comando elas são feitas. Trecho = a curva + 45 m de saída. --v=1 lista curva por curva.
func abertas(pis: Array, pil: Array, sem: int, vol: int) -> void:
	var tot := {}
	for tr in pis:
		var T0 := Trk.buildTrack(Trk.PRESETS[tr].pieces); var N := T0.N; var C := []      # curvas da pista: [início, fim, raio mínimo, peça]
		var i := 0
		while i < N:
			if absf(T0.K[i]) < .004 or T0.U[i].y < .55: i += 1; continue
			var j := i; var mx := 0.0; var sg := signf(T0.K[i]); var im := i
			while j < N and T0.K[j] * sg >= .004:
				if T0.K[j] * sg > mx: mx = T0.K[j] * sg; im = j
				j += 1
			if (j - i) * T0.ds > 25: C.append([i, j, 1 / mx, Trk.PRESETS[tr].pieces[T0.piece[im]] if T0.piece[im] >= 0 else 'conexao'])
			i = j + 1
		for p in pil:
			var A := C.map(func(_c): return {n=0, tq=0, mur=0.0, v=0.0, cmd=0.0, vx=0.0, q=0, sat=0.0})
			for k in sem:
				kind = p; var r := setup(tr, 0, 1, vol, 100 + k); var R: Dictionary = G.race; var T: Trk.TrackT = R.T; var was := false; var ult := -1
				while not r.fin and R.time < 600 and G.mode == 'race':
					pilot(r); Race.updRace(DT)
					if R.time < 0: continue
					var ii := int(r.s / T.ds); var fm := Trk.fr(T, r.s); var w: bool = absf(r.d) >= fm.w / 2 - 1.75 and not r.air and r.fall <= 0; var at := -1
					for c in C.size(): if ii >= C[c][0] and ii <= C[c][1] + 45 / T.ds: at = c
					if at >= 0:
						var a: Dictionary = A[at]
						if at != ult: a.q += 1
						if w: a.mur += DT
						if w and not was: a.tq += 1
						if ii <= C[at][1]: a.n += 1; a.v += r.v; a.vx = maxf(a.vx, r.v); a.cmd += absf(r.stS); a.sat += 1.0 if absf(r.stS) > .97 else 0.0
					ult = at; was = w
			for c in C.size():
				var a: Dictionary = A[c]; var cl := 'fechada(<60)' if C[c][2] < 60 else ('media(60-110)' if C[c][2] < 110 else ('aberta(110-150)' if C[c][2] < 150 else 'aberta(150-250)'))
				var t: Dictionary = tot.get_or_add(p + ' ' + cl, {q=0, tq=0, mur=0.0, v=0.0, n=0, cmd=0.0, sat=0.0, vx=0.0})
				for z in ['q', 'tq', 'mur', 'v', 'n', 'cmd', 'sat']: t[z] += a[z]
				t.vx = maxf(t.vx, a.vx)
				if arg('v', '') != '' and C[c][2] >= 110: print('  %s pista%d @%d %s R%.0f: %d passagens, %d toques, v=%.0f (max %.0f), comando %.2f, %.0f%% no fim do curso' % [p, tr, C[c][0] * T0.ds, C[c][3], C[c][2], a.q, a.tq, a.v / maxi(1, a.n), a.vx, a.cmd / maxi(1, a.n), 100 * a.sat / maxi(1, a.n)])
	for z in tot:
		var t: Dictionary = tot[z]
		print('ABERTAS %s: %d passagens, toques por passagem %.3f, mureta %.3f s por passagem, v média %.0f (máx %.0f), comando médio %.2f, no fim do curso %.0f%% do tempo' % [z, t.q, float(t.tq) / t.q, t.mur / t.q, t.v / t.n, t.vx, t.cmd / t.n, 100 * t.sat / t.n])

## confere tools/segura.gd contra o jogo de verdade: os mesmos comandos, dados pelo analógico simulado em Race.updRace, têm de levar a nave pelo mesmo caminho
func segura(pis: Array) -> void:
	var Sg = load('res://tools/segura.gd'); var pd := 0.0; var pv := 0.0; var nc := 0
	for tr in pis:
		var r := setup(tr, 0, 1, 1, 1); var R: Dictionary = G.race; var T: Trk.TrackT = R.T; T.obs = []; R.boxes = []; var s := 150.0
		while s < T.L - 420:
			var livre := true
			for q in range(-20, 300, 5):
				var f := Trk.fr(T, s + q)
				if f.gap or f.U.y < .8 or (f.fl & 15) or absf(f.F.y) > .05 or absf(f.k) > 1 / 110.0: livre = false; break
			if not livre or absf(Trk.fr(T, s + 60).k) < .004: s += 20; continue
			reset(); var di := []; R.time = 40.0; R.beeps = 0; Sg._um(Trk, Race, T, s, s + 280, 125.0, .8, R.time, di)
			for z in ['d', 'vd', 'bankA', 'bankW', 'stS', 'slS', 'boost', 'h', 'vh', 'spin', 'stun', 'sv', 'knA', 'fall', 'inv']: r[z] = 0.0
			r.air = 0; r.lap = 0; r.s = s; r.v = 125.0; r.en = 150.0; r.drift = 0; r.item = null; r.lt = 0; r.fin = 0; r.gapK = 0
			var md := 0.0; var mv := 0.0
			for o in di:
				Inp.KEYS['KeyW'] = 1; var x: float = o[0]; Inp.SIM = [signf(x) * (.2 + .8 * inv_expo(absf(x))) if absf(x) > .004 else 0.0, 0.0, 0.0, 0.0]
				Race.updRace(DT); md = maxf(md, absf(r.d - o[2])); mv = maxf(mv, absf(r.v - o[3]))
			nc += 1; pd = maxf(pd, md); pv = maxf(pv, mv)
			print('SEGURA pista%d @%d: diferença máxima no lugar %.2f m, na velocidade %.2f m/s, no comprimento %.1f m' % [tr, s, md, mv, absf(r.s - di[-1][1])]); s += 280
	print('SEGURA %d trechos: pior diferença %.2f m e %.2f m/s' % [nc, pd, pv])

## degrau: numa reta, a 90 m/s, comando total → tempo até 80% da velocidade lateral final; solta; inverte
func resp() -> void:
	for p in ['tecla', 'analogico', 'toque curto 80 ms']:
		var r := setup(0, 0, 1, 1, 1); var R: Dictionary = G.race; R.time = 0.5
		var T: Trk.TrackT = R.T
		for i in T.N: T.K[i] = 0.0; T.W[i] = 4000.0; T.fl[i] = 0; T.boost[i] = 0
		T.obs = []; r.lap = 0; r.s = 100.0; r.v = 90.0
		var tr := []; var bk := []
		for i in 240:
			Inp.KEYS['KeyW'] = 1; r.s = 100.0
			if i < 120:
				if p == 'tecla': Inp.KEYS['KeyD'] = 1
				elif p == 'analogico': Inp.SIM = [1.0, 0.0, 0.0, 0.0]
				else: Inp.KEYS['KeyD'] = 1 if i < 5 else 0
			else: Inp.KEYS['KeyD'] = 0; Inp.SIM = null
			Race.updRace(DT); tr.append(r.vd); bk.append(r.bankA)
		var vf: float = tr[119]; var t80 := 0; var b80 := 0; var bmax: float = bk.max()
		while t80 < 119 and tr[t80] < .8 * vf: t80 += 1
		while b80 < 119 and bk[b80] < .8 * bk[119]: b80 += 1
		var dn := 120
		while dn < 239 and tr[dn] > .2 * vf: dn += 1
		if p.begins_with('toque'):
			var dtot := 0.0
			for x in tr: dtot += x * DT
			print("RESP %s: inclinação máx %.0f°, desloca %.1f m" % [p, rad_to_deg(bmax), dtot])
		else: print("RESP %s: v lateral final %.1f m/s; 80%% da lateral em %.2f s; 80%% da inclinação em %.2f s; passa do ponto %.0f%%; ao soltar cai a 20%% em %.2f s" % [p, vf, (t80 + 1) * DT, (b80 + 1) * DT, 100 * (bmax / bk[119] - 1), (dn - 119) * DT])

## câmera: folga sobre o piso, giro por quadro, distância até a nave
func camera(pis: Array) -> void:
	for tr in pis:
		kind = 'anal'; var r := setup(tr, 0, 1, 1, 9); var R: Dictionary = G.race; var T: Trk.TrackT = R.T; G.dt_ = DT
		var lo := 1e9; var los := 0.0; var wmax := 0.0; var pf = null; var pw := Vector3.ZERO; var jk := 0.0; var n := 0; var dmin := 1e9; var dmax := 0.0; var occ := 0; var jl := []
		while not r.fin and R.time < 300:
			pilot(r); Race.updRace(DT)
			if r.fin: break
			var c = Race.camFor(r, 0, 0, 1280, 720, 0)
			if r.fall > 0 or r.inv > 0: pf = null; continue
			var ds: float = (c.pos - Rd.shipBasis(r, T).pos).length(); dmin = minf(dmin, ds); dmax = maxf(dmax, ds)
			var bi := 0; var bd := 1e9; var i0 := int(r.s / T.ds)
			for q in range(-40, 10):
				var i := (i0 + q + T.N) % T.N; var e: float = (T.P[i] - c.pos).length_squared()
				if e < bd: bd = e; bi = i
			var f: float = (c.pos - T.P[bi]).dot(T.U[bi])
			if f < lo: lo = f; los = r.s
			n += 1
			var sp: Vector3 = Rd.shipBasis(r, T).pos   # algum ponto do segmento câmera→nave abaixo do piso?
			for q in range(1, 6):
				var pt: Vector3 = c.pos.lerp(sp, q / 6.0); var b2 := 1e9; var bj := 0
				for z in range(-40, 10):
					var i := (i0 + z + T.N) % T.N; var e: float = (T.P[i] - pt).length_squared()
					if e < b2: b2 = e; bj = i
				if (pt - T.P[bj]).dot(T.U[bj]) < 0: occ += 1; break
			if pf != null:
				var w: Vector3 = pf.cross(c.f) / DT; wmax = maxf(wmax, w.length()); jl.append((w - pw).length() / DT); pw = w
			pf = c.f
		jl.sort()
		print("CAMERA pista%d: menor folga sobre o piso %.1f m (s=%.0f); distância %.0f–%.0f m; giro máx %.0f°/s; tranco angular p50 %.1f p99 %.0f rad/s²; nave tapada pelo piso %.1f%%" % [tr, lo, los, dmin, dmax, rad_to_deg(wmax), jl[jl.size() / 2], jl[int(jl.size() * .99)], 100.0 * occ / n])

## onde estão os rivais em relação ao jogador ao longo da corrida (a cada 10 s) e por que ficam para trás
func ia(pis: Array, dif: Array) -> void:
	for tr in pis:
		for df in dif:
			kind = 'tecl'; var r := setup(tr, 5, df, 2, 300); var R: Dictionary = G.race; var nx := 0.0; var ev := {}; var ps := {}; var T: Trk.TrackT = R.T
			for o in R.racers: ev[o.id] = [0, 0, 0]; ps[o.id] = 0.0
			while not r.fin and R.time < float(arg('maxt', '400')):
				pilot(r); Race.updRace(DT)
				for o in R.racers:
					if o.spin > ps[o.id] + .2: ev[o.id][0 if o.spin > .7 else 1] += 1
					ps[o.id] = o.spin; ev[o.id][2] = o.falls
				if arg('id', '') != '' and int(R.time * 60) % 20 == 0:
					var o: Dictionary = R.racers[int(arg('id', ''))]; print('t=%.1f s=%.0f d=%.1f v=%.0f vd=%.1f h=%.1f boost=%.1f spin=%.1f %s lap=%d fl=%d' % [R.time, o.s, o.d, o.v, o.vd, o.h, o.boost, o.spin, o.item, o.lap, Trk.fr(T, o.s).fl])
				if R.time > nx:
					nx += 10
					print("%3d s v=%3d " % [R.time, r.v] + "  ".join(R.racers.filter(func(o): return not o.human).map(func(o): return "%5d(%d)" % [Race.prog(o) - Race.prog(r), o.v])))
			for o in R.racers: print("%s hab=%.2f tiros=%d obst=%d quedas=%d %s volta=%.1f" % [o.name, o.skill, ev[o.id][0], ev[o.id][1], ev[o.id][2], o.fl, o.best])

## conferências pontuais: largada, vibração sem joystick, contato lateral e traseiro, planar no ar
func unid() -> void:
	for t0 in [-3.0, -.4, .1]:
		var r := setup(0, 0, 1, 1, 1); var R: Dictionary = G.race
		while R.time < .3:
			Inp.KEYS['KeyW'] = 1 if R.time >= t0 else 0; Race.updRace(DT)
		print("largada apertando em %.1f s: v=%.0f boost=%.1f" % [t0, r.v, r.boost])
	Inp.padT = [G.NOW, G.NOW]; Inp.rumble(0, 1, 1, .2); Inp.rumble(1, 1, 1, .2); print("vibração sem joystick: ok")
	for caso in ['lado', 'atras']:
		var r := setup(0, 1, 1, 1, 1); var R: Dictionary = G.race; var o: Dictionary = R.racers[0]; R.time = 20.0; o.stun = 9.0
		for q in [r, o]: q.lap = 0; q.s = 100.0; q.v = 80.0; q.model = 0
		if caso == 'lado': r.d = -6.0; o.d = 3.0; r.vd = 15.0
		else: r.d = 0.0; o.d = .3; o.s = 112.0; r.v = 110.0
		var l := []
		for i in 60:
			Race.updRace(DT)
			if i % 10 == 9: l.append("ds=%.1f dd=%.1f v=%d/%d" % [o.s - r.s, o.d - r.d, r.v, o.v])
		print(caso, ": ", l)
	for br in [0, 1]:
		var r := setup(1, 0, 1, 1, 1); var R: Dictionary = G.race; var T: Trk.TrackT = R.T; R.time = 1.0; r.lap = 0; r.v = 90.0
		r.s = T.pieceS[Trk.PRESETS[1].pieces.find('salto')] - 30.0; var s0 := 0.0; var hm := 0.0; var n := 0; var v0 := 0.0
		while n < 400:
			n += 1; Inp.KEYS['KeyW'] = 1 if not (br and r.air) else 0; Inp.KEYS['KeyS'] = 1 if (br and r.air) else 0; Race.updRace(DT); hm = maxf(hm, r.h)
			if r.air and s0 == 0.0: s0 = r.s; v0 = r.v
			if s0 > 0.0 and not r.air: break
		print("salto %s: voou %.0f m, altura %.1f m, v %.0f -> %.0f, quedas %d" % ['planando' if br else 'normal', r.s - s0, hm, v0, r.v, r.falls])

## eliminação com a IA pilotando o jogador: lista toda queda (peça, no ar "a", girando "s", explosão "X", altura, posição, velocidade)
func elim(sem: int) -> void:
	for k in sem:
		var r := setup(1, 5, 1, 1, 500 + k); G.cfg.gm = 'elim'; Race.startRace({name=Trk.PRESETS[1].name, pieces=Trk.PRESETS[1].pieces}, {from='select'}); Inp.autopilot = true; var R: Dictionary = G.race; var pf := {}
		while G.mode == 'race' and R.time < 480 and not R.end:
			Race.updRace(DT)
			for o in R.racers:
				if o.falls > pf.get(o.id, 0): pf[o.id] = o.falls; print("t=%.1f %s s=%.0f lap=%d en=%.0f %s" % [R.time, o.name, o.s, o.lap, o.en, o.fl[-1]])
		print("fim em ", R.time)
