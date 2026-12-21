shader_type spatial;
// Prédios / monólitos do cenário: corpo escuro com janelas acesas, base banhada pela bruma e topo com friso de luz.
// UV = (metros na largura, metros na altura) · UV2 = (semente, altura total) · COLOR.r = luz da face
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 body : source_color = vec3(0.03, 0.015, 0.07);
uniform vec3 edge : source_color = vec3(0.5, 0.3, 1.0);
uniform vec3 win_a : source_color = vec3(1.0, 0.75, 0.4);
uniform vec3 win_b : source_color = vec3(0.3, 0.9, 1.0);
uniform vec3 horizon : source_color = vec3(0.25, 0.08, 0.4);
uniform float windows = 1.0;         // 1 cidade · 0 rocha/cristal (veios em vez de janelas)
uniform float now = 0.0;
uniform float far = 800.0;
varying float dist;
varying flat vec2 sd;
void vertex() { dist = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z; sd = UV2; }
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void fragment() {
	vec3 EG = edge; vec3 HZ = horizon;
	float y = UV.y; float H = sd.y;
	vec3 c = body * (0.7 + 0.9 * COLOR.r) + EG * 0.09 * COLOR.r;
	float f = smoothstep(0.1, 1.5, dist / far);
	if (y < H - 0.5) {
		vec2 cell = vec2(UV.x / 3.4, y / 4.6);
		vec2 id = floor(cell); vec2 fr = fract(cell);
		float aa = clamp(1.0 - fwidth(cell.y) * 1.3, 0.0, 1.0);
		if (windows > 0.5) {
			float on = step(0.66, hash(id + sd.x * 91.0));
			float band = step(0.8, hash(vec2(id.y, sd.x * 37.0)));
			on = max(on, band * step(0.2, hash(id * 1.7 + 4.0)));
			float bx = step(0.2, fr.x) * step(fr.x, 0.8) * step(0.3, fr.y) * step(fr.y, 0.72);
			vec3 w = mix(win_a, win_b, step(0.5, hash(vec2(sd.x * 13.0, floor(id.y / 6.0)))));
			c += w * mix(on * 0.09, on * bx * 0.62, aa) * (0.75 + 0.25 * hash(id + 7.0));
		} else {
			float v = abs(fract(UV.x * 0.05 + sin(y * 0.05 + sd.x * 20.0) * 0.5 + y * 0.013) - 0.5);
			c += win_b * smoothstep(0.05, 0.0, v) * 0.5 * (0.5 + 0.5 * sin(now + y * 0.06 + sd.x * 9.0));
		}
		c += EG * exp(-(H - y) * 0.28) * 0.5;
	} else c += EG * 0.25;
	c = mix(c, HZ, clamp(f + exp(-y * 0.045) * 0.55, 0.0, 0.94));
	ALBEDO = (min(c, vec3(1.0)));
}
