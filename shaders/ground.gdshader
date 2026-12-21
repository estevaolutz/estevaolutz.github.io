shader_type spatial;
// Chão: grade de neon ondulante que acompanha a câmera, com pulsos de luz correndo e bruma no horizonte.
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 grid : source_color = vec3(0.3, 0.2, 0.7);
uniform vec3 base : source_color = vec3(0.02, 0.01, 0.05);
uniform vec3 horizon : source_color = vec3(0.25, 0.08, 0.4);
uniform vec3 pulse : source_color = vec3(1.0, 0.3, 0.7);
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
	c = mix(c, HZ, fog);
	ALBEDO = (min(c, vec3(1.0)));
}
