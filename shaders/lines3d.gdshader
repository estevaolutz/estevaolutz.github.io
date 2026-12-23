shader_type spatial;
// Traços de neon (rodada visual de 21/12/2026). Cada instância do MultiMesh é UM segmento 3D do mundo, agora com
// profundidade de verdade: a pista, as torres e as naves escondem o que está atrás.
// Duas passadas com o mesmo MultiMesh: halo (gaussiana larga, só perto) e núcleo (cor viva com o miolo branco).
// Instância (formato 2D, 16 floats): A.xyz, B.xyz, largura, código | rgb | anim, parâmetro, vaga da nave + 1
// código = brilho(1) + 2*faixa(0 auto, 1..3) + 8*corte(1 = far, 2 = torre 1,5 far) + 32*tracejado
render_mode blend_add, unshaded, skip_vertex_transform, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;

uniform float far = 800.0;
uniform float now = 0.0;
uniform float pass_glow = 0.0;
uniform float pxs = 1.0;             // pixels da vista por px CSS
uniform float halo = 1.0;            // força do halo (nível de qualidade)
uniform float halo_far = 0.6;        // até que fração de far existe halo
uniform mat4 ships[10];

varying float vd;
varying flat float vhw;
varying float valpha;
varying float valong;
varying flat float vdash;
varying flat float vhot;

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
	vhot = glow;
	float si = INSTANCE_CUSTOM.z;
	bool ship = si > 0.5;
	if (ship) {
		mat4 SX = ships[int(si + 0.5) - 1];
		A = (SX * vec4(A, 1.0)).xyz; B = (SX * vec4(B, 1.0)).xyz;
	}
	float anim = INSTANCE_CUSTOM.x;
	float prm = INSTANCE_CUSTOM.y;
	float ok = 1.0;
	float gain = 1.0;
	if (pass_glow > 0.5 && glow < 0.5) ok = 0.0;
	if (anim > 1.5 && anim < 2.5) gain = 0.35 + 0.65 * step(-0.6, sin(now * 3.0 + prm));
	else if (anim > 2.5 && anim < 3.5) { if (sin(now * 2.5 + prm) <= 0.2) ok = 0.0; }
	// marca pintada no piso (setas, recarga): só existe para quem está do lado de cima da pista
	if (INSTANCE_CUSTOM.w > 0.5) {
		float cw = floor(INSTANCE_CUSTOM.w - 0.5); vec2 oc = vec2(floor(cw / 32.0), mod(cw, 32.0)) / 31.0 * 2.0 - 1.0;
		vec3 nn = vec3(oc.x, 1.0 - abs(oc.x) - abs(oc.y), oc.y);
		if (nn.y < 0.0) nn.xz = (1.0 - abs(nn.zx)) * vec2(nn.x >= 0.0 ? 1.0 : -1.0, nn.z >= 0.0 ? 1.0 : -1.0);
		vec3 ev = CAMERA_POSITION_WORLD - A;
		if (dot(normalize(nn), ev) < -0.05 * length(ev)) ok = 0.0;
	}
	vec3 a = (VIEW_MATRIX * vec4(A, 1.0)).xyz;
	vec3 b = (VIEW_MATRIX * vec4(B, 1.0)).xyz;
	float NR = 0.45;
	if (-a.z < NR && -b.z < NR) ok = 0.0;
	if (-a.z < NR) a = mix(a, b, (NR + a.z) / (a.z - b.z));
	else if (-b.z < NR) b = mix(b, a, (NR + b.z) / (b.z - a.z));
	float e = VERTEX.x + 0.5;
	float side = VERTEX.y * 2.0;
	vec3 p = mix(a, b, e);
	float z = max(-p.z, NR);
	float lim = cull > 1.5 ? far * 1.6 : far;
	float fade = bkf > 0.5 ? 1.0 : 1.0 - smoothstep(0.12, 1.0, z / lim) * 0.96;
	float al = bkf < 0.5 ? 1.0 : (bkf < 1.5 ? 1.0 : (bkf < 2.5 ? 0.55 : 0.25));
	// perspectiva na espessura: perto o traço engrossa, longe afina
	float k = ship ? clamp(26.0 / z, 0.55, 1.5) : clamp(44.0 / z, 0.6, 2.1);
	float lw = w * k;
	if (pass_glow > 0.5) {
		float zz = z / (lim * halo_far);
		if (zz > 1.0) ok = 0.0;
		al *= 1.0 - zz;
	}
	float hw = (pass_glow > 0.5 ? min(lw * 5.0, 17.0) : lw * 0.5) * pxs;
	float thin = min(1.0, hw / 0.5);
	hw = max(hw, 0.5);
	vec4 ca = PROJECTION_MATRIX * vec4(a, 1.0);
	vec4 cb = PROJECTION_MATRIX * vec4(b, 1.0);
	vec2 s1 = ca.xy / ca.w * VIEWPORT_SIZE * 0.5;
	vec2 s2 = cb.xy / cb.w * VIEWPORT_SIZE * 0.5;
	vec2 dir = s2 - s1;
	float L = length(dir);
	dir = L > 1e-3 ? dir / L : vec2(1.0, 0.0);
	vec2 nrm = vec2(-dir.y, dir.x);
	float ex = hw + 1.0;
	vec4 c = mix(ca, cb, e);
	vec2 cap = dir * (e * 2.0 - 1.0) * (pass_glow > 0.5 ? 0.0 : 0.5);
	c.xy += (nrm * side * ex + cap) / (VIEWPORT_SIZE * 0.5) * c.w;
	// puxa a profundidade para a câmera: o traço não briga com a superfície em que está apoiado
	// com teto (23/12/2026): sem ele, a 300 m o halo andava 18 m e as caixas apareciam através dos loopings
	float pull = pass_glow > 0.5 ? min(0.6 + z * 0.06, 2.6) : min(0.05 + z * 0.004, 1.1);
	vec4 cz = PROJECTION_MATRIX * vec4(p.xy, min(p.z + pull, -0.42), 1.0);
	c.z = cz.z / cz.w * c.w;
	vd = side * ex;
	vhw = hw;
	valong = e * L / pxs;
	valpha = al * fade * thin * gain;
	POSITION = ok > 0.5 ? c : vec4(9.0, 9.0, 9.0, 1.0);
}

void fragment() {
	if (vdash > 0.5 && mod(valong, 12.0) > 6.0) discard;
	vec3 col = COLOR.rgb;
	float u = abs(vd);
	vec3 o;
	if (pass_glow > 0.5) {
		float g = u / vhw;
		float h = 0.34 * exp(-g * g * 14.0) + 0.17 * exp(-g * g * 3.6);
		h *= smoothstep(1.0, 0.75, g);
		vec3 sat = col * col * 0.85 + col * 0.15;
		o = sat * h * halo;
	} else {
		float cov = clamp(vhw + 0.5 - u, 0.0, 1.0);
		float hot = vhot * smoothstep(0.75, 0.1, u / vhw) * clamp(vhw - 0.5, 0.0, 1.0);
		o = mix(col, vec3(1.0), hot * 0.62) * cov;
	}
	ALBEDO = (o * valpha);
}
