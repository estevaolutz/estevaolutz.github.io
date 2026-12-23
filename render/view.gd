extends Node
## Uma vista da corrida (tela inteira ou metade no 2 jogadores). Desde 21/12/2026 é uma SubViewport 3D: todas dividem o
## mesmo mundo (Scene.world) e cada uma tem a sua câmera, os traços que mudam por quadro e as naves (camada própria,
## para o cockpit esconder só a nave de quem olha). O HUD fica numa camada acima do pós-processamento.

var idx := 0
var visible := true: set = _set_vis
var rect := Rect2(0, 0, 100, 100)
var cam: Rd.Cam = null
var buf := Rd.Buf.new()              # traços
var glo := Rd.Buf.new()              # luzes com corpo
var pan: Array = []                  # películas dos obstáculos
var data := {}                       # o "v" do JS: {r, x, y, w, h, i}
var ships: Array = []                # MeshInstance3D por vaga
var mines: Array = []                # idem, criadas conforme aparecem
var nmine := 0
var cab: Array = []                 # cabine: casco, manche, vidro
var cabA := {}                       # telas da cabine (Cabine.build)
var cabX := Transform3D.IDENTITY     # cabine em relação à câmera (balanço da cabeça)
var volR := 0.0                      # giro do manche
var _cabk := ""
var _sw := Vector3.ZERO
var _tb := 0.0
var _s0 := 0.0

var sv: SubViewport
var tex: TextureRect
var c3: Camera3D
var clip: Control
var over: Node2D
var _lm: MultiMesh
var _gm: MultiMesh
var _pm := ImmediateMesh.new()
var _dust: MultiMeshInstance3D
var _pp := Vector3.ZERO
var _vel := Vector3.ZERO
var px := 1.0
var hid := 0.0
var lpx := 1.0                       # unidade dos traços: acompanha a altura da vista (celular e tela dividida afinam)

func _set_vis(v: bool) -> void:
	visible = v
	if sv:
		sv.render_target_update_mode = SubViewport.UPDATE_ALWAYS if v else SubViewport.UPDATE_DISABLED
		tex.visible = v; clip.visible = v

func _bit() -> int: return 1 << (idx + 1)

func _ready() -> void:
	sv = SubViewport.new(); sv.world_3d = get_viewport().find_world_3d(); sv.handle_input_locally = false; sv.gui_disable_input = true
	sv.positional_shadow_atlas_size = 0; add_child(sv)
	c3 = Camera3D.new(); c3.cull_mask = 1 | _bit(); c3.near = .4; c3.far = 9000; sv.add_child(c3); c3.current = true
	var env := Environment.new(); env.background_mode = Environment.BG_COLOR; env.background_color = Color.BLACK; env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED; env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED; c3.environment = env
	tex = TextureRect.new(); tex.texture = sv.get_texture(); tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tex.stretch_mode = TextureRect.STRETCH_SCALE
	tex.mouse_filter = Control.MOUSE_FILTER_IGNORE; Scene.root.add_child(tex)
	var w := Scene.world
	_lm = Rd.new_mm(); _gm = Rd.new_mm()
	for m in Rd.line_mats():
		var mi := MultiMeshInstance3D.new(); mi.multimesh = _lm; mi.material_override = m; mi.layers = _bit(); mi.custom_aabb = Rd.BIG; w.add_child(mi)
	var gi := MultiMeshInstance3D.new(); gi.multimesh = _gm; gi.material_override = Rd.glow_mat(); gi.layers = _bit(); gi.custom_aabb = Rd.BIG; w.add_child(gi)
	var pi := MeshInstance3D.new(); pi.mesh = _pm; pi.material_override = Scene.mats.hazard; pi.layers = _bit(); pi.custom_aabb = Rd.BIG; w.add_child(pi)
	for i in 10:
		var s := MeshInstance3D.new(); s.layers = _bit(); s.visible = false; s.material_override = Solid._mat("ship"); w.add_child(s); ships.append(s)
	var dm := Rd.new_mm(); dm.instance_count = 520; dm.custom_aabb = Rd.BIG
	var da := PackedFloat32Array(); da.resize(520 * 16)
	for i in 520: da[i * 16] = randf(); da[i * 16 + 1] = randf(); da[i * 16 + 2] = randf()
	dm.buffer = da
	_dust = MultiMeshInstance3D.new(); _dust.multimesh = dm; _dust.material_override = Solid._mat("dust"); _dust.layers = _bit(); _dust.custom_aabb = Rd.BIG; w.add_child(_dust)
	var cm := Solid._mat("cabine"); var gm := Solid._mat("cabine_vidro"); gm.render_priority = 20
	for i in 3:
		var s := MeshInstance3D.new(); s.layers = _bit(); s.visible = false; s.custom_aabb = Rd.BIG; s.material_override = cm if i < 2 else gm; w.add_child(s); cab.append(s)
	clip = Control.new(); clip.clip_contents = true; clip.mouse_filter = Control.MOUSE_FILTER_IGNORE; Scene.hud_layer.add_child(clip)
	over = Node2D.new(); clip.add_child(over); over.draw.connect(_draw_over)
	_set_vis(visible)

func set_rect(r: Rect2) -> void:
	rect = r
	tex.position = r.position; tex.size = r.size; clip.position = r.position; clip.size = r.size; over.position = -r.position
	# resolução do 3D: completo até 1440 linhas, médio até 1000, leve até 640 (o HUD fica sempre na resolução da tela)
	var lv := Q.level(); var ph := float(tex.get_window().size.y) / maxf(1.0, G.H)
	var lim: float = [640.0, 1000.0, 1440.0][lv]
	var k := ph * minf(1.0, lim / maxf(1.0, G.H * ph))
	var sz := Vector2i(maxi(16, int(r.size.x * k)), maxi(16, int(r.size.y * k)))
	if sv.size != sz: sv.size = sz
	px = k; lpx = k * clampf(r.size.y / 760.0, .5, 1.25)
	var aa := Viewport.MSAA_2X if lv == 2 else Viewport.MSAA_DISABLED
	if sv.msaa_3d != aa: sv.msaa_3d = aa

func set_cam(c: Rd.Cam) -> void:
	cam = c
	c3.global_transform = Transform3D(Basis(c.r, c.u, -c.f), c.pos)
	c3.fov = rad_to_deg(c.fov); c3.near = .3 if c.cock else .5
	var dt := maxf(G.dt_, 1e-3); var v := (c.pos - _pp) / dt; _pp = c.pos
	if G.paused: v = Vector3.ZERO
	if v.length() < 400: _vel = _vel.lerp(v, 1 - exp(-dt * 8))
	_cabine(c, dt)
	var m: ShaderMaterial = _dust.material_override; var t := Tema.t
	var sp := 0.0; var bo := false
	if not data.is_empty(): sp = clampf(data.r.v / 110.0, 0, 1); bo = data.r.boost > 0
	_dust.visible = true; _dust.multimesh.visible_instance_count = mini(520, int([70, 160, 240][Q.level()] * t.get("dens", 1.0)))
	m.set_shader_parameter("vel", _vel); m.set_shader_parameter("drift", t.drift); m.set_shader_parameter("sz", t.get("dsz", 1.0)); m.set_shader_parameter("ring", float(t.get("bub", 0))); m.set_shader_parameter("now", G.NOW); m.set_shader_parameter("pxs", lpx)
	m.set_shader_parameter("speed_k", 1.7 if bo else sp); m.set_shader_parameter("amt", (.85 if bo else .3 + .2 * sp) * float(t.get("dam", 1.0))); m.set_shader_parameter("col", Tema.c('dust'))

## cabine presa à câmera: balança com as forças, o manche gira com a inclinação e a luz da pista corre por dentro
func _cabine(c: Rd.Cam, dt: float) -> void:
	var on: bool = c.cock and not data.is_empty()
	for s in cab: s.visible = on
	if not on: return
	var r: Dictionary = data.r; var asp := c.vw / maxf(1.0, c.vh); var key := "%.2f|%d" % [asp, r.model % 3]
	if key != _cabk:
		_cabk = key; cabA = Cabine.build(asp, r.model % 3); cab[0].mesh = cabA.casco; cab[1].mesh = cabA.manche; cab[2].mesh = cabA.vidro
	if not G.paused:
		var tg := Vector3(clampf(-r.vd * .0007, -.012, .012), clampf(-r.hbv * .0012, -.010, .010), 0.0)
		_sw = _sw.lerp(tg, 1 - exp(-dt * 6)); _tb = lerpf(_tb, 1.0 if r.boost > 0 else 0.0, 1 - exp(-dt * 5)); volR = lerpf(volR, clampf(-r.bankA * .42, -.28, .28), 1 - exp(-dt * 14))
	var sh := Vector3.ZERO
	if r.shake > 0 and not G.paused: sh = Vector3(randf() - .5, randf() - .5, 0) * minf(.02, r.shake * .02)
	var k := tan(c.fov / 2) / Cabine.T0 * (1.0 - .025 * _tb)
	cabX = Transform3D(Basis.from_scale(Vector3(k, k, 1)) * Basis(Vector3(0, 0, 1), clampf(r.bankA * .03, -.02, .02)), _sw + sh)
	var X := c3.global_transform * cabX
	cab[0].transform = X; cab[2].transform = X; cab[1].transform = X * Transform3D(Basis(Vector3(0, 0, 1), volR), cabA.volp)
	var m: ShaderMaterial = cab[0].material_override; var t := Tema.t; var al := Vector3.ZERO
	if r.lock >= 0 and r.shield <= 0:
		var win: bool = r.lock <= Race.EVWIN[int(G.cfg.diff)]; al = (Vector3(1, .12, .2) if win else Vector3(1, .75, .2)) * (.28 + .24 * sin(G.NOW * (18 if win else 11)))
	elif r.en < 45: al = Vector3(1, .12, .2) * (.20 + .16 * sin(G.NOW * 6))
	al += Vector3(1, .78, .3) * _tb * .3 + Vector3(1, .3, .4) * r.flash * .9
	for a in [['col', Color.html(r.col)], ['key_dir', (t.dir as Vector3) + Vector3(0, .35, 0)], ['key_col', Color(Tema.c('key'))], ['sky_col', Color(Tema.c('horizon'))], ['pass_col', Color(Tema.c('rail'))],
		['pass_z', lerpf(1.05, .2, fposmod(r.s / 70.0, 1.0))], ['pass_k', clampf(r.v / 90.0, 0, 1) * (.5 + .4 * _tb)], ['alarm', al], ['now', fmod(G.NOW, 1000.0)]]: m.set_shader_parameter(a[0], a[1])
	var gm: ShaderMaterial = cab[2].material_override
	gm.set_shader_parameter("col", Color.html(r.col)); gm.set_shader_parameter("sky_col", Color(Tema.c('horizon'))); gm.set_shader_parameter("slide", _sw.x * 3.0 + r.bankA * .06)

## posição na tela de uma tela da cabine: [Transform2D com origem no centro, largura, altura] em px
func tela(nome: String) -> Array:
	var e: Array = cabA[nome]; var X := cabX
	if nome == 'vol': X = cabX * Transform3D(Basis(Vector3(0, 0, 1), volR), cabA.volp)
	var pr := func(p: Vector3) -> Vector2: var q: Vector3 = X * p; return Vector2(cam.cx + q.x / -q.z * cam.foc, cam.cy - q.y / -q.z * cam.foc)
	var o: Vector2 = pr.call(e[0]); var ax: Vector2 = pr.call(e[0] + Vector3(e[1], 0, 0)) - o; var ay: Vector2 = pr.call(e[0] - Vector3(0, e[2], 0)) - o
	return [Transform2D(ax.normalized(), ay.normalized(), o), ax.length() * 2, ay.length() * 2]

func begin() -> void:
	buf.n = 0; glo.n = 0; pan.clear()
	Rd.D = buf; Rd.GL = glo; Rd.PAN = pan; Rd.VIEW = self
	for s in ships: s.visible = false
	for s in mines: s.visible = false
	nmine = 0

## bolha de energia (escudo ou mina); as malhas são criadas conforme fazem falta
func bolha(X: Transform3D, mina: bool, amt := 1.0) -> void:
	if nmine >= mines.size():
		var s := MeshInstance3D.new(); s.layers = _bit(); var sm := SphereMesh.new(); sm.radius = 1.0; sm.height = 2.0; sm.radial_segments = 40; sm.rings = 20; s.mesh = sm; s.material_override = Solid._mat("bolha"); Scene.world.add_child(s); mines.append(s)
	var s: MeshInstance3D = mines[nmine]; nmine += 1; s.transform = X; s.visible = true; var m: ShaderMaterial = s.material_override
	m.set_shader_parameter("modo", 1.0 if mina else 0.0); m.set_shader_parameter("now", G.NOW); m.set_shader_parameter("amt", amt)
	m.set_shader_parameter("col", Color('#ff9a2e') if mina else Color('#7df9ff')); m.set_shader_parameter("col2", Color('#ff4a1c') if mina else Color('#9a8cff'))

static func _up(mm: MultiMesh, b: Rd.Buf) -> void:
	if mm.instance_count < b.n or mm.instance_count == 0: mm.instance_count = maxi(1024, b.n * 2)
	b.a.resize(mm.instance_count * 16)
	RenderingServer.multimesh_set_buffer(mm.get_rid(), b.a); mm.visible_instance_count = b.n

func submit() -> void:
	_up(_lm, buf); _up(_gm, glo)
	_pm.clear_surfaces()
	if pan.size():
		_pm.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
		for q in pan:
			var w: float = (q[1] - q[0]).length(); var h: float = (q[3] - q[0]).length()
			var uv := [Vector2(0, 0), Vector2(w, 0), Vector2(w, h), Vector2(0, h)]
			for k in [0, 1, 2, 0, 2, 3]:
				_pm.surface_set_color(q[4]); _pm.surface_set_uv(uv[k]); _pm.surface_set_uv2(Vector2(q[5], 0)); _pm.surface_add_vertex(q[k])
		_pm.surface_end()
	over.queue_redraw()

func _draw_over() -> void:
	Cv.reset(over)
	if G.race != null and not data.is_empty(): Race.drawOverlay(self)
