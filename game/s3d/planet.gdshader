// Planeta distante do Campo de Destroços: esfera escura iluminada de lado, faixas de latitude,
// borda neon e anel inclinado (a metade de trás some atrás do disco).
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, depth_test_disabled, cull_disabled, fog_disabled;
uniform float t = 0.0;
uniform vec3 col = vec3(1.0, 0.6, 0.235);

void fragment() {
	vec2 p = (UV - 0.5) * 2.0 * 2.05;    // raio do planeta = 1
	float r = length(p);
	float aa = max(fwidth(r) * 1.5, 0.004);
	float disk = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
	vec3 n = vec3(p.x, -p.y, sqrt(max(0.0, 1.0 - r * r)));
	float lam = max(dot(n, normalize(vec3(-0.55, 0.45, 0.7))), 0.0);
	// faixas de latitude que giram devagar
	float lat = n.y * 4.0 + 0.5;
	float bands = 1.0 - smoothstep(0.0, 0.08 + fwidth(lat), abs(fract(lat) - 0.5) - 0.42);
	float lon = fract(atan(n.x, n.z) / 6.2832 * 6.0 + t * 0.02);
	float streak = smoothstep(0.45, 0.5, lon) * (1.0 - smoothstep(0.5, 0.55, lon)) * 0.25;
	vec3 body = col * (0.025 + 0.16 * lam * lam) + col * (bands * 0.12 + streak * 0.6) * (0.15 + 0.6 * lam);
	float rim = exp(-pow((r - 1.0) * 30.0, 2.0));
	float atm = exp(-max(r - 1.0, 0.0) * 9.0) * 0.16 * (1.0 - disk) * (1.0 - smoothstep(1.6, 2.0, r));
	// anel: elipse 1,9 × 0,38 girada −0,25 rad
	float ca = cos(0.25), sa = sin(0.25);
	vec2 q = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
	float e = length(q / vec2(1.9, 0.38));
	float ew = max(fwidth(e) * 1.2, 0.01);
	float ring = exp(-pow((e - 1.0) / ew, 2.0)) * 0.9 + exp(-pow((e - 0.86) / ew, 2.0)) * 0.35;
	float behind = (q.y < 0.0) ? disk : 0.0;
	ring *= (1.0 - behind);
	vec3 o = body * disk + col * rim * (0.35 + 0.6 * clamp(dot(normalize(p + 1e-4), normalize(vec2(-0.6, -0.5))), 0.0, 1.0)) + col * atm + mix(col, vec3(1.0), 0.25) * ring * 0.55;
	ALBEDO = o;
	ALPHA = 1.0;
}
