shader_type canvas_item;
// Fundo de arte por zona (dono: ARTE / game/bg.gd). Roda numa SubViewport pequena atrás do Stage e é
// ampliado com filtro linear: só formas grandes e suaves (céu em gradiente, planeta com atmosfera,
// estrela com coroa, nebulosas, névoa do cânion). Linhas nítidas ficam no bg.gd, em resolução cheia.
// Regra de leitura: bordas e alto da tela vivos, corredor central (onde a ação acontece) mais calmo,
// e nunca mais claro que ~0,45 (tiros e inimigos sempre mandam; abaixo do limiar do bloom).
render_mode unshaded;

uniform int zone_a = 0;            // zona atual (0 Órbita, 1 Asteroides, 2 Nebulosa, 3 Cânion)
uniform int zone_b = 0;            // zona anterior (cruzamento)
uniform float mixz = 1.0;          // 1 = só zone_a
uniform vec2 offs = vec2(0.0);     // rolagem (unidades de ruído)
uniform float aspect = 1.78;
uniform int octaves = 4;           // 0 = sem ruído (nível leve)
uniform float warp = 1.0;
uniform float flash = 0.0;
uniform vec2 flash_at = vec2(0.5, 0.3);
uniform float gain = 1.0;          // intensidade geral
// Órbita: planeta grande (uv: x em unidades de altura) — alinhado com a malha de arame do bg.gd
uniform vec3 pl = vec3(0.1, 0.3, 0.3);      // x, y, raio (x e raio em unidades de altura da tela)
uniform vec3 pl_col = vec3(0.16, 0.95, 1.0);
uniform vec3 pl_l = vec3(0.75, -0.55, 0.45);   // direção da luz no planeta (normalizada)
// Asteroides: estrela
uniform vec3 sun = vec3(1.4, 0.18, 0.12);   // x, y, raio
// Cânion: rio (x do meio em uv por linha é aproximado por 3 amostras)
uniform vec3 riv = vec3(0.5, 0.5, 0.5);     // meio em y=0, y=0.5, y=1 (uv.x)

float hash(vec2 p) {
	p = fract(p * vec2(0.1031, 0.1030));
	p += dot(p, p.yx + 33.33);
	return fract((p.x + p.y) * p.x);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
			   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
	if (octaves <= 0) return 0.5;
	float s = 0.0, a = 0.5, t = 0.0;
	for (int i = 0; i < 6; i++) {
		if (i >= octaves) break;
		s += a * noise(p);
		t += a;
		p = p * 2.03 + vec2(1.7, 9.2);
		a *= 0.5;
	}
	// normalizado para a faixa do fbm de 5 oitavas (0..0,97): com menos oitavas (níveis mais leves)
	// as nuvens têm a mesma densidade e o mesmo brilho, só menos detalhe fino
	return (s - 0.5 * t) * (0.97 / t) + 0.485;
}

// máscara do corredor: 0,3 no centro/baixo, 1 nas bordas e no alto
float edge_mask(vec2 uv) {
	float sx = abs(uv.x - 0.5) * 2.0;                       // 0 centro .. 1 borda
	float side = smoothstep(0.25, 0.95, sx);
	float top = smoothstep(0.55, 0.0, uv.y);
	return mix(0.42, 1.0, clamp(max(side, top * 0.75), 0.0, 1.0));
}

vec3 orbit(vec2 uv, vec2 q) {
	// céu: índigo profundo no alto, quase preto azulado embaixo, com faixa galáctica diagonal magenta/azul
	vec3 c = mix(vec3(0.045, 0.012, 0.11), vec3(0.004, 0.008, 0.03), smoothstep(0.0, 1.0, uv.y));
	float d = (q.x * 0.55 + q.y) - 0.55 - 0.12 * sin(q.x * 1.3);
	float band = exp(-d * d * 9.0);
	float n = fbm(q * 2.4 + offs * 0.6);
	float n2 = fbm(q * 5.0 - offs * 0.3 + 3.0);
	vec3 gal = mix(vec3(0.35, 0.10, 0.75), vec3(1.0, 0.18, 0.62), smoothstep(0.35, 0.7, n2));
	c += gal * band * (0.3 + 0.7 * smoothstep(0.3, 0.75, n)) * 0.85;
	// poeira estelar fina na faixa
	c += vec3(0.6, 0.8, 1.0) * band * smoothstep(0.7, 0.9, n2) * 0.45;
	// planeta: disco com terminador, atmosfera em cor viva e "luz de borda"
	vec2 pc = pl.xy; float pr = pl.z;
	vec2 dv = q - pc;
	float r = length(dv);
	vec3 L = pl_l;
	if (r < pr) {
		float z = sqrt(max(0.0, pr * pr - r * r)) / pr;
		vec3 N = vec3(dv / pr, z);
		float lit = clamp(dot(N, L), 0.0, 1.0);
		// faixas de nuvem do planeta gigante
		float lat = dv.y / pr;
		float bands = 0.5 + 0.5 * sin(lat * 18.0 + fbm(vec2(lat * 6.0, dv.x / pr * 2.0 + offs.x)) * 4.0);
		vec3 night = vec3(0.03, 0.01, 0.08) + vec3(0.25, 0.04, 0.3) * pow(1.0 - z, 2.0);
		vec3 surf = mix(night, pl_col * (0.45 + 0.5 * bands), smoothstep(0.0, 0.9, lit));
		c = surf;
		float rim = pow(1.0 - z, 3.0);
		c += mix(vec3(1.0, 0.25, 0.7), pl_col, lit) * rim * 0.9;
	} else {
		float h = r - pr;
		float atm = exp(-h / (pr * 0.05)) * 0.8 + exp(-h / (pr * 0.4)) * 0.25;
		float side = clamp(dot(normalize(vec3(dv, 0.0)), L) * 0.6 + 0.55, 0.15, 1.0);
		c += pl_col * atm * side;
	}
	// clarão do "sol" fora da tela, à direita no alto (contraluz magenta)
	vec2 sp = vec2(aspect * 1.08, -0.08);
	float sd = length(q - sp);
	c += vec3(1.0, 0.25, 0.65) * exp(-sd * 2.2) * 0.5;
	return c;
}

vec3 belt(vec2 uv, vec2 q) {
	// céu brasa: marrom-vinho profundo, com faixa de poeira diagonal laranja e sombras azul-petróleo
	vec3 c = mix(vec3(0.07, 0.018, 0.02), vec3(0.012, 0.006, 0.012), smoothstep(0.0, 1.0, uv.y));
	vec2 sp = sun.xy; float sr = sun.z;
	float sd = length(q - sp);
	// estrela anã gigante: núcleo, coroa e raios
	float core = smoothstep(sr, sr * 0.92, sd);
	float cor = exp(-(sd - sr) / (sr * 0.9)) * step(sr, sd);
	vec2 dv = q - sp;
	float ang = atan(dv.y, dv.x);
	float rays = 0.55 + 0.45 * sin(ang * 13.0 + fbm(vec2(ang * 3.0, offs.y * 0.3)) * 6.0);
	c += vec3(1.0, 0.82, 0.45) * core * 0.6;
	c += vec3(1.0, 0.45, 0.12) * cor * (0.55 + 0.25 * rays);
	c += vec3(1.0, 0.3, 0.1) * exp(-sd * 1.6) * 0.18;
	// poeira em faixas diagonais iluminadas pela estrela
	float d = q.y + q.x * 0.35;
	float n = fbm(vec2(d * 3.0, q.x * 0.6) + offs * vec2(0.2, 1.0));
	float n2 = fbm(q * 3.5 + offs * 0.8 + 11.0);
	float dust = smoothstep(0.42, 0.78, n) * (0.5 + 0.5 * n2);
	float toSun = exp(-sd * 0.9);
	vec3 hot = mix(vec3(0.9, 0.32, 0.08), vec3(1.0, 0.7, 0.3), toSun);
	c += hot * dust * (0.5 + 0.6 * toSun);
	// do lado oposto à estrela, a poeira reflete o céu frio (contraste azul-petróleo/violeta)
	c += vec3(0.1, 0.35, 0.55) * dust * smoothstep(0.6, 1.6, sd) * 0.35;
	// halo quente que vem do lado da estrela pelo alto da tela
	c += vec3(0.6, 0.16, 0.05) * exp(-abs(q.x - sp.x) * 1.1) * smoothstep(0.9, 0.0, uv.y) * 0.35;
	// sombras frias (contraste): bolsões azul-petróleo onde não há poeira
	c += vec3(0.0, 0.4, 0.5) * smoothstep(0.55, 0.25, n) * smoothstep(0.4, 0.75, n2) * 0.22;
	return c;
}

vec3 nebula(vec2 uv, vec2 q) {
	vec3 c = mix(vec3(0.03, 0.006, 0.06), vec3(0.006, 0.01, 0.025), uv.y);
	vec2 p = q * 1.8 + offs;
	vec2 w = vec2(0.0);
	if (warp > 0.0) w = vec2(fbm(p * 0.7 + vec2(0.0, TIME * 0.02)), fbm(p * 0.7 + vec2(5.2, 1.3))) * 1.8 * warp;
	float n = fbm(p + w);
	float m = fbm(p * 1.6 - w * 0.6 + 7.0);
	vec3 A = vec3(0.62, 0.18, 1.0);   // violeta
	vec3 B = vec3(0.0, 1.0, 0.72);    // água-marinha
	vec3 Cc = vec3(1.0, 0.2, 0.55);   // rosa quente (destaque)
	vec3 g = mix(A, B, smoothstep(0.35, 0.68, m));
	g = mix(g, Cc, smoothstep(0.62, 0.78, n) * 0.7);
	float dens = smoothstep(0.38, 0.75, n);
	float rim = smoothstep(0.42, 0.5, n) * (1.0 - smoothstep(0.5, 0.66, n));
	c += g * (dens * 0.55 + rim * 0.5);
	// "pilares": colunas escuras recortadas contra o gás
	float pil = smoothstep(0.62, 0.7, fbm(vec2(q.x * 3.0, q.y * 0.8 + offs.y * 0.5) + 4.0));
	c *= 1.0 - pil * 0.55;
	c += g * pil * rim * 0.4;
	if (flash > 0.0) {
		float fd = length((uv - flash_at) * vec2(aspect, 1.0));
		c += vec3(0.85, 0.75, 1.0) * flash * (0.25 + dens) * exp(-fd * 2.0);
	}
	return c;
}

vec3 canyon(vec2 uv, vec2 q) {
	// terreno visto de cima: verde-musgo escuro, planaltos com névoa, rio azul elétrico no meio
	vec3 c = vec3(0.006, 0.022, 0.012);
	float n = fbm(q * 2.2 + offs);
	float n2 = fbm(q * 4.0 + offs * 1.0 + 5.0);
	c += vec3(0.1, 0.55, 0.16) * smoothstep(0.3, 0.8, n) * 0.9;
	c += vec3(0.0, 0.12, 0.1) * (1.0 - smoothstep(0.2, 0.5, n)) * 0.6;
	// fendas magenta (lava fria / minério) — o destaque de contraste da zona
	float crack = smoothstep(0.045, 0.0, abs(n2 - 0.5)) * smoothstep(0.4, 0.65, n);
	c += vec3(1.0, 0.18, 0.7) * crack * 0.75;
	// brilho do rio
	float rx = uv.y < 0.5 ? mix(riv.x, riv.y, uv.y * 2.0) : mix(riv.y, riv.z, uv.y * 2.0 - 1.0);
	float dx = abs(uv.x - rx) * aspect;
	c += vec3(0.1, 0.65, 1.0) * exp(-dx * 3.0) * 0.4;
	// sol baixo varrendo o vale (luz rasante quente no alto)
	c += vec3(0.9, 0.95, 0.4) * smoothstep(0.35, 0.0, uv.y) * 0.12;
	return c;
}

vec3 scene(int z, vec2 uv, vec2 q) {
	if (z == 0) return orbit(uv, q);
	if (z == 1) return belt(uv, q);
	if (z == 2) return nebula(uv, q);
	return canyon(uv, q);
}

void fragment() {
	vec2 uv = UV;
	vec2 q = vec2(uv.x * aspect, uv.y);
	vec3 c = scene(zone_a, uv, q);
	if (mixz < 0.999) c = mix(scene(zone_b, uv, q), c, mixz);
	float m = edge_mask(uv);
	c *= m * gain;
	// vinheta leve nos cantos de baixo (o jogador fica embaixo)
	c = min(c, vec3(0.62));
	COLOR = vec4(c, 1.0);
}
