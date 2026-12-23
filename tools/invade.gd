extends RefCounted
## algum objeto do cenário entra no espaço da pista? Confere vértice por vértice, nas pistas todas e nos três níveis de gráfico.
## Uso: --test=invade. Corredor: largura da pista + 3 m de cada lado, de 3 m abaixo a 16 m acima do piso.
func go() -> void:
	var tree := G.main.get_tree(); var tot := 0
	for i in 4: await tree.process_frame
	for ti in Trk.PRESETS.size():
		for lv in [2, 1, 0]:
			Q._lido = true; Q._forcado = lv; Race.startRace(Trk.PRESETS[ti], {demo=1}); await tree.process_frame
			var T: Trk.TrackT = G.race.T; var bad := {}; var cell := {}      # grade dos pontos da pista
			for i in range(0, T.N, 2):
				var c := Vector2i(floori(T.P[i].x / 40), floori(T.P[i].z / 40))
				for a in [-1, 0, 1]: for b in [-1, 0, 1]: cell.get_or_add(c + Vector2i(a, b), []).append(i)
			for n in Scene._fixed:
				if not (n is MultiMeshInstance3D) or not n.has_meta('obj'): continue
				var mm: MultiMesh = n.multimesh; var F: PackedVector3Array = mm.mesh.get_faces()
				var ab := mm.mesh.get_aabb()
				for k in mm.instance_count:
					var X: Transform3D = n.get_meta('xs')[k]; var w := X * ab; var perto := false
					for i in range(0, T.N, 8):
						if w.grow(38).has_point(T.P[i]): perto = true; break
					if not perto: continue
					var V := []      # faces fatiadas em pontos a cada 5 m, só perto da pista
					for q in range(0, F.size(), 3):
						var a := X * F[q]; var b := X * F[q + 1]; var c := X * F[q + 2]; var m := clampi(ceili(maxf((b - a).length(), maxf((c - a).length(), (c - b).length())) / 5.0), 1, 60)
						for u in m + 1:
							for w2 in m + 1 - u: V.append(a + (b - a) * u / m + (c - a) * w2 / m)
					for p: Vector3 in V:
						var hit := false
						for i in cell.get(Vector2i(floori(p.x / 40), floori(p.z / 40)), []):
							var d: Vector3 = p - T.P[i]; var y := d.dot(T.U[i])
							if absf(d.dot(T.F[i])) < T.ds * 1.5 and absf(d.dot(T.R[i])) < T.W[i] / 2 + 3 and y > -3 and y < 16: hit = true; bad[str(n.get_meta('obj')) + '#' + str(k)] = [roundi(i * T.ds), snappedf(d.dot(T.R[i]), .1), snappedf(y, .1)]; break
						if hit: break
			tot += bad.size(); print('INVADE pista ', ti, ' ', Trk.PRESETS[ti].name, ' nivel ', lv, ': ', bad.size(), ' ', bad)
	print('INVADE total ', tot); OS.kill(OS.get_process_id())
