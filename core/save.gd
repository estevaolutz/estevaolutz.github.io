class_name Save
## Substitui o localStorage do original (store.get/store.set), com as MESMAS chaves (cf_pistas, cf_cfg, cf_rec,
## cf_pad, cf_snd, cf_vm, cf_vf, cf_g_<hash>...). Guarda em user://circuito.cfg.

const PATH := "user://circuito.cfg"
static var _cf: ConfigFile = null
static var no_disk := false   # testes: não grava nada

static func _f() -> ConfigFile:
	if _cf == null:
		_cf = ConfigFile.new()
		_cf.load(PATH)
	return _cf

static func get_v(k: String, d = null):
	if not _f().has_section_key("cf", k): return d
	return _f().get_value("cf", k, d)

static func set_v(k: String, v) -> void:
	_f().set_value("cf", k, v)
	if not no_disk: _f().save(PATH)
