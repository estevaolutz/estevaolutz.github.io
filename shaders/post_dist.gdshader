shader_type canvas_item;
// Distorção da vista (só fica visível enquanto há algo): ondas de choque, separação de cores e o borrão radial do turbo.
render_mode unshaded;
uniform sampler2D screen_tex : hint_screen_texture, filter_linear;
uniform vec2 world = vec2(1600.0, 900.0);
uniform vec4 waves[4];               // x, y, raio, força (px CSS)
uniform float aber = 0.0;
uniform float blur = 0.0;            // 0..1 borrão radial nas bordas
void fragment() {
	vec2 uv = SCREEN_UV; vec2 p = uv * world; vec2 off = vec2(0.0); float ra = 0.0;
	for (int i = 0; i < 4; i++) {
		vec4 w = waves[i]; if (w.w <= 0.0) continue;
		vec2 d = p - w.xy; float len = length(d); float x = (len - w.z) / (18.0 + w.z * 0.22);
		if (abs(x) < 1.0) {
			float f = sin(x * 3.14159265) * (1.0 - x * x); off += d / max(len, 0.001) * f * w.w; ra += abs(f) * w.w;
		}
	}
	vec2 u = uv - off / world; vec2 c = u - vec2(0.5, 0.46); float r2 = dot(c, c);
	vec2 ab = c * aber * (0.4 + 2.4 * r2) + normalize(c + 1e-5) * ra / world.y * 0.3;
	vec3 col = vec3(texture(screen_tex, u + ab).r, texture(screen_tex, u).g, texture(screen_tex, u - ab).b);
	if (blur > 0.0) {
		float k = blur * smoothstep(0.03, 0.36, r2);
		if (k > 0.003) {
			vec3 s = col;
			for (int i = 1; i < 6; i++) s += texture(screen_tex, u - c * k * 0.014 * float(i)).rgb;
			col = mix(col, s / 6.0, smoothstep(0.0, 0.1, k));
		}
	}
	COLOR = vec4(col, 1.0);
}
