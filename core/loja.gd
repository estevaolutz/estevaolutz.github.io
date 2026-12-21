class_name Loja
## Ponto previsto para o modelo comercial (grátis com desbloqueio por compra única, sem anúncios).
## A cobrança (Google Play Billing) ainda NÃO está integrada. Hoje tudo vem liberado.
## Quando entrar: um plugin de Billing chama Loja.set_desbloqueado(true) depois da compra confirmada
## (e na restauração de compras). O que fica preso sem a compra ainda vai ser decidido pelo Estevão;
## os pontos do código que perguntam são `Loja.liberado("…")`.

static func desbloqueado() -> bool:
	return true   # provisório: sem cobrança ainda
static func set_desbloqueado(v: bool) -> void:
	Save.set_v("cf_loja", 1 if v else 0)
## recurso: "campeonato", "construtor", "pista_<n>" etc. — tudo liberado por enquanto
static func liberado(_recurso: String) -> bool:
	return desbloqueado() or int(Save.get_v("cf_loja", 0)) == 1
