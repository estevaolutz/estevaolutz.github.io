extends Node
## (provisório)
static var TEMPO := 128
static var engines: Array = []
static func sfx(_n: String, _a = null, _b = null) -> void: pass
static func boom(_v: float, _big = 0) -> void: pass
static func engineOn(_n: int) -> void: pass
static func engineOff() -> void: pass
static func engineUpd(_e, _r, _R) -> void: pass
static func musicLevel() -> void: pass
