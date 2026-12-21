shader_type spatial;
// Luz com corpo (largura em METROS): chamas dos motores, rastros, raios, clarões, luzes. Mesmo empacotamento dos
// traços: A.xyz, B.xyz, largura(m), tipo | rgba | p1, p2 (largura na ponta B), semente
// tipos: 0 chama · 1 rastro/raio (faixa macia) · 2 bola de luz (A) · 3 bola com raios (lente) · 4 fumaça luminosa
render_mode blend_add, unshaded, skip_vertex_transform, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;

uniform float now = 0.0;
uniform float far = 800.0;
varying vec2 vuv;
varying flat float vkind;
varying flat vec3 vp;
varying float vfade;

float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void vertex() {
	mat4 m = MODEL_MATRIX;
	vec3 a = (VIEW_MATRIX * vec4(m[0][0], m[1][0], m[2][0], 1.0)).xyz;
	vec3 b = (VIEW_MATRIX * vec4(m[3][0], m[0][1], m[1][1], 1.0)).xyz;
	float w = m[2][1];
	vkind = m[3][1];
	vp = INSTANCE_CUSTOM.xyz;
	vec2 q = VERTEX.xy * 2.0;
	vuv = q;
	vec3 p;
	float ok = 1.0;
	if (vkind > 1.5) {
		p = a + vec3(q * w, 0.0);
		p += normalize(-a) * w * 0.5;
	} else {
		if (-a.z < 0.6 && -b.z < 0.6) ok = 0.0;
		if (-a.z < 0.6) a = mix(a, b, (0.6 + a.z) / (a.z - b.z));
		else if (-b.z < 0.6) b = mix(b, a, (0.6 + b.z) / (b.z - a.z));
		vec3 mid = mix(a, b, 0.5);
		vec3 ax = b - a;
		vec3 sd = normalize(cross(ax, mid) + vec3(1e-5));
		vec3 fw = normalize(ax + vec3(1e-5));
		float e = q.x * 0.5 + 0.5;
		float ww = vkind < 0.5 ? w : mix(w, INSTANCE_CUSTOM.y, e);
		p = mix(a, b, e) + sd * q.y * ww;
		if (vkind < 0.5) p += fw * q.x * w * 0.6;
	}
	float z = -p.z;
	vfade = (1.0 - smoothstep(0.4, 1.0, z / far)) * smoothstep(0.6, 2.5, z);
	POSITION = ok > 0.5 && z > 0.45 ? PROJECTION_MATRIX * vec4(p, 1.0) : vec4(9.0, 9.0, 9.0, 1.0);
}

void fragment() {
	vec3 c = COLOR.rgb;
	float v = 0.0; float white = 0.0;
	if (vkind < 0.5) {
		float x = vuv.x * 0.5 + 0.5;                       // 0 bocal .. 1 ponta
		float n = noise(vec2(x * 5.0 - now * 26.0, vp.z * 17.0 + vuv.y * 2.0));
		float wd = mix(0.62, 0.05, pow(x, 0.75)) * (0.82 + 0.36 * n);
		float r = abs(vuv.y) / max(wd, 0.02);
		float body = exp(-r * r * 1.7) * smoothstep(0.0, 0.12, x) * smoothstep(1.0, 0.55, x);
		float dia = 0.5 + 0.5 * cos((x * 9.0 - now * 2.0) * 6.283);   // diamantes de choque
		body *= 0.85 + 0.35 * dia * (1.0 - x) * vp.x;
		v = body; white = exp(-r * r * 5.0) * (1.0 - x * 0.9);
	} else if (vkind < 1.5) {
		float r = abs(vuv.y);
		v = exp(-r * r * 5.0) * smoothstep(1.0, 0.7, r) ;
		white = exp(-r * r * 40.0) * vp.x;
	} else {
		float r = length(vuv);
		if (r > 1.0) discard;
		v = exp(-r * r * 6.0) * smoothstep(1.0, 0.6, r);
		white = exp(-r * r * 26.0) * vp.x;
		if (vkind > 2.5 && vkind < 3.5) v += 0.55 * exp(-abs(vuv.y) * 34.0) * (1.0 - abs(vuv.x)) * (1.0 - r);
		if (vkind > 3.5) v = smoothstep(1.0, 0.1, r) * noise(vuv * 2.6 + vp.z * 31.0) * 0.8;
	}
	vec3 o = mix(c, vec3(1.0), clamp(white, 0.0, 1.0)) * v * COLOR.a * vfade;
	ALBEDO = (o);
}
