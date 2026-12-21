class_name Tests
## Cenas de teste para capturas (main.gd --test=...): mesmas cenas do tools/web_shots.py no original.
static var name := ""
static var f := 0
static func start(n: String) -> void:
	name = n; seed(12345)
static func tick() -> void:
	f += 1
