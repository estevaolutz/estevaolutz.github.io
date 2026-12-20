shader_type canvas_item;
// Material do Stage (dono: NEON/Cx). Tudo o que o jogo desenha no Stage passa por aqui, mas só os traços
// neon (malhas de Cx.stroke_profile, marcadas com UV.y >= 2) mudam: o resto (texto, retângulos, linhas
// finas) sai exatamente como sem shader.
//
// Traço neon, calculado por pixel (u = distância do eixo / meia-largura total da malha, 0..1):
//   núcleo branco quente (HDR) → traço na cor saturada → brilho próximo (gaussiana estreita) →
//   halo largo e suave (gaussiana larga) + leve cintilação. Parâmetros vêm codificados na UV:
//   UV.x = 2·round(s·1000) + u   (s = σ do halo largo / meia-largura total)
//   UV.y = 2 + cf                (cf = meia-largura do traço sólido / meia-largura total)
// Em telas HDR (renderer mobile) o núcleo passa de 1 e acende o glow do Environment; no renderer de
// compatibilidade (sem HDR 2D) satura em branco e o bloom é o do shader de tela (post_bloom).

uniform float hot_core = 2.4;   // intensidade do núcleo branco
uniform float hot_line = 1.25;  // intensidade do traço colorido
uniform float halo_amt = 1.0;   // força do halo (ajustes do jogador × nível)
uniform float flick = 0.035;    // cintilação

varying vec4 vcol;
varying vec2 wpos;
varying vec2 vloc;          // traço: (u, -); círculo: posição local (1 = borda externa da malha)
varying flat vec4 vpar;     // (s2, cf, rho, modo) — modo 0 = nada, 1 = traço, 2 = círculo

void vertex() {
	vcol = COLOR;
	wpos = VERTEX;
	vpar = vec4(0.0);
	vloc = vec2(0.0);
	if (UV.y >= 15.5) {
		float A = floor(UV.x * 0.25);
		float yy = UV.y - 16.0;
		float B = floor(yy * 0.25);
		vloc = vec2(UV.x - 4.0 * A - 1.5, yy - 4.0 * B - 1.5);
		float cq = floor(B / 1000.0 + 1.0e-4);
		vpar = vec4(A * 0.001, cq / 99.0, (B - cq * 1000.0) / 999.0, 2.0);
	} else if (UV.y >= 1.5) {
		float m = floor(UV.x * 0.5);
		vloc = vec2(UV.x - 2.0 * m, 0.0);
		vpar = vec4(m * 0.001, UV.y - 2.0, 0.0, 1.0);
	}
}

void fragment() {
	if (vpar.w > 0.5) {
		float s2 = vpar.x;
		float cf = vpar.y;
		float u;
		if (vpar.w > 1.5) u = abs(length(vloc) - vpar.z) / max(1.0 - vpar.z, 1.0e-3);
		else u = clamp(vloc.x, 0.0, 1.0);
		float aa = max(fwidth(u), 1e-4);
		float line = clamp((cf - u) / aa + 0.5, 0.0, 1.0);
		float core = clamp((cf * 0.42 - u) / aa + 0.5, 0.0, 1.0);
		float halo = 0.0;
		if (s2 > 0.0) {
			float e = max(u - cf, 0.0);
			float s1 = max(s2 * 0.28, aa);
			halo = 0.62 * exp(-0.5 * e * e / (s1 * s1)) + 0.30 * exp(-0.5 * e * e / (s2 * s2));
			halo *= halo_amt;
			halo *= smoothstep(1.0, 0.82, u);   // some antes da borda da malha
		}
		if (u >= 1.0) discard;
		float fl = 1.0 + flick * sin(TIME * 37.0 + wpos.x * 0.05 + wpos.y * 0.031) * sin(TIME * 23.0 + vcol.r * 9.0);
		vec3 c = vcol.rgb;
		vec3 sat = c * c * 1.15 + c * 0.15;   // halo mais saturado que o traço
		vec3 lc = mix(c * hot_line, vec3(hot_core) * mix(vec3(1.0), c, 0.35), core);
		float a = max(line, min(halo, 1.0));
		vec3 rgb = line > 0.0 ? mix(sat, lc, line / max(a, 1e-4)) : sat;
		COLOR = vec4(rgb * fl, a * vcol.a);
	}
}
