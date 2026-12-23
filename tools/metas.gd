extends "res://tools/piloto.gd"
## Grava as voltas de ouro (assets/fantasmas.json): --test=metas [--pistas=0,1..] [--sem=4] [--hab=1.6]. Uma parte por processo com --parte=N;
## tools/metas_junta.py junta as partes. Também mede a volta de um piloto mediano (hab=1) para conferir a escada das medalhas.
func corre(tr: int, sd: int, hab: float, laps: int) -> Dictionary:
	seed(sd); kind = 'anal'; skill = hab; reset(); Save.no_disk = true; G.cfg.players = 1; G.cfg.gm = 'tt'; G.cfg.laps = laps; G.cfg.auto = 0; G.cfg.cock = [0, 0]; G.cfg.ship1 = sd % Ships.N
	Save.set_v('cf_g_' + Metas.chave(Trk.PRESETS[tr]), null)
	Race.startRace({name=Trk.PRESETS[tr].name, antes=Trk.PRESETS[tr].get('antes', Trk.PRESETS[tr].name), pieces=Trk.PRESETS[tr].pieces}, {from='select'}); var r: Dictionary = {}
	for q in G.race.racers: if q.human: r = q
	var ls := []; var pl := 0.0
	while not r.fin and G.race.time < 900:
		r.tl = 60.0; pilot(r); Race.updRace(DT)
		if r.lap >= 2 and r.lapT != pl: ls.append(r.lapT - pl)
		pl = r.lapT
		if G.mode != 'race': break
	return {own=G.race.own, ls=ls}
func go(_m: String) -> void:
	var out := {}; var sem := int(arg('sem', '4')); var hab := float(arg('hab', '1.6'))
	for tr in ints(arg('pistas', '0')):
		var best = null; var med := []
		for k in sem:
			var o = corre(tr, 700 + k, hab, 5).own
			if o != null and (best == null or o.t < best.t): best = o
		for k in 2:
			var c := corre(tr, 900 + k, 1.0, 5)
			if c.own != null and c.own.t < best.t: best = c.own
			med.append(c.own.t if c.own != null else 0.0); med.append_array(c.ls)
		med.sort()
		var b := PackedByteArray(); b.resize(best.p.size() * 8)
		for i in best.p.size():
			var q: Array = best.p[i]; b.encode_u16(i * 8, int(round(q[0] * 8))); b.encode_s16(i * 8 + 2, int(round(q[1] * 10))); b.encode_s16(i * 8 + 4, int(round(q[2] * 10))); b.encode_s16(i * 8 + 6, int(round(q[3] * 100)))
		out[Metas.chave(Trk.PRESETS[tr])] = {t=snappedf(best.t, .01), n=best.p.size(), m=best.m, p=Marshalls.raw_to_base64(b.compress(FileAccess.COMPRESSION_ZSTD))}
		print("META pista%d %s ouro=%.2f prata=%.2f bronze=%.2f | mediano: melhor=%.2f media=%.2f (%d voltas)" % [tr, Trk.PRESETS[tr].name, best.t, best.t * Metas.K[2], best.t * Metas.K[1], med[0], med.reduce(func(a, x): return a + x) / med.size(), med.size()])
	var f := FileAccess.open('/tmp/metas_%s.json' % arg('parte', '0'), FileAccess.WRITE); f.store_string(JSON.stringify(out)); f.close()
