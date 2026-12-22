shader_type spatial;
// Medusas que flutuam ao lado da pista: sino translúcido que pulsa e tentáculos. UV.y = 0 topo .. 1 ponta dos tentáculos
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 edge : source_color = vec3(1.0, 0.4, 0.9);
uniform vec3 glow : source_color = vec3(0.4, 0.9, 1.0);
uniform float now = 0.0;
uniform float far = 800.0;
varying vec3 n; varying vec3 v; varying float dist; varying float t;
void vertex() {
	float ph = INSTANCE_CUSTOM.x * 40.0; float p = sin(now * 1.6 + ph);
	t = UV.y;
	float k = 1.0 + 0.16 * p * smoothstep(0.0, 0.35, t);
	VERTEX.xz *= k; VERTEX.y += (0.10 - 0.10 * p) * (1.0 - smoothstep(0.0, 0.35, t));
	if (t > 0.36) { float q = t - 0.36; VERTEX.x += sin(q * 9.0 - now * 1.7 + ph + UV.x * 30.0) * q * 0.45; VERTEX.z += cos(q * 8.0 - now * 1.4 + UV.x * 50.0) * q * 0.45; }
	VERTEX.y += sin(now * 0.5 + ph) * 0.5;
	vec4 mv = MODELVIEW_MATRIX * vec4(VERTEX, 1.0); v = -mv.xyz; dist = -mv.z; n = (MODELVIEW_MATRIX * vec4(NORMAL, 0.0)).xyz;
}
void fragment() {
	float fr = 1.0 - abs(dot(normalize(n), normalize(v)));
	vec3 c;
	if (t < 0.36) c = mix(edge, glow, fr) * (0.05 + 0.42 * pow(fr, 2.4)) + edge * pow(abs(sin(UV.x * 6.28318 * 6.0)), 18.0) * 0.16;
	else c = mix(edge, glow, 0.5) * 0.55 * (1.0 - smoothstep(0.5, 1.0, t));
	c += glow * exp(-abs(t - 0.35) * 60.0) * 0.5;
	ALBEDO = c * (1.0 - smoothstep(0.35, 1.2, dist / far));
}
