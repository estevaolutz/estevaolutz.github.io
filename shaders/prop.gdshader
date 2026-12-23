shader_type spatial;
// Objetos do cenário dos mundos novos (cristais, corais, asteroides, módulos de estação): corpo escuro facetado e arestas
// acesas (COLOR.rgb = distância às três arestas do triângulo; 1 = aresta que não aparece). UV2.x = 1 superfície com janelas,
// 2 ponta luminosa, 0.4 pedra (aresta fraca). INSTANCE_CUSTOM = (semente, giro rad/s, balanço, 0)
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 body : source_color = vec3(0.03, 0.05, 0.1);
uniform vec3 edge : source_color = vec3(0.5, 0.8, 1.0);
uniform vec3 glow : source_color = vec3(1.0, 0.6, 0.4);
uniform vec3 horizon : source_color = vec3(0.1, 0.2, 0.4);
uniform vec3 key_dir = vec3(0.5, 0.6, -0.4);
uniform vec3 key_col : source_color = vec3(1.0);
uniform float clear_k = 0.0;         // 0 rocha · 1 cristal (luz atravessa)
uniform float base_fog = 0.0;        // altura da bruma junto ao chão (0 = flutua no vazio)
uniform float gy = 0.0;
uniform float now = 0.0;
uniform float far = 800.0;
varying vec3 wp;
varying float dist;
varying flat vec4 cst;
void vertex() {
	cst = INSTANCE_CUSTOM;
	float a = now * cst.y; float c = cos(a), s = sin(a);
	if (cst.y != 0.0) VERTEX = vec3(VERTEX.x * c + VERTEX.z * s, VERTEX.y, -VERTEX.x * s + VERTEX.z * c);
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	if (cst.z > 0.0) {                    // corais e algas balançam com a corrente
		float k = VERTEX.y * VERTEX.y * cst.z;
		vec3 o = vec3(sin(now * 0.9 + wp.x * 0.03), 0.0, cos(now * 0.7 + wp.z * 0.03)) * k;
		wp += o * 9.0;
	}
	VERTEX = (inverse(MODEL_MATRIX) * vec4(wp, 1.0)).xyz;
	dist = -(VIEW_MATRIX * vec4(wp, 1.0)).z;
}
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void fragment() {
	vec3 N = normalize(cross(dFdx(wp), dFdy(wp))); vec3 V = normalize(CAMERA_POSITION_WORLD - wp);
	if (dot(N, V) < 0.0) N = -N;
	vec3 L = normalize(key_dir);
	float dl = clamp(dot(N, L), 0.0, 1.0); float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
	vec3 c = body * (0.6 + 0.5 * (N.y * 0.5 + 0.5)) + key_col * dl * mix(0.16, 0.10, clear_k) + horizon * 0.22;
	c += edge * (fr * mix(0.22, 0.55, clear_k) + clear_k * 0.10);
	if (UV2.x > 0.5 && UV2.x < 1.5) {
		vec2 q = UV * vec2(1.0, 1.0); vec2 id = floor(q); vec2 f = fract(q);
		float on = step(0.6, hash(id + cst.x * 53.0)) * step(0.22, f.x) * step(f.x, 0.78) * step(0.3, f.y) * step(f.y, 0.7);
		c += glow * on * 0.75 * clamp(1.4 - fwidth(q.y) * 1.6, 0.0, 1.0);
	}
	if (UV2.x > 1.5) c += glow * (0.65 + 0.35 * sin(now * 1.7 + cst.x * 40.0));
	vec3 fw = fwidth(COLOR.rgb); vec3 e = smoothstep(fw * 2.0, vec3(0.0), COLOR.rgb);
	float ed = max(e.x, max(e.y, e.z)); vec3 e2 = exp(-COLOR.rgb / max(fw, vec3(1e-4)) * 0.20);
	float fd = 1.0 - smoothstep(0.1, 1.0, dist / (far * 1.5));
	fd *= clamp(1.25 - max(fw.x, max(fw.y, fw.z)) * 5.0, 0.12, 1.0);      // faceta de poucos pixels: as arestas não podem virar mancha branca
	if (UV2.x > 0.1 && UV2.x < 0.5) { fd *= 0.30; c += key_col * dl * 0.14 + body * 0.5; }      // asteroide: pedra iluminada, aresta discreta
	c += edge * (ed * 0.85 + max(e2.x, max(e2.y, e2.z)) * 0.30) * fd;
	float fog = smoothstep(0.15, 1.7, dist / far) * 0.85;
	if (base_fog > 0.0) fog = max(fog, exp(-max(wp.y - gy, 0.0) / base_fog) * 0.6);
	c = mix(c, horizon, clamp(fog, 0.0, 0.94));
	ALBEDO = min(c, vec3(1.0));
}
