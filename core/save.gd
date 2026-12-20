class_name Save
## Substitui o localStorage do original (store.get/store.set com prefixo pn_).
## Guarda em user://patrulha.cfg. Valores são Variant (Dictionary, Array, número, texto).

const PATH := "user://patrulha.cfg"
static var _cf: ConfigFile = null
static var no_disk := false   # testes (tools/bot.gd): não grava recordes/ajustes no disco

static func _f() -> ConfigFile:
	if _cf == null:
		_cf = ConfigFile.new()
		_cf.load(PATH)
	return _cf

static func get_v(k: String, d = null):
	return _f().get_value("pn", k, d)

static func set_v(k: String, v) -> void:
	_f().set_value("pn", k, v)
	if not no_disk: _f().save(PATH)

static func load_all() -> void:
	var c = get_v("cfg", {})
	if c is Dictionary:
		for k in c: G.cfg[k] = c[k]
	G.hi = int(get_v("hi", 0))
	G.LEVE = G.cfg.perf == "leve"
