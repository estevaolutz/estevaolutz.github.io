extends RefCounted
## Renderizador 3D de verdade do setor 3D (usado por S3.draw3d; sem class_name: S3 faz preload).
## Um SubViewport com mundo 3D próprio (criado em código como filho do pai do Stage) desenha o mundo do setor
## (cenário, estrelas, inimigos em arame, chefes, tiros, orbes, bônus, explosões) e S3 cola a textura no
## Stage antes da cabine 2D. A câmera casa com S3.proj: posição (cam.x, cam.y), FOCAL = H·0,95, roll.
## Coordenadas: jogo (x, y para baixo, z para frente) → Godot (x, −y, −z).
## Desempenho: modelos em MultiMesh (1 draw call por modelo, transformação na GPU); cenário em malhas fixas
## que só deslizam; estrelas animadas no shader; o resto (tiros, extras dos chefes, estilhaços) numa malha
## dinâmica só. Linhas grossas = quads expandidos no vertex shader (line.gdshader), mistura aditiva.

const LINE_SH := preload("res://game/s3d/line.gdshader")
const SUN_SH := preload("res://game/s3d/sun.gdshader")
const PLANET_SH := preload("res://game/s3d/planet.gdshader")
const NEAR := 40.0
const BGD := 4300.0   # distância do sol/planeta (sempre à frente da câmera, no fundo)

static var vp: SubViewport = null
static var root: Node3D
static var cam: Camera3D
static var mat_dyn: ShaderMaterial
static var mat_mm: ShaderMaterial
static var mat_bg: ShaderMaterial
static var mat_star: ShaderMaterial
static var dyn_mesh: ArrayMesh
static var dyn_mi: MeshInstance3D
static var mms := {}            # nome do modelo → {mm, mi, n}
static var bg := {}             # nós do cenário por setor
static var sector := -1
static var res_h := 0
static var _lvl := -1

# malha dinâmica do quadro
static var _v := PackedVector3Array()
static var _o := PackedFloat32Array()
static var _c := PackedColorArray()
static var _uv := PackedVector2Array()
static var _ix := PackedInt32Array()
static var col := Color.WHITE
static var wid := 2.5
static var alp := 1.0

# explosões 3D (estilhaços de arame, anéis de choque e faíscas) — só visual
static var debris: Array = []
static var shocks: Array = []
static var _t_last := -1.0

const FMT := (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)

static func g(p: Vector3) -> Vector3: return Vector3(p.x, -p.y, -p.z)

static func active() -> bool:
	return vp != null and is_instance_valid(vp)

# ---------------------------------------------------------------- criação / liberação
static func ensure(V: Dictionary) -> void:
	if not active(): _build()
	var lv := 0 if OS.get_cmdline_user_args().has("--s3dleve") else Q.level()   # --s3dleve: testa o nível 0
	if lv != _lvl: _apply_level(lv)
	if sector != int(V.sector): _build_bg(int(V.sector))
	_fit_size()

static func _build() -> void:
	vp = SubViewport.new(); vp.name = "Setor3D"
	vp.own_world_3d = true; vp.transparent_bg = false; vp.disable_3d = false
	vp.msaa_3d = Viewport.MSAA_DISABLED; vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
	vp.positional_shadow_atlas_size = 0
	vp.gui_disable_input = true; vp.handle_input_locally = false
	vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	vp.render_target_clear_mode = SubViewport.CLEAR_MODE_ALWAYS
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR; env.background_color = Color.BLACK
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR; env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	root = Node3D.new(); vp.add_child(root)
	cam = Camera3D.new(); cam.environment = env
	cam.keep_aspect = Camera3D.KEEP_HEIGHT; cam.fov = rad_to_deg(2.0 * atan(0.5 / 0.95))
	cam.near = 1.0; cam.far = 9000.0
	root.add_child(cam); cam.current = true
	mat_dyn = _mat(false); mat_mm = _mat(true)
	mat_bg = _mat(false); mat_bg.set_shader_parameter("fade_min", 0.0); mat_bg.set_shader_parameter("fade_far", 3900.0)
	mat_star = _mat(false); mat_star.set_shader_parameter("stars", true)
	mat_star.set_shader_parameter("fade_min", 0.15); mat_star.set_shader_parameter("fade_far", 5200.0)
	dyn_mesh = ArrayMesh.new(); dyn_mi = MeshInstance3D.new(); dyn_mi.mesh = dyn_mesh
	dyn_mi.material_override = mat_dyn; dyn_mi.custom_aabb = AABB(Vector3(-1e5, -1e5, -1e5), Vector3(2e5, 2e5, 2e5))
	dyn_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(dyn_mi)
	mms = {}
	for k in S3.M3: _add_mm(k, S3.M3[k])
	_add_mm("orb", _circle_model([[1.0, 16], [0.4, 10]]))
	_add_mm("pow", _pow_model())
	_add_stars()
	sector = -1; _lvl = -1; res_h = 0; debris = []; shocks = []; _t_last = -1.0
	var host: Node = G.ci.get_parent() if G.ci and G.ci.get_parent() else G.ci
	host.add_child(vp)
	vp.tree_exiting.connect(_release)   # fim do jogo/cena: solta os recursos guardados em variáveis estáticas

static func free_all() -> void:
	if active():
		vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
		if vp.tree_exiting.is_connected(_release): vp.tree_exiting.disconnect(_release)
		if vp.get_parent(): vp.get_parent().remove_child(vp)
		vp.queue_free()
	_release()

static func _release() -> void:
	vp = null; root = null; cam = null; mms = {}; bg = {}; sector = -1; debris = []; shocks = []
	mat_dyn = null; mat_mm = null; mat_bg = null; mat_star = null; dyn_mesh = null; dyn_mi = null

static func _mat(inst: bool) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = LINE_SH
	m.set_shader_parameter("inst", inst)
	return m

static func _apply_level(lv: int) -> void:
	_lvl = lv
	# 20/12/2026: suavização das bordas das linhas 3D (antes desligada: tudo serrilhado)
	if vp:
		vp.msaa_3d = Viewport.MSAA_2X if lv == 0 else Viewport.MSAA_4X
		vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
	var hl := 0.0 if lv == 0 else 0.38
	for m in [mat_dyn, mat_mm, mat_bg]:
		m.set_shader_parameter("halo", 1.0 if lv == 0 else 3.2)
		m.set_shader_parameter("halo_a", hl)
	mat_star.set_shader_parameter("halo", 1.0)
	mat_star.set_shader_parameter("halo_a", 0.0)

## resolução do SubViewport: a da janela, limitada (aparelho fraco não precisa de 3D em 1080p+)
static func _fit_size() -> void:
	var ws: Vector2i = G.ci.get_viewport().get_window().size if G.ci.get_viewport().get_window() else Vector2i(1600, 900)
	var cap := 720 if _lvl == 0 else (900 if _lvl == 1 else 1080)   # 20/12/2026: mais resolução (figuras serrilhadas)
	var h := clampi(ws.y, 200, cap)
	var w := maxi(16, int(round(h * G.W / G.H)))
	if vp.size != Vector2i(w, h): vp.size = Vector2i(w, h)
	res_h = h

# ---------------------------------------------------------------- malhas de linhas
## acrescenta o segmento a–b (coordenadas Godot) aos arrays; ver line.gdshader para o quad
static func _push(V: PackedVector3Array, O: PackedFloat32Array, C: PackedColorArray, U: PackedVector2Array, I: PackedInt32Array,
		a: Vector3, b: Vector3, c: Color, w: float, ua := 0.0, ub := 0.0) -> void:
	var n := V.size()
	V.append(a); V.append(a); V.append(b); V.append(b)
	O.append_array([b.x, b.y, b.z, -1.0, b.x, b.y, b.z, 1.0, a.x, a.y, a.z, -2.0, a.x, a.y, a.z, 2.0])   # |w| = 2: ponta B
	C.append(c); C.append(c); C.append(c); C.append(c)
	U.append(Vector2(w, ua)); U.append(Vector2(w, ua)); U.append(Vector2(w, ub)); U.append(Vector2(w, ub))
	I.append_array([n, n + 1, n + 3, n, n + 3, n + 2])

static func _arrays(V, O, C, U, I) -> Array:
	var arr := []; arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = V; arr[Mesh.ARRAY_CUSTOM0] = O; arr[Mesh.ARRAY_COLOR] = C; arr[Mesh.ARRAY_TEX_UV] = U; arr[Mesh.ARRAY_INDEX] = I
	return arr

## malha fixa a partir de uma lista de segmentos [a, b, cor, largura] (coordenadas do JOGO)
static func _static_mesh(segs: Array) -> ArrayMesh:
	var V := PackedVector3Array(); var O := PackedFloat32Array(); var C := PackedColorArray(); var U := PackedVector2Array(); var I := PackedInt32Array()
	for s in segs: _push(V, O, C, U, I, g(s[0]), g(s[1]), s[2], s[3])
	var m := ArrayMesh.new()
	if V.size(): m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, _arrays(V, O, C, U, I), [], {}, FMT)
	return m

static func _mi(mesh: Mesh, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.custom_aabb = AABB(Vector3(-1e5, -1e5, -1e5), Vector3(2e5, 2e5, 2e5))
	root.add_child(mi)
	return mi

static func _add_mm(k: String, m: Dictionary) -> void:
	var segs := []
	for ij in m.e: segs.append([m.v[ij[0]], m.v[ij[1]], Color.WHITE, 1.0])
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true
	mm.mesh = _static_mesh(segs); mm.instance_count = 96 if k == "orb" else 32; mm.visible_instance_count = 0
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mat_mm
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.custom_aabb = AABB(Vector3(-1e5, -1e5, -1e5), Vector3(2e5, 2e5, 2e5))
	root.add_child(mi)
	mms[k] = {"mm": mm, "mi": mi, "n": 0}

static func _circle_model(rs: Array) -> Dictionary:
	var v := []; var e := []
	for rn in rs:
		var b := v.size(); var n: int = rn[1]
		for i in n:
			var a := float(i) / n * TAU
			v.append(Vector3(cos(a) * rn[0], sin(a) * rn[0], 0)); e.append([b + i, b + (i + 1) % n])
	return {"v": v, "e": e}

static func _pow_model() -> Dictionary:
	var m := _circle_model([[1.0, 18]])
	for i in 4:
		var b: int = m.v.size()
		for j in 4:
			var a := i * PI / 2 + 0.6 * j / 3.0
			m.v.append(Vector3(cos(a) * 1.25, sin(a) * 1.25, 0))
			if j: m.e.append([b + j - 1, b + j])
	return m

static func _add_stars() -> void:
	var V := PackedVector3Array(); var O := PackedFloat32Array(); var C := PackedColorArray(); var U := PackedVector2Array(); var I := PackedInt32Array()
	var c := Color("#d2f0ff", 0.6)
	for i in 260:
		var x := (randf() - 0.5) * 4000; var y := -(randf() - 0.5) * 2400; var z := randf() * 4000
		_push(V, O, C, U, I, Vector3(x, y, z), Vector3(x, y, z), c, 1.1 + randf() * 0.7, 1.0, 0.0)
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, _arrays(V, O, C, U, I), [], {}, FMT)
	bg["stars"] = _mi(m, mat_star)

# ---------------------------------------------------------------- cenário por setor
static func _build_bg(s: int) -> void:
	for k in bg.keys():
		if k == "stars": continue
		bg[k].queue_free(); bg.erase(k)
	sector = s
	if s == 0:
		var pk := Color("#ff3df2", 0.5); var segs := []; var fy := 420.0
		var x := -3000.0
		while x <= 3000:
			segs.append([Vector3(x, fy, NEAR), Vector3(x, fy, 4400), pk, 1.4]); x += 300
		bg["grid_l"] = _mi(_static_mesh(segs), mat_bg)
		segs = []
		for k in 18: segs.append([Vector3(-3000, fy, k * 260.0), Vector3(3000, fy, k * 260.0), pk, 1.4])
		bg["grid_x"] = _mi(_static_mesh(segs), mat_bg)
		var q := QuadMesh.new(); q.size = Vector2(2, 2)
		var sm := ShaderMaterial.new(); sm.shader = SUN_SH
		var mi := _mi(q, sm); bg["sun"] = mi
	elif s == 1:
		var cy := Color("#29f3ff", 0.45); var dim := Color("#29f3ff", 0.16); var segs := []; var R := 760.0; var yc := -40.0; var n := 20
		for k in 16:
			var z := k * 300.0
			for i in n:
				var a0 := float(i) / n * TAU; var a1 := float(i + 1) / n * TAU
				segs.append([Vector3(cos(a0) * R, yc + sin(a0) * R, z), Vector3(cos(a1) * R, yc + sin(a1) * R, z), cy, 1.5])
				# anel fino intermediário (mais denso, sem custo de CPU)
				segs.append([Vector3(cos(a0) * R, yc + sin(a0) * R, z + 150), Vector3(cos(a1) * R, yc + sin(a1) * R, z + 150), dim, 1.0])
		bg["rings"] = _mi(_static_mesh(segs), mat_bg)
		segs = []
		for i in 10:
			var a := float(i) / 10 * TAU + 0.3
			segs.append([Vector3(cos(a) * R, yc + sin(a) * R, NEAR), Vector3(cos(a) * R, yc + sin(a) * R, 4400), cy, 1.5])
		for i in 20:
			var a := float(i) / 20 * TAU + 0.3 + PI / 20
			segs.append([Vector3(cos(a) * R, yc + sin(a) * R, NEAR), Vector3(cos(a) * R, yc + sin(a) * R, 4400), dim, 1.0])
		bg["long"] = _mi(_static_mesh(segs), mat_bg)
	else:
		var q := QuadMesh.new(); q.size = Vector2(2, 2)
		var sm := ShaderMaterial.new(); sm.shader = PLANET_SH
		bg["planet"] = _mi(q, sm)

# ---------------------------------------------------------------- quadro
static func begin(V: Dictionary, glow: float, line: float) -> void:
	var c: Dictionary = V.cam
	cam.position = Vector3(c.x, -c.y, 0.0); cam.rotation = Vector3(0, 0, c.roll)
	for m in [mat_dyn, mat_mm, mat_bg, mat_star]: m.set_shader_parameter("line_k", line)
	if _lvl > 0:
		for m in [mat_dyn, mat_mm, mat_bg]: m.set_shader_parameter("halo_a", 0.38 * glow)
	var dist: float = V.dist
	mat_star.set_shader_parameter("dist", dist)
	mat_star.set_shader_parameter("star_dz", (3600.0 if V.phase == "tunel" else 900.0) * (0.12 if V.phase == "tunel" else 0.035))
	var f: float = S3.FOCAL(); var W: float = G.W; var H: float = G.H
	if sector == 0:
		bg.grid_x.position.z = -(260.0 - fmod(dist, 260.0) + NEAR - 260.0)
		# sol: preso à posição da câmera (infinitamente longe), gira com o roll como o chão
		var sr := H * 0.2 * BGD / f * 1.5
		bg.sun.position = Vector3(c.x, -c.y + H * 0.06 * BGD / f, -BGD); bg.sun.scale = Vector3(sr, sr, 1)
		bg.sun.material_override.set_shader_parameter("t", G.time)
	elif sector == 1:
		bg.rings.position.z = -(300.0 - fmod(dist, 300.0) + NEAR - 300.0)
	else:
		var pr := H * 0.16 * BGD / f * 2.1
		bg.planet.position = Vector3(c.x + (W * 0.24) * BGD / f, -c.y + H * 0.2 * BGD / f, -BGD); bg.planet.scale = Vector3(pr, pr, 1)
		bg.planet.material_override.set_shader_parameter("t", G.time)
	for k in mms:
		var d: Dictionary = mms[k]
		d.n = 0
		if d.get("want", 0) > d.mm.instance_count:
			d.mm.visible_instance_count = 0; d.mm.instance_count = maxi(d.want, d.mm.instance_count * 2); d.want = 0
	_v = PackedVector3Array(); _o = PackedFloat32Array(); _c = PackedColorArray(); _uv = PackedVector2Array(); _ix = PackedInt32Array()
	# relógio das explosões (tempo de jogo: para na pausa)
	var dt := 0.0
	if _t_last >= 0: dt = clampf(G.time - _t_last, 0.0, 0.05)
	_t_last = G.time
	_step_fx(dt)

static func finish() -> void:
	for k in mms:
		var d: Dictionary = mms[k]
		d.mm.visible_instance_count = d.n
		d.mi.visible = d.n > 0
	_draw_fx()
	dyn_mesh.clear_surfaces()
	if _v.size(): dyn_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, _arrays(_v, _o, _c, _uv, _ix), [], {}, FMT)
	vp.render_target_update_mode = SubViewport.UPDATE_ONCE

static func texture() -> Texture2D:
	return vp.get_texture()

## estilo do traço atual (como Neon.neon: cor, largura, alfa)
static func style(c, w: float, a := 1.0) -> void:
	col = Cx.col(c); wid = w; alp = a

## segmento em coordenadas do jogo (o corte no plano próximo é feito no shader)
static func seg(a: Vector3, b: Vector3) -> void:
	if a.z < NEAR and b.z < NEAR: return
	_push(_v, _o, _c, _uv, _ix, Vector3(a.x, -a.y, -a.z), Vector3(b.x, -b.y, -b.z), Color(col.r, col.g, col.b, col.a * alp), wid)

## círculo (ou arco) no plano xy na profundidade z — aparece redondo na tela
static func circle(x: float, y: float, z: float, r: float, a0 := 0.0, a1 := TAU, n := 16) -> void:
	if z < NEAR: return
	var p := Vector3(x + cos(a0) * r, y + sin(a0) * r, z)
	for i in range(1, n + 1):
		var a := a0 + (a1 - a0) * i / n
		var q := Vector3(x + cos(a) * r, y + sin(a) * r, z)
		seg(p, q); p = q

## base de rotação igual ao xform do S3 (rz, depois ry, depois rx), convertida para Godot e escalada
static func basis_of(e: Dictionary, s: float) -> Basis:
	var a: float = e.get("rx", 0.0); var b: float = e.get("ry", 0.0); var gg: float = e.get("rz", 0.0)
	var ca := cos(a); var sa := sin(a); var cb := cos(b); var sb := sin(b); var cg := cos(gg); var sg := sin(gg)
	var cols := []
	for p: Vector3 in [Vector3(1, 0, 0), Vector3(0, 1, 0), Vector3(0, 0, 1)]:
		var x := p.x * cg - p.y * sg; var y := p.x * sg + p.y * cg; var z := p.z
		var x2 := x * cb + z * sb; var z2 := -x * sb + z * cb; x = x2; z = z2
		var y2 := y * ca - z * sa; z = y * sa + z * ca; y = y2
		cols.append(Vector3(x, y, z))
	# S·B·S com S = diag(1, −1, −1): coluna j vira s_j·S·col_j
	var c0: Vector3 = cols[0]; var c1: Vector3 = cols[1]; var c2: Vector3 = cols[2]
	return Basis(Vector3(c0.x, -c0.y, -c0.z) * s, Vector3(-c1.x, c1.y, c1.z) * s, Vector3(-c2.x, c2.y, c2.z) * s)

## instância de um modelo (M3, "orb", "pow"); w = largura do traço; a = alfa; white = piscar branco
static func inst(m: String, e: Dictionary, c, w: float, a := 1.0, white := 0.0, s = null) -> void:
	var d = mms.get(m)
	if d == null: return
	var mm: MultiMesh = d.mm
	if d.n >= mm.instance_count:
		d.want = d.n + 1; return   # cresce no começo do próximo quadro (crescer apaga os dados)
	var sc: float = e.s if s == null else s
	mm.set_instance_transform(d.n, Transform3D(basis_of(e, sc), Vector3(e.x, -e.y, -e.z)))
	mm.set_instance_color(d.n, Cx.col(c))
	mm.set_instance_custom_data(d.n, Color(w, a, white, 0))
	d.n += 1

# ---------------------------------------------------------------- explosões 3D
static func shatter(e: Dictionary, verts: Array, edges: Array) -> void:
	var c := Vector3(e.x, e.y, maxf(e.z, NEAR)); var cc := Cx.col(e.col)
	var k: float = maxf(e.z, 300.0) / S3.FOCAL()   # px/s na tela → unidades do mundo
	var step := maxi(1, int(ceil(edges.size() / 28.0)))   # no máximo ~28 estilhaços por explosão
	for ii in range(0, edges.size(), step):
		var ij = edges[ii]
		if debris.size() > 400: break
		var a: Vector3 = verts[ij[0]]; var b: Vector3 = verts[ij[1]]
		var m := (a + b) * 0.5; var d := m - c
		if d.length() < 0.001: d = Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5)
		var sp := (160.0 + randf() * 380.0) * k
		var h := (b - a) * 0.5
		if h.length() > 160.0 * k: h = h.normalized() * 160.0 * k
		debris.append({"m": m, "h": h, "v": d.normalized() * sp + Vector3(0, 0, -260), "ax": Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5).normalized(),
			"va": (randf() - 0.5) * 10.0, "c": cc, "life": 1.0, "dec": 0.9 + randf() * 0.7})
	var s: float = e.get("s", 60.0)
	shocks.append({"p": c, "r": s * 0.3, "vr": s * 4.5, "c": cc, "life": 1.0})
	# faíscas brancas rápidas
	for i in 6:
		var dv := Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5).normalized()
		debris.append({"m": c, "h": dv * s * 0.15, "v": dv * s * (5.0 + randf() * 4.0), "ax": Vector3.UP, "va": 0.0, "c": Color(1, 0.95, 0.85),
			"life": 1.0, "dec": 2.2 + randf()})

static func _step_fx(dt: float) -> void:
	if dt <= 0: return
	for p in debris:
		p.m += p.v * dt; p.v *= (1.0 - 0.6 * dt)
		if p.va != 0.0: p.h = p.h.rotated(p.ax, p.va * dt)
		p.life -= p.dec * dt
	for s in shocks:
		s.r += s.vr * dt; s.vr *= (1.0 - 2.2 * dt); s.life -= 1.6 * dt
	debris = debris.filter(func(p): return p.life > 0)
	shocks = shocks.filter(func(s): return s.life > 0)

static func _draw_fx() -> void:
	for p in debris:
		style(p.c, 2.6, clampf(p.life, 0, 1)); seg(p.m - p.h, p.m + p.h)
	for s in shocks:
		style(s.c, 2.2, clampf(s.life, 0, 1) * 0.8); circle(s.p.x, s.p.y, s.p.z, s.r, 0.0, TAU, 20)
		style(Color.WHITE, 1.2, clampf(s.life, 0, 1) * 0.5); circle(s.p.x, s.p.y, s.p.z, s.r * 0.7, 0.0, TAU, 14)
