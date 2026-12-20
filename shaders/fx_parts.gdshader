shader_type canvas_item;
// Partículas do Fx na GPU (dono: FX). Cada partícula é uma instância de um MultiMesh (um quad); a CPU só
// escreve a instância quando ela nasce — posição, rastro, cor e vida são calculados aqui a partir do
// relógio do Fx (now), que anda com o dt do jogo (câmera lenta e micro-pausa valem automaticamente).
//
// Dados da instância (Transform2D + cor + custom):
//   x_axis = (vx0, t0)   y_axis = (vy0, dec)   origin = (x0, y0)
//   COLOR  = (r, g, b, tipo + frac)   tipo 0 = faísca com rastro, 1 = brasa/poeira (ponto suave), 2 = segmento
//                                     girando (destroço/estilhaço); frac = ângulo inicial / 2π (tipo 2)
//   CUSTOM = (arrasto k [1/s], rastro [s] ou comprimento [px], meia-largura do núcleo [px], giro [rad/s] ou semente)
// Movimento com arrasto exponencial: v(t) = v0·e^(−kt), p(t) = p0 + v0·(1 − e^(−kt))/k. Vida = 1 − dec·t.
render_mode skip_vertex_transform, blend_add, unshaded;

uniform float now = 0.0;
uniform float kill_t = -1.0e9;      // partículas nascidas antes disto estão mortas (Fx.clear)
uniform vec2 xf_x = vec2(1.0, 0.0); // tremor de tela (Cx.xf)
uniform vec2 xf_y = vec2(0.0, 1.0);
uniform vec2 xf_o = vec2(0.0, 0.0);
uniform float hot = 1.0;            // HDR do núcleo (mobile > 1 acende o glow)
uniform float glow = 1.0;           // 0 = sem halo (qualidade 0)

varying vec4 v_col;
varying vec2 v_loc;     // (ao longo, através) em px
varying float v_len;
varying float v_cw;
varying float v_kind;
varying float v_heat;

void vertex() {
	vec2 v0 = vec2(MODEL_MATRIX[0].x, MODEL_MATRIX[1].x);
	float t0 = MODEL_MATRIX[0].y;
	float dec = MODEL_MATRIX[1].y;
	vec2 p0 = MODEL_MATRIX[3].xy;
	float kind = floor(COLOR.a + 0.001);
	float frac = COLOR.a - kind;
	float t = now - t0;
	float lf = 1.0 - dec * t;
	if (t < 0.0 || lf <= 0.0 || t0 < kill_t) {
		VERTEX = vec2(-1.0e5);
		v_col = vec4(0.0);
	} else {
		float k = INSTANCE_CUSTOM.x;
		float ek = exp(-k * t);
		float f = k > 1.0e-4 ? (1.0 - ek) / k : t;
		vec2 p = p0 + v0 * f;
		vec2 v = v0 * ek;
		vec2 head = p; vec2 tail = p;
		float cw = INSTANCE_CUSTOM.z;
		float a = 1.0;
		if (kind < 0.5) {               // faísca com rastro
			vec2 tr = v * INSTANCE_CUSTOM.y;
			float l = length(tr);
			if (l < 3.0) tr = (l > 1.0e-4 ? tr / l : vec2(0.0, 1.0)) * 3.0;
			tail = p - tr;
			a = min(1.0, lf * 1.8);
			v_heat = lf * lf;
		} else if (kind < 1.5) {        // brasa / poeira
			a = lf * (0.65 + 0.35 * sin(now * 17.0 + INSTANCE_CUSTOM.w * 6.283));
			cw *= 0.6 + 0.4 * lf;
			v_heat = 0.35 * lf;
		} else {                        // segmento girando
			float ang = frac * 6.2831853 + INSTANCE_CUSTOM.w * t;
			vec2 d = vec2(cos(ang), sin(ang)) * INSTANCE_CUSTOM.y * 0.5;
			head = p - d; tail = p + d;
			a = min(1.0, lf * 1.6);
			if (lf < 0.35 && mod(floor(now * 30.0 + frac * 97.0), 3.0) < 0.5) a *= 0.3;
			v_heat = 0.12;
		}
		head = xf_x * head.x + xf_y * head.y + xf_o;
		tail = xf_x * tail.x + xf_y * tail.y + xf_o;
		vec2 dd = tail - head;
		float L = length(dd);
		vec2 d = L > 1.0e-4 ? dd / L : vec2(1.0, 0.0);
		vec2 n = vec2(-d.y, d.x);
		float hw = cw * (glow > 0.0 ? 4.0 : 1.3) + 1.0;
		float s = mix(-hw, L + hw, UV.x);
		float c = mix(-hw, hw, UV.y);
		VERTEX = head + d * s + n * c;
		v_loc = vec2(s, c);
		v_len = L;
		v_cw = cw;
		v_kind = kind;
		v_col = vec4(COLOR.rgb, a);
	}
}

void fragment() {
	float ds = max(max(-v_loc.x, v_loc.x - v_len), 0.0);
	float dist = length(vec2(ds, v_loc.y));
	float core = clamp(v_cw + 0.6 - dist, 0.0, 1.0);
	float sg = v_cw * 1.9 + 0.8;
	float gl = exp(-0.5 * dist * dist / (sg * sg)) * 0.55 * glow;
	float along = v_kind < 0.5 && v_len > 0.0 ? mix(1.0, 0.25, clamp(v_loc.x / v_len, 0.0, 1.0)) : 1.0;
	vec3 c = v_col.rgb;
	vec3 hc = mix(c, vec3(1.0), clamp(v_heat, 0.0, 1.0));
	vec3 rgb = hc * core * hot + c * gl;
	COLOR = vec4(rgb * v_col.a * along, 1.0);
}
