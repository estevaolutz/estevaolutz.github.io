class_name Tema
## Direção de arte: cada pista pronta tem o seu lugar (céu, astro, paleta, construções, clima do ar).
## Pistas do construtor recebem um dos cinco lugares pelo hash das peças. Cores com significado de jogo
## (turbo amarelo, recarga verde, item verde-água, obstáculo vermelho) NÃO mudam de um lugar para outro.

const T := [
	{nome='Metrópole', horizon='#4a1470', zenith='#070318', ca='#ff2f9a', cb='#3f5bff', dir=Vector3(.86, .25, -.45), kind=0, size=.46, a1='#1f9fc4', a2='#8df4ff',
		rail='#ff3d7f', wall='#9a6cff', grid='#6d50e6', deck='#0b0618', ground='#5a35c8', gbase='#080414', pulse='#ff4fae', edge='#8a5cff', body='#0a0518', wa='#ffb45e', wb='#4fe3ff', windows=1.0, taper=1.0,
		arch='#2ff0c8', tun='#2ff0c8', key='#ff9ad0', dust='#c9b8ff', drift=Vector3(0, -.6, 0), swell=4.0},
	{nome='Cânion em Brasa', horizon='#8f2c1c', zenith='#0a0a24', ca='#ff6a2a', cb='#1f7f9c', dir=Vector3(.93, .12, -.3), kind=1, size=.5, a1='#ff7a2e', a2='#ffd27a',
		rail='#ff5a3c', wall='#ffb03a', grid='#c4553a', deck='#130709', ground='#c2502e', gbase='#10060a', pulse='#ffd05a', edge='#ff8a4a', body='#1a0a0c', wa='#ffb45e', wb='#ff7a2e', windows=0.0, taper=.55,
		arch='#33d6e8', tun='#33d6e8', key='#ffb067', dust='#ffb27a', drift=Vector3(5, 1.5, 2), swell=9.0},
	{nome='Selva de Aurora', horizon='#07503f', zenith='#030a18', ca='#37ff9a', cb='#a04dff', dir=Vector3(.84, .3, .42), kind=2, size=.4, a1='#6a4dd8', a2='#a8ffe0',
		rail='#22f0a0', wall='#2fb4ff', grid='#1fa58a', deck='#03100f', ground='#138a70', gbase='#020c0c', pulse='#c86bff', edge='#35e0b0', body='#04100f', wa='#c8ff5a', wb='#5affc0', windows=0.0, taper=.12,
		arch='#ff5ad0', tun='#ff5ad0', key='#9dffd8', dust='#9dffcf', drift=Vector3(.8, 1.6, .5), swell=6.0},
	{nome='Abismo', horizon='#14307c', zenith='#020310', ca='#ff8a3d', cb='#5a3dff', dir=Vector3(.88, .34, -.32), kind=3, size=.62, a1='#ff9a3d', a2='#7a5cff',
		rail='#3fa8ff', wall='#a06cff', grid='#3f62d8', deck='#040818', ground='#2c50c8', gbase='#030612', pulse='#ffb067', edge='#5a8cff', body='#040816', wa='#ffd9a0', wb='#7ab8ff', windows=1.0, taper=.5,
		arch='#ffb04a', tun='#ffb04a', key='#ffc48a', dust='#a9c4ff', drift=Vector3(-1, 0, 1), swell=12.0},
	{nome='Tempestade', horizon='#5c1038', zenith='#08040f', ca='#ff2f55', cb='#8a4dff', dir=Vector3(.87, .22, .44), kind=4, size=.5, a1='#ff4a3a', a2='#ffb45e',
		rail='#ff3350', wall='#c56bff', grid='#8a3fb8', deck='#0d0412', ground='#8f2a7a', gbase='#0a0310', pulse='#7df0ff', edge='#e04a9a', body='#0c0412', wa='#ff8a5e', wb='#c08aff', windows=1.0, taper=.8,
		arch='#7df0ff', tun='#7df0ff', key='#ff8a9a', dust='#ffc0d8', drift=Vector3(-9, -16, 3), swell=8.0, bolt=1},
]
static var cur := 0
static var t: Dictionary = T[0]

static func pick(def) -> int:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--tema="): return int(a.substr(7)) % T.size()
	if def == null: return 0
	for i in Trk.PRESETS.size():
		if def.name == Trk.PRESETS[i].name: return i
	return absi(hash(",".join(PackedStringArray(def.pieces)))) % T.size()

static func set_tema(i: int) -> void:
	cur = i; t = T[i]
	for k in ['rail', 'wall', 'arch', 'tun']: Rd.set_sty(k, t[k])
	Rd.set_sty('towerHi', t.edge); Rd.set_sty('tower', t.edge); Rd.set_sty('mount', t.edge); Rd.set_sty('pylon', '#' + Color.html(t.wall).darkened(.62).to_html(false)); Rd.set_sty('post', t.wall)
	Rd.set_sty('warn', '#ffe14d' if i == 1 else '#ff9a2e')

static func c(k: String) -> Color: return Color.html(t[k])
