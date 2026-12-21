shader_type canvas_item;
// Céu de cada pista, pintado UMA vez numa textura panorâmica (equirretangular) quando a pista carrega; durante a
// corrida a GPU só lê a textura. temas: 0 metrópole · 1 cânion em brasa · 2 selva bioluminescente · 3 abismo · 4 tempestade
render_mode unshaded;
uniform int theme = 0;
uniform vec3 horizon = vec3(0.25, 0.08, 0.4);
uniform vec3 zenith = vec3(0.02, 0.01, 0.06);
uniform vec3 ca = vec3(1.0, 0.2, 0.6);
uniform vec3 cb = vec3(0.3, 0.4, 1.0);
uniform vec3 astro = vec3(0.56, 0.3, -0.8);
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
	} else {                               // nuvens de tempestade iluminadas por dentro
		float cl = smoothstep(0.35, 0.7, n);
		c = mix(c, zenith * 0.6, cl * 0.5);
		float rim = smoothstep(0.44, 0.52, n) * (1.0 - smoothstep(0.52, 0.64, n));
		c += mix(ca, cb, smoothstep(0.4, 0.6, m)) * (rim * 0.5 + cl * smoothstep(0.5, 0.7, m) * 0.35);
	}
	c += astro_col * (pow(toA, 40.0) * 0.30 + pow(toA, 7.0) * 0.16);
	// horizonte limpo: tudo se dissolve na bruma, da mesma cor do chão ao longe
	c = mix(horizon, c, smoothstep(-0.005, 0.13, d.y));
	c += (hash(vec3(FRAGCOORD.xy, 1.0)) - 0.5) / 110.0;     // pontilhado: evita faixas nos degradês escuros
	COLOR = vec4(clamp(c, 0.0, 0.82), 1.0);
}
