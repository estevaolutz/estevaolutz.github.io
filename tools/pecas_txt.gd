extends SceneTree
## Peças em texto para tools/gera_pistas.cpp (fonte única: core/track.gd). Uma linha por trecho.
func _init() -> void:
	print("GERAL ", Trk.GS, " ", Trk.YAWSMOOTH)
	for p in Trk.PIECES:
		for g in p.s:
			var ev := 1 if (g.has("gap") or g.has("boost") or g.has("tunnel") or g.has("arch") or g.has("fl") or g.has("obs") or g.has("item") or g.has("w")) else 0
			print("T ", p.id, " ", g.L, " ", g.get("yaw", 0), " ", g.get("pitch", 0), " ", g.get("roll", 0), " ", g.get("shift", 0), " ", g.get("rise", 0), " ", g.get("w", 50), " ", g.get("ez", 0.0), " ", g.get("wy", 0), " ", g.get("bk", 1),
				" ", 1 if g.has("boost") else 0, " ", 1 if g.has("item") else 0, " ", 1 if g.has("obs") else 0, " ", 1 if g.has("gap") else 0, " ", ev, " ", 1 if int(g.get("fl", 0)) & 16 else 0)
	quit()
