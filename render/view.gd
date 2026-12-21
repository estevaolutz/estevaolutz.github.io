extends Node2D
## Uma vista da corrida (tela inteira ou metade no 2 jogadores): céu (CPU), traços fixos e dinâmicos (GPU),
## faces translúcidas (CPU, aditivo) e a camada 2D de cima (nomes, linhas de velocidade, cockpit, flash, HUD).
## Ordem de desenho = ordem do original: sky → flush (faces + traços) → nameTags/HUD.

const LINES := preload("res://shaders/lines.gdshader")

var idx := 0
var rect := Rect2(0, 0, 100, 100)
var cam: Rd.Cam = null
var buf := Rd.Buf.new()
var faces: Array = []
var data := {}            # o "v" do JS: {r, x, y, w, h, i}
var builder := false

var _clip1: Control
var _sky: Node2D
var _faces: Node2D
var _mats: Array = []     # [brilho, núcleo]
var _static_root: Node2D
var _static: Array = []   # [[Chunk, mmi_brilho, mmi_núcleo]]
var _dyn_mm: MultiMesh
var _dyn_nodes: Array = []
var _clip2: Control
var _over: Node2D
var _chunks_ref = null

func _ready() -> void:
	_clip1 = Control.new(); _clip1.clip_contents = true; _clip1.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(_clip1)
	_sky = Node2D.new(); _clip1.add_child(_sky)
	_sky.draw.connect(func(): if cam != null: Rd.sky(_sky, cam))
	_faces = Node2D.new(); var fm := CanvasItemMaterial.new(); fm.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD; _faces.material = fm
	_clip1.add_child(_faces)
	_faces.draw.connect(_draw_faces)
	for g in 2:
		var m := ShaderMaterial.new(); m.shader = LINES; m.set_shader_parameter("pass_glow", 1.0 if g == 0 else 0.0)
		_mats.append(m)
	_static_root = Node2D.new(); add_child(_static_root)
	_dyn_mm = MultiMesh.new(); _dyn_mm.transform_format = MultiMesh.TRANSFORM_2D; _dyn_mm.use_colors = true; _dyn_mm.use_custom_data = true
	_dyn_mm.mesh = Rd.quad(); _dyn_mm.instance_count = 0
	_dyn_mm.custom_aabb = AABB(Vector3(-1e6, -1e6, -1), Vector3(2e6, 2e6, 2))
	for g in 2:
		var mi := MultiMeshInstance2D.new(); mi.multimesh = _dyn_mm; mi.material = _mats[g]; add_child(mi); _dyn_nodes.append(mi)
	_clip2 = Control.new(); _clip2.clip_contents = true; _clip2.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(_clip2)
	_over = Node2D.new(); _clip2.add_child(_over)
	_over.draw.connect(_draw_over)

func set_rect(r: Rect2) -> void:
	rect = r
	for c in [_clip1, _clip2]:
		c.position = r.position; c.size = r.size
	for n in [_sky, _faces, _over]: n.position = -r.position
	for m in _mats: m.set_shader_parameter("clip_rect", Vector4(r.position.x, r.position.y, r.size.x, r.size.y))

func set_static(chunks: Array) -> void:
	if _chunks_ref == chunks: return
	_chunks_ref = chunks
	for e in _static:
		e[1].queue_free(); e[2].queue_free()
	_static.clear()
	for ch in chunks:
		var a := []
		for g in 2:
			var mi := MultiMeshInstance2D.new(); mi.multimesh = ch.mm; mi.material = _mats[g]; _static_root.add_child(mi); a.append(mi)
		_static.append([ch, a[0], a[1]])

## câmera da vista para este quadro (uniforms do shader + liga/desliga os pedaços pela distância)
func set_cam(c: Rd.Cam) -> void:
	cam = c
	var vp := get_viewport()
	var ph := float(vp.get_window().size.y) if vp else G.H
	var px := G.H / maxf(1.0, ph)
	for m in _mats:
		m.set_shader_parameter("cpos", c.pos); m.set_shader_parameter("cr", c.r); m.set_shader_parameter("cu", c.u); m.set_shader_parameter("cf", c.f)
		m.set_shader_parameter("ccx", c.cx); m.set_shader_parameter("ccy", c.cy); m.set_shader_parameter("foc", c.foc); m.set_shader_parameter("far", c.far)
		m.set_shader_parameter("now", G.NOW); m.set_shader_parameter("px", px); m.set_shader_parameter("grid_ext", minf(c.far, 900.0))
		m.set_shader_parameter("glow_maxbk", 0.0 if G.LEVE else 2.0)
	for e in _static:
		var ch: Rd.Chunk = e[0]
		var vis := ch.always or (ch.c - c.pos).length() - ch.rad < c.far + 2
		e[1].visible = vis; e[2].visible = vis

func begin() -> void:
	buf.n = 0; faces.clear()
	Rd.D = buf; Rd.FB = faces

func submit() -> void:
	var n := buf.n
	if _dyn_mm.instance_count < n or _dyn_mm.instance_count == 0:
		var cap := maxi(1024, n * 2)
		_dyn_mm.instance_count = cap
		buf.a.resize(cap * 16)
	elif buf.a.size() != _dyn_mm.instance_count * 16:
		buf.a.resize(_dyn_mm.instance_count * 16)
	RenderingServer.multimesh_set_buffer(_dyn_mm.get_rid(), buf.a)
	for m in _mats: m.set_shader_parameter("ships", Rd.SHIPS)
	_dyn_mm.visible_instance_count = n
	_sky.queue_redraw(); _faces.queue_redraw(); _over.queue_redraw()

func _draw_faces() -> void:
	for f in faces:
		var p: PackedVector2Array = f[0]
		if p.size() < 3: continue
		# leque (as faces das naves são convexas); evita a triangulação do Godot reclamar de polígono torto
		var idx := PackedInt32Array()
		for i in range(1, p.size() - 1): idx.append_array([0, i, i + 1])
		var cs := PackedColorArray(); cs.resize(p.size()); cs.fill(f[1])
		RenderingServer.canvas_item_add_triangle_array(_faces.get_canvas_item(), idx, p, cs)

func _draw_over() -> void:
	Cv.reset(_over)
	if builder: return
	if G.race != null and not data.is_empty(): Race.drawOverlay(self)
