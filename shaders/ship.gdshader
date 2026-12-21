shader_type spatial;
// Casco das naves: grafite escuro tingido pela cor do piloto, com luz de contorno (o "neon" agora mora nas arestas
// e na borda), brilho do astro da pista e cabine de vidro. UV.x = tipo (0 casco, 1 vidro, 2 faixa na cor, 3 metal claro)
// UV.y = metros ao longo do eixo (linhas de painel)
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 col : source_color = vec3(0.6, 1.0, 0.23);
uniform vec3 key_dir = vec3(0.5, 0.6, -0.4);
uniform vec3 key_col : source_color = vec3(1.0, 0.6, 0.5);
uniform vec3 sky_col : source_color = vec3(0.25, 0.08, 0.4);
uniform float now = 0.0;
uniform float flash = 0.0;           // clarão ao ser atingida
uniform float ghost = 0.0;
varying vec3 wn;
varying vec3 wp;
varying flat float kind;
void vertex() { wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; kind = UV.x; }
void fragment() {
	vec3 N = normalize(wn); vec3 V = normalize(CAMERA_POSITION_WORLD - wp);
	if (dot(N, V) < 0.0) N = -N;
	vec3 C = col; vec3 K = key_col; vec3 S = sky_col;
	vec3 L = normalize(key_dir);
	float dl = clamp(dot(N, L), 0.0, 1.0);
	float up = N.y * 0.5 + 0.5;
	float nv = clamp(dot(N, V), 0.0, 1.0);
	float fr = pow(1.0 - nv, 3.0);
	float sp = pow(clamp(dot(N, normalize(L + V)), 0.0, 1.0), 48.0);
	vec3 c;
	if (kind > 0.5 && kind < 1.5) {
		c = vec3(0.02, 0.07, 0.1) + S * 0.5 * up + vec3(0.55, 0.95, 1.0) * (fr * 0.9 + 0.08) + vec3(1.0) * sp * 0.9;
	} else {
		vec3 alb = kind > 2.5 ? vec3(0.42, 0.44, 0.52) : (kind > 1.5 ? C * 0.8 : mix(vec3(0.13, 0.12, 0.19), C, 0.2));
		c = alb * (0.35 + 0.35 * up * (S + 0.35) + K * dl * 0.85);
		float pn = smoothstep(0.06, 0.0, abs(fract(UV.y * 1.1) - 0.5) - 0.44 + 0.02);
		c *= mix(0.72, 1.0, pn);
		c += C * fr * 0.7 + K * sp * 0.55;
		if (kind > 1.5 && kind < 2.5) c += C * 0.28;
	}
	c = mix(c, vec3(1.0, 0.85, 0.8), flash);
	ALBEDO = (min(c, vec3(1.0)));
}
