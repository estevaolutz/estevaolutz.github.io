extends RefCounted
## Grade que se deforma (estilo Geometry Wars) — dono: agente GRID.
## Sem class_name (o cache de classes só é refeito pelo editor): use
##     const Grid := preload("res://game/grid.gd")
## e chame Grid.impulse(...) etc. (o core/core.gd já faz isso).
##
## Como funciona: uma malha de linhas finas (um único ArrayMesh, um único draw call) num nó próprio
## ("Grid", MeshInstance2D) logo atrás do Stage e à frente do "BgBack". Não há simulação na CPU:
## shaders/grid.gdshader calcula no vértice a soma das respostas de mola amortecida de cada evento
## (explosão empurra, implosão puxa, rastro), com frente de onda que se propaga em anel. A CPU só
## mantém a lista de eventos (no máximo 32) e de "corpos" instantâneos (nave, tiros, inimigos grandes).
##
## API (coordenadas do mundo: altura 900, largura G.W):
##   Grid.impulse(x, y, forca, raio)  explosão: empurra para fora (forca ~ deslocamento máx. em unidades do mundo)
##   Grid.pull(x, y, forca, raio)     implosão/gravidade: puxa para dentro (um pulso)
##   Grid.attract(x, y, forca, raio)  puxão contínuo SÓ neste quadro (chame todo quadro, ex.: buraco negro)
##   Grid.wake(x, y, vx, vy)          rastro: empurra a malha na direção (vx, vy) (velocidade em mundo/s)
##   Grid.reset_zone(z)               troca a cor da grade para a zona z (o frame já faz sozinho ao mudar G.zone)
##   Grid.frame()                     chamado pelo Core.draw todo quadro (cria o nó, atualiza, liga/desliga)
##   Grid.clear()                     apaga todas as deformações
## Os jogadores, os inimigos grandes e os tiros do jogador já deformam a grade sozinhos (lidos de G.PL/G.ens/G.bul).
## Qualidade (20/12/2026): 0 = leve (malha bem aberta, 44, sem subdivisão, 6 pulsos, 4 corpos, rastro a cada 0,2 s);
## 1 = média (36, 14 pulsos, 10 corpos); 2 = completa (30, um pouco mais aberta que antes, 26 pulsos, 24 corpos).
## Desligada também no menu (o menu tem a grade em perspectiva do Trans), no portal e no setor 3D.
## Teste: --semgrade desliga (A/B de custo).

const SHADER := "res://shaders/grid.gdshader"
const MAXE := 32
const MAXM := 24
const WAKE_SLOTS := 6
const LIFE := 2.4            # segundos de vida de um pulso
const SCROLL_V := 38.0       # rolagem da grade (mundo/s) — bem mais lenta que as estrelas (paralaxe)
# cor por zona: [linhas, deformação]
const ZCOL := [["#29f3ff", "#ff3df2"], ["#ff9a3c", "#ffe14a"], ["#c47dff", "#00ffb3"], ["#6cff5a", "#29f3ff"]]

static var _node: MeshInstance2D = null
static var _mat: ShaderMaterial = null
static var _creating := false
static var _lv := -1
static var _bw := 0.0
static var _sp := 30.0
static var _scroll := 0.0
static var _t := -1.0
static var _zone := -1
static var _c := Color(0.16, 0.95, 1.0)
static var _c2 := Color(1.0, 0.24, 0.95)
static var _tc := Color(0.16, 0.95, 1.0)
static var _tc2 := Color(1.0, 0.24, 0.95)
static var _vis := 0.0          # 0..1, entra e sai suave
static var _ordt := 0           # contador para conferir a ordem dos nós

static var _ex := PackedFloat32Array()
static var _ey := PackedFloat32Array()
static var _ef := PackedFloat32Array()
static var _er := PackedFloat32Array()
static var _eage := PackedFloat32Array()
static var _ekind := PackedFloat32Array()
static var _edx := PackedFloat32Array()
static var _edy := PackedFloat32Array()
static var _wk := 0
static var _wake_t := 0.0
static var _att: Array = []
static var _bufa := PackedVector4Array()
static var _bufb := PackedVector4Array()
static var _bufm := PackedVector4Array()
static var _ok_args := false
static var _off := false
static var last_us := 0          # tempo de CPU do último frame() (µs)

# ======================= API =======================
static func impulse(x: float, y: float, forca := 20.0, raio := 80.0) -> void:
	_add(x, y, absf(forca), raio, 0.0, 0.0, 0.0)

static func pull(x: float, y: float, forca := 20.0, raio := 120.0) -> void:
	_add(x, y, -absf(forca), raio, 0.0, 0.0, 0.0)

static func attract(x: float, y: float, forca := 20.0, raio := 140.0) -> void:
	if _att.size() < 4: _att.append([x, y, raio, -absf(forca)])

static func wake(x: float, y: float, vx: float, vy: float) -> void:
	if _cap() == 0: return
	var v := Vector2(vx, vy)
	var s := v.length()
	if s < 30.0: return
	_ensure_arrays()
	var i := MAXE - WAKE_SLOTS + _wk       # anel próprio: o rastro nunca expulsa as explosões
	_wk = (_wk + 1) % WAKE_SLOTS
	var d := v / s
	_ex[i] = x; _ey[i] = y; _ef[i] = clampf(s * 0.012, 0.0, 9.0); _er[i] = 34.0
	_eage[i] = 0.0; _ekind[i] = 1.0; _edx[i] = d.x; _edy[i] = d.y

static func reset_zone(z: int) -> void:
	var zc: Array = ZCOL[posmod(z, 4)]
	_tc = Cx.col(zc[0]); _tc2 = Cx.col(zc[1])
	_zone = z

static func clear() -> void:
	_ensure_arrays()
	_ef.fill(0.0)

# ======================= interno =======================
static func _cap() -> int:
	var lv := Q.level()
	if lv <= 0: return 6
	return 14 if lv == 1 else MAXE - WAKE_SLOTS

static func _ensure_arrays() -> void:
	if _ex.size() == MAXE: return
	_ex.resize(MAXE); _ey.resize(MAXE); _ef.resize(MAXE); _er.resize(MAXE)
	_eage.resize(MAXE); _ekind.resize(MAXE); _edx.resize(MAXE); _edy.resize(MAXE)
	_ef.fill(0.0); _eage.fill(99.0)
	_bufa.resize(MAXE); _bufb.resize(MAXE); _bufm.resize(MAXM)

static func _add(x: float, y: float, f: float, r: float, kind: float, dx: float, dy: float) -> void:
	var cap := _cap()
	if cap == 0 or f == 0.0 or _vis <= 0.0: return
	_ensure_arrays()
	var best := 0
	var bestE := INF
	for i in cap:
		if _ef[i] == 0.0: best = i; bestE = -1.0; break
		var e := absf(_ef[i]) * exp(-_eage[i] * 3.2) * _er[i]
		if e < bestE: bestE = e; best = i
	if bestE >= 0.0 and bestE > absf(f) * r: return   # todos mais fortes que este: ignora
	_ex[best] = x; _ey[best] = y; _ef[best] = f; _er[best] = maxf(8.0, r)
	_eage[best] = 0.0; _ekind[best] = kind; _edx[best] = dx; _edy[best] = dy

static func _args() -> void:
	_ok_args = true
	for a in OS.get_cmdline_user_args():
		if a == "--semgrade": _off = true

static func _create() -> void:
	if G.ci == null: _creating = false; return
	var main: Node = G.ci.get_parent()
	if main == null: _creating = false; return
	_node = MeshInstance2D.new()
	_node.name = "Grid"
	_mat = ShaderMaterial.new()
	_mat.shader = load(SHADER)
	_node.material = _mat
	_node.visible = false
	main.add_child(_node)
	_order()
	_creating = false

## Grid logo atrás do Stage e na frente do BgBack (o Bg pode criar o dele depois)
static func _order() -> void:
	var main: Node = _node.get_parent()
	var si: int = G.ci.get_index()
	if _node.get_index() != si - 1:
		main.move_child(_node, si if _node.get_index() > si else si - 1)

static func _build(lv: int) -> void:
	_sp = [44.0, 36.0, 30.0][lv]                     # espaçamento (mundo; altura 900)
	var sub := 2 if lv >= 1 else 1                   # subdivisões por célula (curvas suaves)
	var W := G.W
	var cols := int(ceil(W / _sp)) + 1
	var rows := int(ceil(900.0 / _sp)) + 2
	var x0 := (W - (cols - 1) * _sp) * 0.5
	var y0 := -_sp * 4.0                             # linhas extras no alto para a rolagem (período 4)
	var vtx := PackedVector2Array()
	var colr := PackedColorArray()
	var idx := PackedInt32Array()
	var xs0 := x0 - _sp
	var xs1 := x0 + cols * _sp
	var nrow := rows + 4
	var ys1 := y0 + nrow * _sp
	for j in nrow + 1:
		var y := y0 + j * _sp
		_strip(vtx, colr, idx, Vector2(xs0, y), Vector2(xs1, y), (cols + 1) * sub, 1.0, 1.0 if j % 4 == 0 else 0.0)
	var mid := int(cols / 2)
	for i in range(-1, cols + 1):
		var x := x0 + i * _sp
		_strip(vtx, colr, idx, Vector2(x, y0), Vector2(x, ys1), nrow * sub, 0.0, 1.0 if posmod(i - mid, 4) == 0 else 0.0)
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = vtx
	arr[Mesh.ARRAY_COLOR] = colr
	arr[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	m.custom_aabb = AABB(Vector3(-400, -400, -1), Vector3(W + 800, 1700, 2))
	_node.mesh = m
	_mat.set_shader_parameter("half_w", [1.4, 1.3, 1.15][lv])
	verts = vtx.size()

static var verts := 0

static func _strip(vtx: PackedVector2Array, colr: PackedColorArray, idx: PackedInt32Array, a: Vector2, b: Vector2, n: int, horiz: float, major: float) -> void:
	var base := vtx.size()
	for k in n + 1:
		var p := a.lerp(b, float(k) / n)
		vtx.append(p); colr.append(Color(horiz, major, 0.0, 1.0))
		vtx.append(p); colr.append(Color(horiz, major, 1.0, 1.0))
	for k in n:
		var i := base + k * 2
		idx.append(i); idx.append(i + 1); idx.append(i + 2)
		idx.append(i + 1); idx.append(i + 3); idx.append(i + 2)

## chamado pelo Core.draw todo quadro
static func frame() -> void:
	var t0 := Time.get_ticks_usec()
	if not _ok_args: _args()
	var lv := Q.level()
	var want: bool = not _off and G.state != "menu" and G.state != "rank" and not G.V3.get("on") \
		and not G.LT.get("on")
	if G.portal and float(G.portal.get("t", -1.0)) >= 0.0: want = false   # túnel do setor 3D
	if _node == null or not is_instance_valid(_node):
		_node = null
		if want and not _creating and G.ci != null:
			_creating = true
			(func(): _create()).call_deferred()
		return
	var dt := 0.0
	if _t >= 0.0: dt = clampf(G.time - _t, 0.0, 0.1)
	_t = G.time
	_vis = move_toward(_vis, 1.0 if want else 0.0, maxf(dt, 0.016) * 1.6)
	if _vis <= 0.0:
		if _node.visible: _node.visible = false
		_att.clear()
		last_us = Time.get_ticks_usec() - t0
		return
	if not _node.visible: _node.visible = true
	_ordt -= 1
	if _ordt <= 0: _ordt = 60; _order()
	if _lv != lv or absf(_bw - G.W) > 1.0:
		_lv = lv; _bw = G.W
		_build(lv)
	_ensure_arrays()
	if _zone != G.zone: reset_zone(G.zone)
	var k := 1.0 - exp(-dt * 1.2)
	_c = _c.lerp(_tc, k); _c2 = _c2.lerp(_tc2, k)
	_scroll = fmod(_scroll + SCROLL_V * dt, _sp * 4.0)
	_wake_t -= dt
	var auto_wake := _wake_t <= 0.0
	if auto_wake: _wake_t = [0.2, 0.12, 0.08][lv]
	var n := 0
	for i in MAXE:
		if _ef[i] == 0.0: continue
		_eage[i] += dt
		if _eage[i] > LIFE: _ef[i] = 0.0; continue
		_bufa[n] = Vector4(_ex[i], _ey[i], _ef[i], _er[i])
		_bufb[n] = Vector4(_eage[i], _ekind[i], _edx[i], _edy[i])
		n += 1
	var mcap: int = [4, 10, MAXM][lv]
	var m := 0
	for a in _att:
		if m >= mcap: break
		_bufm[m] = Vector4(a[0], a[1], a[2], a[3]); m += 1
	_att.clear()
	var st := str(G.state)
	if st == "play" or st == "pause" or st == "over" or st == "cont":
		for p in G.PL:
			if m >= mcap: break
			if p.get("gone") or float(p.get("lv", 1)) <= 0: continue
			_bufm[m] = Vector4(float(p.x), float(p.y), 46.0, 7.0); m += 1
			if auto_wake and st == "play" and dt > 0.0:
				wake(float(p.x), float(p.y) + 26.0, float(p.get("vx", 0.0)), float(p.get("vy", 0.0)))
		var nb := 0
		for e in G.ens:
			if m >= mcap or nb >= (2 if lv == 0 else 6): break
			var r := float(e.get("r", 20))
			if r < 34.0 or e.get("dead"): continue
			var big: bool = e.get("type") == "boss"
			_bufm[m] = Vector4(float(e.x), float(e.y), r * (1.7 if big else 1.4), 16.0 if big else 6.0); m += 1; nb += 1
		var bmax: int = [0, 4, 12][lv]
		var nbul := 0
		var i := G.bul.size() - 1
		while i >= 0 and m < mcap and nbul < bmax:
			var b = G.bul[i]
			i -= 1
			var by := float(b.y)
			if by < -20.0 or by > 920.0: continue
			_bufm[m] = Vector4(float(b.x), by, 15.0, 2.6); m += 1; nbul += 1
	var mt := _mat
	mt.set_shader_parameter("ev_a", _bufa)
	mt.set_shader_parameter("ev_b", _bufb)
	mt.set_shader_parameter("mv", _bufm)
	mt.set_shader_parameter("n_ev", n)
	mt.set_shader_parameter("n_mv", m)
	mt.set_shader_parameter("scroll", _scroll)
	var fade := _vis * _vis
	mt.set_shader_parameter("col", Vector3(_c.r, _c.g, _c.b) * fade)
	mt.set_shader_parameter("col2", Vector3(_c2.r, _c2.g, _c2.b) * fade)
	mt.set_shader_parameter("base_a", [0.08, 0.078, 0.08][lv])
	mt.set_shader_parameter("major_a", [0.19, 0.18, 0.19][lv])
	last_us = Time.get_ticks_usec() - t0
