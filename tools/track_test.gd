extends SceneTree
## godot --headless --path . -s res://tools/track_test.gd  (compara com node tools/track_test.cjs)
func _init():
	for p in Trk.PRESETS:
		var T := Trk.buildTrack(p.pieces)
		var sk := 0.0
		for i in T.N: sk += T.K[i] * (i % 7)
		print(p.name, " ", T.N, " ", "%.4f" % T.L, " ", "%.3f" % T.minY, " ", "%.3f" % T.maxY, " ", T.items.size(), " ", T.obs.size(), " ", "%.3f" % T.connLen, " ", "%.5f" % sk, " ", "%.3f" % T.P[1000].x, " ", "%.4f" % T.U[2000].y)
	quit()
