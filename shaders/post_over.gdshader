shader_type canvas_item;
// Vinheta e clarão colorido (não lê a tela). COLOR.rgb soma, COLOR.a escurece.
render_mode unshaded, blend_premul_alpha;
uniform float aspect = 1.78;
uniform float vig = 0.0;
uniform vec4 flash = vec4(0.0);
void fragment() {
	vec2 c = (SCREEN_UV - 0.5) * vec2(aspect, 1.0); float r = length(c) * 1.78 / max(aspect, 1.0);
	COLOR = vec4(flash.rgb * flash.a * (0.35 + 0.65 * smoothstep(0.2, 1.0, r)), clamp(vig * smoothstep(0.55, 1.2, r), 0.0, 1.0));
}
