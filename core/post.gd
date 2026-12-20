class_name Post
## Pós-processamento de tela cheia (dono: agente POST). Os outros chamam só estas funções.
static func shockwave(_x: float, _y: float, _forca := 1.0) -> void: pass   # onda de distorção (coordenadas do mundo)
static func aberration(_forca := 1.0, _dur := 0.25) -> void: pass        # aberração cromática momentânea
static func flash(_col := Color.WHITE, _forca := 1.0) -> void: pass
