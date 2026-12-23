shader_type spatial;
// Piso da pista: vidro escuro com grade de luz desenhada por pixel. A grade se DEFORMA (como a do Patrulha Neon):
// afunda e brilha debaixo de cada nave e ondula com explosões e pulsos.
// UV = (metros a partir do centro, metros ao longo) · UV2.x = meia-largura · COLOR = (turbo, recarga, piso áspero, sem grade)
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled, fog_disabled;

uniform vec3 rail : source_color = vec3(1.0, 0.24, 0.5);
uniform vec3 grid : source_color = vec3(0.42, 0.3, 0.85);
uniform vec3 deck : source_color = vec3(0.03, 0.015, 0.07);
uniform vec3 horizon : source_color = vec3(0.25, 0.08, 0.4);
uniform float now = 0.0;
uniform float far = 800.0;
uniform float total = 5000.0;
uniform int nl = 0;                  // luzes das naves
uniform vec4 lp[6];                  // xyz, força
uniform vec4 lc[6];
uniform int nw = 0;                  // ondas
uniform vec4 wv[4];                  // xyz, raio
uniform vec4 wc[4];                  // rgb, força
uniform vec4 own[2];                 // naves dos jogadores (xyz, quanto a laje está tapando): a laje que ficar na frente delas vira só grade
uniform float hl = 0.0;              // construtor: mostra a peça escolhida
varying vec3 wpos;
varying vec3 wn;
varying flat float dummy;


void vertex() {
	wpos = VERTEX; wn = NORMAL; dummy = 0.0;
	float ed = smoothstep(0.5, 9.0, UV2.x - abs(UV.x));
	float h = 0.0;
	for (int i = 0; i < nw; i++) {
		float d = length(VERTEX - wv[i].xyz) - wv[i].w;
		h += sin(clamp(d / 5.0, -3.14, 3.14)) * exp(-d * d / 60.0) * wc[i].w;
	}
	VERTEX += NORMAL * h * ed * 1.1;
}

float gline(float x, float w, float fw) {
	float d = abs(fract(x - 0.5) - 0.5);
	float a = max(fw, 1e-5);
	float l = smoothstep(w + a, w * 0.3, d);
	return l * clamp(w * 2.2 / a, 0.0, 1.0);
}

void fragment() {
	vec3 V = normalize(CAMERA_POSITION_WORLD - wpos);
	float nv = dot(normalize(wn), V);
	float dist = length(CAMERA_POSITION_WORLD - wpos);
	float d = UV.x; float s = UV.y; float hw = UV2.x;
	float ad = abs(d);
	float fog = smoothstep(0.1, 0.95, dist / far);
	vec3 R = (rail); vec3 GR = (grid); vec3 K = (deck); vec3 HZ = (horizon);
	vec3 c = K;
	if (ad > hw + 0.01) {
		// lateral da laje: friso de luz embaixo do trilho
		float y = ad - hw;
		c = K * 0.8 + R * exp(-y * 2.6) * 0.55;
	} else if (!FRONT_FACING) {      // o lado vem da FACE: pela normal suavizada, o topo das ondulações visto de raspão virava avesso (mancha preta)
		// por baixo: estrutura escura, só o contorno respira
		// (23/12/2026: era quase preto e parecia buraco) placas foscas com vigas, travessas e a luz do horizonte rebatida
		float fs = fwidth(s); float fd = fwidth(d);
		float rb = gline(s / 24.0, 0.022, fs / 24.0); float rb2 = gline(s / 6.0, 0.010, fs / 6.0);
		float vg = gline(d / (hw / 2.0), 0.014, fd / (hw / 2.0));
		float pl = 0.75 + 0.25 * step(0.5, fract((floor(s / 24.0) + floor(d / (hw / 2.0))) * 0.5));
		float ob = 1.0 - abs(nv);
		c = K * 1.1 + (GR * 0.085 + HZ * 0.16) * pl + HZ * ob * ob * 0.30;
		c += GR * (rb * 0.42 + rb2 * 0.10 + vg * 0.24) * (1.0 - fog) + R * exp(-(hw - ad) * 0.35) * 0.26;
	} else {
		vec2 g = vec2(d, s);
		vec3 lights = vec3(0.0);
		float bump = 0.0;
		for (int i = 0; i < nl; i++) {
			vec3 q = wpos - lp[i].xyz;
			float e = exp(-dot(q, q) * 0.014) * lp[i].w;
			float e2 = exp(-dot(q, q) * 0.07) * lp[i].w;
			lights += lc[i].rgb * (e * 0.2 + e2 * 0.34);
			bump += e;
		}
		float ring = 0.0; vec3 rc = vec3(0.0);
		for (int i = 0; i < nw; i++) {
			float q = length(wpos - wv[i].xyz) - wv[i].w;
			float e = exp(-q * q * 0.05) * wc[i].w;
			ring += e * sign(q); rc += wc[i].rgb * e;
		}
		g += vec2(sign(d + 0.001) * 0.7, 1.4) * ring;
		g.y += bump * 1.5;
		float fs = fwidth(s); float fd = fwidth(d);
		float across = gline(g.y / 6.0, 0.012, fs / 6.0);
		float major = gline(g.y / 48.0, 0.006, fs / 48.0);
		float along = gline(g.x / (hw / 4.0), 0.012, fd / (hw / 4.0));
		float lum = across * 0.42 + along * 0.38 + major * 0.7;
		// onda de luz que corre pela pista no sentido da corrida
		float sweep = pow(0.5 + 0.5 * cos((s / 210.0 - now * 0.42) * 6.28318), 14.0);
		c += GR * lum * (0.55 + 0.9 * sweep + bump * 1.2) * (1.0 - fog);
		c += GR * sweep * 0.05;
		// linha central tracejada
		float dash = step(fract(s / 9.0), 0.5) * smoothstep(0.32 + fd, 0.2, ad);
		c += mix(GR, vec3(1.0), 0.35) * dash * 0.55 * (1.0 - fog);
		// luz dos trilhos derramada no piso
		float ed = hw - ad;
		vec3 ec = mix(R, vec3(1.0, 0.55, 0.12), COLOR.a);
		c += ec * (exp(-ed * 0.42) * 0.34 + exp(-ed * 1.9) * 0.3);
		// reflexo do céu em ângulo rasante
		float fr = pow(1.0 - clamp(nv, 0.0, 1.0), 4.0);
		c += HZ * fr * 0.5;
		c += lights / (1.0 + 0.9 * max(lights.r, max(lights.g, lights.b))) + rc * 0.3;
		// turbo: setas acesas correndo, com a ponta no sentido da corrida
		if (COLOR.r > 0.02) {
			float q = fract((s + ad * 0.75) / 10.0 - now * 2.6);
			float ch = smoothstep(0.0, 0.06, q) * smoothstep(0.42, 0.34, q) * smoothstep(8.6, 8.2, ad);
			float st = smoothstep(9.05, 8.95, ad);      // a faixa tem borda: só vale em cima dela (Race.BOOSTW)
			float bd = st * smoothstep(8.55, 8.7, ad);
			c += vec3(1.0, 0.8, 0.16) * (ch * 0.75 + st * 0.07 + bd * 0.8) * COLOR.r * (1.0 - fog * 0.6);
		}
		// faixa de recarga (direita)
		if (COLOR.g > 0.02) {
			float in_z = smoothstep(hw - 17.5, hw - 16.5, d);
			float q = fract((s + d) / 5.0 - now * 1.2);
			c += vec3(0.2, 1.0, 0.5) * in_z * COLOR.g * (0.1 + 0.32 * smoothstep(0.0, 0.1, q) * smoothstep(0.5, 0.4, q));
		}
		// piso áspero (direita)
		if (COLOR.b > 0.02) {
			float q = step(0.5, fract((s - d) / 3.0)) * step(0.0, d);
			c += vec3(1.0, 0.42, 0.1) * q * COLOR.b * 0.2 * (1.0 - fog);
		}
		// largada quadriculada
		float sl = s < 6.0 ? s : (total - s < 0.0 ? 0.0 : 99.0);
		if (sl < 6.0) {
			float ck = step(0.5, fract((floor(d / 3.0) + floor(s / 3.0)) * 0.5));
			c = mix(c, vec3(0.85, 0.9, 1.0), ck * 0.75);
		}
		if (hl > 0.5 && UV2.y > 0.5) c += vec3(0.5, 0.55, 0.65);
	}
	for (int i = 0; i < 2; i++) {
		if (own[i].w < 0.02) continue;
		vec3 ax = own[i].xyz - CAMERA_POSITION_WORLD; float L = length(ax);
		if (L > 60.0) continue;
		ax /= L; vec3 q = wpos - CAMERA_POSITION_WORLD; float t = dot(q, ax);
		if (t > 0.0 && t < L - 2.5) {
			float rd = length(q - ax * t) / (3.0 + 8.0 * t / L);
			float keep = smoothstep(0.75, 1.25, rd) + smoothstep(0.16, 0.3, max(c.r, max(c.g, c.b)));
			keep += 1.0 - own[i].w;
			if (keep < fract(52.9829189 * fract(dot(floor(FRAGCOORD.xy), vec2(0.06711056, 0.00583715))))) discard;
		}
	}
	c = mix(c, HZ * 0.55, fog * 0.75);
	ALBEDO = (min(c, vec3(1.0)));
}
