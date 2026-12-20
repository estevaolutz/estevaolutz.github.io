// Sol synthwave do Hiperespaço: meio disco com gradiente, faixas que descem, borda neon e halo.
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, depth_test_disabled, cull_disabled, fog_disabled;
uniform float t = 0.0;

void fragment() {
	vec2 p = (UV - 0.5) * 2.0 * 1.5;     // quad = 1,5 × raio

	float r = length(p);
	float aa = max(fwidth(r) * 1.5, 0.004);
	float up = 1.0 - smoothstep(-0.01, 0.01, p.y);   // só a metade de cima (p.y < 0)
	float disk = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
	float y = -p.y;                                    // 0 no horizonte, 1 no alto
	float band = fract(y * 7.0 + t * 0.35);
	float gapw = clamp(0.5 - y * 0.95, 0.0, 0.5);       // faixas escuras mais grossas perto do horizonte
	float bw = fwidth(band) * 1.5;
	float gap = gapw > 0.0 ? smoothstep(gapw - bw, gapw + bw, band) : 1.0;
	vec3 top = vec3(1.0, 0.86, 0.32);
	vec3 bot = vec3(1.0, 0.22, 0.72);
	vec3 c = mix(bot, top, clamp(y, 0.0, 1.0));
	float fill = disk * up * gap * (0.16 + 0.12 * y);
	float rim = exp(-pow((r - 1.0) * 26.0, 2.0)) * up;
	float glow = exp(-max(r - 1.0, 0.0) * 7.0) * 0.16 * up * (1.0 - disk) * (1.0 - smoothstep(1.25, 1.48, r));
	ALBEDO = c * fill + vec3(1.0, 0.54, 0.16) * rim * 0.75 + c * glow;
	ALPHA = 1.0;
}
