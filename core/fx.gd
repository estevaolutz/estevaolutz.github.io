class_name Fx
## Efeitos visuais de impacto (dono: agente FX). Ganchos chamados pelo Core — mantenha as assinaturas.
static func on_hit(_e) -> void: pass            # inimigo atingido e sobreviveu
static func on_kill(_e) -> void: pass           # inimigo destruído (inclui naves-mãe: e.type == "boss")
static func on_player_hit(_p) -> void: pass     # jogador atingido (inclui quando o escudo segura)
static func on_bomb(_x: float, _y: float) -> void: pass
static func on_pickup(_k, _x: float, _y: float) -> void: pass
static func update(_dt: float) -> void: pass    # todo quadro fora da pausa
static func draw_front() -> void: pass          # depois do mundo 2D, dentro do tremor de tela
