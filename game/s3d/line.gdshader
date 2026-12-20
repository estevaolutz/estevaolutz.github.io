// Linha neon do setor 3D: cada segmento vira um quad voltado para a tela (expandido aqui, em pixels),
// com núcleo branco, traço colorido e halo suave; some na distância (névoa escura) e é cortado no plano
// próximo (NEAR) como o seg3 do 2D. Mistura aditiva, sem luz, sem profundidade.
// Atributos: VERTEX = esta ponta; CUSTOM0 = (outra ponta xyz, lado: ±1 na ponta A, ±2 na ponta B); COLOR = cor; UV.x = largura (px de 900).
// Na MultiMesh: INSTANCE_CUSTOM = (mult. de largura, alfa, branco 0–1, -).
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, depth_test_disabled, cull_disabled, skip_vertex_transform, fog_disabled;

uniform float near_z = 40.0;
uniform float fade_far = 4600.0;
uniform float fade_min = 0.25;
uniform float halo = 3.2;        // largura do halo / largura do traço
uniform float halo_a = 0.38;     // força do halo
uniform float line_k = 1.0;      // G.cfg.line
uniform bool inst = false;       // MultiMesh com INSTANCE_CUSTOM
// estrelas: z = mod(z0 - dist, 4000) + 20 e a cauda (lado da outra ponta) fica dz atrás
uniform bool stars = false;
uniform float dist = 0.0;
uniform float star_dz = 30.0;

varying float v_side;
varying float v_core;   // meia-largura do traço / meia-largura do quad
varying float v_fade;
varying float v_white;

void vertex() {
	vec4 cu = CUSTOM0;
	vec3 pa = VERTEX;
	vec3 pb = cu.xyz;
	if (stars) {
		float z0 = mod(pa.z - dist, 4000.0) + 20.0;   // pa.z/pb.z guardam z0 (Godot: -z do jogo)
		float head = step(0.5, UV.y);                  // UV.y = 1 na cabeça
		pa.z = -(z0 + (1.0 - head) * star_dz);
		pb.z = -(z0 + head * star_dz);
	}
	vec3 a = (MODELVIEW_MATRIX * vec4(pa, 1.0)).xyz;
	vec3 b = (MODELVIEW_MATRIX * vec4(pb, 1.0)).xyz;
	float wm = 1.0;
	float al = COLOR.a;
	v_white = 0.0;
	if (inst) {
		wm = INSTANCE_CUSTOM.x;
		al *= INSTANCE_CUSTOM.y;
		v_white = INSTANCE_CUSTOM.z;
	}
	float nz = -near_z;
	bool off = false;
	if (a.z > nz) {
		if (b.z > nz) { off = true; }
		else { a = mix(a, b, (nz - a.z) / (b.z - a.z)); }
	} else if (b.z > nz) {
		b = mix(b, a, (nz - b.z) / (a.z - b.z));
	}
	vec4 ca = PROJECTION_MATRIX * vec4(a, 1.0);
	vec4 cb = PROJECTION_MATRIX * vec4(b, 1.0);
	vec2 hv = VIEWPORT_SIZE * 0.5;
	vec2 sa = ca.xy / ca.w * hv;
	vec2 sb = cb.xy / cb.w * hv;
	vec2 d = sb - sa;
	float L = length(d);
	vec2 dir = L > 0.0001 ? d / L : vec2(1.0, 0.0);
	vec2 n = vec2(-dir.y, dir.x);
	float px = VIEWPORT_SIZE.y / 900.0;
	float wc = max(UV.x * wm * line_k * px, 0.8) * 0.5;      // meia-largura do traço (px)
	// halo limitado pelo comprimento do traço na tela: peças pequenas/distantes não viram "cata-ventos"
	float hw = wc + min(wc * (halo - 1.0), max(L * 0.3, 0.5)) + 1.0;   // meia-largura do quad (px)
	v_core = wc / hw;
	float side = sign(cu.w);
	float isb = step(1.5, abs(cu.w));
	v_side = side;
	float depth = -a.z;
	v_fade = clamp(1.35 - depth / fade_far, fade_min, 1.0) * al;
	vec2 o = n * side * (1.0 - 2.0 * isb) * hw - dir * wc * 0.6;   // na ponta B a direção vem invertida                        // um pouco além da ponta (junta os traços)
	ca.xy += o / hv * ca.w;
	if (off) ca = vec4(2.0, 2.0, 2.0, 1.0);
	POSITION = ca;
}

void fragment() {
	float d = abs(v_side);
	float aa = max(fwidth(d), 0.02);
	float core = 1.0 - smoothstep(v_core - aa, v_core + aa, d);
	float inner = 1.0 - smoothstep(v_core * 0.3 - aa, v_core * 0.3 + aa, d);
	float hx = max(d - v_core, 0.0) / max(1.0 - v_core, 0.001);
	float hl = halo_a * (1.0 - hx) * (1.0 - hx);
	vec3 c = mix(COLOR.rgb, vec3(1.0), v_white);
	ALBEDO = c * (core + hl) + vec3(0.6) * inner;
	ALPHA = clamp(v_fade, 0.0, 1.0);
}
