shader_type spatial;
// O astro de cada pista (um quad só, no infinito). kind 0 planeta com anéis · 1 sol em faixas · 2 lua dupla ·
// 3 buraco negro · 4 gigante rachado · 5 claridade difusa (sol visto da água ou da neve) · 6 olho do leviatã ·
// 7 medusa gigante · 8 sol com halo de gelo · 9 pulsar · 10 mostrador de relógio
render_mode blend_mix, unshaded, skip_vertex_transform, cull_disabled, depth_draw_never, shadows_disabled, ambient_light_disabled, fog_disabled;
uniform vec3 dir = vec3(0.56, 0.3, -0.8);
uniform float size = 0.42;           // meia-largura do quad (tangente do ângulo)
uniform int kind = 0;
uniform vec3 c1 = vec3(1.0, 0.48, 0.35);
uniform vec3 c2 = vec3(0.3, 0.9, 1.0);
uniform float now = 0.0;
uniform float hora = 6.0;            // kind 10: hora marcada
varying vec2 q;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 1.7) * 0.25 + noise(p * 4.1 + 9.2) * 0.125 + noise(p * 8.3 + 3.0) * 0.0625; }
void vertex() {
	vec3 D = normalize(dir); vec3 X = normalize(cross(D, vec3(0.0, 1.0, 0.0))); vec3 Y = cross(X, D);
	q = VERTEX.xy * 2.0;
	vec3 w = D + (X * q.x + Y * q.y) * size;
	vec3 v = (VIEW_MATRIX * vec4(w, 0.0)).xyz;
	vec4 c = PROJECTION_MATRIX * vec4(v * 100.0, 1.0);
	vec4 f = PROJECTION_MATRIX * vec4(0.0, 0.0, -8900.0, 1.0); c.z = f.z / f.w * c.w;
	POSITION = c;
}
vec4 over(vec4 a, vec4 b) { return vec4(mix(a.rgb, b.rgb, b.a), a.a + b.a * (1.0 - a.a)); }
vec4 globe(vec2 p, vec2 ctr, float r, vec3 L, vec3 col, vec3 rimc, float seed) {
	vec2 d = (p - ctr) / r; float l = length(d); float aa = fwidth(l);
	float m = smoothstep(1.0 + aa, 1.0 - aa, l);
	float z = sqrt(max(0.0, 1.0 - l * l)); vec3 N = vec3(d, z);
	float lit = clamp(dot(N, normalize(L)), 0.0, 1.0);
	float lat = d.y + d.x * 0.25;
	float bd = 0.5 + 0.5 * sin(lat * 17.0 + fbm(vec2(lat * 7.0, d.x * 2.0 + seed + now * 0.01)) * 5.0);
	vec3 c = mix(vec3(0.03, 0.01, 0.07), col * (0.35 + 0.65 * bd), smoothstep(0.0, 0.85, lit));
	c += rimc * pow(1.0 - z, 3.0) * (0.35 + 0.9 * lit);
	return vec4(c, m);
}
void fragment() {
	vec2 p = q; vec4 o = vec4(0.0); float r = length(p);
	float soft = smoothstep(1.0, 0.55, r);
	if (kind == 0) {
		vec3 L = vec3(-0.6, 0.5, 0.5);
		o = vec4(c2, 0.30 * exp(-max(r - 0.40, 0.0) * 9.0) * soft);
		float t = -0.32; vec2 k = vec2(p.x * cos(t) - p.y * sin(t), (p.x * sin(t) + p.y * cos(t)) / 0.24);
		float rr = length(k);
		float ring = smoothstep(0.55, 0.57, rr) * smoothstep(0.96, 0.9, rr);
		ring *= 0.35 + 0.65 * noise(vec2(rr * 46.0, 1.0)); ring *= 1.0 - 0.85 * smoothstep(0.012, 0.0, abs(rr - 0.74));
		vec4 rg = vec4(mix(c2, c1, smoothstep(0.55, 0.95, rr)), ring * 0.85);
		vec4 g = globe(p, vec2(0.0), 0.40, L, c1, c2, 3.0);
		// sombra dos anéis sobre o planeta
		g.rgb *= 1.0 - 0.45 * smoothstep(0.05, 0.0, abs(k.y * 0.24 - 0.09)) * g.a;
		if (k.y > 0.0) { o = over(o, rg); o = over(o, g); } else { o = over(o, g); o = over(o, rg); }
	} else if (kind == 1) {
		float R = 0.52; float aa = fwidth(r);
		float disc = smoothstep(R + aa, R - aa, r);
		float yy = p.y / R;                                  // -1..1
		float cut = 1.0;
		if (yy < 0.25) { float bn = fract((0.25 - yy) * 4.5 + now * 0.05); cut = smoothstep(0.0, 0.05, bn - 0.12 - (0.25 - yy) * 0.36); }
		vec3 c = mix(vec3(1.0, 0.16, 0.38), vec3(1.0, 0.85, 0.35), smoothstep(-0.8, 0.7, yy));
		float ang = atan(p.y, p.x);
		float cor = exp(-max(r - R, 0.0) * 7.0) * (0.75 + 0.25 * noise(vec2(ang * 7.0, now * 0.3)));
		o = vec4(c1, cor * 0.6 * soft);
		o = over(o, vec4(c, disc * cut));
	} else if (kind == 2) {
		o = vec4(c2, 0.28 * exp(-max(length(p - vec2(-0.12, 0.05)) - 0.42, 0.0) * 8.0) * soft);
		o = over(o, globe(p, vec2(-0.12, 0.05), 0.42, vec3(0.75, 0.45, 0.25), c1, c2, 1.0));
		o = over(o, globe(p, vec2(0.52, -0.30), 0.13, vec3(0.75, 0.45, 0.25), c2, c1, 8.0));
	} else if (kind == 3) {
		float t = -0.22; vec2 k = vec2(p.x * cos(t) - p.y * sin(t), p.x * sin(t) + p.y * cos(t));
		float R = 0.22;
		vec2 e = vec2(k.x, k.y / 0.17); float re = length(e);
		float an = atan(e.y, e.x);
		float sw = 0.35 + 0.65 * fbm(vec2(an * 2.0 + 5.0 / (re + 0.2) - now * 0.12, re * 9.0));
		float disk = smoothstep(0.30, 0.36, re) * smoothstep(0.98, 0.45, re);
		float dop = 0.6 + 0.55 * clamp(-k.x * 1.7, -0.6, 1.0);   // lado que se aproxima brilha mais
		vec3 dc = mix(vec3(1.0, 0.93, 0.8), c1, smoothstep(0.32, 0.62, re)); dc = mix(dc, c2, smoothstep(0.6, 0.95, re));
		// luz do disco dobrada pela gravidade: arco em volta da sombra
		float lens = exp(-pow((r - R * 1.22) / 0.028, 2.0)) + 0.35 * exp(-pow((r - R * 1.5) / 0.07, 2.0));
		o = vec4(c2, 0.3 * exp(-r * 4.0) * soft);
		o = over(o, vec4(mix(c1, vec3(1.0, 0.95, 0.85), 0.55), clamp(lens * dop, 0.0, 1.0)));
		float aa = fwidth(r);
		o = over(o, vec4(0.0, 0.0, 0.005, smoothstep(R * 1.08 + aa, R * 1.08 - aa, r)));
		float front = k.y < 0.0 ? 1.0 : smoothstep(R * 1.0, R * 1.25, r);
		o = over(o, vec4(dc, clamp(disk * sw * dop * 1.3, 0.0, 1.0) * front));
	} else if (kind == 5) {
		float a = atan(p.y, p.x);
		float ry = 0.7 + 0.3 * noise(vec2(a * 5.0, now * 0.25)) ;
		o = vec4(mix(c1, vec3(1.0), exp(-r * 7.0)), clamp(exp(-r * 4.2) * ry * 1.25, 0.0, 1.0) * soft);
	} else if (kind == 6) {
		float bl = pow(max(sin(now * 0.23), 0.0), 60.0);              // pisca de vez em quando
		vec2 e = vec2(p.x, p.y * (1.0 + 9.0 * bl));
		float lid = 0.46 * (1.0 - pow(abs(e.x) / 0.86, 1.8));           // contorno das pálpebras
		float ins = smoothstep(0.0, 0.03, lid - abs(e.y));
		float re = length(e - vec2(0.05 * sin(now * 0.4), 0.0)); float a = atan(e.y, e.x);
		float ir = smoothstep(0.42, 0.40, re);
		vec3 col = mix(c1, c2, smoothstep(0.12, 0.42, re)) * (0.55 + 0.75 * fbm(vec2(a * 9.0, re * 5.0)));
		col += c1 * exp(-abs(re - 0.40) * 40.0) * 0.6;
		float pu = smoothstep(0.02, 0.0, abs(e.x - 0.05 * sin(now * 0.4)) - 0.06 * sqrt(max(0.0, 1.0 - pow(e.y / 0.36, 2.0))));
		col = mix(col, vec3(0.0, 0.01, 0.02), pu);
		vec3 white = c2 * 0.10 * (0.6 + 0.8 * fbm(e * 9.0));
		o = vec4(c1, 0.34 * exp(-r * 3.0) * soft);
		o = over(o, vec4(mix(white, col, ir), ins));
		o = over(o, vec4(c1, exp(-abs(lid - abs(e.y)) * 70.0) * step(abs(e.x), 0.86) * 0.9));
	} else if (kind == 7) {
		vec2 e = p - vec2(0.0, 0.28 + 0.03 * sin(now * 0.7)); float sq = 1.0 + 0.07 * sin(now * 1.4);
		e.x /= sq; float rb = length(vec2(e.x, e.y * 1.25)); float up = smoothstep(-0.06, 0.0, e.y + 0.05 * cos(e.x * 26.0));
		float bell = smoothstep(0.44, 0.42, rb) * up;
		float rim = exp(-abs(rb - 0.42) * 26.0) * up;
		float rib = pow(abs(cos(atan(e.x, e.y + 0.25) * 9.0)), 12.0);
		o = vec4(c1, 0.30 * exp(-length(e) * 3.4) * soft);
		o = over(o, vec4(mix(c1, c2, smoothstep(0.0, 0.42, rb)), bell * (0.30 + 0.30 * rib)));
		o = over(o, vec4(mix(c2, vec3(1.0), 0.3), clamp(rim, 0.0, 1.0) * 0.85));
		if (e.y < 0.02) {
			float t = -e.y; float tn = 0.0;
			for (int i = 0; i < 9; i++) {
				float x0 = (float(i) - 4.0) * 0.082; float x = x0 * (1.0 - t * 0.35) + 0.05 * sin(t * 9.0 - now * 1.3 + float(i) * 1.9) * t * 1.6;
				tn += exp(-pow((e.x - x) / (0.006 + 0.010 * step(2.5, abs(float(i) - 4.0) )), 2.0)) * smoothstep(1.15, 0.2, t + 0.05 * abs(float(i) - 4.0));
			}
			o = over(o, vec4(mix(c2, c1, clamp(t * 1.4, 0.0, 1.0)), clamp(tn, 0.0, 1.0) * 0.75 * smoothstep(1.0, 0.8, abs(p.y))));
		}
	} else if (kind == 8) {
		float a = atan(p.y, p.x);
		float sun = exp(-r * 13.0) * 1.5 + 0.35 * exp(-r * 3.5);
		float h1 = exp(-pow((r - 0.55) / 0.022, 2.0)) * 0.55 + exp(-max(r - 0.55, 0.0) * 14.0) * step(0.55, r) * 0.25;
		float dog = exp(-pow((abs(p.x) - 0.56) / 0.05, 2.0) - pow(p.y / 0.045, 2.0));
		float pil = exp(-abs(p.x) * 34.0) * exp(-abs(p.y) * 2.6) * 0.5 + exp(-abs(p.y) * 60.0) * 0.25;
		vec3 cc = mix(vec3(1.0, 0.97, 0.9), mix(c1, c2, smoothstep(0.53, 0.60, r)), smoothstep(0.1, 0.5, r));
		o = vec4(cc, clamp(sun + h1 + dog + pil, 0.0, 1.0) * soft);
	} else if (kind == 9) {
		float an = now * 0.55; vec2 ax = vec2(cos(an) * 0.45, 0.89); ax = normalize(ax);
		float al = dot(p, ax); float pr = abs(dot(p, vec2(-ax.y, ax.x)));
		float beam = exp(-pr / (0.008 + abs(al) * 0.085)) * exp(-abs(al) * 1.5);
		float pul = 0.6 + 0.4 * pow(0.5 + 0.5 * sin(now * 7.0), 6.0);
		float ds = length(vec2(p.x, p.y / 0.22)); float tor = exp(-pow((ds - 0.42) / 0.09, 2.0)) * (0.4 + 0.6 * noise(vec2(atan(p.y / 0.22, p.x) * 5.0 + now, ds * 20.0)));
		float st = exp(-r * 26.0) * 2.2 + 0.3 * exp(-r * 6.0);
		vec3 cc = mix(c1, vec3(1.0), clamp(st, 0.0, 1.0)); cc = mix(cc, c2, clamp(tor * 0.8 - st, 0.0, 1.0));
		o = vec4(cc, clamp(st + beam * pul * 0.85 + tor * 0.5, 0.0, 1.0) * soft);
	} else if (kind == 10) {              // mostrador: o sol (ou a lua) da Relojoaria é um relógio que anda
		float a = atan(p.x, p.y); float R = 0.62; float aa = fwidth(r) * 1.2;
		float hr = fract(a / 6.2831853 * 12.0 + 0.5) - 0.5; float mi = fract(a / 6.2831853 * 60.0 + 0.5) - 0.5;
		o = vec4(c1, 0.42 * exp(-max(r - R, 0.0) * 6.0) * soft);
		float disc = smoothstep(R + aa, R - aa, r);
		vec3 face = mix(c1, vec3(1.0), 0.10 + 0.30 * exp(-r * 3.0)) * (0.92 + 0.08 * fbm(p * 7.0));
		o = over(o, vec4(face, disc * 0.93));
		float ring = smoothstep(0.012 + aa, 0.012, abs(r - R)) + smoothstep(0.006 + aa, 0.006, abs(r - R * 0.86)) + smoothstep(0.005 + aa, 0.005, abs(r - R * 0.40)) * 0.6;
		float w1 = abs(hr) * r * 0.5236; float w2 = abs(mi) * r * 0.10472;
		float tk = smoothstep(0.016 + aa, 0.016, w1) * step(R * 0.66, r) * step(r, R * 0.82) + smoothstep(0.004 + aa, 0.004, w2) * step(R * 0.89, r) * step(r, R * 0.95);
		float tn = smoothstep(0.02, 0.0, abs(r - R * (0.26 + 0.03 * step(0.0, sin(a * 14.0 + now * 0.5)))) - 0.012);          // engrenagem do meio
		float am = 6.2831853 * fract(now / 240.0); float ah = 6.2831853 * (hora / 12.0) + am / 12.0;
		vec2 vm = vec2(sin(am), cos(am)); vec2 vh = vec2(sin(ah), cos(ah));
		float dm = max(abs(dot(p, vec2(vm.y, -vm.x))) - 0.010 * (1.2 - dot(p, vm) / R), max(-dot(p, vm) - 0.08, dot(p, vm) - R * 0.80));
		float dh = max(abs(dot(p, vec2(vh.y, -vh.x))) - 0.020 * (1.25 - dot(p, vh) / R), max(-dot(p, vh) - 0.08, dot(p, vh) - R * 0.52));
		float hd = max(smoothstep(aa, 0.0, dm), smoothstep(aa, 0.0, dh)); hd = max(hd, smoothstep(0.035 + aa, 0.035, r));
		o = over(o, vec4(c2, clamp((ring + tk + tn * 0.55) * 0.9, 0.0, 0.92) * step(r, R + 0.03)));
		o = over(o, vec4(c2 * 0.8, hd * 0.95));
	} else {
		o = vec4(c1, 0.35 * exp(-max(r - 0.55, 0.0) * 8.0) * soft);
		vec4 g = globe(p, vec2(0.0), 0.55, vec3(0.5, 0.6, 0.35), vec3(0.22, 0.12, 0.2), c1, 5.0);
		float n = fbm(p * 5.0 + 3.0) + 0.3 * fbm(p * 14.0);
		float cr = smoothstep(0.035, 0.0, abs(n - 0.62)) + 0.35 * smoothstep(0.12, 0.0, abs(n - 0.62));
		g.rgb += mix(c1, vec3(1.0, 0.9, 0.5), 0.4) * cr * (0.8 + 0.2 * sin(now * 1.3));
		o = over(o, g);
	}
	// perto do horizonte a bruma engole o astro (o chão e as montanhas tapam o resto)
	ALBEDO = (clamp(o.rgb, 0.0, 1.0));
	ALPHA = clamp(o.a, 0.0, 1.0);
}
