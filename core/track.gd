class_name Trk
## Núcleo do original (<script id="core">): vetores, peças PIECES, rawPath, buildTrack, PRESETS,
## e também trackDecor, fr, obsState e thash (que no original ficam no script principal).
## Vetores do JS ([x,y,z]) viram Vector3; os Float32Array da pista viram PackedVector3Array/PackedFloat32Array
## (T.P[i*3] do JS = T.P[i] aqui).

# ---------- vetores (mesmos nomes do JS) ----------
static func vlen(a: Vector3) -> float: return a.length()
static func vnorm(a: Vector3) -> Vector3:
	var l := a.length()
	if l == 0.0: l = 1.0
	return a / l
static func vlerp(a: Vector3, b: Vector3, t: float) -> Vector3: return a + (b - a) * t
static func vrot(v: Vector3, k: Vector3, a: float) -> Vector3:
	var c := cos(a); var s := sin(a); var d := k.dot(v) * (1.0 - c); var x := k.cross(v)
	return v * c + x * s + k * d

# ---------- peças ----------
## Peças: segmentos com comprimento L, yaw (+ = esquerda), pitch (+ = sobe), roll, deslocamento lateral, subida, inclinação.
## ez = fração do trecho gasta para o giro/subida/deslocamento entrar e sair aos poucos (sem quina); bk = reforço da inclinação da curva
const PIECES := [
 {id='reta',n='Reta',g='Retas',s=[{L=40}]},
 {id='retaL',n='Reta longa',g='Retas',s=[{L=100}]},
 {id='retaXL',n='Reta extralonga',g='Retas',s=[{L=200}]},
 {id='arcos',n='Portais de luz',g='Retas',s=[{L=80,arch=1}]},
 {id='acel',n='Acelerador',g='Retas',s=[{L=40,boost=1}]},
 {id='itens',n='Caixas de itens',g='Retas',s=[{L=30,item=1}]},
 {id='estreito',n='Estreitamento',g='Retas',s=[{L=80,w=28}]},
 {id='recarga',n='Faixa de recarga',g='Retas',s=[{L=100,fl=16}]},
 {id='tunel',n='Túnel',g='Retas',s=[{L=60,tunnel=1}]},
 {id='bifurca',n='Bifurcação',g='Atalhos',s=[{L=20,w=74,fl=1},{L=55,w=74,fl=1|32|4},{L=50,w=74,fl=1|2|4},{L=55,w=74,fl=1|32|4},{L=20,w=74,fl=1}]},
 {id='ponteSG',n='Ponte sem grade',g='Atalhos',s=[{L=200,w=28,fl=8}]},
 {id='portoes',n='Portões móveis',g='Obstáculos',s=[{L=100,obs=['gate',2]}]},
 {id='pendulos',n='Pêndulos',g='Obstáculos',s=[{L=100,obs=['pend',3]}]},
 {id='pistoes',n='Pistões',g='Obstáculos',s=[{L=100,obs=['piston',3]}]},
 {id='fendas',n='Fenda (passe de lado)',g='Obstáculos',s=[{L=100,obs=['slot',1]}]},
 {id='fendaE',n='Fenda à esquerda',g='Obstáculos',s=[{L=100,obs=['slot',1,-1]}]},
 {id='fendaD',n='Fenda à direita',g='Obstáculos',s=[{L=100,obs=['slot',1,1]}]},
 {id='curvaE',n='Curva 90° esq.',g='Curvas',s=[{L=62.8,yaw=90}]},
 {id='curvaD',n='Curva 90° dir.',g='Curvas',s=[{L=62.8,yaw=-90}]},
 {id='curvaLE',n='Curva longa esq.',g='Curvas',s=[{L=141,yaw=90}]},
 {id='curvaLD',n='Curva longa dir.',g='Curvas',s=[{L=141,yaw=-90}]},
 {id='curva45E',n='Curva 45° esq.',g='Curvas',s=[{L=47,yaw=45}]},
 {id='curva45D',n='Curva 45° dir.',g='Curvas',s=[{L=47,yaw=-45}]},
 {id='grampoE',n='Grampo esq.',g='Curvas',s=[{L=94,yaw=180}]},
 {id='grampoD',n='Grampo dir.',g='Curvas',s=[{L=94,yaw=-180}]},
 {id='grampoLE',n='Grampo largo esq.',g='Curvas',s=[{L=188,yaw=180}]},
 {id='grampoLD',n='Grampo largo dir.',g='Curvas',s=[{L=188,yaw=-180}]},
 {id='serpentina',n='Serpentina',g='Curvas',s=[{L=40,yaw=30},{L=80,yaw=-60},{L=80,yaw=60},{L=40,yaw=-30}]},
 {id='curvaoE',n='Curvão 60° esq.',g='Curvas',s=[{L=125,yaw=60,bk=2}]},
 {id='curvaoD',n='Curvão 60° dir.',g='Curvas',s=[{L=125,yaw=-60,bk=2}]},
 {id='sE',n='S esquerda',g='Curvas',s=[{L=31.4,yaw=42},{L=31.4,yaw=-42}]},
 {id='sD',n='S direita',g='Curvas',s=[{L=31.4,yaw=-42},{L=31.4,yaw=42}]},
 {id='chicane',n='Chicane',g='Curvas',s=[{L=14,yaw=30},{L=28,yaw=-60},{L=28,yaw=60},{L=14,yaw=-30}]},
 {id='subida',n='Subida',g='Relevo',s=[{L=20,pitch=14},{L=30},{L=20,pitch=-14}]},
 {id='descida',n='Descida',g='Relevo',s=[{L=20,pitch=-14},{L=30},{L=20,pitch=14}]},
 {id='lombadas',n='Lombadas',g='Relevo',s=[{L=12,pitch=9},{L=24,pitch=-18},{L=24,pitch=18},{L=24,pitch=-18},{L=12,pitch=9}]},
 {id='ponte',n='Ponte alta',g='Relevo',s=[{L=40,pitch=20},{L=60},{L=40,pitch=-20},{L=100},{L=40,pitch=-20},{L=60},{L=40,pitch=20}]},
 {id='mergulho',n='Mergulho',g='Relevo',s=[{L=30,pitch=-25},{L=40},{L=30,pitch=25}]},
 {id='cascata',n='Cascata',g='Relevo',s=[{L=22,pitch=-20},{L=16},{L=22,pitch=20},{L=26},{L=22,pitch=-20},{L=16},{L=22,pitch=20},{L=26},{L=22,pitch=-20},{L=16},{L=22,pitch=20}]},
 {id='mare',n='Maré',g='Relevo',s=[{L=30,pitch=9,yaw=9},{L=60,pitch=-18,yaw=9},{L=60,pitch=18,yaw=-18},{L=60,pitch=-18,yaw=-18},{L=60,pitch=18,yaw=9},{L=30,pitch=-9,yaw=9}]},
 {id='crista',n='Crista',g='Relevo',s=[{L=30,w=34,pitch=11},{L=36,w=32,yaw=26,pitch=-11},{L=72,w=32,yaw=-52,pitch=-9},{L=36,w=32,yaw=26,pitch=9},{L=30,w=34}]},
 {id='espiralS',n='Espiral subindo',g='Relevo',s=[{L=205,yaw=360,rise=42,ez=.2}]},
 {id='espiralD',n='Espiral descendo',g='Relevo',s=[{L=205,yaw=-360,rise=-42,ez=.2}]},
 {id='looping',n='Looping',g='Radicais',s=[{L=10,w=36},{L=185,pitch=360,shift=54,w=36,ez=.22},{L=10,w=36}]},
 {id='loopG',n='Looping gigante',g='Radicais',s=[{L=15,w=38},{L=290,pitch=360,shift=60,w=38,ez=.22},{L=15,w=38}]},
 {id='loop2',n='Looping duplo',g='Radicais',s=[{L=10,w=36},{L=345,pitch=720,shift=106,w=36,ez=.12},{L=10,w=36}]},
 {id='oitava',n='Oitava no ar',g='Radicais',s=[{L=15,w=38},{L=245,pitch=215,shift=62,w=38,ez=.2},{L=130,roll=180,rise=10.6,w=38,ez=.2},{L=70,pitch=35,w=38,ez=.3},{L=15,w=44}]},
 {id='tubo',n='Tubo saca-rolha',g='Radicais',s=[{L=15,tunnel=1},{L=260,roll=360,tunnel=1,ez=.2},{L=15,tunnel=1}]},
 {id='parafuso',n='Saca-rolha',g='Radicais',s=[{L=10},{L=240,roll=360,ez=.2},{L=10}]},
 {id='parafusoC',n='Saca-rolha em curva',g='Radicais',s=[{L=260,roll=360,yaw=90,wy=1,ez=.2}]},
 {id='salto',n='Rampa de salto',g='Radicais',s=[{L=24,pitch=16},{L=8,pitch=-16,gap=1},{L=40,gap=1},{L=16,pitch=-8},{L=16,pitch=8}]},
 {id='saltoD',n='Salto duplo',g='Radicais',s=[{L=24,pitch=16},{L=8,pitch=-16,gap=1},{L=36,gap=1},{L=16,pitch=-8},{L=40},{L=16,pitch=8},{L=24,pitch=16},{L=8,pitch=-16,gap=1},{L=36,gap=1},{L=16,pitch=-8},{L=16,pitch=8}]},
 {id='saltoG',n='Salto gigante',g='Radicais',s=[{L=30,pitch=24},{L=10,pitch=-24,gap=1},{L=46,gap=1},{L=20,pitch=-12},{L=20,pitch=12}]},
 {id='pareda',n='Curva na parede',g='Radicais',s=[{L=75,roll=-72,rise=22,ez=.35},{L=120,yaw=90,wy=1},{L=75,roll=72,rise=-22,ez=.35}]},
 # ---- Coração de Fogo (23/12/2026)
 {id='corda',n='Dar corda',g='Radicais',s=[{L=10},{L=240,roll=360,ez=.2},{L=50,arch=1},{L=240,roll=-360,ez=.2},{L=10}]},
 {id='catavento',n='Cata-vento',g='Radicais',s=[{L=15,w=38},{L=270,pitch=360,yaw=-60,wy=1,shift=90,w=38,ez=.22},{L=15,w=38}]},
 {id='badalo',n='Badalo',g='Radicais',s=[{L=70,roll=-64,rise=19,ez=.3},{L=90,yaw=62,wy=1},{L=125,roll=128,ez=.2},{L=90,yaw=-62,wy=1},{L=70,roll=-64,rise=-19,ez=.3}]},
 {id='escape',n='Degraus',g='Relevo',s=[{L=36,yaw=42,pitch=-11},{L=36,yaw=-42,pitch=11},{L=18},{L=36,yaw=-42,pitch=-11},{L=36,yaw=42,pitch=11},{L=18},{L=36,yaw=42,pitch=-11},{L=36,yaw=-42,pitch=11}]},
 {id='avesso',n='Do avesso',g='Radicais',s=[{L=10},{L=125,roll=180,ez=.2},{L=90},{L=125,roll=180,ez=.2},{L=10}]}
]
static var PIECE := {}
static func _piece(id) -> Variant:
	if PIECE.is_empty():
		for p in PIECES: PIECE[p.id] = p
	return PIECE.get(id)

## Escala geral das peças: 1,3 = pistas 30% mais largas e curvas 30% mais abertas (dez/2026)
const GS := 1.3
## metros: a curvatura é espalhada nessa janela para as trocas de curva (esquerda↔direita) não serem bruscas
const YAWSMOOTH := 110
## metros: o mesmo para as mudanças de rampa (só dentro da peça; rampas de salto e loopings ficam de fora)
const PITSMOOTH := 14

## média móvel que conserva o total: o giro de cada passo se espalha por igual na janela, cortada em [a0, a1)
static func _spread(src: PackedFloat64Array, out: PackedFloat64Array, h: int, a0: int, a1: int) -> void:
	var df := PackedFloat64Array(); df.resize(a1 - a0 + 1)
	for i in range(a0, a1):
		if src[i] == 0.0: continue
		var a := maxi(a0, i - h); var b := mini(a1, i + h + 1); var q := src[i] / (b - a)
		df[a - a0] += q; df[b - a0] -= q
	var c := 0.0
	for i in range(a0, a1):
		c += df[i - a0]; out[i] = c

## perfil de entrada e saída suaves (trapézio de média 1); u = 0..1 dentro do trecho
static func _ease(u: float, e: float) -> float:
	return minf(1.0, minf(u, 1.0 - u) / e) / (1.0 - e) if e > 0 else 1.0

## inclinação lateral automática: acompanha a curvatura já suavizada (rad; k em 1/m, + = esquerda)
static func _autobank(k: float, bk: float) -> float:
	return -signf(k) * minf(.44, .42 * (1.0 - exp(-absf(k) * 80.0)) * bk)

## Gera amostras brutas de uma lista de peças (tartaruga 3D)
static func rawPath(ids: Array, noSmooth := false) -> Dictionary:
	var items := []; var starts := []; var obsRaw := []; var steps := []; var D := PI / 180.0
	for pi in ids.size():
		var P = _piece(ids[pi]); starts.append(steps.size())
		if P == null: continue
		for g in P.s:
			var gL: float = g.L * GS; var n := maxi(1, int(round(gL))); var st := gL / n
			for k in n:
				steps.append({g=g, st=st, n=n, k=k, pi=pi, dy=float(g.get("yaw", 0)) * D / n, sdy=null})
				var ri := steps.size()
				if g.get("item") and k == (n >> 1): items.append(ri)
				if g.has("obs"):
					var ob: Array = g.obs
					for q in int(ob[1]):
						if k == int(floor(n * (q + .5) / ob[1])):
							obsRaw.append({r=ri, type=ob[0], ph=(q * PI if ob[0] == 'piston' else q * 1.9) + pi, side=1 if q % 2 else -1, fix=(ob[2] if ob.size() > 2 else 0)})
	# suavização da curvatura: cada curva entra e sai em rampa (clotoide); o giro total de cada peça se conserva
	var N := steps.size(); var pit := PackedFloat64Array(); pit.resize(N)
	for i in N:
		var g: Dictionary = steps[i].g
		pit[i] = float(g.get("pitch", 0)) * D / steps[i].n * _ease((steps[i].k + .5) / steps[i].n, g.get("ez", 0.0))
	if not noSmooth and N > 4:
		var dy := PackedFloat64Array(); dy.resize(N); var sm := PackedFloat64Array(); sm.resize(N)
		for i in N: dy[i] = steps[i].dy
		_spread(dy, sm, YAWSMOOTH / 2, 0, N)
		for i in N: steps[i].sdy = sm[i]
		for q in starts.size():
			var P = _piece(ids[q])
			if P == null or P.g != 'Relevo': continue
			var a: int = starts[q]; var b: int = starts[q + 1] if q + 1 < starts.size() else N
			_spread(pit.duplicate(), pit, PITSMOOTH / 2, a, b)
	var p := Vector3.ZERO; var F := Vector3(1, 0, 0); var U := Vector3(0, 1, 0); var R := Vector3(0, 0, 1)
	var raw := [{p=Vector3.ZERO, U=Vector3(0, 1, 0), bank=0.0, w=65.0, gap=0, boost=0, tunnel=0, arch=0, fl=0, piece=(0 if ids.size() else -1)}]
	for i in N:
		var t: Dictionary = steps[i]; var g: Dictionary = t.g; var n: int = t.n; var ez := _ease((t.k + .5) / n, g.get("ez", 0.0))
		var dy: float = t.sdy if t.sdy != null else t.dy
		var dp := pit[i]; var dr: float = float(g.get("roll", 0)) * D / n * ez
		if dy:
			if g.get("wy") or g.has("roll"):      # torcida, a pista vira em torno da vertical (senão a curva vizinha viraria subida)
				F = vrot(F, Vector3(0, 1, 0), dy); R = vrot(R, Vector3(0, 1, 0), dy); U = vrot(U, Vector3(0, 1, 0), dy)
			else:
				F = vrot(F, U, dy); R = vrot(R, U, dy)
		if dp: F = vrot(F, R, dp); U = vrot(U, R, dp)
		if dr: U = vrot(U, F, dr); R = vrot(R, F, dr)
		F = vnorm(F); R = vnorm(F.cross(U)); U = R.cross(F)
		p = p + F * t.st
		if g.get("shift"): p = p + R * (g.shift * GS / n * ez)
		if g.get("rise"): p = Vector3(p.x, p.y + g.rise * GS / n * ez, p.z)
		var flat: bool = not g.get("wy") and not g.has("roll") and not g.has("shift")
		raw.append({p=p, U=U, bank=_autobank(dy / t.st, g.get("bk", 1.0)) if flat else 0.0, w=float(g.get("w", 50)) * GS, gap=1 if g.get("gap") else 0,
			boost=1 if g.get("boost") else 0, tunnel=1 if g.get("tunnel") else 0, arch=1 if g.get("arch") else 0, fl=int(g.get("fl", 0)), piece=t.pi})
	return {raw=raw, items=items, starts=starts, obsRaw=obsRaw, end={p=p, F=F, U=U, R=R}}

## Pista construída (o objeto T do original)
class TrackT extends RefCounted:
	var N: int; var ds: float; var L: float
	var P := PackedVector3Array(); var F := PackedVector3Array(); var U := PackedVector3Array(); var R := PackedVector3Array()
	var B := PackedFloat32Array(); var W := PackedFloat32Array(); var K := PackedFloat32Array()
	var gap := PackedByteArray(); var boost := PackedByteArray(); var tunnel := PackedByteArray(); var arch := PackedByteArray()
	var fl := PackedByteArray(); var piece := PackedInt32Array()
	var obs: Array = []; var items: Array = []; var end: Dictionary; var pieceS: Array = []
	var connLen := 0.0; var minY := 0.0; var maxY := 0.0; var box: Array = []; var nPieces := 0; var closeDist := 0.0
	# trackDecor
	var mount: Array = []; var towers: Array = []; var mini := PackedVector2Array(); var msc := 1.0
	var gid := 0   # identificador (para o renderizador saber quando refazer a malha)

static var _gid := 0

## a ligação por Bézier dá quina na saída da última peça, na largada, ou curva com raio menor que 40 m?
static func _tight(E: Dictionary, pts: PackedVector3Array) -> bool:
	var F0 := Vector2(E.F.x, E.F.z)
	if F0.length() < .3 or pts.size() < 12: return false
	if absf(F0.angle_to(Vector2(pts[2].x - E.p.x, pts[2].z - E.p.z))) > .2: return true
	var q := pts[-3]
	if absf(Vector2(-q.x, -q.z).angle()) > .2: return true
	var i := 8
	while i < pts.size():
		var a := pts[i - 4] - pts[i - 8]; var b := pts[i] - pts[i - 4]
		if absf(Vector2(a.x, a.z).angle_to(Vector2(b.x, b.z))) > (a.length() + b.length()) / 2 / 40.0: return true
		i += 2
	return false

## caminho mais curto com raio mínimo r (curvas de Dubins CSC) entre dois pontos com direção; altura em rampa suave
static func _dubins(p0: Vector3, F0: Vector3, p1: Vector3, F1: Vector3, r: float) -> PackedVector3Array:
	var dx := p1.x - p0.x; var dy := -(p1.z - p0.z); var d := sqrt(dx * dx + dy * dy) / r; var th := atan2(dy, dx)
	var h0 := atan2(-F0.z, F0.x); var a := h0 - th; var b := atan2(-F1.z, F1.x) - th
	var sa := sin(a); var sb := sin(b); var ca := cos(a); var cb := cos(b); var cab := cos(a - b); var best := []; var bl := 1e9
	for m in 4:
		var q: float = [2 + d * d - 2 * cab + 2 * d * (sa - sb), 2 + d * d - 2 * cab + 2 * d * (sb - sa), d * d - 2 + 2 * cab + 2 * d * (sa + sb), d * d - 2 + 2 * cab - 2 * d * (sa + sb)][m]
		if q < 0: continue
		var p := sqrt(q); var t := 0.0; var u := 0.0
		if m == 0: var w := atan2(cb - ca, d + sa - sb); t = w - a; u = b - w
		elif m == 1: var w := atan2(ca - cb, d - sa + sb); t = a - w; u = w - b
		elif m == 2: var w := atan2(-ca - cb, d + sa + sb) - atan2(-2, p); t = w - a; u = w - b
		else: var w := atan2(ca + cb, d - sa - sb) - atan2(2, p); t = a - w; u = b - w
		t = fposmod(t, TAU); u = fposmod(u, TAU)
		if t > TAU - 1e-4: t = 0.0
		if u > TAU - 1e-4: u = 0.0
		if t + p + u < bl: bl = t + p + u; best = [[1 if m in [0, 2] else -1, t], [0, p], [1 if m in [0, 3] else -1, u]]
	var o := PackedVector3Array(); var n := int(ceil(bl * r)); var st := bl * r / maxi(n, 1); var x := p0.x; var y := -p0.z; var h := h0
	for i in n:
		var s := (i + .5) * st / r; var c := 0
		for e in 3:
			c = best[e][0]
			if s < best[e][1]: break
			s -= best[e][1]
		h += c * st / r * .5; x += cos(h) * st; y += sin(h) * st; h += c * st / r * .5
		var t := float(i + 1) / n
		o.append(Vector3(x, lerpf(p0.y, p1.y, t * t * (3 - 2 * t)), -y))
	# o passo fixo erra alguns metros nas trocas de arco: reparte a sobra; depois suaviza entrada e saída dos arcos
	var er := p1 - o[n - 1]
	for i in n: o[i] += er * (float(i + 1) / n)
	o.resize(n - 1)
	var cs := [Vector3.ZERO]
	for q in o: cs.append(cs[-1] + q)
	var out := PackedVector3Array()
	for i in o.size():
		var w := mini(28, mini(i, o.size() - 1 - i)); out.append((cs[i + w + 1] - cs[i - w]) / (2 * w + 1))
	return out

## Constrói a pista fechada: peças + conexão automática + reamostragem uniforme
static func buildTrack(ids: Array) -> TrackT:
	var rp := rawPath(ids); var raw: Array = rp.raw; var E: Dictionary = rp.end
	var S := Vector3.ZERO; var FS := Vector3(1, 0, 0); var RS := Vector3(0, 0, 1)
	var dv: Vector3 = E.p - S; var dist := dv.length(); var fwd := dv.dot(FS)
	var nraw0: int = raw.size()
	if dist > 1:
		var pts := PackedVector3Array()
		var k := maxf(dist * 0.42, 20); var b := Vector3.ZERO
		if fwd > -12: b = RS * (-(fwd + 34) * 0.9)
		var P1: Vector3 = E.p + E.F * k + b; var P2: Vector3 = S - FS * k + b
		var est: float = (P1 - E.p).length() + (P2 - P1).length() + (S - P2).length()
		var n := maxi(2, int(ceil(est)))
		for i in range(1, n):
			var t := float(i) / n; var u := 1.0 - t
			pts.append(E.p * (u * u * u) + P1 * (3 * u * u * t) + P2 * (3 * u * t * t) + S * (t * t * t))
		# ligação simples torta demais (fim ao lado ou à frente da largada): arco + reta + arco, com raio de curva de verdade
		if _tight(E, pts):
			var du := _dubins(E.p, E.F, S, FS, 85.0)
			if du.size() > 4: pts = du
		for i in pts.size():
			var t := float(i + 1) / (pts.size() + 1)
			var Ui := vlerp(E.U, Vector3(0, 1, 0), t * t * (3 - 2 * t))
			if Ui.length() < .1: Ui = Vector3(0, 1, 0)
			# a ligação também se inclina nas curvas, como as peças
			var a: Vector3 = pts[maxi(0, i - 5)]; var c: Vector3 = pts[mini(pts.size() - 1, i + 5)]; var m := pts[i]; var bk := 0.0
			var v1 := Vector2(m.x - a.x, m.z - a.z); var v2 := Vector2(c.x - m.x, c.z - m.z); var vl := (v1.length() + v2.length()) / 2
			if v1.length() > .5 and v2.length() > .5: bk = _autobank(-v1.angle_to(v2) / vl, 1.0)
			raw.append({p=m, U=vnorm(Ui), bank=bk, w=65.0, gap=0, boost=0, tunnel=0, arch=0, fl=0, piece=-1})
	raw.append({p=S, U=Vector3(0, 1, 0), bank=0.0, w=65.0, gap=0, boost=0, tunnel=0, arch=0, fl=0, piece=-1})
	var cum := PackedFloat64Array(); cum.resize(raw.size()); cum[0] = 0.0
	for i in range(1, raw.size()): cum[i] = cum[i - 1] + (raw[i].p - raw[i - 1].p).length()
	var L: float = cum[cum.size() - 1]; var N := maxi(16, int(round(L / 1.5))); var ds := L / N
	var T := TrackT.new(); T.N = N; T.ds = ds; T.L = L
	T.P.resize(N); T.F.resize(N); T.U.resize(N); T.R.resize(N)
	var Bb := PackedFloat32Array(); Bb.resize(N); var Wd := PackedFloat32Array(); Wd.resize(N); T.K.resize(N)
	T.gap.resize(N); T.boost.resize(N); T.tunnel.resize(N); T.arch.resize(N); T.fl.resize(N); T.piece.resize(N)
	var Ur := PackedVector3Array(); Ur.resize(N); var k := 0
	for j in N:
		var t := j * ds
		while k < raw.size() - 2 and cum[k + 1] < t: k += 1
		var f: float = (t - cum[k]) / maxf(1e-6, cum[k + 1] - cum[k]); var a: Dictionary = raw[k]; var b: Dictionary = raw[k + 1]
		var nr: Dictionary = a if f < .5 else b
		T.P[j] = vlerp(a.p, b.p, f)
		Ur[j] = vnorm(vlerp(a.U, b.U, f)); Bb[j] = nr.bank; Wd[j] = nr.w; T.gap[j] = nr.gap; T.boost[j] = nr.boost
		T.tunnel[j] = nr.tunnel; T.arch[j] = nr.arch; T.fl[j] = nr.fl; T.piece[j] = nr.piece
	var Bs := _smooth(Bb, 10, N); var Ws := _smooth(Wd, 6, N)
	var minY := 1e9; var maxY := -1e9; var mnx := 1e9; var mxx := -1e9; var mnz := 1e9; var mxz := -1e9
	for j in N:
		var Fv := vnorm(T.P[(j + 1) % N] - T.P[(j - 1 + N) % N])
		var Rv := Fv.cross(Ur[j])
		if Rv.length() < 1e-3: Rv = Vector3(0, 0, 1)
		Rv = vnorm(Rv); var Uv := Rv.cross(Fv)
		if Bs[j]: Uv = vrot(Uv, Fv, Bs[j]); Rv = vrot(Rv, Fv, Bs[j])
		T.F[j] = Fv; T.U[j] = Uv; T.R[j] = Rv
		var pj := T.P[j]
		minY = minf(minY, minf(pj.y, pj.y - absf(Rv.y) * Wd[j] / 2 + 8)); maxY = maxf(maxY, pj.y)
		mnx = minf(mnx, pj.x); mxx = maxf(mxx, pj.x); mnz = minf(mnz, pj.z); mxz = maxf(mxz, pj.z)
	for j in N:
		var dF := T.F[(j + 2) % N] - T.F[(j - 2 + N) % N]
		T.K[j] = dF.dot(T.R[j]) / (4 * ds)
	var items := []
	for r in rp.items: items.append(cum[r])
	if items.is_empty() and L > 300:
		var s := 150.0
		while s < L - 60:
			var j := int(floor(s / ds))
			for q in 40:
				var i := (j + q) % N
				if not T.gap[i] and T.U[i].y > .85:
					items.append(i * ds); break
			s += 330
	var hasC := false
	for j in N:
		if T.fl[j] & 16: hasC = true; break
	if not hasC and L > 1500:
		var j0 := int(floor(500 / ds))
		while j0 < N - 120:
			var okw := true
			for q in 70:
				var i := j0 + q
				if absf(T.K[i]) > .004 or T.gap[i] or T.fl[i] or T.U[i].y < .9: okw = false; break
			if okw:
				for q in 70: T.fl[j0 + q] |= 16
				j0 += int(floor(1100 / ds))
			else: j0 += 5
	for o in rp.obsRaw: T.obs.append({s=cum[o.r], type=o.type, ph=o.ph, side=o.side, fix=o.fix if o.fix else 0})
	T.B = Bs; T.W = Ws; T.items = items; T.end = E
	for i in rp.starts: T.pieceS.append(cum[i])
	T.connLen = (L - cum[lastPieceRaw(raw, nraw0) if rp.starts.size() else 0]) if dist > 1 else 0.0
	T.minY = minY; T.maxY = maxY; T.box = [mnx, mxx, mnz, mxz]; T.nPieces = ids.size(); T.closeDist = dist
	_gid += 1; T.gid = _gid
	return T

static func _smooth(A: PackedFloat32Array, r: int, N: int) -> PackedFloat32Array:
	var o := PackedFloat32Array(); o.resize(N)
	for j in N:
		var s := 0.0
		for q in range(-r, r + 1): s += A[(j + q + N) % N]
		o[j] = s / (2 * r + 1)
	return o

## (no JS: lastPieceRaw(rp) olha rp.raw, que já recebeu a conexão; aqui passamos o array e o tamanho original
## só para manter o mesmo resultado — o laço volta até achar uma amostra de peça)
static func lastPieceRaw(raw: Array, _n0 := 0) -> int:
	var i := raw.size() - 1
	while i > 0 and raw[i].piece == -1: i -= 1
	return i

## Pistas prontas
const WORLDS := ["Fronteira Neon", "Profundezas", "Coroa de Gelo", "Órbita", "Coração de Fogo"]
const PRESETS := [
 {name="Anel de Partida",world=0,desc="Avenidas largas, curvas inclinadas e um viaduto que cruza a própria pista. Para pegar o jeito.",pieces=["reta", "itens", "acel", "retaL", "curvaLD", "arcos", "bifurca", "curvaLD", "recarga", "reta", "itens", "retaL", "reta", "curvaoD", "ponte", "itens", "reta", "curvaoE", "recarga", "reta", "retaL", "portoes", "itens", "reta", "curvaLE", "tunel", "tunel", "reta", "itens", "curvaLE", "retaL", "serpentina", "retaL", "fendaE", "itens", "curvaLE", "acel", "retaL", "curvaLD", "retaL"]},
 {name="Vale dos Loopings",world=0,desc="Dois loopings gigantes, salto sobre o vazio e uma ponte sem grade entre os paredões do cânion.",pieces=["reta", "itens", "acel", "retaL", "loopG", "retaL", "itens", "reta", "curva45D", "salto", "retaL", "curva45E", "recarga", "itens", "retaL", "reta", "curva45E", "ponteSG", "reta", "curvaLE", "subida", "retaL", "pendulos", "reta", "curva45E", "itens", "reta", "acel", "retaL", "saltoG", "retaL", "reta", "curvaoD", "lombadas", "itens", "curvaoE", "retaL", "fendas", "recarga", "curvaLE", "itens", "acel", "retaL", "loopG", "retaL", "curvaLE", "retaL"]},
 {name="Serpente de Neon",world=0,desc="Serpentinas, chicanes, dois grampos e um saca-rolha em curva: ganha quem acerta o traçado.",pieces=["reta", "itens", "acel", "retaL", "reta", "serpentina", "curva45E", "retaL", "reta", "grampoE", "retaL", "reta", "grampoD", "arcos", "itens", "curvaoE", "chicane", "curvaoD", "recarga", "subida", "subida", "tubo", "curvaE", "retaL", "pendulos", "itens", "curva45E", "reta", "parafusoC", "curvaoD", "descida", "itens", "estreito", "serpentina", "reta", "sD", "reta", "descida", "recarga", "retaL", "fendas", "curvaoE", "chicane", "itens", "curva45E", "acel", "retaL", "arcos", "curva45E", "retaL"]},
 {name="Espiral do Abismo",world=0,desc="Sobe em espiral, gruda na parede, salta sobre o vazio e despenca em cascata.",pieces=["reta", "itens", "acel", "retaL", "curvaLD", "retaL", "reta", "espiralS", "curvaoD", "pareda", "itens", "curva45E", "acel", "retaL", "saltoG", "retaL", "curvaoD", "recarga", "itens", "cascata", "curvaoD", "retaL", "pendulos", "reta", "curvaLD", "itens", "reta", "acel", "retaL", "parafuso", "curva45D", "descida", "bifurca", "curvaLE", "mergulho", "curvaoD", "itens", "recarga", "retaL", "fendas", "curvaoD", "subida", "subida", "itens", "curvaoD", "retaL"]},
 {name="Caos Total",world=0,desc="Looping duplo logo de cara, parede, saltos e todos os obstáculos numa pista que se cruza.",pieces=["reta", "itens", "acel", "retaL", "loop2", "retaL", "curvaE", "reta", "acel", "retaL", "saltoG", "retaL", "itens", "curva45E", "recarga", "reta", "retaL", "pistoes", "reta", "curvaLE", "pareda", "reta", "curva45E", "itens", "reta", "mergulho", "reta", "arcos", "curvaE", "arcos", "chicane", "itens", "curva45E", "subida", "subida", "retaL", "pendulos", "retaL", "reta", "curva45E", "serpentina", "itens", "recarga", "curva45E", "ponteSG", "curvaE", "saltoD", "retaL", "curvaoD", "retaL", "fendas", "itens", "curvaoE", "subida", "subida", "curva45E", "retaL"]},
 {name="Recife Elétrico",world=1,desc="Surfe a onda longa por cima dos corais: pista aberta, de ritmo e embalo.",pieces=["reta", "itens", "acel", "retaL", "curvaLD", "mare", "curvaLD", "arcos", "arcos", "itens", "curvaoD", "tunel", "tunel", "retaL", "reta", "curva45E", "recarga", "itens", "mare", "mare", "curvaoD", "itens", "retaL", "reta", "curvaLD", "retaL", "pendulos", "itens", "curvaoD", "descida", "acel", "retaL", "serpentina", "recarga", "reta", "curva45E", "retaL"]},
 {name="Jardim das Medusas",world=1,desc="Dance entre os pêndulos vivos do jardim e deslize pelos arcos de coral.",pieces=["reta", "itens", "acel", "retaL", "retaL", "curvaLE", "reta", "retaL", "pendulos", "reta", "pendulos", "retaL", "reta", "curvaD", "itens", "sE", "sD", "reta", "curvaoD", "mare", "itens", "curvaoD", "recarga", "arcos", "arcos", "arcos", "retaL", "curvaD", "descida", "itens", "bifurca", "curvaE", "retaL", "retaL", "itens", "reta", "curvaoD", "acel", "retaL", "recarga", "reta", "curvaD", "retaL", "fendaD", "arcos", "curvaD", "retaL"]},
 {name="Cidade Submersa",world=1,desc="Um túnel sem fim atravessa a cidade afundada. Portões, pistões e esquinas de noventa graus.",pieces=["reta", "itens", "acel", "retaL", "recarga", "reta", "curvaLE", "tunel", "tunel", "curvaLD", "retaL", "portoes", "reta", "arcos", "curvaLD", "itens", "retaL", "reta", "estreito", "retaL", "mare", "itens", "reta", "curvaD", "reta", "tunel", "tunel", "tunel", "tunel", "tunel", "curvaE", "recarga", "reta", "curvaLD", "itens", "reta", "chicane", "reta", "curvaLD", "retaL", "pistoes", "reta", "curvaLE", "descida", "acel", "retaL", "curvaLD", "itens", "retaL", "fendas", "reta", "curvaD", "retaL"]},
 {name="Fossa Vulcânica",world=1,desc="Mergulho duplo até o fundo da fossa; depois é subir de volta desviando dos pistões.",pieces=["reta", "itens", "acel", "retaL", "curvaLD", "recarga", "mergulho", "mergulho", "curvaLD", "itens", "retaL", "reta", "tunel", "tunel", "mare", "itens", "curvaD", "retaL", "pistoes", "reta", "curvaoD", "recarga", "curvaE", "salto", "retaL", "itens", "arcos", "curva45E", "subida", "subida", "retaL", "curvaoD", "retaL", "pendulos", "itens", "curvaLD", "lombadas", "reta", "curvaoD", "retaL", "fendaE", "itens", "recarga", "reta", "curva45D", "subida", "acel", "retaL", "salto", "retaL", "reta", "curvaE", "retaL"]},
 {name="Olho do Leviatã",world=1,desc="Duas voltas em torno do olho: espiral para baixo, tubo, parede e um salto para escapar.",pieces=["reta", "itens", "acel", "retaL", "reta", "curva45E", "reta", "mare", "arcos", "curva45E", "retaL", "reta", "espiralD", "reta", "itens", "reta", "curva45E", "tubo", "itens", "curvaoE", "retaL", "pendulos", "curvaoE", "subida", "subida", "recarga", "curvaoE", "itens", "reta", "acel", "retaL", "pareda", "reta", "curva45E", "subida", "subida", "retaL", "portoes", "retaL", "curvaE", "reta", "itens", "serpentina", "curva45E", "retaL", "fendaD", "itens", "curva45E", "subida", "acel", "retaL", "saltoG", "retaL", "recarga", "curvaE", "retaL"]},
 {name="Lago de Vidro",world=2,desc="Três turbos em linha na reta de vidro e uma crista fina para acalmar a mão.",pieces=["reta", "itens", "acel", "retaL", "reta", "curva45E", "retaL", "crista", "curva45E", "itens", "recarga", "acel", "retaL", "acel", "retaL", "acel", "retaL", "retaL", "curvaoE", "serpentina", "itens", "curvaLE", "recarga", "retaL", "curva45D", "retaL", "portoes", "reta", "arcos", "curvaoE", "itens", "retaL", "sD", "retaL", "reta", "curvaoE", "subida", "bifurca", "recarga", "reta", "curva45E", "retaL"]},
 {name="Desfiladeiro Azul",world=2,desc="Garganta apertada, crista e queda: o desfiladeiro não perdoa quem abre demais.",pieces=["reta", "itens", "acel", "retaL", "recarga", "reta", "estreito", "crista", "estreito", "reta", "arcos", "curvaLD", "retaL", "itens", "mergulho", "retaL", "sD", "reta", "curvaLD", "recarga", "itens", "reta", "retaL", "pistoes", "arcos", "sE", "descida", "acel", "retaL", "salto", "retaL", "arcos", "curva45D", "itens", "reta", "arcos", "crista", "retaL", "curva45D", "chicane", "retaL", "reta", "curvaD", "retaL", "fendas", "itens", "reta", "sD", "retaL"]},
 {name="Nevasca",world=2,desc="Zigue-zague no meio da nevasca: chicanes em par, pistões e um grampo cego de branco.",pieces=["reta", "itens", "acel", "retaL", "sE", "sE", "sD", "sE", "reta", "sE", "retaL", "pistoes", "arcos", "itens", "arcos", "sD", "retaL", "reta", "grampoD", "retaL", "reta", "curvaE", "chicane", "reta", "chicane", "sE", "recarga", "itens", "reta", "curvaLD", "crista", "reta", "arcos", "itens", "curva45D", "retaL", "portoes", "reta", "curva45E", "lombadas", "reta", "sD", "descida", "itens", "retaL", "fendaE", "reta", "curvaD", "acel", "retaL", "recarga", "curvaLD", "retaL"]},
 {name="Catedral de Cristal",world=2,desc="Arcos, uma parede de gelo e um saca-rolha na nave da catedral.",pieces=["reta", "itens", "acel", "retaL", "curvaLE", "reta", "arcos", "arcos", "pareda", "arcos", "retaL", "reta", "curva45E", "itens", "recarga", "crista", "retaL", "pendulos", "itens", "reta", "curvaLD", "subida", "subida", "acel", "retaL", "parafuso", "curvaD", "reta", "arcos", "recarga", "arcos", "itens", "chicane", "retaL", "reta", "curvaD", "descida", "retaL", "portoes", "reta", "curva45D", "reta", "itens", "arcos", "retaL", "fendas", "arcos", "curva45E", "recarga", "reta", "curva45E", "retaL"]},
 {name="Pico Boreal",world=2,desc="Suba a serra em cotovelos, salte do cume e despenque em cascata até o vale.",pieces=["reta", "itens", "acel", "retaL", "reta", "arcos", "curvaoD", "recarga", "itens", "subida", "reta", "grampoD", "reta", "subida", "reta", "grampoE", "reta", "subida", "reta", "grampoD", "crista", "curva45D", "itens", "reta", "recarga", "acel", "retaL", "saltoG", "retaL", "cascata", "arcos", "curva45E", "reta", "itens", "retaL", "pistoes", "arcos", "curva45E", "descida", "descida", "chicane", "reta", "arcos", "curva45E", "subida", "ponteSG", "itens", "recarga", "curvaE", "retaL", "pendulos", "itens", "reta", "curva45D", "retaL", "fendaD", "arcos", "curvaoE", "acel", "retaL", "arcos", "curva45E", "retaL"]},
 {name="Estação Zênite",world=3,desc="A oitava no ar: meio looping, meia torção e a volta para casa por cima do ponto de partida.",pieces=["reta", "itens", "acel", "retaL", "oitava", "retaL", "retaL", "reta", "curva45D", "itens", "serpentina", "reta", "curvaoE", "ponteSG", "itens", "reta", "curvaLD", "recarga", "reta", "arcos", "reta", "curvaLD", "itens", "acel", "retaL", "salto", "retaL", "curvaoD", "retaL", "portoes", "recarga", "curva45D", "bifurca", "itens", "reta", "curvaLE", "retaL"]},
 {name="Cinturão de Ferro",world=3,desc="Portões, pistões e portões de novo: atravesse o cinturão e salte para o outro lado.",pieces=["reta", "itens", "acel", "retaL", "reta", "arcos", "curva45E", "retaL", "portoes", "reta", "pistoes", "reta", "portoes", "reta", "curvaD", "itens", "reta", "salto", "retaL", "curva45D", "recarga", "itens", "curvaLD", "subida", "subida", "parafuso", "curvaLE", "itens", "retaL", "pendulos", "curvaoD", "mergulho", "itens", "reta", "sE", "arcos", "curva45D", "acel", "retaL", "saltoG", "retaL", "curvaoD", "itens", "retaL", "fendaE", "curvaoD", "descida", "recarga", "reta", "curva45D", "retaL"]},
 {name="Anéis de Aurora",world=3,desc="Dois loopings seguidos por dentro dos anéis de luz; depois ponte sem grade, tubo e salto duplo.",pieces=["reta", "itens", "acel", "retaL", "curva45D", "arcos", "looping", "retaL", "looping", "arcos", "reta", "arcos", "curva45D", "itens", "reta", "retaL", "ponteSG", "reta", "curva45D", "reta", "recarga", "reta", "curva45D", "tubo", "reta", "curvaoD", "itens", "acel", "retaL", "saltoD", "retaL", "curva45D", "reta", "curvaLE", "itens", "recarga", "reta", "curva45D", "retaL", "pendulos", "itens", "reta", "curvaLD", "retaL", "fendaD", "itens", "reta", "curvaLD", "recarga", "curvaoE", "retaL"]},
 {name="Pulsar",world=3,desc="Dois saltos duplos seguidos, no ritmo da estrela: turbo, voo, turbo, voo.",pieces=["reta", "itens", "acel", "retaL", "curvaLD", "reta", "acel", "retaL", "saltoD", "retaL", "saltoD", "retaL", "itens", "curvaLD", "arcos", "chicane", "reta", "curvaLD", "descida", "recarga", "parafuso", "reta", "curva45E", "reta", "itens", "reta", "retaL", "pistoes", "retaL", "curva45E", "acel", "retaL", "looping", "retaL", "itens", "curva45E", "curva45E", "retaL", "portoes", "curvaLE", "subida", "subida", "retaL", "fendas", "itens", "curvaLE", "acel", "retaL", "recarga", "reta", "curvaLD", "retaL"]},
 {name="Fim do Tempo",world=3,desc="Saca-rolha direto na ponte sem grade, oitava, espiral e looping. Daqui ninguém sai igual.",pieces=["reta", "itens", "acel", "retaL", "curvaLE", "parafuso", "ponteSG", "curvaLE", "itens", "acel", "retaL", "oitava", "retaL", "reta", "curva45E", "itens", "retaL", "pistoes", "reta", "curvaLE", "itens", "recarga", "espiralS", "arcos", "itens", "reta", "curvaE", "arcos", "saltoG", "retaL", "arcos", "curva45D", "descida", "itens", "acel", "retaL", "loopG", "retaL", "curvaE", "descida", "retaL", "pendulos", "reta", "curva45E", "chicane", "itens", "reta", "curva45D", "descida", "retaL", "fendas", "recarga", "curvaLE", "retaL"]},
 {name="Rio de Lava",antes="Primeira Corda",world=4,desc="A pista torce para um lado e destorce para o outro, por cima de um rio de lava.",pieces=["reta", "itens", "acel", "retaL", "curvaoE", "retaL", "reta", "corda", "reta", "curvaoE", "itens", "reta", "arcos", "arcos", "subida", "arcos", "curvaoE", "recarga", "reta", "retaL", "portoes", "itens", "curvaLE", "bifurca", "arcos", "curva45D", "itens", "descida", "acel", "retaL", "serpentina", "itens", "reta", "curvaLE", "retaL", "fendaD", "recarga", "reta", "curva45E", "retaL"]},
 {name="Vale do Enxofre",antes="Moinhos ao Sol",world=4,desc="Dois loopings que dobram a esquina no ar, entre gêiseres e terraços amarelos.",pieces=["reta", "itens", "acel", "retaL", "catavento", "retaL", "retaL", "reta", "curva45D", "itens", "retaL", "reta", "arcos", "ponteSG", "retaL", "reta", "curva45D", "recarga", "arcos", "retaL", "pendulos", "itens", "reta", "curva45D", "acel", "retaL", "catavento", "retaL", "reta", "arcos", "curvaoD", "itens", "lombadas", "curvaoE", "retaL", "fendas", "retaL", "curvaoD", "itens", "recarga", "curva45D", "retaL"]},
 {name="Garganta de Obsidiana",antes="Carrilhão",world=4,desc="De uma parede à outra, entre presas de vidro negro, pêndulos e portões.",pieces=["reta", "itens", "acel", "retaL", "recarga", "reta", "badalo", "reta", "arcos", "curvaoE", "itens", "retaL", "pendulos", "reta", "pendulos", "reta", "arcos", "curvaE", "recarga", "itens", "tunel", "tunel", "reta", "curvaoE", "acel", "retaL", "salto", "retaL", "reta", "arcos", "curva45D", "itens", "badalo", "retaL", "curvaoE", "retaL", "fendaE", "itens", "curvaLE", "retaL", "portoes", "retaL", "reta", "curva45E", "retaL"]},
 {name="Cidade-Forja",antes="Escapamento",world=4,desc="Degraus em zigue-zague entre altos-fornos e caldeirões de metal derretido.",pieces=["reta", "itens", "acel", "retaL", "curvaLE", "retaL", "reta", "escape", "itens", "reta", "retaL", "portoes", "reta", "pistoes", "itens", "reta", "curvaD", "recarga", "retaL", "reta", "grampoE", "reta", "escape", "retaL", "reta", "curvaLE", "itens", "acel", "retaL", "looping", "retaL", "itens", "reta", "curvaD", "subida", "subida", "chicane", "retaL", "curva45E", "itens", "retaL", "pendulos", "recarga", "reta", "curvaLE", "subida", "retaL", "fendaD", "itens", "curvaLE", "acel", "retaL", "curva45D", "retaL"]},
 {name="Coração de Fogo",antes="Meia-Noite",world=4,desc="No centro do vulcão, a pista do avesso: reta de cabeça para baixo, parede e espiral.",pieces=["reta", "itens", "acel", "retaL", "avesso", "reta", "curvaE", "reta", "itens", "acel", "retaL", "saltoG", "retaL", "curva45D", "itens", "badalo", "itens", "recarga", "curva45E", "retaL", "pistoes", "reta", "curvaoE", "subida", "subida", "espiralS", "arcos", "itens", "reta", "curvaE", "reta", "acel", "retaL", "catavento", "retaL", "curva45E", "escape", "itens", "curva45E", "arcos", "retaL", "pendulos", "reta", "curva45D", "avesso", "curva45E", "itens", "recarga", "reta", "retaL", "fendas", "itens", "curvaLE", "retaL"]}
]

# ---------- cenário (trackDecor), quadro da pista (fr), obstáculos (obsState), hash ----------
static func trackDecor(T: TrackT) -> TrackT:
	var cx: float = (T.box[0] + T.box[1]) / 2; var cz: float = (T.box[2] + T.box[3]) / 2
	var rad: float = maxf(T.box[1] - T.box[0], T.box[3] - T.box[2]) / 2 + 900; var gy := T.minY - 24
	T.mount = []
	var s := [7]
	var rnd := func() -> float:
		s[0] = (s[0] * 9301 + 49297) % 233280; return s[0] / 233280.0
	for i in 64:
		var a := i / 64.0 * PI * 2
		T.mount.append(Vector3(cx + cos(a) * rad, gy + 40 + rnd.call() * 240 * (.4 + .6 * absf(sin(a * 3))), cz + sin(a) * rad))
	T.towers = []
	var s2 := [11]
	var rn := func() -> float:
		s2[0] = (s2[0] * 9301 + 49297) % 233280; return s2[0] / 233280.0
	var ex := 700.0
	for k in 110:
		var x: float = T.box[0] - ex + rn.call() * (T.box[1] - T.box[0] + 2 * ex)
		var z: float = T.box[2] - ex + rn.call() * (T.box[3] - T.box[2] + 2 * ex)
		var w: float = 6 + rn.call() * 18; var h: float = 30 + rn.call() * rn.call() * 300; var ph: float = rn.call() * 6
		var okk := true
		var i := 0
		while i < T.N:
			var dx := T.P[i].x - x; var dz := T.P[i].z - z
			if dx * dx + dz * dz < (w * 1.42 + T.W[i] / 2 + 16) * (w * 1.42 + T.W[i] / 2 + 16): okk = false; break
			i += 5
		if okk: T.towers.append({x=x, z=z, w=w, h=h, ph=ph})
	# minimapa
	var w: float = T.box[1] - T.box[0]; var h: float = T.box[3] - T.box[2]; var sc := 1.0 / maxf(maxf(w, h), 1)
	T.mini = PackedVector2Array()
	var i := 0
	while i < T.N:
		T.mini.append(Vector2((T.P[i].x - T.box[0]) * sc - w * sc / 2, (T.P[i].z - T.box[2]) * sc - h * sc / 2)); i += 3
	T.msc = sc
	return T

## quadro da pista na distância s (o retorno de fr(T,s) do JS)
class Fm extends RefCounted:
	var i: int; var p: Vector3; var F: Vector3; var U: Vector3; var R: Vector3
	var w: float; var gap: int; var boost: int; var k: float; var b: float; var fl: int

static func fr(T: TrackT, s: float) -> Fm:
	var L := T.L; s = fmod(fmod(s, L) + L, L)
	var x := s / T.ds; var i := int(floor(x)); var f := x - i; i %= T.N
	var j := (i + 1) % T.N
	var o := Fm.new(); o.i = i
	o.p = T.P[i].lerp(T.P[j], f); o.F = vnorm(T.F[i].lerp(T.F[j], f)); o.U = vnorm(T.U[i].lerp(T.U[j], f)); o.R = vnorm(T.R[i].lerp(T.R[j], f))
	o.w = T.W[i] + (T.W[j] - T.W[i]) * f
	var n := i if f < .5 else j
	o.gap = T.gap[n]; o.boost = T.boost[i]; o.k = T.K[i]; o.b = T.B[i]; o.fl = T.fl[n]
	return o

## a fenda mais perto de quem está em d
static func slotC(o: Dictionary, d: float) -> float: return o.c if absf(o.c - d) <= absf(o.c2 - d) else o.c2
static func obsState(ob: Dictionary, t: float, w: float) -> Dictionary:
	if ob.type == 'slot':      # duas fendas por parede (22/12/2026): a segunda fica do outro lado
		var c1: float = (ob.fix * .85 if ob.fix else sin(ob.ph * 2.7 + 1)) * (w / 2 - 12); var sg := 1.0 if c1 >= 0 else -1.0
		return {c=c1, c2=(-c1 if absf(c1) >= 8 else maxf(-w / 2 + 6, c1 - 16) if sg > 0 else minf(w / 2 - 6, c1 + 16)), hw=3.4}
	if ob.type == 'gate':
		var hw := minf(6, w * .17); return {c=sin(t * .8 + ob.ph) * (w / 2 - hw - 1), hw=hw}
	if ob.type == 'pend': return {c=sin(t * 1.7 + ob.ph) * (w / 2 - 4)}
	var ext := maxf(0, sin(t * 1.6 + ob.ph)) * (w * .60)      # avança até passar do meio da pista (23/12/2026: era .32)
	return {face=ob.side * (w / 2 - ext), ext=ext}

static func thash(t: String) -> String:
	var h := 5381
	for ch in _codes(t):
		h = ((h << 5) + h + ch) & 0xFFFFFFFF
	# (h>>>0).toString(36)
	var digits := "0123456789abcdefghijklmnopqrstuvwxyz"; var out := ""
	if h == 0: return "0"
	while h > 0:
		out = digits[h % 36] + out; h /= 36
	return out

static func _codes(t: String) -> PackedInt32Array:
	# charCodeAt: unidades UTF-16
	var b := t.to_utf16_buffer(); var o := PackedInt32Array()
	for i in range(0, b.size(), 2): o.append(b[i] | (b[i + 1] << 8))
	return o
