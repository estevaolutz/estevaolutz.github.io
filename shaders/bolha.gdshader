shader_type spatial;
// Bolha de energia. modo 0 = escudo: película translúcida que envolve a nave, com faixas de luz correndo da frente para trás;
// modo 1 = mina: esfera de plasma alaranjado, viva por dentro.
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 col : source_color = vec3(0.4, 0.95, 1.0);
uniform vec3 col2 : source_color = vec3(0.6, 0.5, 1.0);
uniform float modo = 0.0;
uniform float now = 0.0;
uniform float amt = 1.0;
varying vec3 q; varying vec3 n; varying vec3 v;
void vertex() {
	q = VERTEX;
	if (modo < 0.5) VERTEX *= 1.0 + 0.018 * sin(q.x * 7.0 - now * 6.0) + 0.012 * sin(q.z * 9.0 + now * 4.0);
	else VERTEX *= 1.0 + 0.06 * sin(q.x * 6.0 + now * 5.0) * sin(q.y * 5.0 - now * 4.0);
	v = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz; n = MODELVIEW_NORMAL_MATRIX * NORMAL;
}
void fragment() {
	float fr = 1.0 - abs(dot(normalize(n), normalize(v)));
	vec3 c;
	if (modo < 0.5) {
		float b = pow(0.5 + 0.5 * sin(q.x * 11.0 + now * 7.0 + sin(q.z * 4.0 + now) * 1.2), 6.0);
		float w = 0.5 + 0.5 * sin(q.x * 3.0 + q.y * 4.0 - now * 2.3);
		c = mix(col, col2, w) * (0.045 + 0.42 * pow(fr, 2.6) + b * (0.05 + 0.22 * fr));
	} else {
		float s = sin(q.x * 5.0 + now * 3.0 + sin(q.y * 6.0 - now * 2.0) * 1.6) * sin(q.z * 5.0 - now * 2.6 + sin(q.x * 4.0) * 1.4);
		c = mix(col, col2, pow(abs(s), 0.6)) * (0.16 + 0.5 * pow(1.0 - abs(s), 7.0) + 0.55 * pow(fr, 2.0));
	}
	ALBEDO = min(c * amt, vec3(1.0));
}
