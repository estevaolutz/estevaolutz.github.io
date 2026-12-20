shader_type canvas_item;
// Passe de distorção (dono: POST). Lê a tela já com bloom e aplica ondas de choque em anel e
// aberração cromática. Só fica visível enquanto algum desses efeitos está ativo.
render_mode unshaded;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear;
uniform vec2 world = vec2(1600.0, 900.0);   // tamanho do mundo (G.W, 900)
uniform vec4 waves[4];                       // x, y (mundo), raio, força (0 = livre)
uniform float wave_w = 46.0;                 // meia-espessura do anel (mundo)
uniform float aber = 0.0;                    // aberração cromática (fração da tela)

void fragment() {
	vec2 uv = SCREEN_UV;
	vec2 p = uv * world;
	vec2 off = vec2(0.0);
	float ring_ab = 0.0;
	for (int i = 0; i < 4; i++) {
		vec4 w = waves[i];
		if (w.w <= 0.0) continue;
		vec2 d = p - w.xy;
		float len = length(d);
		float x = (len - w.z) / wave_w;            // -1..1 dentro do anel
		if (abs(x) < 1.0) {
			float prof = sin(x * 3.14159265) * (1.0 - x * x);   // empurra para fora na frente, puxa atrás
			vec2 dir = d / max(len, 0.001);
			off += dir * prof * w.w;
			ring_ab += abs(prof) * w.w;
		}
	}
	vec2 uvd = uv - off / world;
	vec2 c = uvd - 0.5;
	vec2 ab = c * aber + normalize(c + 1e-5) * ring_ab / world.y * 0.35;
	vec3 col;
	col.r = texture(screen_tex, uvd + ab).r;
	col.g = texture(screen_tex, uvd).g;
	col.b = texture(screen_tex, uvd - ab).b;
	COLOR = vec4(col, 1.0);
}
