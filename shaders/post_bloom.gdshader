shader_type canvas_item;
// Bloom barato por shader (dono: POST) para quando o glow 2D do Environment não existe
// (renderizador de compatibilidade / projetor). Lê a tela já reduzida pelos mipmaps da cópia de tela
// (½, ¼, ⅛ ... de graça na GPU), passa um corte de brilho e soma de volta (aditivo).
render_mode unshaded, blend_add;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform float thr = 0.55;       // corte de brilho (luminância máxima do canal)
uniform float amt = 0.9;        // intensidade
uniform float wide = 1.0;       // 0..1: liga os níveis mais largos (qualidade)
uniform float lite = 0.0;       // 1 = nível leve: um nível de mipmap só (4 amostras por pixel)
uniform vec2 px = vec2(0.000625, 0.00111);

vec3 bright(vec3 c) {
	float m = max(c.r, max(c.g, c.b));
	float k = max(m - thr, 0.0) / max(m, 1e-4);
	return c * k;
}

vec3 tap(vec2 uv, float lod, float r) {
	// 4 amostras deslocadas meia célula do nível: suaviza o "quadriculado" do mipmap
	vec2 o = px * exp2(lod) * r;
	vec3 s = textureLod(screen_tex, uv + vec2(o.x, o.y), lod).rgb;
	s += textureLod(screen_tex, uv + vec2(-o.x, o.y), lod).rgb;
	s += textureLod(screen_tex, uv + vec2(o.x, -o.y), lod).rgb;
	s += textureLod(screen_tex, uv + vec2(-o.x, -o.y), lod).rgb;
	return bright(s * 0.25);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	vec3 b;
	if (lite > 0.5) {
		b = tap(uv, 2.0, 0.8) * 1.05;
	} else {
		b = tap(uv, 1.0, 0.7) * 0.55 + tap(uv, 2.5, 0.7) * 0.6;
		if (wide > 0.0) b += tap(uv, 4.0, 0.8) * 0.55 * wide;
	}
	COLOR = vec4(b * amt, 1.0);
}
