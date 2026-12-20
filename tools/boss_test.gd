extends SceneTree
## Teste do Boss: gera genBoss(k) e imprime JSON por linha (compare com tools/boss_test.js no node).
## Uso: godot --headless -s res://tools/boss_test.gd  > /tmp/gd.txt
func _initialize() -> void:
	var Boss = load("res://game/bosses.gd")
	var ks := []
	for k in range(7, 27): ks.append(k)
	ks += [100, 257, 1000]
	for k in ks:
		var b: Dictionary = Boss.genBoss(k).duplicate()
		b["k"] = k
		print("JSON:", JSON.stringify(b))
	# sanidade dos 6 modelos e de bossInfo
	for k in range(1, 7):
		var d = Boss.bossDef(k)
		print("DEF ", k, " ", d.nome, " mov=", d.mov)
	print("INFO35 ", Boss.bossInfo(35).k, " tier ", Boss.bossInfo(35).tier, " ", Boss.bossInfo(35).def.nome)
	print("CRACKS ", Boss.bossCracks().size())
	quit()
