shader_type canvas_item;
// Grade que se deforma (dono: GRID, game/grid.gd). Toda a deformação é calculada aqui, no vértice:
// a CPU só manda a lista de eventos ativos (explosões, implosões, rastros) e de "corpos" (nave, tiros,
// inimigos grandes). Cada evento é a resposta de uma mola amortecida que se propaga em anel — a soma
// de vários dá o visual de malha elástica estilo Geometry Wars, sem simulação na CPU.
//
// Vértices: VERTEX = ponto da linha em repouso (mundo); COLOR.r = 1 linha horizontal / 0 vertical;
// COLOR.g = 1 linha principal (a cada 4); COLOR.b = lado do quad (0 ou 1).
render_mode blend_add, unshaded;

const int MAXE = 32;
const int MAXM = 24;

uniform float scroll = 0.0;          // deslocamento vertical da grade (rolagem), 0..espaçamento
uniform float half_w = 0.9;          // meia-espessura da linha (mundo)
uniform vec3 col = vec3(0.16, 0.95, 1.0);
uniform vec3 col2 = vec3(1.0, 0.24, 0.95);   // cor das deformações fortes
uniform float base_a = 0.10;         // brilho em repouso
uniform float major_a = 0.20;        // brilho das linhas principais
uniform float hot = 0.8;             // ganho do brilho nas deformações
uniform float world_h = 900.0;
uniform vec4 ev_a[MAXE];             // x, y, força (+ empurra, - puxa), raio
uniform vec4 ev_b[MAXE];             // idade (s), tipo (0 radial, 1 direcional), dir x, dir y
uniform vec4 mv[MAXM];               // corpos: x, y, raio, força (instantâneo, sem memória)
uniform int n_ev = 0;
uniform int n_mv = 0;
uniform float omega = 10.0;          // frequência da mola (rad/s)
uniform float damp = 3.2;            // amortecimento
uniform float speed = 900.0;         // velocidade da frente de onda (mundo/s)

varying float v_side;
varying float v_heat;
varying float v_major;

void vertex() {
	vec2 p = VERTEX + vec2(0.0, scroll);
	vec2 disp = vec2(0.0);
	for (int i = 0; i < MAXE; i++) {
		if (i >= n_ev) break;
		vec4 a = ev_a[i];
		vec4 b = ev_b[i];
		vec2 d = p - a.xy;
		float r = length(d);
		float R = a.w;
		float t = b.x - r / speed;                       // a frente de onda chega depois
		if (t <= 0.0) continue;
		float spread = R * (1.0 + b.x * 1.6);            // o anel se abre com o tempo
		float fall = exp(-(r * r) / (spread * spread));
		if (fall < 0.004) continue;
		float env = exp(-t * damp) * sin(t * omega) * 1.6;   // resposta de mola (começa em 0)
		vec2 dir = b.y > 0.5 ? b.zw : d / max(r, 0.001);
		float core = b.y > 0.5 ? 1.0 : smoothstep(0.0, R * 0.35, r);
		disp += dir * (a.z * fall * env * core);
	}
	for (int i = 0; i < MAXM; i++) {
		if (i >= n_mv) break;
		vec4 m = mv[i];
		vec2 d = p - m.xy;
		float r = length(d);
		float q = r / m.z;
		if (q > 2.2) continue;
		disp += d / max(r, 0.001) * (m.w * exp(-q * q) * smoothstep(0.0, 0.5, q));
	}
	// sem estourar a malha: deformação máxima limitada (suave)
	float L = length(disp);
	float lim = 70.0;
	disp *= lim * tanh(L / lim) / max(L, 0.0001);
	float side = COLOR.b * 2.0 - 1.0;
	vec2 off = COLOR.r > 0.5 ? vec2(0.0, side * half_w) : vec2(side * half_w, 0.0);
	VERTEX = p + disp + off;
	v_side = side;
	v_heat = clamp(L / 34.0, 0.0, 1.0);
	v_major = COLOR.g;
	// as linhas somem suavemente no alto e embaixo (HUD), para não competir com o jogo
	float yy = p.y / world_h;
	COLOR = vec4(1.0, 1.0, 1.0, smoothstep(-0.02, 0.10, yy) * (1.0 - 0.45 * smoothstep(0.80, 1.02, yy)));
}

void fragment() {
	float x = abs(v_side);
	float line = 1.0 - smoothstep(0.15, 1.0, x);      // borda suave (antisserrilhado)
	float h = v_heat;
	float a = mix(base_a, major_a, v_major) + (h * 0.30 + h * h * 0.22) * hot + h * h * h * h * 0.9 * hot;   // picos HDR (>0,8) acendem o glow
	vec3 c = mix(col, col2, smoothstep(0.1, 0.9, h) * 0.75) + vec3(0.18) * h * h * h;
	COLOR = vec4(c * a * line * COLOR.a, 1.0);
}
