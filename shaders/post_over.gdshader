shader_type canvas_item;
// Camada final do jogo (dono: POST), sem ler a tela: vinheta, flash colorido e o modo
// "monitor vetorial" (linhas de varredura + grão). Mistura pré-multiplicada:
// resultado = COLOR.rgb + fundo * (1 - COLOR.a)  → a escurece (vinheta/varredura), rgb soma (flash/grão).
render_mode unshaded, blend_premul_alpha;

uniform vec2 world = vec2(1600.0, 900.0);
uniform float vig = 0.0;          // força da vinheta
uniform vec4 flash = vec4(0.0);   // rgb, intensidade
uniform float crt = 0.0;          // 0 desligado .. 1
uniform float t = 0.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 c = (uv - 0.5) * vec2(world.x / world.y, 1.0);
	float r = length(c);
	float a = vig * smoothstep(0.6, 1.25, r);
	vec3 add = flash.rgb * flash.a * (1.0 - 0.35 * smoothstep(0.2, 1.0, r));
	if (crt > 0.0) {
		vec2 px = uv * world;
		float line = 0.5 + 0.5 * sin(px.y * 2.0944);          // período de 3 px do mundo
		float g = hash(floor(px * 0.75) + fract(t * 7.3) * 91.0);
		a += crt * (0.16 * line + 0.05 * g);
		add += crt * 0.012 * g;
	}
	a = clamp(a, 0.0, 1.0);
	COLOR = vec4(add, a);
}
