shader_type spatial;
// Painéis dos obstáculos e pórticos: película translúcida. UV em metros; UV2.x = 0 perigo (listras), 1 lisa
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform float now = 0.0;
uniform float far = 800.0;
varying float dist;
void vertex() { dist = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z; }
void fragment() {
	float q = step(0.5, fract((UV.x + UV.y) / 3.2 - now * 0.5));
	float a = UV2.x > 0.5 ? 0.22 : 0.10 + 0.26 * q;
	ALBEDO = (COLOR.rgb * a * (1.0 - smoothstep(0.3, 1.0, dist / far)));
}
