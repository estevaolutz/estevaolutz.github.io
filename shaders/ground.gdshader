shader_type spatial;
// Chão: grade de neon ondulante que acompanha a câmera, com pulsos de luz correndo e bruma no horizonte.
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 grid : source_color = vec3(0.3, 0.2, 0.7);
uniform vec3 base : source_color = vec3(0.02, 0.01, 0.05);
uniform vec3 horizon : source_color = vec3(0.25, 0.08, 0.4);
uniform vec3 pulse : source_color = vec3(1.0, 0.3, 0.7);
uniform int mode = 0;                // 0 grade · 1 leito do mar com cáusticas · 2 lençol de gelo rachado · 4 crosta de lava
uniform float now = 0.0;
uniform float ext = 1400.0;
uniform float st = 80.0;
uniform float gy = 0.0;
uniform float swell = 5.0;
uniform vec2 org = vec2(0.0);
uniform float scl = 1.0;
uniform int nw = 0;
uniform vec4 wv[4];
uniform vec4 wc[4];
varying vec3 wpos;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void vertex() {
	vec3 p = vec3(VERTEX.x * scl + org.x, gy, VERTEX.z * scl + org.y);
	float h = sin(p.x * 0.013 + now * 0.35) * cos(p.z * 0.011 - now * 0.27) + 0.5 * sin((p.x + p.z) * 0.021 + now * 0.5);
	p.y += h * swell - swell * 1.5;
	for (int i = 0; i < nw; i++) {
		float d = length(p - wv[i].xyz) - wv[i].w * 1.6;
		p.y += exp(-d * d / 500.0) * 7.0 * wc[i].w;
	}
	wpos = p; VERTEX = p;
}
float gl(float x, float w) {
	float a = fwidth(x); float d = abs(fract(x - 0.5) - 0.5);
	return smoothstep(w + a, w * 0.2, d) * clamp(w * 2.0 / a, 0.0, 1.0) + exp(-d * d * 900.0) * 0.22;
}
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
// distância até a borda da célula mais próxima (rachaduras)
vec2 cell(vec2 p) {
	vec2 n = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; float id = 0.0;
	for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
		vec2 g = vec2(float(i), float(j)); vec2 o = vec2(hash(n + g), hash(n + g + 17.0)) * 0.8 + 0.1; vec2 r = g + o - f; float d = dot(r, r);
		if (d < d1) { d2 = d1; d1 = d; id = hash(n + g + 5.0); } else if (d < d2) d2 = d;
	}
	return vec2(sqrt(d2) - sqrt(d1), id);
}
void fragment() {
	vec3 G = grid; vec3 HZ = horizon; vec3 P = pulse;
	vec2 q = wpos.xz / st;
	float dist = length(CAMERA_POSITION_WORLD.xz - wpos.xz);
	float fog = smoothstep(0.02, 0.62, dist / ext);
	float gx = gl(q.x, 0.012); float gz = gl(q.y, 0.012);
	vec3 c = base;
	c += G * max(gx, gz) * 0.75;
	// pulsos correndo pelas linhas
	float lx = floor(q.x + 0.5); float lz = floor(q.y + 0.5);
	float px = pow(fract(q.y * 0.13 + hash(vec2(lx, 3.0)) * 7.0 - now * (0.05 + 0.08 * hash(vec2(lx, 9.0)))), 22.0) * step(0.55, hash(vec2(lx, 1.0)));
	float pz = pow(fract(q.x * 0.13 + hash(vec2(5.0, lz)) * 7.0 + now * (0.05 + 0.08 * hash(vec2(8.0, lz)))), 22.0) * step(0.55, hash(vec2(2.0, lz)));
	c += P * (gx * px + gz * pz) * 1.4;
	if (mode == 1) {
		vec2 u = wpos.xz * 0.030; float t = now * 0.45;
		float n1 = vnoise(u + vec2(t, t * 0.6)); float n2 = vnoise(u * 1.07 + vec2(-t * 0.7, t) + 9.0); float n3 = vnoise(u * 2.3 + vec2(t, -t));
		float web = pow(1.0 - abs(n1 - n2), 11.0) * (0.55 + 0.6 * n3);
		float dune = 0.5 + 0.5 * sin(wpos.x * 0.05 + vnoise(wpos.xz * 0.012) * 9.0);
		c = base * (0.8 + 0.7 * dune) + G * web * 0.62 + G * max(gx, gz) * 0.18;
		float pl = step(0.94, hash(floor(wpos.xz * 0.09))) ; vec2 pf = fract(wpos.xz * 0.09) - 0.5;
		c += P * pl * exp(-dot(pf, pf) * 26.0) * (0.5 + 0.5 * sin(now * 1.4 + hash(floor(wpos.xz * 0.09) + 3.0) * 40.0)) * 0.9;
	} else if (mode == 2) {
		vec2 e = cell(wpos.xz / (st * 0.9)); vec2 e2 = cell(wpos.xz / (st * 0.27) + 7.0);
		float near = 1.0 - smoothstep(0.05, 0.35, dist / ext);
		float a = fwidth(e.x) + 0.004;
		c = base * (0.75 + 0.6 * e.y) + G * 0.10 * vnoise(wpos.xz * 0.02);
		c += G * (smoothstep(0.03 + a, 0.0, e.x) * 0.85 + exp(-e.x * 16.0) * 0.22);
		c += G * smoothstep(0.03, 0.0, e2.x) * 0.20 * near;
		c += P * smoothstep(0.03 + a, 0.0, e.x) * pow(0.5 + 0.5 * sin(now * 0.8 + e.y * 40.0), 8.0) * 0.8;
		c += HZ * pow(1.0 - clamp(normalize(CAMERA_POSITION_WORLD - wpos).y, 0.0, 1.0), 5.0) * 0.5;   // brilho rasante
	}
	else if (mode == 4) {                 // crosta de lava: placas escuras boiando devagar, frestas acesas e poças
		vec2 fl = vec2(now * 0.010, now * 0.006); vec2 u = wpos.xz / (st * 1.15) + fl; u += 0.22 * vec2(vnoise(wpos.xz * 0.016), vnoise(wpos.zx * 0.016 + 9.0));
		vec2 e = cell(u); vec2 e2 = cell(wpos.xz / (st * 0.34) + fl * 2.0 + 7.0);
		float near = 1.0 - smoothstep(0.06, 0.40, dist / ext); float a = fwidth(e.x) + 0.004;
		float cal = vnoise(wpos.xz * 0.0065 + vec2(now * 0.02, 3.0));                // onde a crosta está mais quente
		float larg = 0.020 + 0.13 * smoothstep(0.48, 0.85, cal);
		float fr = smoothstep(larg + a, larg * 0.35, e.x);
		c = base * (0.55 + 0.9 * e.y * vnoise(wpos.xz * 0.06)) + base * 0.35 * smoothstep(0.10, 0.02, e2.x) * near;
		c += G * exp(-e.x * 9.0) * (0.10 + 0.30 * cal);                               // clarão que vaza na borda da placa
		c += G * smoothstep(0.035, 0.0, e2.x) * 0.30 * near * smoothstep(0.40, 0.7, cal);
		float corr = vnoise(wpos.xz * 0.05 + vec2(-now * 0.35, now * 0.22)) * 0.6 + vnoise(wpos.xz * 0.13 + vec2(now * 0.3, -now * 0.5)) * 0.4;
		c = mix(c, mix(G * 0.85, P, smoothstep(0.38, 0.72, corr)), fr * clamp(larg * 1.6 / a, 0.0, 1.0));
	}
	c = mix(c, HZ, fog);
	ALBEDO = (min(c, vec3(1.0)));
}
