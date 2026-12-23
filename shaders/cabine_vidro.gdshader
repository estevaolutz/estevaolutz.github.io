shader_type spatial;
// Para-brisa: reflexos inclinados e borda azulada, só somando luz. UV = posição no vidro (-1 a 1).
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 col : source_color = vec3(0.6, 1.0, 0.23);
uniform vec3 sky_col : source_color = vec3(0.25, 0.08, 0.4);
uniform float slide = 0.0;
void fragment() {
	vec2 p = UV; float u = p.x + p.y * 0.42 + slide;
	float a = smoothstep(-0.86, -0.83, u) * (1.0 - smoothstep(-0.70, -0.67, u)) + 0.6 * smoothstep(-0.64, -0.62, u) * (1.0 - smoothstep(-0.60, -0.58, u));
	float b = smoothstep(0.80, 0.83, u) * (1.0 - smoothstep(0.90, 0.93, u));
	float e = smoothstep(0.72, 1.05, max(abs(p.x), abs(p.y)));
	float base = smoothstep(-0.30, -0.66, p.y) * (1.0 - smoothstep(0.2, 0.75, abs(p.x)));   // painel refletido no pé do vidro
	ALBEDO = (sky_col + 0.25) * (a + b) * 0.055 * smoothstep(-0.7, 0.5, p.y) + (sky_col + vec3(0.05, 0.1, 0.16)) * e * 0.05 + col * base * 0.03;
}
