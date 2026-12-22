shader_type spatial;
// Poeira do ar em volta da câmera: parada vira pontinhos, em velocidade vira riscos no sentido do voo.
// Uma caixa que se repete e anda com a câmera; nada é atualizado na CPU além dos uniforms.
render_mode blend_add, unshaded, skip_vertex_transform, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;

uniform vec3 vel = vec3(0.0);        // velocidade da câmera (m/s)
uniform vec3 drift = vec3(0.0);      // vento do lugar
uniform float now = 0.0;
uniform float pxs = 1.0;
uniform float amt = 1.0;
uniform float sz = 1.0;              // tamanho (bolhas, flocos)
uniform float ring = 0.0;            // 1 = bolha (só o contorno)
uniform float speed_k = 0.0;         // 0..1 (velocidade), >1 no turbo
uniform vec3 col : source_color = vec3(0.7, 0.8, 1.0);
const float S = 110.0;
varying float vu;
varying float ve;
varying float va;

void vertex() {
	vec3 seed = vec3(MODEL_MATRIX[0][0], MODEL_MATRIX[1][0], MODEL_MATRIX[2][0]);
	vec3 cam = INV_VIEW_MATRIX[3].xyz;
	vec3 r = seed * S + drift * now * (0.6 + seed.x * 0.8);
	vec3 p = mod(r - cam, S) - S * 0.5;
	float d = length(p);
	vec3 q = p + vel * (0.012 + 0.018 * speed_k);
	vec3 A = (VIEW_MATRIX * vec4(p, 0.0)).xyz;
	vec3 B = (VIEW_MATRIX * vec4(q, 0.0)).xyz;
	POSITION = vec4(9.0, 9.0, 9.0, 1.0);
	vu = 0.0; va = 0.0; ve = 0.0;
	if (-A.z > 1.5 && -B.z > 1.5) {
		vec4 ca = PROJECTION_MATRIX * vec4(A, 1.0);
		vec4 cb = PROJECTION_MATRIX * vec4(B, 1.0);
		vec2 hv = VIEWPORT_SIZE * 0.5;
		vec2 dd = (cb.xy / cb.w - ca.xy / ca.w) * hv;
		float L = length(dd);
		vec2 dir = L > 1e-3 ? dd / L : vec2(1.0, 0.0);
		float hw = pxs * clamp(22.0 / -A.z, 0.5, 1.7) * sz + 0.5;
		float e = VERTEX.x + 0.5;
		vec4 c = mix(ca, cb, e);
		c.xy += (vec2(-dir.y, dir.x) * VERTEX.y * 2.0 * hw + dir * (e * 2.0 - 1.0) * hw) / hv * c.w;
		POSITION = c;
		vu = VERTEX.y * 2.0; ve = L < hw * 2.0 ? VERTEX.x * 2.0 : 0.0;
		// perto do centro da tela os riscos somem: o caminho à frente fica limpo
		vec2 sc = ca.xy / ca.w;
		float edge = mix(1.0, smoothstep(0.12, 0.75, length(sc * vec2(1.0, 0.8))), clamp(speed_k, 0.0, 1.0));
		va = amt * edge * (1.0 - smoothstep(S * 0.32, S * 0.5, d)) * smoothstep(3.0, 9.0, d) * (0.5 + 0.5 * seed.z);
	}
}

void fragment() {
	float r2 = vu * vu + ve * ve;
	float a = ring > 0.5 && ve != 0.0 ? smoothstep(0.35, 0.8, r2) * smoothstep(1.0, 0.85, r2) * 1.6 + 0.12 * step(r2, 1.0) : max(0.0, 1.0 - r2);
	ALBEDO = col * va * a;
}
