class_name Post
## Pós-processamento de tela cheia (dono: agente POST). Os outros chamam só as funções públicas abaixo.
##
## Estrutura (montada por Post.setup, chamado de core/main.gd):
##   Stage (layer 0) → bloom do WorldEnvironment "Env" (só pega as camadas ≤ 0: o jogo, nunca a UI)
##   CanvasLayer "Post" (layer 5):
##     "Dist"  ColorRect + shaders/post_dist.gdshader — LÊ a tela (ondas de choque + aberração cromática).
##             Só fica visível enquanto um desses efeitos está ativo (cópia de tela só nesses momentos).
##     "Over"  ColorRect + shaders/post_over.gdshader — NÃO lê a tela: vinheta, flash colorido, modo CRT.
##   UI (layer 10) — intocada.
##
## API:
##   Post.shockwave(x, y, forca=1)     anel de distorção a partir de (x, y) do mundo (altura 900, largura G.W).
##                                     forca 0,5 = explosão média, 1 = grande, 2 = nave-mãe/bomba. Até 4 ao mesmo tempo.
##   Post.aberration(forca=1, dur=.25) aberração cromática momentânea (separa R/B do centro para as bordas).
##   Post.flash(col=WHITE, forca=1)    flash colorido aditivo (col = Color ou "#rrggbb"); decai em ~0,3 s.
##   Post.set_crt(on)                  modo "monitor vetorial" (varredura + grão discretos). Desligado por padrão.
##   Post.bloom_on() -> bool           true quando o bloom de tela está ligado (nível ≥ 1). Quem desenha halo à mão
##                                     (Neon) pode reduzi-lo quando isto for true.
##   Post.refresh()                    reaplica o nível de qualidade (Q.apply() já chama).
## Qualidade (Q.level()) — 20/12/2026: a diferença entre os níveis é CUSTO, não cor:
##   0 = bloom barato (glow só nos níveis de ¼ e ⅛ da tela; no compatibilidade 1 nível de mipmap com 4 amostras),
##       sem vinheta, sem distorção, sem cintilação (o flash fica: é momentâneo);
##   1 = bloom de 3 níveis, vinheta, até 2 ondas, aberração;
##   2 = tudo (brilho um pouco mais contido que antes: intensidade 1,3, núcleo 2,0).
## Testes: --posteste (dispara os efeitos periodicamente), --crt, --bloom=limiar,intensidade,força,escala_hdr

const MAXW := 4
const WAVE_LIFE := 0.65
const HALO_COM_BLOOM := 0.7
const HALO_SHADER_BLOOM := 0.8
static var _glow_ok := true     # o renderizador de compatibilidade (OpenGL) não aplica o glow do WorldEnvironment em 2D

static var _layer: CanvasLayer
static var _dist: ColorRect
static var _over: ColorRect
static var _dmat: ShaderMaterial
static var _omat: ShaderMaterial
static var _env: Environment
static var _bmat: ShaderMaterial    # bloom por shader (sem glow 2D)
static var _bloom: ColorRect
static var _smat: ShaderMaterial   # material do Stage (traços neon por pixel)
static var _lvl := -1
static var _crt := false
static var _teste := false
static var _teste_t := 0.0
static var _ab_test := 0      # --postab=N: alterna nível 0/1/2 a cada 20 quadros e mede o quadro de cada um
static var _abt := {"n": 0, "acc": [0.0, 0.0, 0.0], "cnt": [0, 0, 0]}
static var _fixo := false     # --postfixo: ondas e aberração congeladas (para capturas)
static var _bloom_ovr := PackedFloat32Array()
static var _lv_ovr := PackedFloat32Array()

static var _waves: Array = []        # {x, y, t, f}
static var _ab := 0.0
static var _ab_t := 0.0
static var _ab_dur := 0.25
static var _fl := Color(0, 0, 0, 0)
static var _wbuf: PackedVector4Array = PackedVector4Array()
static var _time := 0.0

# ======================= API =======================
static func shockwave(x: float, y: float, forca := 1.0) -> void:
	var lv := Q.level()
	if lv == 0 or forca <= 0.0: return
	var cap := MAXW if lv >= 2 else 2
	if _waves.size() >= cap:
		# substitui a mais velha (ou a mais fraca, se a nova for menor que todas)
		var old := 0
		for i in _waves.size():
			if _waves[i].t > _waves[old].t: old = i
		_waves.remove_at(old)
	_waves.append({"x": x, "y": y, "t": 0.0, "f": clampf(forca, 0.1, 3.0)})

static func aberration(forca := 1.0, dur := 0.25) -> void:
	if Q.level() == 0: return
	var f := clampf(forca, 0.0, 3.0)
	_ab = maxf(f, _ab * (1.0 - _ab_t / maxf(_ab_dur, 0.001)))
	_ab_dur = maxf(0.05, dur); _ab_t = 0.0

static func flash(col = Color.WHITE, forca := 1.0) -> void:
	var c: Color = Cx.col(col) if col is String else (col as Color if col is Color else Color.WHITE)
	var a := clampf(forca, 0.0, 2.0) * 0.35
	if a > _fl.a: _fl = Color(c.r, c.g, c.b, a)

static func set_crt(on: bool) -> void:
	_crt = on

static func bloom_on() -> bool:
	return _env != null and _env.glow_enabled and _glow_ok

## fator para o halo desenhado à mão (Neon): com o bloom de tela ligado o halo largo pode ser mais
## estreito/fraco — o bloom faz o brilho suave e o traço fica nítido. Sem bloom (nível 0 ou
## renderizador de compatibilidade, que não tem glow 2D) devolve 1.
static func halo_scale() -> float:
	if bloom_on(): return HALO_COM_BLOOM
	if _bloom != null and _bloom.visible: return HALO_SHADER_BLOOM
	return 1.0

static func refresh() -> void:
	_lvl = -1

# ======================= montagem e laço (core/main.gd) =======================
static func setup(main: Node) -> void:
	for a in OS.get_cmdline_user_args():
		if a == "--posteste": _teste = true
		elif a == "--postfixo": _fixo = true
		elif a.begins_with("--postab="): _ab_test = int(a.substr(9))
		elif a == "--crt": _crt = true
		elif a.begins_with("--bloom="):
			for s in a.substr(8).split(","): _bloom_ovr.append(float(s))
		elif a.begins_with("--glowlv="):
			for s in a.substr(9).split(","): _lv_ovr.append(float(s))
	_glow_ok = RenderingServer.get_current_rendering_method() != "gl_compatibility"
	var we := main.get_node_or_null("Env") as WorldEnvironment
	if we: _env = we.environment
	_layer = CanvasLayer.new(); _layer.name = "Post"; _layer.layer = 5
	main.add_child(_layer)
	main.move_child(_layer, main.get_node("UI").get_index())
	_dmat = ShaderMaterial.new(); _dmat.shader = load("res://shaders/post_dist.gdshader")
	_omat = ShaderMaterial.new(); _omat.shader = load("res://shaders/post_over.gdshader")
	_bmat = ShaderMaterial.new(); _bmat.shader = load("res://shaders/post_bloom.gdshader")
	_bloom = _rect("Bloom", _bmat)
	_bloom.visible = false
	_dist = _rect("Dist", _dmat)
	_over = _rect("Over", _omat)
	_wbuf.resize(MAXW)
	_dist.visible = false
	if not ("--semneongpu" in OS.get_cmdline_user_args()):
		_smat = ShaderMaterial.new(); _smat.shader = load("res://shaders/neon_stage.gdshader")
		(main.get_node("Stage") as CanvasItem).material = _smat
		Neon.gpu = true
	_apply_level()

static func _rect(n: String, m: ShaderMaterial) -> ColorRect:
	var r := ColorRect.new(); r.name = n; r.material = m
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.set_anchors_preset(Control.PRESET_FULL_RECT)
	_layer.add_child(r)
	return r

static func update(dt: float) -> void:
	if _layer == null: return
	_time += dt
	if _ab_test > 0: _ab_tick(dt)
	var lv := Q.level()
	if lv != _lvl: _apply_level()
	if _teste: _teste_tick(1.0 / 60.0)
	if _fixo:
		_waves = [{"x": G.W * 0.5, "y": 520.0, "t": 0.2, "f": 1.6}, {"x": G.W * 0.25, "y": 300.0, "t": 0.35, "f": 0.8}]
		_ab = 0.6; _ab_t = 0.0; _ab_dur = 1.0
		_fl = Color(1.0, 0.24, 0.95, 0.12)
		dt = 0.0
	var world := Vector2(G.W, G.H)
	# ondas de choque
	var i := 0
	while i < _waves.size():
		var w: Dictionary = _waves[i]
		w.t += dt
		if w.t >= WAVE_LIFE * (0.8 + 0.2 * w.f): _waves.remove_at(i)
		else: i += 1
	for k in MAXW:
		if k < _waves.size():
			var w: Dictionary = _waves[k]
			var life: float = WAVE_LIFE * (0.8 + 0.2 * w.f)
			var u: float = w.t / life
			var r: float = (1.0 - pow(1.0 - u, 2.2)) * 380.0 * sqrt(w.f)   # sai rápido e desacelera
			var amp: float = 16.0 * w.f * pow(1.0 - u, 1.6) * smoothstep(0.0, 0.08, u)
			_wbuf[k] = Vector4(w.x, w.y, r, amp)
		else: _wbuf[k] = Vector4(0, 0, 0, 0)
	# aberração
	var ab := 0.0
	if _ab > 0.0:
		_ab_t += dt
		var u := _ab_t / _ab_dur
		if u >= 1.0: _ab = 0.0
		else: ab = _ab * 0.007 * (1.0 - u) * (1.0 - u)
	if _bloom.visible:
		var vs := _layer.get_viewport().get_visible_rect().size
		_bmat.set_shader_parameter("px", Vector2(1.0 / maxf(vs.x, 1.0), 1.0 / maxf(vs.y, 1.0)))
	var dist_on := lv > 0 and (_waves.size() > 0 or ab > 0.0)
	_dist.visible = dist_on
	if dist_on:
		_dmat.set_shader_parameter("world", world)
		_dmat.set_shader_parameter("waves", _wbuf)
		_dmat.set_shader_parameter("aber", ab)
	# flash
	if _fl.a > 0.0: _fl.a = maxf(0.0, _fl.a - dt * 1.4 * maxf(0.6, _fl.a * 2.0))
	var vig := 0.0
	if lv > 0: vig = 0.32
	var crt := 1.0 if (_crt and lv > 0) else 0.0
	var over_on := vig > 0.0 or _fl.a > 0.0 or crt > 0.0
	_over.visible = over_on
	if over_on:
		_omat.set_shader_parameter("world", world)
		_omat.set_shader_parameter("vig", vig)
		_omat.set_shader_parameter("flash", _fl)
		_omat.set_shader_parameter("crt", crt)
		if crt > 0.0: _omat.set_shader_parameter("t", _time)

## bloom por nível: o glow do Godot trabalha numa cadeia de mipmaps (½, ¼, ⅛...) — bem mais barato e
## mais largo que um bloom de poucas amostras em resolução cheia. Limiar alto (0,8): só os núcleos HDR do neon
## (traços com hot_core > 1, faíscas, clarões) acendem; o halo do traço sai do shader do Stage.
static func _apply_level() -> void:
	_lvl = Q.level()
	if _env == null: return
	var on := _glow_ok          # o leve também tem bloom (barato: só os níveis pequenos)
	_env.glow_enabled = on
	_apply_shaders()
	if _lvl == 0: _waves.clear(); _ab = 0.0
	if not on: return
	# limiar alto: só o que passa de ~0,8 acende (núcleos brancos HDR dos traços neon, faíscas, clarões);
	# o preto e as cores escuras do cenário não lavam
	var thr := 0.8; var inten: float = [1.15, 1.2, 1.3][_lvl]; var stren := 1.0; var hscale := 1.0
	if _bloom_ovr.size() >= 1: thr = _bloom_ovr[0]
	if _bloom_ovr.size() >= 2: inten = _bloom_ovr[1]
	if _bloom_ovr.size() >= 3: stren = _bloom_ovr[2]
	if _bloom_ovr.size() >= 4: hscale = _bloom_ovr[3]
	_env.glow_hdr_threshold = thr
	_env.glow_hdr_scale = hscale
	_env.glow_intensity = inten
	_env.glow_strength = stren
	_env.glow_bloom = 0.0
	_env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	if _lvl >= 2:
		_env.set_glow_level(0, 0.9); _env.set_glow_level(1, 1.0); _env.set_glow_level(2, 0.8)
		_env.set_glow_level(3, 0.4); _env.set_glow_level(4, 0.0); _env.set_glow_level(5, 0.0); _env.set_glow_level(6, 0.0)
	elif _lvl == 0:   # leve: só ¼ e ⅛ da tela (poucos pixels) — brilho largo e suave, quase de graça
		_env.set_glow_level(0, 0.0); _env.set_glow_level(1, 0.0); _env.set_glow_level(2, 1.6)
		_env.set_glow_level(3, 0.7); _env.set_glow_level(4, 0.0); _env.set_glow_level(5, 0.0); _env.set_glow_level(6, 0.0)
	else:   # médio: sem o nível de meia resolução (o mais caro) — brilho um pouco mais largo e suave
		_env.set_glow_level(0, 0.0); _env.set_glow_level(1, 1.3); _env.set_glow_level(2, 0.9)
		_env.set_glow_level(3, 0.4); _env.set_glow_level(4, 0.0); _env.set_glow_level(5, 0.0); _env.set_glow_level(6, 0.0)
	for i in _lv_ovr.size(): _env.set_glow_level(i, _lv_ovr[i])

## bloom por shader (só sem glow 2D) e parâmetros do material neon do Stage, por nível e renderizador
static func _apply_shaders() -> void:
	if _bloom != null:
		_bloom.visible = not _glow_ok          # sem glow 2D (compatibilidade): bloom por shader em todos os níveis
		_bmat.set_shader_parameter("wide", 1.0 if _lvl >= 2 else 0.0)
		_bmat.set_shader_parameter("lite", 1.0 if _lvl == 0 else 0.0)   # leve: 1 nível de mipmap, 4 amostras
		_bmat.set_shader_parameter("amt", [1.0, 0.8, 0.85][_lvl])
	if _smat != null:
		# HDR: no mobile o núcleo passa de 1 e acende o glow; sem HDR 2D tudo satura em 1
		_smat.set_shader_parameter("hot_core", ([1.9, 1.9, 2.0][_lvl]) if _glow_ok else 1.0)
		_smat.set_shader_parameter("hot_line", ([1.25, 1.25, 1.2][_lvl]) if _glow_ok else 1.0)
		_smat.set_shader_parameter("flick", 0.0 if _lvl == 0 else 0.035)
		_smat.set_shader_parameter("halo_amt", 1.0)

# ======================= teste: --posteste =======================
static func _teste_tick(dt: float) -> void:
	_teste_t += dt
	if _teste_t < 0.7: return
	_teste_t = 0.0
	var n := randi() % 4
	var x := randf_range(G.W * 0.2, G.W * 0.8); var y := randf_range(200.0, 700.0)
	if G.ens.size() > 0:
		var e: Dictionary = G.ens[randi() % G.ens.size()]
		x = float(e.get("x", x)); y = float(e.get("y", y))
	match n:
		0: shockwave(x, y, 1.0)
		1: shockwave(x, y, 2.0); aberration(1.0, 0.3)
		2: shockwave(x, y, 0.5); flash("#ff3df2", 0.6)
		3: aberration(1.5, 0.35); flash(Color(0.3, 0.9, 1.0), 0.5)

static func _ab_tick(dt: float) -> void:
	var n: int = _abt.n
	_abt.n = n + 1
	if n < 120: Q._forcado = 2; return            # aquecimento
	var ph := (n / 20) % 3
	if n % 20 >= 4:                                 # descarta os 4 primeiros quadros depois da troca
		_abt.acc[Q._forcado] += dt; _abt.cnt[Q._forcado] += 1
	Q._forcado = ph
	if (n % 20) == 0 and G.ens.size() > 0: shockwave(G.W * 0.5, 450.0, 1.0)   # mantém a distorção ativa também
	if n >= 120 + _ab_test:
		var out := "POSTAB"
		for i in 3: out += "  nivel%d: %.2f ms (%d q)" % [i, _abt.acc[i] / maxi(1, _abt.cnt[i]) * 1000.0, _abt.cnt[i]]
		print(out)
		G.ci.get_tree().quit()
