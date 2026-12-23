shader_type spatial;
// Construções do cenário (prédios, ruínas, bases, estações): UM material para tudo; cada face da malha (render/cons.gd) diz o que é.
// UV = (m a partir do centro da face, m a partir da base dela), na escala 1 · UV2 = (largura embaixo, altura da face)
// COLOR = (tipo/255, sorte da face, largura em cima ÷ embaixo ÷ 2, sinais/255: 1 aresta vertical, 2 horizontal, 4 gira)
// INSTANCE_CUSTOM = (semente, giro rad/s das peças que giram, 0, 0)
// Todo detalhe fino some por fwidth antes de virar cintilação: vira a cor média dele.
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 body : source_color = vec3(0.03, 0.015, 0.07);
uniform vec3 edge : source_color = vec3(0.5, 0.3, 1.0);
uniform vec3 win_a : source_color = vec3(1.0, 0.75, 0.4);
uniform vec3 win_b : source_color = vec3(0.3, 0.9, 1.0);
uniform vec3 horizon : source_color = vec3(0.25, 0.08, 0.4);
uniform vec3 neon : source_color = vec3(1.0, 0.3, 0.6);
uniform vec3 key_dir = vec3(0.5, 0.6, -0.4);
uniform vec3 key_col : source_color = vec3(1.0);
uniform float windows = 1.0;
uniform float solo = 1.0;            // 1 nasce no chão (raiz enterrada e bruma embaixo) · 0 flutua no espaço
uniform float now = 0.0;
uniform float far = 800.0;
varying float dist;
varying float alt;                   // m acima do chão
varying vec2 q;
varying float lt;
varying float fre;
varying flat vec2 sz;
varying flat vec4 inf;               // tipo, sorte da face, afunilamento, sinais
varying flat float sd;
void vertex() {
	float fl = floor(COLOR.a * 255.0 + 0.5);
	inf = vec4(floor(COLOR.r * 255.0 + 0.5), COLOR.g, COLOR.b * 2.0, mod(fl, 4.0));
	sd = INSTANCE_CUSTOM.x;
	vec3 s = vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), length(MODEL_MATRIX[2].xyz));
	float sv = abs(NORMAL.y) > 0.9 ? s.x : s.y;
	q = UV * vec2(s.x, sv); sz = UV2 * vec2(s.x, sv);
	vec3 n = NORMAL;
	if (solo > 0.5 && VERTEX.y < 0.001) { VERTEX.y -= 22.0 / s.y; q.y -= 22.0; }   // enterra a base: o chão ondula
	if (fl > 3.5) {
		float a = now * INSTANCE_CUSTOM.y; float c = cos(a), k = sin(a);
		VERTEX = vec3(VERTEX.x * c + VERTEX.z * k, VERTEX.y, -VERTEX.x * k + VERTEX.z * c); n = vec3(n.x * c + n.z * k, n.y, -n.x * k + n.z * c);
	}
	alt = VERTEX.y * s.y;
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; vec3 wn = normalize(mat3(MODEL_MATRIX) * (n / (s * s)));
	lt = 0.25 + 0.2 * wn.y + 0.75 * max(dot(wn, normalize(key_dir * vec3(1.0, 0.5, 1.0))), 0.0);
	fre = 1.0 - abs(dot(wn, normalize(CAMERA_POSITION_WORLD - wp)));
	dist = -(VIEW_MATRIX * vec4(wp, 1.0)).z;
}
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// faixa a..b com borda suavizada pelo tamanho do pixel
float bx(float x, float a, float b, float w) { return clamp((x - a) / w + 0.5, 0.0, 1.0) * clamp((b - x) / w + 0.5, 0.0, 1.0); }
void fragment() {
	int kd = int(inf.x + 0.5); float fs = inf.y; vec2 fw = max(fwidth(q), vec2(1e-3)); float pm = max(fw.x, fw.y);
	float hw = 0.5 * sz.x * mix(1.0, inf.z, clamp(q.y / max(sz.y, 0.01), 0.0, 1.0));
	vec3 c = body * (0.55 + 1.0 * lt) + key_col * lt * 0.035 + edge * 0.07 * lt + horizon * (0.05 + 0.30 * fre * fre * fre);
	float lines = 1.0;
	if (kd == 1) {                                            // fachada com janelas; o jeito delas muda de prédio para prédio
		float st = floor(fract(sd * 7.31 + fs * 0.35) * 4.0);
		vec2 cs = st < 0.5 ? vec2(3.2, 3.9) : (st < 1.5 ? vec2(6.4, 4.2) : (st < 2.5 ? vec2(2.6, 8.0) : vec2(4.4, 4.4)));
		vec2 cell = vec2(q.x / cs.x + 0.5 * floor(mod(sz.x / cs.x, 2.0)), q.y / cs.y); vec2 id = floor(cell); vec2 f = fract(cell); vec2 w = fw / cs;
		vec2 k = id + vec2(sd * 91.0, fs * 57.0);
		float mec = step(mod(id.y + floor(sd * 40.0), st > 1.5 && st < 2.5 ? 9.0 : 17.0), 0.5);      // andar de máquinas
		float grp = hash(vec2(floor(k.x / 3.0), k.y * 1.3)); float h1 = hash(k + 3.0);
		float on = step(0.60 - 0.16 * step(0.9, hash(vec2(k.y, sd * 37.0))), h1 * 0.5 + grp * 0.5);
		vec4 r = st < 0.5 ? vec4(0.2, 0.8, 0.26, 0.76) : (st < 1.5 ? vec4(0.02, 0.98, 0.34, 0.80) : (st < 2.5 ? vec4(0.28, 0.72, 0.05, 0.95) : vec4(0.09, 0.91, 0.12, 0.86)));
		float box = bx(f.x, r.x, r.y, w.x) * bx(f.y, r.z, r.w, w.y);
		if (st > 0.5 && st < 1.5 || st > 2.5) box *= 1.0 - 0.7 * bx(f.x, 0.47, 0.53, w.x) * clamp(1.0 - w.x * 6.0, 0.0, 1.0);        // montante
		float pers = f.y > r.z + (r.w - r.z) * (0.35 + 0.9 * hash(k + 11.0)) ? 0.45 : 1.0;                                                    // persiana
		vec3 tom = mix(win_a, win_b, step(0.62, hash(vec2(sd * 13.0 + floor(k.x / 5.0), floor(id.y / 7.0))))); tom = mix(tom, vec3(1.0), 0.22 * h1);
		float aa = clamp(1.25 - max(w.x, w.y) * 1.7, 0.0, 1.0); float dens = (r.y - r.x) * (r.w - r.z);
		vec3 lit = tom * on * mix(dens * 0.42, box * pers * (0.42 + 0.4 * f.y), aa) * (0.65 + 0.5 * h1);
		lit += (horizon * 0.35 + edge * 0.06) * box * (1.0 - on) * (0.3 + fre) * aa;                                          // vidro apagado reflete o céu
		c = mix(c + lit, c * 0.55 + edge * 0.10 * step(0.5, fract(f.y * 6.0)) * clamp(1.0 - w.y * 9.0, 0.0, 1.0), mec);
		c += edge * 0.10 * (1.0 - smoothstep(0.0, 0.03 + w.y, f.y)) * clamp(1.0 - w.y * 4.0, 0.0, 1.0);                       // laje entre os andares
		if (fract(sd * 5.7 + fs * 3.0) > 0.62) {                 // fita de luz que sobe pela fachada
			float d = abs(q.x); float pu = 0.55 + 0.45 * smoothstep(0.75, 1.0, fract(q.y * 0.012 - now * 0.22 + sd));
			c += neon * pu * (1.0 - smoothstep(0.35, 0.35 + pm, d)) * min(1.0, 0.7 / pm) + neon * 0.10 * pu * exp(-d * 0.45);
		}
		c += win_a * 0.20 * exp(-abs(q.y - 1.0) * 0.28) * step(alt, 12.0) * solo * step(q.y, alt + 1.0) * (0.45 + 0.55 * step(0.12, fract(q.x / 4.0)));      // saguão aceso
		c += edge * exp(-(sz.y - q.y) * 0.22) * 0.34;                                                                         // a luz da coroa escorre
	} else if (kd == 2) {                                     // venezianas / máquinas
		float s = fract(q.y / 1.6); float a = clamp(1.3 - fw.y, 0.0, 1.0);
		c = c * 0.6 + edge * mix(0.05, 0.13 * step(0.55, s), a);
	} else if (kd == 3) { c = mix(edge, vec3(1.0), 0.25) * (0.72 + 0.18 * sin(now * 1.3 + sd * 40.0 + fs * 6.0)); lines = 0.0;     // tubo de luz
	} else if (kd == 4) {                                     // painel solar
		vec2 cs = vec2(sz.x / max(1.0, floor(sz.x / 3.4 + 0.5)), sz.y / max(1.0, floor(sz.y / 3.4 + 0.5))); vec2 cl = vec2(q.x + sz.x * 0.5, q.y) / cs; vec2 f = abs(fract(cl) - 0.5); vec2 w = fw / cs;
		float g = max(smoothstep(0.46 - w.x, 0.48, f.x), smoothstep(0.46 - w.y, 0.48, f.y)) * clamp(1.3 - max(w.x, w.y) * 2.2, 0.0, 1.0);
		float sh = 0.5 + 0.5 * sin((q.x + q.y) * 0.09 + fre * 5.0 + fs * 6.0);
		c = mix(body, horizon, 0.5) + win_b * (0.08 + 0.20 * sh * sh * (0.7 + 0.3 * hash(floor(cl) + sd * 9.0))) + key_col * pow(sh, 8.0) * 0.12; c = mix(c, edge * 0.5, g * 0.8);
	} else if (kd == 5) {                                     // letreiro: sinais inventados, sem nenhuma letra
		bool up = sz.y > sz.x; float cw = min(sz.x, sz.y); vec2 p = (up ? vec2(q.x + sz.x * 0.5, q.y) : vec2(q.x + sz.x * 0.5, q.y)) / cw;
		vec2 id = floor(p); vec2 f = (fract(p) - 0.14) / 0.72; vec2 g = floor(f * vec2(5.0, 6.0)); float w = pm / cw;
		float tk = floor(now * 0.35 + sd * 7.0 + hash(id + 5.0)); float px = step(0.46, hash(vec2(abs(g.x - 2.0) + id.x * 7.0 + id.y * 13.0 + tk * 3.0, g.y + sd * 71.0 + fs * 31.0)));
		vec2 sp = abs(fract(f * vec2(5.0, 6.0)) - 0.5); px *= step(max(sp.x, sp.y), 0.42);
		px *= step(0.0, min(f.x, f.y)) * step(max(f.x, f.y), 1.0);
		vec3 nc = fs > 0.5 ? neon : win_b; float bl = 0.85 + 0.15 * sin(now * 3.0 + sd * 50.0);
		c = nc * 0.10 + nc * mix(0.30, px, clamp(1.6 - w * 9.0, 0.0, 1.0)) * bl; lines = 1.6;
	} else if (kd == 6) {                                     // cúpula de vidro com luz dentro
		c = body * 0.7 + horizon * 0.18 + edge * (0.05 + 0.5 * fre * fre) + win_a * mix(0.05 + 0.10 * smoothstep(0.35, 0.0, abs(fract(q.y / 9.0) - 0.5)), 0.34 * exp(-max(alt, 0.0) * 0.13), solo) * (1.0 - 0.6 * fre); lines = 0.75;
	} else if (kd == 7) { c = mix(neon, vec3(1.0), 0.3) * (0.25 + 0.85 * smoothstep(0.2, 0.7, sin(now * 2.6 + sd * 40.0 + fs * 6.0))); lines = 0.0;
	} else if (kd == 8) { c = mix(win_b, vec3(1.0), 0.45) * (0.85 + 0.15 * sin(now * 21.0 + sd * 90.0)); lines = 0.0;              // motor aceso
	} else if (kd == 9) {                                     // cobertura
		vec2 g = abs(fract(q / 5.0) - 0.5); c += edge * 0.12 * step(0.47, max(g.x, g.y)) * clamp(1.0 - pm * 0.8, 0.0, 1.0); lines = 0.0;
	} else if (kd == 10) {                                    // pista de pouso
		float r = length(q) / (sz.x * 0.5); float w = pm / (sz.x * 0.5);
		float m = max(bx(r, 0.80, 0.88, w), bx(r, 0.42, 0.47, w)) + bx(min(abs(q.x), abs(q.y)) / (sz.x * 0.5), -1.0, 0.03, w) * bx(r, 0.52, 0.74, w);
		c += win_b * m * (0.55 + 0.3 * sin(now * 2.0 + sd * 20.0)) + win_b * 0.10 * (1.0 - r); lines = 0.0;
	} else if (kd == 11) {                                    // rocha / tronco: camadas e veios de luz
		float y = alt; float v = abs(fract(q.x * 0.05 + sin(y * 0.05 + sd * 20.0) * 0.5 + y * 0.013 + fs) - 0.5);
		float ly = fract(y * 0.085 + sin(q.x * 0.08 + fs * 9.0) * 0.12 + sd);
		c *= 0.75 + 0.5 * step(0.5, ly); c += edge * 0.10 * (1.0 - smoothstep(0.0, 0.05 + fw.y * 0.09, ly));
		c += win_b * smoothstep(0.05, 0.0, v) * 0.5 * (0.5 + 0.5 * sin(now + y * 0.06 + sd * 9.0)); lines = 0.4;
	} else if (kd == 12) {                                    // casco com fileira de janelas
		float nl = max(1.0, floor(sz.y / 7.0)); float y = fract(q.y / sz.y * nl); float w = fw.y * nl / sz.y; vec2 k = vec2(floor(q.x / 2.6) + floor(fs * 90.0), floor(q.y / sz.y * nl) + sd * 30.0); float wx = fw.x / 2.6;
		float on = step(0.35, hash(k)); float a = clamp(1.4 - wx * 1.8, 0.0, 1.0);
		vec3 tom = mix(win_a, win_b, step(0.75, hash(k * 1.7 + 2.0)));
		c += tom * bx(y, 0.36, 0.64, w) * mix(0.42, on * bx(fract(q.x / 2.6), 0.16, 0.84, wx) * 0.95, a) * min(1.0, 0.6 / w);
		c += edge * 0.10 * (bx(y, 0.27, 0.30, w) + bx(y, 0.70, 0.73, w));
	} else if (kd == 13) {                                    // treliça
		float d = max(hw * 2.0, 0.5); vec2 p = vec2(q.x / d + 0.5, q.y / d); float w = pm / d; float x = min(abs(fract(p.x + p.y) - 0.5), abs(fract(p.x - p.y) - 0.5));
		c = c * 0.5 + edge * mix(0.12, 0.55 * (1.0 - smoothstep(0.03, 0.05 + w, x)), clamp(1.5 - w * 3.0, 0.0, 1.0));
	} else {                                                  // casco liso com emendas de chapa
		vec2 p = q / vec2(7.0, 5.0); p.x += floor(p.y) * 0.37; vec2 g = abs(fract(p) - 0.5); vec2 w = fw / vec2(7.0, 5.0);
		c *= 0.85 + 0.3 * hash(floor(p) + sd * 17.0 + fs * 9.0) * clamp(1.0 - w.x * 1.5, 0.0, 1.0);
		c += edge * 0.10 * max(smoothstep(0.49 - w.x, 0.495, g.x), smoothstep(0.49 - w.y, 0.495, g.y)) * clamp(1.0 - max(w.x, w.y) * 3.0, 0.0, 1.0);
	}
	if (lines > 0.0) {                                        // arestas acesas da face
		float d = 1e4; if (mod(inf.w, 2.0) > 0.5) d = min(d, hw - abs(q.x)); if (inf.w > 1.5) d = min(d, min(solo > 0.5 && alt < q.y + 0.5 ? 1e4 : q.y, sz.y - q.y));   // no chão não há aresta de baixo
		float w = max(0.10, pm * 0.7);
		c += edge * lines * (0.62 * (1.0 - smoothstep(w, w + pm, d)) * min(1.0, 0.45 / pm + 0.12) + 0.10 * exp(-max(d, 0.0) * 1.1));
	}
	float f = smoothstep(0.1, 1.5, dist / far);
	c = mix(c, horizon, clamp(f * mix(0.8, 1.0, solo) + solo * exp(-(alt + 22.0) * 0.045) * 0.55, 0.0, 0.94));
	ALBEDO = min(c, vec3(1.0));
}
