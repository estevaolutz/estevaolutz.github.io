extends Node
## Grava o som real do jogo (barramento Master, depois do limitador) sem desenhar nada, em tempo real:
## godot --headless --audio-driver Dummy --max-fps 60 --path . res://tools/audio/rec.tscn -- --test=clip0 --wav=/tmp/x.wav --seg=12 [--mudo=Music,...] [--estresse]
## --estresse = explosões, armas e avisos todos juntos a cada 0,1 s (prova do limitador)
var t := 0.0; var fim := 10.0; var out := "/tmp/rec.wav"; var rec := AudioEffectRecord.new(); var log_ := []

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--wav="): out = a.substr(6)
		if a.begins_with("--seg="): fim = float(a.substr(6))
		if a.begins_with("--mudo="):
			for b in a.substr(7).split(","): 
				var z := AudioEffectAmplify.new(); z.volume_db = -80; AudioServer.add_bus_effect(AudioServer.get_bus_index(b), z)      # (o jogo mexe no mute)
	rec.format = AudioStreamWAV.FORMAT_16_BITS; AudioServer.add_bus_effect(0, rec); rec.set_recording_active(true)
	add_child(load("res://main.tscn").instantiate())

func _process(dt: float) -> void:
	t += dt
	if OS.get_cmdline_user_args().has("--estresse"): AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Fx"), 14)      # muito acima do máximo do menu (+3 dB)
	if OS.get_cmdline_user_args().has("--estresse") and t > 3 and randf() < dt * 10:
		Snd.boom(1, 1); Snd.sfx('laser', 1); Snd.sfx('emp', 1); Snd.sfx('turbo', 1); Snd.sfx('missile', 1); Snd.sfx(['go', 'finish', 'warn', 'lap', 'shieldHit'].pick_random())
	var n := 0
	for v in Efx.V: if v.p.playing: n += 1
	log_.append(n)
	if OS.get_cmdline_user_args().has("--voo") and Musica.inst != null:      # quando a música perde e recupera o grave
		var a := Musica.inst._voo > .5
		if a != get_meta('a', false): set_meta('a', a); print('%s %.2f' % ['AR' if a else 'CHAO', t])
	if t > fim:
		rec.set_recording_active(false); rec.get_recording().save_to_wav(out)
		print("vozes: max %d; quadros %d em %.1f s" % [log_.max(), log_.size(), t]); set_process(false); get_tree().quit()
