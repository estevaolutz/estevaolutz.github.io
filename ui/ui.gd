class_name Ui
## (provisório) telas
static var CT := {open=0, pi=0, cap=null, from='menu'}
static func showScreen(_id: String) -> void: pass
static func setTouch() -> void: pass
static func showResults() -> void: pass
static func camLabel() -> void: pass
static func typing() -> bool: return false
static func toggleFs() -> void: pass
static func renderCtl() -> void: pass
static func closeCtl() -> void: pass
static func pause(_on: bool) -> void: pass
static func navMove(_dx, _dy) -> void: pass
static func navOk() -> void: pass
static func navBack() -> void: pass
static func navFix() -> void: pass
static func capPoll() -> void: pass
static func ctlLive() -> void: pass
static func gpHint(_on: bool) -> void: pass
static func setup(_p) -> void: pass
static func androidBack() -> void: pass
