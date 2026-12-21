class_name Scene
## Nós de desenho: as vistas (render/view.gd), a malha fixa da pista atual e a camada final
## (linha divisória do 2 jogadores e o véu escuro por cima da demonstração nos menus).

const VIEW := preload("res://render/view.gd")
static var root: Node2D = null
static var views: Array = []
static var post: Node2D = null
static var chunks: Array = []
static var _gid := -1
static var _bkey := ""

static func setup(parent: Node2D) -> void:
	root = Node2D.new(); root.name = "Mundo"; parent.add_child(root)
	for i in 2:
		var v := VIEW.new(); v.idx = i; v.visible = i == 0; root.add_child(v); views.append(v)
	post = Node2D.new(); post.name = "Post"; parent.add_child(post)
	post.draw.connect(_post_draw)

static func set_views(n: int) -> void:
	for i in views.size(): views[i].visible = i < n

## a pista da corrida mudou: refaz a malha fixa (uma vez por pista)
static func track_changed() -> void:
	var T: Trk.TrackT = G.race.T
	if T.gid == _gid and _bkey == "": return
	_gid = T.gid; _bkey = ""
	chunks = Rd.buildStatic(T, {ext=900.0})
	for v in views: v.set_static(chunks)

## construtor: malha fixa com as opções do construtor (peça destacada, conexão tracejada, grade)
static func builder_static(T: Trk.TrackT, hi: int, grid: float) -> void:
	var key := str(T.gid) + "|" + str(hi) + "|" + str(grid)
	if key == _bkey: return
	_bkey = key; _gid = -1
	chunks = Rd.buildStatic(T, {builder=true, hi=hi, grid=grid, ext=900.0})
	for v in views: v.set_static(chunks)

static func _post_draw() -> void:
	Cv.reset(post)
	if G.mode == 'builder': return
	var R = G.race
	if R == null: return
	var n := 0
	for v in views: if v.visible: n += 1
	if n > 1:
		Cv.stroke_style = '#8a5cff'; Cv.line_width = 2; Cv.begin_path()
		if views[1].rect.position.x > 0: Cv.move_to(G.W / 2, 0); Cv.line_to(G.W / 2, G.H)
		else: Cv.move_to(0, G.H / 2); Cv.line_to(G.W, G.H / 2)
		Cv.stroke()
	if G.mode != 'race' or R.demo:
		Cv.fill_style = 'rgba(5,3,15,.35)'; Cv.fill_rect(0, 0, G.W, G.H)
