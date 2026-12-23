class_name Post
## Pós-processamento (vindo do Patrulha Neon): bloom por mipmaps, ondas de choque, separação de cores, borrão do turbo,
## vinheta e clarão. Fica entre a corrida e o HUD: o painel e os textos nunca são borrados.

static var layer: CanvasLayer
static var bloom: ColorRect
static var dist: ColorRect
static var over: ColorRect
static var waves: Array = []         # {p (mundo), t, f}
static var ab := 0.0
static var fl := Color(0, 0, 0, 0)
static var turbo := 0.0

static func setup(parent: Node) -> void:
	layer = CanvasLayer.new(); layer.layer = 1; parent.add_child(layer)
	bloom = _rect("post_bloom"); dist = _rect("post_dist"); over = _rect("post_over"); dist.visible = false

static func _rect(sh: String) -> ColorRect:
	var r := ColorRect.new(); r.material = Solid._mat(sh); r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.set_anchors_preset(Control.PRESET_FULL_RECT); layer.add_child(r); return r

static func shock(p: Vector3, f: float) -> void:
	if Q.level() == 0: return
	if waves.size() >= 4: waves.pop_front()
	waves.append({p=p, t=0.0, f=f})
static func aberr(f: float) -> void: ab = maxf(ab, f)
static func flash(c: Color, k: float) -> void:
	if k > fl.a: fl = Color(c.r, c.g, c.b, k)
static func clear() -> void: waves.clear(); ab = 0.0; fl.a = 0.0; turbo = 0.0

## cam = câmera da vista única (null com a tela dividida: sem distorção, que vazaria de uma metade para a outra)
static func update(dt: float, cam, boost: float) -> void:
	var lv := Q.level(); var vs := layer.get_viewport().get_visible_rect().size
	var ph := float(maxi(1, layer.get_window().size.y)); var pw := float(maxi(1, layer.get_window().size.x))
	var k := ph / 900.0                    # raio do brilho proporcional à tela
	var bm: ShaderMaterial = bloom.material
	bm.set_shader_parameter("px", Vector2(k / pw, k / ph)); bm.set_shader_parameter("lite", 1.0 if lv == 0 else 0.0); bm.set_shader_parameter("wide", 1.0 if lv == 2 else 0.0)
	bm.set_shader_parameter("amt", [.62, .5, .5][lv]); bm.set_shader_parameter("thr", .5)
	ab = maxf(0.0, ab - dt * 2.2); fl.a = maxf(0.0, fl.a - dt * 1.6)
	turbo = lerpf(turbo, boost, 1 - exp(-dt * 7))
	var buf := PackedVector4Array(); buf.resize(4); var any := false
	var i := 0
	while i < waves.size():
		var w: Dictionary = waves[i]; w.t += dt
		if w.t > .7: waves.remove_at(i); continue
		if cam != null and i < 4:
			var q := Rd.tc(cam, w.p)
			if q.z > 3:
				var z := clampf(30.0 / q.z, .12, 1.6); var u: float = w.t / .7
				buf[i] = Vector4(cam.cx + q.x / q.z * cam.foc, cam.cy - q.y / q.z * cam.foc, (1 - pow(1 - u, 2.2)) * 420 * z * sqrt(w.f), 17 * w.f * z * pow(1 - u, 1.6)); any = true
		i += 1
	var ck: float = .2 if cam != null and cam.cock else 1.0      # de dentro, a cabine fica nítida no turbo
	var a := (ab * .012 + turbo * .006) * ck
	dist.visible = lv > 0 and cam != null and (any or a > .0004)
	if dist.visible:
		var dm: ShaderMaterial = dist.material
		dm.set_shader_parameter("world", vs); dm.set_shader_parameter("waves", buf); dm.set_shader_parameter("aber", a); dm.set_shader_parameter("blur", turbo if lv == 2 and ck == 1.0 else 0.0)
	var om: ShaderMaterial = over.material
	om.set_shader_parameter("aspect", vs.x / maxf(1, vs.y)); om.set_shader_parameter("vig", 0.0 if lv == 0 else .5); om.set_shader_parameter("flash", fl)
	over.visible = lv > 0 or fl.a > .01
