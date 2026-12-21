class_name Fx
## Partículas na GPU (shaders/parts3d.gdshader): cada uma é escrita UMA vez, quando nasce. Substitui a lista race.fx
## (que era movida e desenhada traço a traço na CPU): Fx.add recebe o mesmo dicionário {p, v, l, c}.

const CAP := 1400
static var mm: MultiMesh
static var mat: ShaderMaterial
static var a := PackedFloat32Array()
static var head := 0
static var now := 1.0
static var dirty := false

static func setup(world: Node3D) -> void:
	mm = Rd.new_mm(); mm.instance_count = CAP; mm.custom_aabb = Rd.BIG
	a.resize(CAP * 16); a.fill(0.0)
	mat = Solid._mat("parts3d")
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; mi.material_override = mat; world.add_child(mi)

static func clear() -> void:
	a.fill(0.0); dirty = true

static func part(p: Vector3, v: Vector3, life: float, c: Color, kind := 0, drag := 1.2, tail := .05, w := 1.1) -> void:
	var o := head * 16; head = (head + 1) % CAP; dirty = true
	a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = v.x; a[o + 4] = v.y; a[o + 5] = v.z; a[o + 6] = now; a[o + 7] = life
	a[o + 8] = c.r; a[o + 9] = c.g; a[o + 10] = c.b; a[o + 11] = kind; a[o + 12] = drag; a[o + 13] = tail; a[o + 14] = w; a[o + 15] = randf()

static func add(d: Dictionary) -> void:
	part(d.p, d.v, d.l * 1.25, Rd.sty(d.c)[0], 0, 1.0, .045, 1.0)

static func explosion(p: Vector3, col: Color, big: bool) -> void:
	var lv := Q.level(); var n: int = [14, 26, 38][lv]
	if not big: n = n / 2
	for i in n:
		var d := Vector3(randf() - .5, randf() - .3, randf() - .5).normalized()
		part(p, d * randf_range(18, 70), randf_range(.45, 1.1), col.lerp(Color(1, .9, .6), randf() * .6), 0, 2.2, .05, 1.4)
	for i in n / 2:
		var d := Vector3(randf() - .5, randf() * .8, randf() - .5).normalized()
		part(p, d * randf_range(8, 34), randf_range(.8, 1.7), col, 2, 1.0, randf_range(1.0, 2.8), 1.0)
		part(p, d * randf_range(4, 20), randf_range(.9, 1.9), Color(1, .6, .25), 1, 1.6, 0.0, 1.8)

static func tick(dt: float) -> void: now += dt
static func submit(px: float) -> void:
	if now > 900.0: now = 1.0; clear()      # mantém o relógio curto (precisão do shader)
	if dirty: RenderingServer.multimesh_set_buffer(mm.get_rid(), a); dirty = false
	mat.set_shader_parameter("t_now", now); mat.set_shader_parameter("pxs", px)
