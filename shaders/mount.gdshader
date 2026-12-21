shader_type spatial;
// Cordilheira em silhueta. UV.x = 0 base .. 1 crista
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 horizon : source_color = vec3(0.25, 0.08, 0.4);
uniform vec3 body : source_color = vec3(0.05, 0.02, 0.1);
uniform vec3 edge : source_color = vec3(0.6, 0.3, 1.0);
void fragment() {
	vec3 c = mix(horizon, body, smoothstep(0.0, 0.8, UV.x));
	c += edge * pow(UV.x, 9.0) * 0.22;
	ALBEDO = (c);
}
