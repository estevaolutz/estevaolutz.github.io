shader_type spatial;
render_mode unshaded, skip_vertex_transform, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform sampler2D pano : filter_linear, repeat_enable;
uniform float bolt = 0.0;            // relâmpago (tempestade)
uniform vec3 bolt_dir = vec3(0.0, 0.3, 1.0);
void vertex() { vec4 f = PROJECTION_MATRIX * vec4(0.0, 0.0, -8900.0, 1.0); POSITION = vec4(VERTEX.xy * 2.0, f.z / f.w, 1.0); }
void fragment() {
	vec4 v = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, 0.5, 1.0);
	vec3 d = normalize((INV_VIEW_MATRIX * vec4(v.xyz / v.w, 0.0)).xyz);
	vec2 uv = vec2(atan(d.x, d.z) / 6.2831853 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265);
	vec3 c = textureLod(pano, uv, 0.0).rgb;
	c += c * vec3(1.6, 1.7, 2.2) * bolt * pow(max(dot(d, normalize(bolt_dir)), 0.0), 3.0);
	ALBEDO = (c);
}
