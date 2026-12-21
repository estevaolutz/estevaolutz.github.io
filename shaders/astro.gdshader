shader_type spatial;
// O astro de cada pista (um quad só, no infinito). kind 0 planeta com anéis · 1 sol em faixas · 2 lua dupla ·
// 3 buraco negro · 4 gigante rachado
render_mode blend_mix, unshaded, skip_vertex_transform, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 dir = vec3(0.56, 0.3, -0.8);
uniform float size = 0.42;           // meia-largura do quad (tangente do ângulo)
uniform int kind = 0;
uniform vec3 c1 = vec3(1.0, 0.48, 0.35);
uniform vec3 c2 = vec3(0.3, 0.9, 1.0);
uniform float now = 0.0;
varying vec2 q;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 1.7) * 0.25 + noise(p * 4.1 + 9.2) * 0.125 + noise(p * 8.3 + 3.0) * 0.0625; }
void vertex() {
	vec3 D = normalize(dir); vec3 X = normalize(cross(D, vec3(0.0, 1.0, 0.0))); vec3 Y = cross(X, D);
	q = VERTEX.xy * 2.0;
	vec3 w = D + (X * q.x + Y * q.y) * size;
	vec3 v = (VIEW_MATRIX * vec4(w, 0.0)).xyz;
	vec4 c = PROJECTION_MATRIX * vec4(v * 100.0, 1.0);
	vec4 f = PROJECTION_MATRIX * vec4(0.0, 0.0, -8900.0, 1.0); c.z = f.z / f.w * c.w;
	POSITION = c;
}
vec4 over(vec4 a, vec4 b) { return vec4(mix(a.rgb, b.rgb, b.a), a.a + b.a * (1.0 - a.a)); }
vec4 globe(vec2 p, vec2 ctr, float r, vec3 L, vec3 col, vec3 rimc, float seed) {
	vec2 d = (p - ctr) / r; float l = length(d); float aa = fwidth(l);
	float m = smoothstep(1.0 + aa, 1.0 - aa, l);
	float z = sqrt(max(0.0, 1.0 - l * l)); vec3 N = vec3(d, z);
	float lit = clamp(dot(N, normalize(L)), 0.0, 1.0);
	float lat = d.y + d.x * 0.25;
	float bd = 0.5 + 0.5 * sin(lat * 17.0 + fbm(vec2(lat * 7.0, d.x * 2.0 + seed + now * 0.01)) * 5.0);
	vec3 c = mix(vec3(0.03, 0.01, 0.07), col * (0.35 + 0.65 * bd), smoothstep(0.0, 0.85, lit));
	c += rimc * pow(1.0 - z, 3.0) * (0.35 + 0.9 * lit);
	return vec4(c, m);
}
void fragment() {
	vec2 p = q; vec4 o = vec4(0.0); float r = length(p);
	float soft = smoothstep(1.0, 0.55, r);
	if (kind == 0) {
		vec3 L = vec3(-0.6, 0.5, 0.5);
		o = vec4(c2, 0.30 * exp(-max(r - 0.40, 0.0) * 9.0) * soft);
		float t = -0.32; vec2 k = vec2(p.x * cos(t) - p.y * sin(t), (p.x * sin(t) + p.y * cos(t)) / 0.24);
		float rr = length(k);
		float ring = smoothstep(0.55, 0.57, rr) * smoothstep(0.96, 0.9, rr);
		ring *= 0.35 + 0.65 * noise(vec2(rr * 46.0, 1.0)); ring *= 1.0 - 0.85 * smoothstep(0.012, 0.0, abs(rr - 0.74));
		vec4 rg = vec4(mix(c2, c1, smoothstep(0.55, 0.95, rr)), ring * 0.85);
		vec4 g = globe(p, vec2(0.0), 0.40, L, c1, c2, 3.0);
		// sombra dos anéis sobre o planeta
		g.rgb *= 1.0 - 0.45 * smoothstep(0.05, 0.0, abs(k.y * 0.24 - 0.09)) * g.a;
		if (k.y > 0.0) { o = over(o, rg); o = over(o, g); } else { o = over(o, g); o = over(o, rg); }
	} else if (kind == 1) {
		float R = 0.52; float aa = fwidth(r);
		float disc = smoothstep(R + aa, R - aa, r);
		float yy = p.y / R;                                  // -1..1
		float cut = 1.0;
		if (yy < 0.25) { float bn = fract((0.25 - yy) * 4.5 + now * 0.05); cut = smoothstep(0.0, 0.05, bn - 0.12 - (0.25 - yy) * 0.36); }
		vec3 c = mix(vec3(1.0, 0.16, 0.38), vec3(1.0, 0.85, 0.35), smoothstep(-0.8, 0.7, yy));
		float ang = atan(p.y, p.x);
		float cor = exp(-max(r - R, 0.0) * 7.0) * (0.75 + 0.25 * noise(vec2(ang * 7.0, now * 0.3)));
		o = vec4(c1, cor * 0.6 * soft);
		o = over(o, vec4(c, disc * cut));
	} else if (kind == 2) {
		o = vec4(c2, 0.28 * exp(-max(length(p - vec2(-0.12, 0.05)) - 0.42, 0.0) * 8.0) * soft);
		o = over(o, globe(p, vec2(-0.12, 0.05), 0.42, vec3(0.75, 0.45, 0.25), c1, c2, 1.0));
		o = over(o, globe(p, vec2(0.52, -0.30), 0.13, vec3(0.75, 0.45, 0.25), c2, c1, 8.0));
	} else if (kind == 3) {
		float t = -0.22; vec2 k = vec2(p.x * cos(t) - p.y * sin(t), p.x * sin(t) + p.y * cos(t));
		float R = 0.22;
		vec2 e = vec2(k.x, k.y / 0.17); float re = length(e);
		float an = atan(e.y, e.x);
		float sw = 0.35 + 0.65 * fbm(vec2(an * 2.0 + 5.0 / (re + 0.2) - now * 0.12, re * 9.0));
		float disk = smoothstep(0.30, 0.36, re) * smoothstep(0.98, 0.45, re);
		float dop = 0.6 + 0.55 * clamp(-k.x * 1.7, -0.6, 1.0);   // lado que se aproxima brilha mais
		vec3 dc = mix(vec3(1.0, 0.93, 0.8), c1, smoothstep(0.32, 0.62, re)); dc = mix(dc, c2, smoothstep(0.6, 0.95, re));
		// luz do disco dobrada pela gravidade: arco em volta da sombra
		float lens = exp(-pow((r - R * 1.22) / 0.028, 2.0)) + 0.35 * exp(-pow((r - R * 1.5) / 0.07, 2.0));
		o = vec4(c2, 0.3 * exp(-r * 4.0) * soft);
		o = over(o, vec4(mix(c1, vec3(1.0, 0.95, 0.85), 0.55), clamp(lens * dop, 0.0, 1.0)));
		float aa = fwidth(r);
		o = over(o, vec4(0.0, 0.0, 0.005, smoothstep(R * 1.08 + aa, R * 1.08 - aa, r)));
		float front = k.y < 0.0 ? 1.0 : smoothstep(R * 1.0, R * 1.25, r);
		o = over(o, vec4(dc, clamp(disk * sw * dop * 1.3, 0.0, 1.0) * front));
	} else {
		o = vec4(c1, 0.35 * exp(-max(r - 0.55, 0.0) * 8.0) * soft);
		vec4 g = globe(p, vec2(0.0), 0.55, vec3(0.5, 0.6, 0.35), vec3(0.22, 0.12, 0.2), c1, 5.0);
		float n = fbm(p * 5.0 + 3.0) + 0.3 * fbm(p * 14.0);
		float cr = smoothstep(0.035, 0.0, abs(n - 0.62)) + 0.35 * smoothstep(0.12, 0.0, abs(n - 0.62));
		g.rgb += mix(c1, vec3(1.0, 0.9, 0.5), 0.4) * cr * (0.8 + 0.2 * sin(now * 1.3));
		o = over(o, g);
	}
	// perto do horizonte a bruma engole o astro (o chão e as montanhas tapam o resto)
	ALBEDO = (clamp(o.rgb, 0.0, 1.0));
	ALPHA = clamp(o.a, 0.0, 1.0);
}
