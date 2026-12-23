extends RefCounted
## A nave do JOGADOR segura este trecho? Usado por curvas.gd e audita.gd. Voa o trecho com a física do jogo (as constantes e contas do
## jogador em Race.updRace: cenP, PDRAG, PWIND, PSTDN, turbo, ladeira, asa inclinada), pé no fundo, sem frear, sem drift, reação de 0,2 s, saindo do
## meio da pista e usando no máximo `cmd` do comando. Devolve quanto falta (m) para a nave encostar na mureta, no pior de 4 ventos.
## Conferido contra o jogo de verdade em --test=fis_segura (tools/piloto.gd): mexeu em Race.updRace, rode de novo.
const DT := 1.0 / 60
static func voa(Trk, Race, T, s0: float, s1: float, v0: float, cmd := .8) -> Dictionary:
	var pior := {folga=1e9, s=s0, v=v0, vfim=v0}
	for w in 4:
		var o := _um(Trk, Race, T, s0, s1, v0, cmd, w * 1.9)
		if o.folga < pior.folga: pior = o
	return pior

static func _um(Trk, Race, T, s0: float, s1: float, v0: float, cmd: float, t0: float, diario := []) -> Dictionary:
	var s := s0; var d := 0.0; var vd := 0.0; var v := v0; var st := 0.0; var bk := 0.0; var bw := 0.0; var sl := 0.0; var boost := 0.0; var t := t0; var buf := []
	var o := {folga=1e9, s=s0, v=v0, vfim=v0}
	while s < s1:
		var fm = Trk.fr(T, s); t += DT
		buf.append([s, d, vd, v])
		if buf.size() > 13: buf.pop_front()
		var b: Array = buf[0]; var lag := (buf.size() - 1) * DT; var e: float = b[1] + b[2] * lag * .7; var ps: float = b[0] + b[3] * lag
		var here = Trk.fr(T, ps + v * .22); var need: float = (clampf(-e, -20, 20) - b[2]) * 2.2 + b[2] * Race.PDRAG + here.k * v * v * Race.cenP(here.k, here.b)
		var x := clampf(asin(clampf(need / Race.LAT, -.99, .99)) / Race.BANKMAX, -cmd, cmd)
		if boost > 0: boost -= DT
		st = move_toward(st, x, (Race.STUP if (x * st >= 0 and absf(x) > absf(st)) else Race.PSTDN) * DT)
		sl += (clampf(fm.F.y, -.4, .4) - sl) * minf(1, DT * 2.5)
		var mv: float = 98 * (1.45 if boost > 0 else 1.0) * (1 - Race.SLOPE * sl) * (1 - Race.BANKDRAG * pow(sin(bk), 2))
		if fm.boost and absf(d) <= Race.BOOSTW: boost = maxf(boost, 1.1)
		if v < mv: v += (150.0 if boost > 0 else 95.0) * DT * (1 - .55 * v / mv)
		bw += ((st * Race.BANKMAX - bk) * Race.ROLLW * Race.ROLLW - 2 * Race.ROLLZ * Race.ROLLW * bw) * DT; bk += bw * DT
		if v > mv: v -= 45 * DT
		v -= v * .04 * DT; v -= fm.F.y * 30 * DT
		var cen: float = -fm.k * v * v * Race.cenP(fm.k, fm.b) + Race.PWIND * clampf(v / 90, 0, 1) * (sin(t * .83) + .7 * sin(t * 1.71))
		vd += (sin(bk) * Race.LAT + cen - vd * Race.PDRAG) * DT; d += vd * DT; s += v * cos(atan2(vd, maxf(15, v))) * DT
		var fo: float = fm.w / 2 - 1.6 - absf(d)
		diario.append([x, s, d, v])
		if fo < o.folga: o.folga = fo; o.s = s; o.v = v
	o.vfim = v; return o
