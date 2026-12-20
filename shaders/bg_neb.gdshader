shader_type canvas_item;
// Fundo de cenário (dono: BG). Roda numa SubViewport pequena (≈ 1/6 da tela) e é ampliado com filtro
// linear: nuvens de gás suaves (ruído fbm com distorção de domínio), faixa de brilho no horizonte
// (travessia lateral) e clarão dos relâmpagos. Tudo escuro: o primeiro plano manda.
render_mode unshaded;

uniform vec3 col_a = vec3(0.77, 0.49, 1.0);   // cor principal do gás
uniform vec3 col_b = vec3(0.0, 1.0, 0.70);    // cor secundária
uniform float amount = 0.0;                   // intensidade das nuvens (0 = desligado)
uniform float dens = 0.5;                     // limiar das nuvens (maior = menos nuvem)
uniform vec2 offs = vec2(0.0);                // rolagem (unidades de ruído)
uniform float aspect = 1.78;
uniform float flash = 0.0;                    // clarão de relâmpago 0..1
uniform vec2 flash_at = vec2(0.5, 0.3);       // onde (uv)
uniform int octaves = 4;
uniform float warp = 1.0;                     // 0 = sem distorção de domínio (mais barato)
uniform vec3 hcol = vec3(0.0);                // brilho de horizonte (travessia)
uniform float hy = 0.62;                      // altura do horizonte (uv.y)
uniform float hamt = 0.0;
uniform vec3 base = vec3(0.0);                // tom de fundo (quase preto)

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
	float s = 0.0, a = 0.5;
	for (int i = 0; i < 6; i++) {
		if (i >= octaves) break;
		s += a * noise(p);
		p = p * 2.03 + vec2(1.7, 9.2);
		a *= 0.5;
	}
	return s;
}

void fragment() {
	vec2 uv = UV;
	vec3 c = base;
	if (amount > 0.001) {
		vec2 p = uv * vec2(aspect, 1.0) * 2.0 + offs;
		vec2 q = vec2(0.0);
		if (warp > 0.0) q = vec2(fbm(p * 0.8 + vec2(0.0, TIME * 0.015)), fbm(p * 0.8 + vec2(5.2, 1.3))) * 1.6 * warp;
		float n = fbm(p + q);
		float m = fbm(p * 1.7 - q * 0.5 + 7.0);
		float d = smoothstep(dens, dens + 0.35, n);
		vec3 g = mix(col_a, col_b, smoothstep(0.35, 0.7, m));
		// bordas mais claras (filamentos) e miolo mais escuro: lê como gás, não como mancha
		float edge = smoothstep(dens - 0.02, dens + 0.08, n) * (1.0 - smoothstep(dens + 0.08, dens + 0.3, n));
		c += g * (d * 0.75 + edge * 0.6) * amount;
		// clarão do relâmpago ilumina o gás perto dele
		if (flash > 0.0) {
			float fd = length((uv - flash_at) * vec2(aspect, 1.0));
			c += vec3(0.85, 0.78, 1.0) * flash * (0.25 + d) * exp(-fd * 2.2) * 0.9;
		}
	}
	if (hamt > 0.001) {
		float dy = uv.y - hy;
		float h = exp(-abs(dy) * (dy < 0.0 ? 7.0 : 16.0));
		c += hcol * h * hamt;
	}
	COLOR = vec4(c, 1.0);
}
