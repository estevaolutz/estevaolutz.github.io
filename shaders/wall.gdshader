shader_type spatial;
// Mureta de energia (faixa translúcida entre o trilho e o corrimão): mais forte embaixo, com pulsos correndo.
// UV = (altura 0..1, metros ao longo)
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 rail : source_color = vec3(1.0, 0.24, 0.5);
uniform vec3 wall : source_color = vec3(0.6, 0.42, 1.0);
uniform float now = 0.0;
uniform float far = 800.0;
varying float dist;
void vertex() { dist = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z; }
void fragment() {
	vec3 a = rail; vec3 b = wall;
	float y = UV.x; float s = UV.y;
	float f = 1.0 - smoothstep(0.15, 0.85, dist / far);
	float chase = pow(0.5 + 0.5 * cos((s / 96.0 - now * 0.78) * 6.28318), 40.0);
	float rib = step(fract(s / 12.0), 0.5);
	vec3 c = mix(a, b, y) * (0.10 + 0.34 * exp(-y * 3.4) + 0.05 * rib);
	c += mix(a, vec3(1.0), 0.6) * chase * 0.75;
	ALBEDO = (c * f);
}
