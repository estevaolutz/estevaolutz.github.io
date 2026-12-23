shader_type spatial;
// Interior da cabine (visão de dentro). UV2.x = material: 0 fibra pintada, 1 metal escovado, 2 filete aceso na cor da nave,
// 3 vidro das telas, 4 couro do painel, 5 pintura na cor da nave, 6 tecla acesa, 7 borracha. COLOR.r = oclusão, COLOR.g = sorteio da tecla.
// UV = medidas da peça em centímetros da cabine. A luz é a do lugar (astro e céu) e gira de verdade nos loopings.
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 col : source_color = vec3(0.6, 1.0, 0.23);
uniform vec3 key_dir = vec3(0.5, 0.6, -0.4);
uniform vec3 key_col : source_color = vec3(1.0, 0.6, 0.5);
uniform vec3 sky_col : source_color = vec3(0.25, 0.08, 0.4);
uniform vec3 pass_col : source_color = vec3(1.0, 0.2, 0.5);
uniform float pass_z = 0.5;     // faixa de luz da pista que corre de frente para trás
uniform float pass_k = 0.0;
uniform vec3 alarm = vec3(0.0); // míssil, energia no fim, turbo
uniform float now = 0.0;
varying vec3 wn;
varying vec3 wp;
varying vec3 lp;
varying flat float kind;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void vertex() { wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; lp = VERTEX; kind = UV2.x; }
void fragment() {
	vec3 N = normalize(wn); vec3 V = normalize(CAMERA_POSITION_WORLD - wp);
	if (dot(N, V) < 0.0) N = -N;
	vec3 L = normalize(key_dir); vec3 R = reflect(-V, N);
	float ao = COLOR.r; float dl = clamp(dot(N, L), 0.0, 1.0); float up = N.y * 0.5 + 0.5;
	float nv = clamp(dot(N, V), 0.0, 1.0); float fr = pow(1.0 - nv, 4.0);
	int k = int(kind + 0.5);
	vec3 alb = mix(vec3(0.17, 0.165, 0.225), col, 0.05); float gl = 0.5; float pw = 26.0; vec3 em = vec3(0.0);
	if (k == 0) { // trama de fibra bem discreta
		vec2 w = UV * 2.2; float t = step(0.5, fract((floor(w.x) + floor(w.y)) * 0.5)); float fw = clamp(1.0 - length(fwidth(w)) * 1.6, 0.0, 1.0);
		alb *= 1.0 + (t - 0.5) * 0.28 * fw;
	} else if (k == 1) { float b = h21(vec2(floor(UV.y * 26.0), 3.0)); alb = vec3(0.46, 0.47, 0.55) * (0.93 + 0.12 * b); gl = 0.9; pw = 46.0; }
	else if (k == 2) { em = mix(col, vec3(1.0), 0.18); em *= 0.92 + 0.08 * sin(UV.x * 0.5 - now * 3.0); alb = vec3(0.0); }
	else if (k == 3) { alb = vec3(0.008, 0.012, 0.022); gl = 0.55; pw = 90.0; em = col * 0.018; }
	else if (k == 4) { // couro com costura
		float g = h21(floor(UV * 9.0)); alb = vec3(0.115, 0.10, 0.14) * (0.9 + 0.2 * g); gl = 0.3; pw = 10.0;
		float ln = abs(UV.y - 1.0); float st = step(ln, 0.07) * step(COLOR.g, 0.5) * step(0.35, fract(UV.x * 1.6)); em = col * st * 0.42;
	} else if (k == 5) { alb = col * 0.34; gl = 0.7; pw = 60.0; }
	else if (k == 6) { float q = COLOR.g; float on = step(0.32, fract(q * 7.3 + floor(now * (0.15 + q * 0.5)) * 0.37));
		vec3 c6 = q < 0.45 ? col : (q < 0.7 ? vec3(1.0, 0.72, 0.25) : (q < 0.88 ? vec3(0.45, 0.85, 1.0) : vec3(1.0, 0.3, 0.38)));
		em = c6 * mix(0.12, 0.78, on); alb = c6 * 0.1; }
	else if (k == 7) { alb = vec3(0.10, 0.098, 0.13); gl = 0.35; pw = 8.0; }
	vec3 amb = mix(vec3(0.13, 0.12, 0.17), sky_col + 0.16, up);
	vec3 c = alb * (amb * 1.7 + key_col * dl * 1.9) * ao;
	float sp = pow(clamp(dot(R, L), 0.0, 1.0), pw);
	c += key_col * sp * gl * 0.75 * ao;
	c += (sky_col * 0.8 + col * 0.25 + 0.05) * fr * gl * ao;
	// reflexo do horizonte: divide a peça em céu claro e chão escuro, como num metal de verdade
	c += (sky_col + key_col * 0.25) * smoothstep(-0.04, 0.10, R.y) * (1.0 - smoothstep(0.10, 0.75, R.y)) * gl * (k == 3 ? 0.06 : 0.26) * ao;
	// luz das telas batendo por baixo e a da pista passando
	c += col * (0.03 + 0.05 * (1.0 - up)) * ao * (k == 3 ? 0.1 : 0.6);
	float d = (-lp.z - pass_z) / 0.075; c += pass_col * exp(-d * d) * pass_k * (0.25 + gl) * (0.35 + 0.65 * nv) * ao * (k == 3 ? 0.25 : 0.55);
	c += alarm * (alb * 2.6 + 0.045 * gl) * ao;
	ALBEDO = min(c + em, vec3(1.0));
}
