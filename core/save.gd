class_name Save
## Substitui o localStorage do original (store.get/store.set), com as MESMAS chaves (cf_pistas, cf_cfg, cf_rec,
## cf_pad, cf_snd, cf_vm, cf_vf, cf_g_<hash>...). Guarda em user://circuito.cfg.

const PATH := "user://circuito.cfg"
static var _cf: ConfigFile = null
static var no_disk := false   # testes: não grava nada

static func _f() -> ConfigFile:
	if _cf == null:
		_cf = ConfigFile.new()
		if _cf.load(PATH) != OK:      # arquivo ausente ou estragado: usa a cópia de segurança
			if FileAccess.file_exists(PATH): DirAccess.rename_absolute(PATH, PATH + ".ruim")
			_cf = ConfigFile.new()
			if _cf.load(PATH + ".bak") != OK: _cf = ConfigFile.new()
	return _cf

static func get_v(k: String, d = null):
	if not _f().has_section_key("cf", k): return d
	return _f().get_value("cf", k, d)

static func set_v(k: String, v) -> void:
	_f().set_value("cf", k, v)
	if not no_disk: _write()

## grava num arquivo à parte e só depois troca; o anterior vira .bak (uma queda no meio não apaga pistas e recordes)
static func _write() -> void:
	if _cf.save(PATH + ".tmp") != OK: return
	if FileAccess.file_exists(PATH): DirAccess.rename_absolute(PATH, PATH + ".bak")
	DirAccess.rename_absolute(PATH + ".tmp", PATH)
