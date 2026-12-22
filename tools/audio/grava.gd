extends Node
## Grava o som REAL do jogo (saída do Master, depois do limitador) num WAV, para medir.
## Uso: godot --headless --audio-driver Dummy --max-fps 60 --path . -- --bot --imortal --onda=33 --wav=/tmp/x.wav --seg=40 [--mudo=Musica,Efeitos]
## (carregado pelo core/main.gd quando há --wav=). Depois: python3 tools/audio/mede_wav.py /tmp/x.wav
var caminho := ""
var seg := 30.0
var t := 0.0
var rec: AudioEffectRecord
var ini := false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--wav="): caminho = a.substr(6)
		elif a.begins_with("--seg="): seg = float(a.substr(6))
		elif a.begins_with("--mudo="):
			for b in a.substr(7).split(","):
				var i := AudioServer.get_bus_index(b)
				if i >= 0: AudioServer.set_bus_mute.call_deferred(i, true)

func _process(dt: float) -> void:
	if not ini:
		ini = true
		rec = AudioEffectRecord.new()
		AudioServer.add_bus_effect(0, rec)
		rec.set_recording_active(true)
		return
	t += dt
	if t >= seg:
		rec.set_recording_active(false)
		var w := rec.get_recording()
		if w: w.save_to_wav(caminho)
		print("GRAVA ", caminho, " ", seg, " s")
		set_process(false); get_tree().quit()
