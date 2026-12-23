shader_type canvas_item;
// Céu de cada pista, pintado UMA vez numa textura panorâmica (equirretangular) quando a pista carrega; durante a
// corrida a GPU só lê a textura. temas: 0 metrópole · 1 cânion em brasa · 2 selva bioluminescente · 3 abismo · 4 tempestade
// 8 mar de nuvens com cúmulos · 5 fundo do mar · 6 noite polar · 7 espaço (esfera inteira, com planeta embaixo se low > 0)
render_mode unshaded;
uniform int theme = 0;
uniform vec3 horizon = vec3(0.25, 0.08, 0.4);
uniform vec3 zenith = vec3(0.02, 0.01, 0.06);
uniform vec3 ca = vec3(1.0, 0.2, 0.6);
uniform vec3 cb = vec3(0.3, 0.4, 1.0);
uniform vec3 astro = vec3(0.56, 0.3, -0.8);
uniform float v1 = 0.5;             // variação do lugar: mar = claridade da superfície · gelo = força da aurora · espaço = densidade da nebulosa
uniform float low = 0.0;            // espaço: planeta embaixo da pista (altura do horizonte dele, 0 = não há)
uniform vec3 astro_col = vec3(1.0, 0.5, 0.3);

float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
	vec3 i = floor(p), f = fract(p); vec3 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), u.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), u.x), u.y),
		mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), u.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), u.x), u.y), u.z);
}
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 4.1); a *= 0.5; } return s; }

void fragment() {
	float az = (UV.x - 0.5) * 6.2831853; float el = (0.5 - UV.y) * 3.14159265;
	vec3 d = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el));
	float y = max(d.y, 0.0);
	vec3 c = mix(horizon, zenith, pow(smoothstep(0.0, 0.75, y), 0.55));
	vec3 w = vec3(fbm(d * 2.0 + 3.0), fbm(d * 2.0 + 11.0), fbm(d * 2.0 + 23.0)) - 0.5;
	float n = fbm(d * 2.6 + w * 2.2);
	float m = fbm(d * 5.5 - w * 1.6 + 7.0);
	float toA = max(dot(d, normalize(astro)), 0.0);
	if (theme == 0) {                      // faixa galáctica magenta/azul
		float b = dot(d, normalize(vec3(0.35, 0.75, 0.55)));
		float band = exp(-b * b * 7.0);
		vec3 g = mix(cb, ca, smoothstep(0.38, 0.62, m));
		c += g * band * (0.12 + 0.95 * smoothstep(0.38, 0.72, n)) * 0.62;
		c *= 1.0 - 0.5 * band * smoothstep(0.5, 0.62, m) * smoothstep(0.55, 0.45, n);
	} else if (theme == 1) {               // poeira em camadas iluminada pelo sol
		float lay = fbm(vec3(d.x * 1.6, d.y * 9.0, d.z * 1.6) + w);
		float hz = exp(-y * 3.2);
		c += mix(ca, vec3(1.0, 0.75, 0.4), pow(toA, 6.0)) * smoothstep(0.42, 0.75, lay) * (0.12 + 0.75 * hz) * (0.35 + 0.65 * pow(toA, 2.0));
		c += cb * smoothstep(0.55, 0.8, n) * 0.22 * (1.0 - hz);
	} else if (theme == 2) {               // cortinas de aurora
		for (int k = 0; k < 3; k++) {
			float fk = float(k);
			float a = az * (1.0 + fk) + w.x * 5.0 + fk * 2.1;
			float base = 0.16 + 0.12 * fk + 0.09 * sin(a) + 0.05 * sin(a * 2.7 + 1.0);
			float h = d.y - base;
			float ray = 0.55 + 0.45 * noise(vec3(az * 26.0, fk * 9.0, 1.0));
			float cur = h > 0.0 ? exp(-h * (5.5 - fk)) : exp(h * 60.0);
			c += mix(ca, cb, clamp(h * 3.2, 0.0, 1.0)) * cur * ray * (0.42 - 0.1 * fk) * smoothstep(0.25, 0.6, n);
		}
	} else if (theme == 3) {               // gás frio girando em volta do buraco negro
		vec3 ax = normalize(astro);
		float r = acos(clamp(dot(d, ax), -1.0, 1.0));
		vec3 u = normalize(cross(ax, vec3(0, 1, 0))); vec3 v = cross(u, ax);
		float th = atan(dot(d, v), dot(d, u)) + 1.7 / (r + 0.18);
		float sp = fbm(vec3(cos(th), sin(th), r * 2.6) * 2.4 + w * 0.7);
		c += mix(ca, cb, smoothstep(0.2, 1.3, r)) * smoothstep(0.42, 0.75, sp) * exp(-r * 0.85) * 0.95;
	} else if (theme == 5) {               // água: superfície clara no alto, feixes de luz descendo
		float up = smoothstep(0.05, 1.0, d.y);
		c = mix(horizon, zenith, smoothstep(0.0, 0.55, d.y));
		vec2 q = d.xz / max(d.y + 0.12, 0.12) * 3.0;
		float ca1 = noise(vec3(q * 2.2 + w.xy * 2.0, 1.0)); float ca2 = noise(vec3(q * 2.2 - w.yz * 2.0, 5.0));
		float web = pow(1.0 - abs(ca1 - ca2), 14.0);
		c += cb * (pow(up, 2.2) * 0.75 + web * smoothstep(0.25, 0.9, d.y) * 0.55) * v1;
		float beam = pow(noise(vec3(az * 7.0, 2.0, 3.0)) * 0.6 + noise(vec3(az * 19.0, 7.0, 1.0)) * 0.4, 3.2);
		c += mix(ca, cb, 0.6) * beam * smoothstep(0.02, 0.5, d.y) * 1.5 * v1;
		c += ca * smoothstep(0.5, 0.8, n) * 0.22;
	} else if (theme == 6) {               // noite polar: véus largos de aurora e nuvem baixa de neve
		float cl = fbm(vec3(d.x * 2.0, d.y * 6.0, d.z * 2.0) + w * 1.4);
		c += horizon * smoothstep(0.45, 0.75, cl) * exp(-y * 3.0) * 0.9;
		for (int k = 0; k < 4; k++) {
			float fk = float(k); float a = az * (2.0 + fk) + w.z * 7.0 + fk * 1.7;
			float h = d.y - (0.22 + 0.13 * fk + 0.11 * sin(a) + 0.04 * sin(a * 3.1));
			float ray = 0.35 + 0.65 * noise(vec3(az * 44.0, fk * 5.0, 2.0));
			c += mix(ca, cb, clamp(h * 2.6, 0.0, 1.0)) * (h > 0.0 ? exp(-h * 4.6) : exp(h * 70.0)) * ray * v1 * (0.62 - 0.12 * fk);
		}
	} else if (theme == 7) {               // espaço: nebulosa em toda a esfera
		c = zenith;
		float dn = smoothstep(0.62 - 0.25 * v1, 0.85 - 0.15 * v1, n + 0.25 * m);
		c += mix(ca, cb, smoothstep(0.38, 0.62, m)) * dn * 0.62;
		c += horizon * smoothstep(0.35, 0.7, fbm(d * 1.4 - w)) * 0.6;
		c *= 1.0 - 0.75 * smoothstep(0.52, 0.66, fbm(d * 3.6 + w * 3.0 + 40.0)) * dn;
		vec3 sp = floor(d * 190.0); float h1 = hash(sp);
		c += vec3(0.8, 0.88, 1.0) * step(0.9975, h1) * smoothstep(0.75, 0.1, length(fract(d * 190.0) - 0.5) * 1.6) * (0.3 + 0.7 * hash(sp + 3.0));
		if (low > 0.0) {                    // planeta sob a pista: mares, continentes, luzes de cidade e atmosfera
			float t = -d.y - low;
			if (t > 0.0) {
				vec3 g = vec3(d.x, 0.0, d.z) / max(-d.y, 0.05) * 1.6;
				float la = fbm(g * 1.5 + 9.0); float nu = fbm(g * 3.1 + 2.0 + w);
				vec3 pl = mix(ca * 0.10, cb * 0.22, smoothstep(0.47, 0.52, la));
				pl += vec3(1.0, 0.72, 0.35) * step(0.93, hash(floor(g * 34.0))) * smoothstep(0.5, 0.56, la) * 0.6;
				pl = mix(pl, vec3(0.45, 0.55, 0.7) * 0.6, smoothstep(0.5, 0.75, nu) * 0.7);
				c = mix(pl, cb, exp(-t * 26.0) * 0.75);
			} else c += cb * exp(t * 30.0) * 0.65;
		}
	} else if (theme == 8) {               // Relojoaria do Céu: torres de cúmulos em planos, com a crista acesa pelo lado do astro
		c = mix(horizon, zenith, pow(smoothstep(0.0, 0.62, d.y), 0.75));
		vec2 q = d.xz / (max(d.y, 0.0) + 0.22);          // véu fino no alto
		float ci = noise(vec3(q.x * 1.1 + w.x * 2.0, q.y * 5.0, 4.0)) * 0.6 + noise(vec3(q.x * 3.1, q.y * 13.0 + w.y * 3.0, 9.0)) * 0.4;
		c = mix(c, cb, smoothstep(0.48, 0.82, ci) * smoothstep(0.12, 0.4, d.y) * 0.30);
		vec3 A = normalize(astro); vec3 dh = normalize(vec3(d.x, 0.0001, d.z));
		for (int k = 0; k < 3; k++) {
			float fk = float(k); vec3 s = dh * (2.1 + fk * 1.5) + fk * 17.3;
			float big = fbm(s); float top = (0.30 - 0.085 * fk) * v1 * smoothstep(0.34, 0.66, big) + 0.035;
			vec3 b = vec3(dh.x, d.y * 1.5, dh.z) * (7.0 + 5.0 * fk) + fk * 5.0;
			float puff = 1.0 - abs(noise(b) * 2.0 - 1.0); puff = puff * 0.65 + (1.0 - abs(noise(b * 2.2 + 3.0) * 2.0 - 1.0)) * 0.35;
			float h = top + (puff - 0.55) * (0.11 - 0.022 * fk) - d.y;
			float m2 = smoothstep(0.0, 0.007, h);
			float side = 0.45 + 0.55 * max(dot(dh, normalize(vec3(A.x, 0.0001, A.z))), 0.0);
			float lit = clamp(0.95 - h * 5.5, 0.0, 1.0) * (0.35 + 0.65 * smoothstep(0.3, 0.8, puff)) * side + exp(-h * 90.0) * 0.45 * side;
			vec3 cc = mix(ca, cb, clamp(lit, 0.0, 1.0)); cc = mix(cc, horizon, 0.50 - 0.2 * fk);
			c = mix(c, cc, m2);
		}
	} else {                               // nuvens de tempestade iluminadas por dentro
		float cl = smoothstep(0.35, 0.7, n);
		c = mix(c, zenith * 0.6, cl * 0.5);
		float rim = smoothstep(0.44, 0.52, n) * (1.0 - smoothstep(0.52, 0.64, n));
		c += mix(ca, cb, smoothstep(0.4, 0.6, m)) * (rim * 0.5 + cl * smoothstep(0.5, 0.7, m) * 0.35);
	}
	c += astro_col * (pow(toA, 40.0) * 0.30 + pow(toA, 7.0) * 0.16) * (theme > 4 ? 0.6 : 1.0);
	// horizonte limpo: tudo se dissolve na bruma, da mesma cor do chão ao longe
	if (theme != 7) c = mix(horizon, c, smoothstep(-0.005, 0.13, d.y));
	c += (hash(vec3(FRAGCOORD.xy, 1.0)) - 0.5) / 110.0;     // pontilhado: evita faixas nos degradês escuros
	COLOR = vec4(clamp(c, 0.0, 0.82), 1.0);
}
