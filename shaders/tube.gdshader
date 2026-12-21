shader_type spatial;
// Túnel de luz: pele translúcida com anéis de claridade correndo. UV = (volta 0..1, metros ao longo)
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 col : source_color = vec3(0.18, 0.94, 0.78);
uniform float now = 0.0;
uniform float far = 800.0;
varying float dist;
void vertex() { dist = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z; }
void fragment() {
	vec3 k = col;
	float f = (1.0 - smoothstep(0.1, 0.7, dist / far)) * smoothstep(4.0, 30.0, dist);
	float cell = step(0.94, fract(UV.x * 16.0 + step(0.5, fract(UV.y / 24.0)) * 0.5));
	float p = pow(0.5 + 0.5 * cos((UV.y / 60.0 - now * 0.9) * 6.28318), 10.0);
	float top = 0.5 + 0.5 * sin(UV.x * 6.28318);
	ALBEDO = (k * f * (0.05 + 0.09 * top + 0.2 * p + 0.10 * cell));
}
