shader_type canvas_item;
// Traços de luz do original (seg + flush): cada instância do MultiMesh é UM segmento 3D do mundo.
// A projeção é a mesma do JS (tc + corte no plano próximo NR=0,4 + cx+x/z*foc), feita na GPU.
// Passada de brilho: largura x4 e alfa x0,16; passada do núcleo: largura e alfa do estilo (STY).
// Faixas de distância (ALPHA = 1, .55, .25 pela profundidade z), composição aditiva ('lighter').
// Dados por instância (16 floats): transform 2D = A.xyz, B.xyz, largura, código; cor = rgb; custom = anim, param.
// código = brilho(1) + 2*faixa_forçada(0 auto, 1..3) + 8*corte(0 nada, 1 distância > far, 2 torre > 1,5 far) + 32*tracejado
render_mode blend_add, unshaded, skip_vertex_transform;

uniform vec3 cpos;
uniform vec3 cr;
uniform vec3 cu;
uniform vec3 cf;
uniform float ccx;
uniform float ccy;
uniform float foc;
uniform float far = 800.0;
uniform float now;
uniform float pass_glow = 0.0;
uniform float glow_maxbk = 2.0;   // modo leve: brilho só na faixa de perto
uniform vec4 clip_rect = vec4(-100000.0, -100000.0, 200000.0, 200000.0);
uniform float px = 1.0;           // tamanho de 1 pixel físico em unidades do canvas
uniform float grid_ext = 760.0;
uniform mat4 ships[10];          // naves: segmentos no espaço do modelo (custom.z = vaga+1) viram mundo aqui

varying float vd;
varying float vhw;
varying float valpha;
varying vec2 vpos;
varying float valong;
varying float vdash;

vec3 tc(vec3 p) {
	vec3 d = p - cpos;
	return vec3(dot(d, cr), dot(d, cu), dot(d, cf));
}

void vertex() {
	mat4 m = MODEL_MATRIX;
	vec3 A = vec3(m[0][0], m[1][0], m[2][0]);
	vec3 B = vec3(m[3][0], m[0][1], m[1][1]);
	float w = m[2][1];
	float code = m[3][1];
	float glow = mod(code, 2.0);
	float bkf = mod(floor(code / 2.0), 4.0);
	float cull = mod(floor(code / 8.0), 4.0);
	vdash = floor(code / 32.0);
	float si = INSTANCE_CUSTOM.z;
	if (si > 0.5) {
		mat4 SX = ships[int(si + 0.5) - 1];
		A = (SX * vec4(A, 1.0)).xyz; B = (SX * vec4(B, 1.0)).xyz;
	}
	float anim = INSTANCE_CUSTOM.x;
	float prm = INSTANCE_CUSTOM.y;
	bool ok = true;
	if (pass_glow > 0.5 && glow < 0.5) ok = false;
	if (cull > 0.5 && cull < 1.5 && length(A - cpos) > far) ok = false;
	if (cull > 1.5) { vec2 d = A.xz - cpos.xz; if (dot(d, d) > far * far * 2.25) ok = false; }
	if (anim > 0.5 && anim < 1.5) { float ph = floor(now * 50.0); if (mod(prm - ph, 64.0) >= 4.0) ok = false; }
	else if (anim > 1.5 && anim < 2.5) { if (sin(now * 3.0 + prm) <= -0.6) ok = false; }
	else if (anim > 2.5 && anim < 3.5) { if (sin(now * 2.5 + prm) <= 0.2) ok = false; }
	else if (anim > 3.5) {
		// grade do chão: só o quadrado de lado 2*ext em volta da câmera (alinhado ao passo st)
		float st = prm;
		float n = ceil(grid_ext / st);
		vec2 g = vec2(floor(cpos.x / st + 0.5) * st, floor(cpos.z / st + 0.5) * st);
		if (abs(A.x - B.x) < 0.01) {
			if (abs(A.x - g.x) > n * st + 0.5) ok = false;
			A.z = clamp(A.z, g.y - grid_ext, g.y + grid_ext); B.z = clamp(B.z, g.y - grid_ext, g.y + grid_ext);
			if (abs(A.z - B.z) < 0.01) ok = false;
		} else {
			if (abs(A.z - g.y) > n * st + 0.5) ok = false;
			A.x = clamp(A.x, g.x - grid_ext, g.x + grid_ext); B.x = clamp(B.x, g.x - grid_ext, g.x + grid_ext);
			if (abs(A.x - B.x) < 0.01) ok = false;
		}
	}
	vec3 a = tc(A);
	vec3 b = tc(B);
	float NR = 0.4;
	if (a.z < NR && b.z < NR) ok = false;
	if (a.z < NR) { float t = (NR - a.z) / (b.z - a.z); a = vec3(a.xy + (b.xy - a.xy) * t, NR); }
	else if (b.z < NR) { float t = (NR - b.z) / (a.z - b.z); b = vec3(b.xy + (a.xy - b.xy) * t, NR); }
	float z = min(a.z, b.z);
	float bk = bkf > 0.5 ? bkf - 1.0 : (z < far * 0.3 ? 0.0 : (z < far * 0.62 ? 1.0 : 2.0));
	if (pass_glow > 0.5 && bk > glow_maxbk + 0.5) ok = false;
	float al = bk < 0.5 ? 1.0 : (bk < 1.5 ? 0.55 : 0.25);
	vec2 p1 = vec2(ccx + a.x / max(a.z, 1e-4) * foc, ccy - a.y / max(a.z, 1e-4) * foc);
	vec2 p2 = vec2(ccx + b.x / max(b.z, 1e-4) * foc, ccy - b.y / max(b.z, 1e-4) * foc);
	if (abs(p1.x) > 2e4 || abs(p2.x) > 2e4 || abs(p1.y) > 2e4 || abs(p2.y) > 2e4) ok = false;
	float lw = pass_glow > 0.5 ? w * 4.0 : w;
	al *= pass_glow > 0.5 ? 0.16 : 1.0;
	float hw = max(lw * 0.5, 0.5 * px);
	vec2 dir = p2 - p1;
	float L = length(dir);
	dir = L > 1e-4 ? dir / L : vec2(1.0, 0.0);
	vec2 nrm = vec2(-dir.y, dir.x);
	float e = VERTEX.x + 0.5;
	float side = VERTEX.y * 2.0;
	vec2 pos = mix(p1, p2, e) + nrm * side * (hw + px);
	vd = side * (hw + px);
	vhw = hw;
	valong = e * L;
	valpha = al * (lw < px ? lw / px : 1.0);
	if (!ok) pos = vec2(-100000.0, -100000.0);
	VERTEX = pos;
	vpos = pos;
}

void fragment() {
	if (vpos.x < clip_rect.x || vpos.y < clip_rect.y || vpos.x > clip_rect.x + clip_rect.z || vpos.y > clip_rect.y + clip_rect.w) discard;
	if (vdash > 0.5 && mod(valong, 12.0) > 6.0) discard;
	float cov = clamp((vhw + 0.5 * px - abs(vd)) / px, 0.0, 1.0);
	COLOR = vec4(COLOR.rgb, valpha * cov);
}
