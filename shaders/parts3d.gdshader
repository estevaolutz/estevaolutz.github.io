shader_type spatial;
// Partículas na GPU (mesma ideia do fx_parts do Patrulha Neon): a CPU só escreve a instância quando ela nasce.
// p0.xyz, v0.xyz, nascimento, vida | rgb, tipo+giro | arrasto, rastro(s) ou tamanho(m), largura(px), semente
// tipo 0 faísca com rastro · 1 brasa · 2 estilhaço girando
render_mode blend_add, unshaded, skip_vertex_transform, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;

uniform float t_now = 0.0;
uniform float pxs = 1.0;
varying vec2 vloc;
varying flat float vL;
varying flat float vcw;
varying flat vec4 vcol;
varying flat float vheat;

void vertex() {
	mat4 m = MODEL_MATRIX;
	vec3 p0 = vec3(m[0][0], m[1][0], m[2][0]);
	vec3 v0 = vec3(m[3][0], m[0][1], m[1][1]);
	float t = t_now - m[2][1];
	float life = m[3][1];
	float kind = floor(COLOR.a + 0.001);
	float lf = 1.0 - t / max(life, 1e-3);
	POSITION = vec4(9.0, 9.0, 9.0, 1.0);
	vcol = vec4(0.0); vloc = vec2(0.0); vL = 0.0; vcw = 1.0; vheat = 0.0;
	if (t >= 0.0 && lf > 0.0 && life > 0.0) {
		float k = max(INSTANCE_CUSTOM.x, 1e-3);
		float ek = exp(-k * t);
		vec3 g = vec3(0.0, kind > 0.5 && kind < 1.5 ? -4.0 : -26.0, 0.0);
		vec3 p = p0 + v0 * (1.0 - ek) / k + g * t * t * 0.5;
		vec3 v = v0 * ek + g * t;
		vec3 h = p; vec3 q = p;
		float a = min(1.0, lf * 1.8);
		vheat = lf * lf * 0.8;
		if (kind < 0.5) q = p - v * INSTANCE_CUSTOM.y;
		else if (kind > 1.5) {
			float an = INSTANCE_CUSTOM.w * 6.283 + t * (4.0 + INSTANCE_CUSTOM.w * 9.0);
			vec3 d = vec3(cos(an), sin(an * 0.8), sin(an)) * INSTANCE_CUSTOM.y * 0.5;
			h = p - d; q = p + d; vheat = 0.2;
		} else a = lf * (0.6 + 0.4 * sin(t_now * 17.0 + INSTANCE_CUSTOM.w * 40.0));
		vec3 A = (VIEW_MATRIX * vec4(h, 1.0)).xyz;
		vec3 B = (VIEW_MATRIX * vec4(q, 1.0)).xyz;
		if (-A.z > 0.8 && -B.z > 0.8) {
			vec4 ca = PROJECTION_MATRIX * vec4(A, 1.0);
			vec4 cb = PROJECTION_MATRIX * vec4(B, 1.0);
			vec2 hv = VIEWPORT_SIZE * 0.5;
			vec2 s1 = ca.xy / ca.w * hv; vec2 s2 = cb.xy / cb.w * hv;
			vec2 dd = s2 - s1; float L = length(dd);
			vec2 d = L > 1e-3 ? dd / L : vec2(1.0, 0.0);
			vec2 n = vec2(-d.y, d.x);
			float cw = INSTANCE_CUSTOM.z * pxs * clamp(34.0 / -A.z, 0.45, 2.2);
			float hw = cw * 4.0 + 1.0;
			float e = VERTEX.x + 0.5;
			float s = mix(-hw, L + hw, e); float c = VERTEX.y * 2.0 * hw;
			vec4 cc = mix(ca, cb, e);
			cc.xy = (s1 + d * s + n * c) / hv * cc.w;
			POSITION = cc;
			vloc = vec2(s, c); vL = L; vcw = cw;
			vcol = vec4(COLOR.rgb, a);
		}
	}
}

void fragment() {
	float ds = max(max(-vloc.x, vloc.x - vL), 0.0);
	float dist = length(vec2(ds, vloc.y));
	float core = clamp(vcw * 0.6 + 0.5 - dist, 0.0, 1.0);
	float sg = vcw * 1.7 + 0.6;
	float gl = exp(-0.5 * dist * dist / (sg * sg)) * 0.45;
	float al = vL > 1.0 ? mix(1.0, 0.2, clamp(vloc.x / vL, 0.0, 1.0)) : 1.0;
	vec3 o = (mix(vcol.rgb, vec3(1.0), vheat) * core + vcol.rgb * gl) * vcol.a * al;
	ALBEDO = (min(o, vec3(1.0)));
}
