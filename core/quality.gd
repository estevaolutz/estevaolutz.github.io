class_name Q
## Nível de qualidade gráfica (dono: agente POST). 0 = leve, 1 = médio, 2 = alto.
## Todos os efeitos novos devem consultar Q.level() e se adaptar.
static func level() -> int: return 0 if G.LEVE else 2
