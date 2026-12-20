extends SceneTree
func _initialize():
	var Boss = load("res://game/bosses.gd")
	var G = root.get_node("G")
	G.W = 1600.0
	G.PL = [{"x":800.0,"y":780.0,"r":30,"idx":0,"gone":0,"inv":0,"dash":0}]
	G.P = G.PL[0]; G.lives = 3
	for n in [35, 60, 100]:
		G.ens.clear()
		Boss.spawnBoss(n)
		var e = G.ens[0]
		e.pats = e.pats.filter(func(p): return p in ["leque","rajada","espiral","anel","parede","orbes","raio","trirraio","investida"])
		e.furia = "anel"
		if e.pats.is_empty(): e.pats = ["raio"]
		for f in 60*20:
			e.t += 1.0/60
			if f == 600: e.hp = e.maxhp * 0.4
			Boss.updateBoss(e, 1.0/60, true)
		print(n, " ", e.nome, " x=", snapped(e.x,0.1), " y=", snapped(e.y,0.1), " fury=", e.fury, " pats=", e.pats, " beams=", e.beams.size(), " ebul=", G.ebul.size(), " kind=", e.kind)
	quit()
