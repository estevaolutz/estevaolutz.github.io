class_name Metas
## Medalhas de cada pista no modo Relógio (23/12/2026): valem pela melhor volta. O ouro é uma volta gravada pelo piloto simulado
## (tools/metas.gd → assets/fantasmas.json); prata e bronze são a mesma volta mais lenta. O fantasma na pista é o da próxima medalha.
const NOMES := ['', 'bronze', 'prata', 'ouro']
const COR := ['', '#e8935a', '#dfe6ff', '#ffd84a']
const ESTILO := ['ghost', 'gBronze', 'gPrata', 'gOuro']
const K := [0.0, 1.10, 1.035, 1.0]           # tempo de cada medalha em relação ao ouro
static var _d := {}
static func _all() -> Dictionary:
	if _d.is_empty():
		var j = load('res://assets/fantasmas.json') if ResourceLoader.exists('res://assets/fantasmas.json') else null
		if j is JSON and j.data is Dictionary: _d = j.data
	return _d
static func chave(def: Dictionary) -> String: return Trk.thash(str(def.get('antes', def.name)) + '|' + ",".join(def.pieces))
static func tempo(def: Dictionary, m: int) -> float:
	var e = _all().get(chave(def)); return float(e.t) * K[m] if e != null and m > 0 else 0.0
static func medalha(def: Dictionary, volta: float) -> int:
	if volta <= 0 or tempo(def, 3) <= 0: return 0
	for m in [3, 2, 1]: if volta <= tempo(def, m): return m
	return 0
## melhor volta do jogador no Relógio (a do fantasma guardado) e a medalha que ela vale
static func melhor(def: Dictionary) -> float:
	var g = Save.get_v('cf_g_' + chave(def), null); return float(g.t) if g is Dictionary else 0.0
static func ganha(def: Dictionary) -> int: return medalha(def, melhor(def))
## fantasma que corre com o jogador: o da próxima medalha; com o ouro na mão, a própria melhor volta
static func fantasma(def: Dictionary, own):
	var m := medalha(def, float(own.t) if own != null else 0.0); var e = _all().get(chave(def))
	if e == null or m == 3: return own
	if not e.has('dec'):
		var b := Marshalls.base64_to_raw(e.p).decompress(int(e.n) * 8, FileAccess.COMPRESSION_ZSTD); var p := []
		for i in int(e.n): p.append([b.decode_u16(i * 8) / 8.0, b.decode_s16(i * 8 + 2) / 10.0, b.decode_s16(i * 8 + 4) / 10.0, b.decode_s16(i * 8 + 6) / 100.0])
		e.dec = p
	return {t=tempo(def, m + 1), p=e.dec, m=int(e.m), k=K[m + 1], md=m + 1}

## desenho da medalha: fita e disco (0 = ainda não ganha, só o contorno)
static func desenha(ci: CanvasItem, c: Vector2, r: float, m: int, fita := true) -> void:
	if m <= 0:
		ci.draw_arc(c, r * .86, 0, TAU, 28, Color(.72, .66, .9, .35), maxf(1.0, r * .12), true); return
	var k := Color.html(COR[m])
	if fita:
		for s in [-1, 1]: ci.draw_colored_polygon(PackedVector2Array([c + Vector2(s * r * .15, -r * .6), c + Vector2(s * r * .75, -r * 2.0), c + Vector2(s * r * 1.35, -r * 2.0), c + Vector2(s * r * .8, -r * .4)]), Color.html('#ff3d7f' if s < 0 else '#8a5cff'))
	ci.draw_circle(c, r * 1.25, Color(k, .16), true, -1, true); ci.draw_circle(c, r, k.darkened(.35), true, -1, true); ci.draw_circle(c, r * .8, k, true, -1, true)
	ci.draw_arc(c, r * .58, PI * .95, PI * 1.6, 14, Color(1, 1, 1, .75), maxf(1.0, r * .12), true)
