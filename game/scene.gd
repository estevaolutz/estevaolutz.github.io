class_name Scene
## Montagem do desenho: mundo 3D (céu, astro, chão, cidade, pista), as vistas (render/view.gd), o pós-processamento e a
## camada do HUD. Ordem na tela: vistas 3D → Post (bloom, distorção, vinheta) → HUD/cockpit → telas (Ui).

const VIEW := preload("res://render/view.gd")
static var root: Node2D
static var world: Node3D
static var hud_layer: CanvasLayer
static var views: Array = []
static var post: Node2D = null
static var mats := {}
static var chunks: Array = []         # [{c, rad, nodes}]
static var _fixed: Array = []         # nós da pista atual (refeitos quando ela muda)
static var _gid := -1
static var _bkey := ""
static var _sky_vp: SubViewport
static var _sky_rect: ColorRect
static var _sky_n := 0
static var _bolt := 0.0
static var _bolt_t := 4.0
static var _gy := 0.0
static var _st := 80.0
static var _ground: MeshInstance3D

static func setup(parent: Node2D) -> void:
	parent.get_viewport().disable_3d = true
	root = Node2D.new(); root.name = "Mundo"; parent.add_child(root)
	world = Node3D.new(); world.name = "Mundo3D"; parent.add_child(world)
	hud_layer = CanvasLayer.new(); hud_layer.layer = 2; parent.add_child(hud_layer)
	for k in ['deck', 'wall', 'tube', 'ground', 'tower', 'mount', 'hazard', 'sky', 'stars', 'astro', 'prop', 'jelly']: mats[k] = Solid._mat(k)
	mats.sky.render_priority = -30; mats.stars.render_priority = -29; mats.astro.render_priority = -28; mats.wall.render_priority = 1
	# céu pintado uma vez numa textura
	_sky_vp = SubViewport.new(); _sky_vp.disable_3d = true; _sky_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED; parent.add_child(_sky_vp)
	_sky_rect = ColorRect.new(); _sky_rect.material = Solid._mat("sky_bake"); _sky_vp.add_child(_sky_rect)
	mats.sky.set_shader_parameter("pano", _sky_vp.get_texture())
	for e in [[Rd.quad(), 'sky'], [Solid.star_mesh(620), 'stars'], [Rd.quad(), 'astro'], [Solid.grid_plane(72, 1500.0), 'ground']]:
		var mi := MeshInstance3D.new(); mi.mesh = e[0]; mi.material_override = mats[e[1]]; mi.custom_aabb = Rd.BIG; world.add_child(mi)
		if e[1] == 'ground': _ground = mi
	Fx.setup(world)
	for i in 2:
		var v := VIEW.new(); v.idx = i; v.visible = i == 0; views.append(v); parent.add_child(v)
	Post.setup(parent)
	post = Node2D.new(); post.name = "Divisa"; hud_layer.add_child(post); post.draw.connect(_post_draw)

static func set_views(n: int) -> void:
	for i in views.size():
		if views[i].visible != (i < n): views[i].visible = i < n

static func _theme(i: int) -> void:
	Tema.set_tema(i); var t := Tema.t
	var big: int = [1536, 2048, 4096][Q.level()]
	_sky_vp.size = Vector2i(big, big / 2); _sky_rect.size = _sky_vp.size
	var sm: ShaderMaterial = _sky_rect.material
	sm.set_shader_parameter("theme", t.get("sky", i)); sm.set_shader_parameter("v1", t.get("v1", .5)); sm.set_shader_parameter("low", t.get("low", 0.0))
	for k in ['horizon', 'zenith', 'ca', 'cb']: sm.set_shader_parameter(k, _v3(t[k]))
	sm.set_shader_parameter("astro", t.dir); sm.set_shader_parameter("astro_col", _v3(t.a1))
	_sky_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	var am: ShaderMaterial = mats.astro
	am.set_shader_parameter("dir", t.dir); am.set_shader_parameter("kind", t.kind); am.set_shader_parameter("size", t.size); am.set_shader_parameter("c1", _v3(t.a1)); am.set_shader_parameter("c2", _v3(t.a2))
	var P := {deck={rail='rail', grid='grid', deck='deck', horizon='horizon'}, wall={rail='rail', wall='wall'}, tube={col='tun'},
		ground={grid='ground', base='gbase', horizon='horizon', pulse='pulse'}, tower={body='body', edge='edge', win_a='wa', win_b='wb', horizon='horizon'}, mount={horizon='horizon', body='gbase', edge='edge'}}
	for m in P:
		for k in P[m]: mats[m].set_shader_parameter(k, Tema.c(P[m][k]))
	mats.ground.set_shader_parameter("swell", t.swell); mats.tower.set_shader_parameter("windows", t.windows)
	mats.ground.set_shader_parameter("mode", t.get("gm", 0)); _ground.visible = not t.has("vazio")
	for k in ['body', 'edge', 'horizon']: mats.prop.set_shader_parameter(k, Tema.c(k))
	mats.prop.set_shader_parameter("glow", Tema.c('wb')); mats.prop.set_shader_parameter("key_dir", t.dir); mats.prop.set_shader_parameter("key_col", Tema.c('key'))
	mats.prop.set_shader_parameter("clear_k", 1.0 if t.get('obj', '') == 'shard' or t.get('float', '') == 'gem' else 0.0); mats.prop.set_shader_parameter("base_fog", 0.0 if t.has("vazio") else 14.0)
	mats.jelly.set_shader_parameter("edge", Tema.c('a1')); mats.jelly.set_shader_parameter("glow", Tema.c('a2'))
	for v in views:
		for s in v.ships:
			var m: ShaderMaterial = s.material_override
			m.set_shader_parameter("key_dir", (t.dir as Vector3) + Vector3(0, .35, 0)); m.set_shader_parameter("key_col", Tema.c('key')); m.set_shader_parameter("sky_col", Tema.c('horizon'))

static func _v3(h: String) -> Vector3:
	var c := Color.html(h); return Vector3(c.r, c.g, c.b)

static func _build(T: Trk.TrackT, o: Dictionary) -> void:
	for n in _fixed: n.queue_free()
	_fixed.clear(); chunks.clear(); Fx.clear(); Post.clear()
	var gy := T.minY - 24; _gy = gy; var bld: bool = o.get("builder", false)
	mats.deck.set_shader_parameter("total", T.L); mats.deck.set_shader_parameter("hl", 1.0 if bld else 0.0)
	mats.ground.set_shader_parameter("gy", gy); _st = o.get("grid", 80.0); mats.ground.set_shader_parameter("st", _st)
	var vz := Tema.t.has("vazio"); mats.prop.set_shader_parameter("gy", gy)
	var R := Solid.ridge(T, 1.25 * Tema.t.get("amp", 1.0)) if not vz else PackedVector3Array()
	var tw: Array = T.towers.duplicate() if not vz and Tema.t.get('obj', '') == '' else []
	if not bld:
		for mi in Props.build(T, gy, mats): world.add_child(mi); _fixed.append(mi)
	if not bld and tw.size(): tw.append_array(Solid.extra_towers(T, [0, 70, 150][Q.level()]))
	for mi in [Solid.mounts(R, gy, mats.mount) if not vz else null, Solid.towers(tw, gy, mats.tower, Tema.t.taper)]:
		if mi != null: world.add_child(mi); _fixed.append(mi)
	for ch in Rd.buildStatic(T, o, R, tw): _add_lines(ch)
	var i := 0
	while i < T.N:
		var ns := Solid.track_chunk(T, i, mats, o.get("hi", -999))
		var lo := Vector3(1e9, 1e9, 1e9); var hh := -lo
		for k in range(i, mini(T.N, i + Solid.CH), 8): lo = lo.min(T.P[k]); hh = hh.max(T.P[k])
		for n in ns: world.add_child(n); _fixed.append(n)
		chunks.append({c=(lo + hh) / 2, rad=(hh - lo).length() / 2 + 45, nodes=ns}); i += Solid.CH

static func _add_lines(ch: Rd.Chunk) -> void:
	var ns := []
	for m in Rd.line_mats():
		var mi := MultiMeshInstance3D.new(); mi.multimesh = ch.mm; mi.material_override = m; world.add_child(mi); _fixed.append(mi); ns.append(mi)
	chunks.append({c=ch.c, rad=1e9 if ch.always else ch.rad, nodes=ns})

## a pista da corrida mudou: refaz o mundo (uma vez por pista)
static func track_changed() -> void:
	var T: Trk.TrackT = G.race.T
	if T.gid == _gid and _bkey == "": return
	_gid = T.gid; _bkey = ""
	var t0 := Time.get_ticks_msec()
	_theme(Tema.pick(G.race.def)); _build(T, {})
	if OS.get_cmdline_user_args().has("--bench"): print("bench: mundo montado em %d ms" % (Time.get_ticks_msec() - t0))

## construtor: peça destacada, conexão tracejada, grade no tamanho da pista
static func builder_static(T: Trk.TrackT, hi: int, grid: float) -> void:
	var key := str(T.gid) + "|" + str(hi) + "|" + str(grid)
	if key == _bkey: return
	if _bkey == "": _theme(0)
	_bkey = key; _gid = -1; _build(T, {builder=true, hi=hi, grid=grid})

## chamado uma vez por quadro, depois das câmeras: liga/desliga pedaços, luzes das naves no piso, ondas, relógio
static func frame(cams: Array, far: float) -> void:
	for ch in chunks:
		var on := false
		for c in cams:
			if (ch.c - c.pos).length() - ch.rad < c.far + 2: on = true
		for n in ch.nodes: n.visible = on
	var now := fmod(G.NOW, 1000.0)
	for k in ['deck', 'wall', 'tube', 'ground', 'tower', 'hazard', 'stars', 'astro', 'prop', 'jelly']: mats[k].set_shader_parameter("now", now)
	for k in ['deck', 'wall', 'tube', 'tower', 'hazard', 'prop', 'jelly']: mats[k].set_shader_parameter("far", far)
	mats.stars.set_shader_parameter("pxs", views[0].px)
	Rd.line_uniforms(far, now, views[0].lpx)
	Fx.submit(views[0].lpx)
	# o chão acompanha a câmera (com a tela dividida fica no meio das duas, e cresce)
	var ctr := Vector3.ZERO
	for c in cams: ctr += c.pos / cams.size()
	var scl := clampf(far / 900.0, 1.0, 9.0)
	if cams.size() > 1: scl = clampf(1.0 + (cams[0].pos - cams[1].pos).length() / 1500.0, 1, 4)
	var cell := 1500.0 * 2 / 72 * scl
	mats.ground.set_shader_parameter("org", Vector2(roundf(ctr.x / cell) * cell, roundf(ctr.z / cell) * cell)); mats.ground.set_shader_parameter("scl", scl); mats.ground.set_shader_parameter("ext", 1500.0 * scl)
	# luzes e ondas
	var lp := PackedVector4Array(); var lc := PackedVector4Array(); var wv := PackedVector4Array(); var wc := PackedVector4Array()
	var R = G.race
	if R != null and G.mode != 'builder' and cams.size():
		var L := []
		for r in R.racers:
			if r.out or r.fall > 0: continue
			var p: Vector3 = Trk.fr(R.T, r.s).p; var d := 1e9
			for c in cams: d = minf(d, (p - c.pos).length())
			if d < 260: L.append([d, r])
		L.sort_custom(func(a, b): return a[0] < b[0])
		for e in L.slice(0, [2, 4, 6][Q.level()]):
			var r: Dictionary = e[1]; var f := Trk.fr(R.T, r.s); var q: Vector3 = f.p + f.R * r.d; var c := Color.html(r.col)
			lp.append(Vector4(q.x, q.y, q.z, (1.0 + (.8 if r.boost > 0 else 0.0)) * clampf(1.2 - r.h / 9.0, 0, 1))); lc.append(Vector4(c.r, c.g, c.b, 1))
		var W := []
		for b in R.blasts: if b.t >= 0: W.append([b.p, b.t * 60, Rd.sty(b.c)[0], 1.3 * (1 - b.t / .7), b.t])
		for g in R.rings: W.append([g.p, g.t * 110, Rd.sty('emp')[0], 1.4 * (1 - g.t / .7), g.t])
		for l in R.lands: W.append([l.p, 2 + l.t * 40, Rd.sty(l.col)[0], .8 * (1 - l.t / .5), l.t])
		W.sort_custom(func(a, b): return a[4] < b[4])
		for w: Array in W.slice(0, 4):
			w[3] *= smoothstep(0.0, 14.0, w[1])
			wv.append(Vector4(w[0].x, w[0].y, w[0].z, w[1])); wc.append(Vector4(w[2].r, w[2].g, w[2].b, w[3]))
	var own := PackedVector4Array(); own.resize(2)
	if R != null and G.mode != 'builder':
		for v in views:
			if v.visible and not v.data.is_empty() and not v.data.r.out:
				var r: Dictionary = v.data.r; var q: Vector3 = r.fp if r.fall > 0 else Rd.shipBasis(r, R.T).pos
				own[v.idx] = Vector4(q.x, q.y, q.z, _hidden(v, r, q, R.T))
	mats.deck.set_shader_parameter("own", own)
	mats.deck.set_shader_parameter("nl", lp.size()); lp.resize(6); lc.resize(6)
	mats.deck.set_shader_parameter("lp", lp); mats.deck.set_shader_parameter("lc", lc)
	var nw := wv.size(); wv.resize(4); wc.resize(4)
	for k in ['deck', 'ground']:
		mats[k].set_shader_parameter("nw", nw); mats[k].set_shader_parameter("wv", wv); mats[k].set_shader_parameter("wc", wc)
	# relâmpagos da Tempestade
	if Tema.t.has("bolt"):
		_bolt_t -= G.dt_
		if _bolt_t <= 0:
			_bolt_t = randf_range(2.5, 7.0); _bolt = 1.0; var a := randf() * TAU; mats.sky.set_shader_parameter("bolt_dir", Vector3(cos(a), .35, sin(a)))
		_bolt = maxf(0, _bolt - G.dt_ * 2.6)
		mats.sky.set_shader_parameter("bolt", _bolt * (.55 + .45 * sin(G.NOW * 60)))
	else: mats.sky.set_shader_parameter("bolt", 0.0)

## a laje da própria pista (torções de 360°) está entre a câmera e a nave? devolve 0..1, suavizado
static func _hidden(v, r: Dictionary, q: Vector3, T: Trk.TrackT) -> float:
	var h := 0.0
	if not v.cam.cock and r.fall <= 0:
		# cruza a linha câmera→nave com o plano da pista em cada trecho entre as duas
		var a: Vector3 = v.cam.pos
		for k in 12:
			var f := Trk.fr(T, r.s - 20.0 + k * 1.7); var ha := (a - f.p).dot(f.U); var hb := (q - f.p).dot(f.U)
			if ha * hb >= 0: continue
			var x := a.lerp(q, ha / (ha - hb)) - f.p
			if absf(x.dot(f.R)) < f.w / 2 + 2 and absf(x.dot(f.F)) < 2.5: h = 1.0; break
	v.hid = lerpf(v.hid, h, 1 - exp(-G.dt_ * 12)); return v.hid

static func _post_draw() -> void:
	Cv.reset(post)
	if G.mode == 'builder': return
	var R = G.race
	if R == null: return
	if views[1].visible:
		Cv.stroke_style = '#8a5cff'; Cv.line_width = 2; Cv.begin_path()
		if views[1].rect.position.x > 0: Cv.move_to(G.W / 2, 0); Cv.line_to(G.W / 2, G.H)
		else: Cv.move_to(0, G.H / 2); Cv.line_to(G.W, G.H / 2)
		Cv.stroke()
	if G.mode != 'race' or R.demo:
		Cv.fill_style = 'rgba(5,3,15,.35)'; Cv.fill_rect(0, 0, G.W, G.H)
		if G.mode == 'menu':       # penumbra atrás do menu: o cenário aparece dos lados, o texto fica legível
			var k := Color(.02, .012, .05, .62); var k0 := Color(k, 0.0); var cx := G.W / 2; var w1 := 190.0; var w2 := 420.0
			for e in [[cx - w2, cx - w1, k0, k], [cx - w1, cx + w1, k, k], [cx + w1, cx + w2, k, k0]]:
				post.draw_polygon(PackedVector2Array([Vector2(e[0], 0), Vector2(e[1], 0), Vector2(e[1], G.H), Vector2(e[0], G.H)]), PackedColorArray([e[2], e[3], e[3], e[2]]))
