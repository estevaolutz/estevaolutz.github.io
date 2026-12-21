shader_type spatial;
render_mode blend_add, unshaded, skip_vertex_transform, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform float pxs = 1.0;
uniform float now = 0.0;
varying float a;
void vertex() {
	vec3 v = (VIEW_MATRIX * vec4(VERTEX, 0.0)).xyz;
	vec4 c = PROJECTION_MATRIX * vec4(v * 100.0, 1.0);
	float s = COLOR.a;
	c.xy += (UV * 2.0 - 1.0) * pxs * (0.8 + s * s * 1.7) / VIEWPORT_SIZE * 2.0 * c.w;
	vec4 f = PROJECTION_MATRIX * vec4(0.0, 0.0, -8900.0, 1.0); c.z = f.z / f.w * c.w;
	POSITION = v.z < -0.01 ? c : vec4(9.0, 9.0, 9.0, 1.0);
	a = (0.3 + 0.7 * s) * (0.75 + 0.25 * sin(now * (1.0 + s * 3.0) + VERTEX.x * 90.0)) * smoothstep(0.02, 0.25, VERTEX.y);
}
void fragment() { vec2 q = UV * 2.0 - 1.0; ALBEDO = (COLOR.rgb * a * smoothstep(1.0, 0.2, length(q))); }
