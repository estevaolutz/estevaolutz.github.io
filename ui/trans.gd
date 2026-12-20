class_name Trans
## Transições e apresentação (dono: agente APRESENTAÇÃO). Ganchos chamados pelo Core.
static func on_wave(_n: int, _nova_zona: bool) -> void: pass
static func update(_dt: float) -> void: pass
static func draw() -> void: pass                # por cima de tudo, sem tremor de tela
