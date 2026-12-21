// Gerador das pistas prontas (dez/2026). Cada pista tem um ROTEIRO (a ordem dos momentos, escolhida à mão) com espaços livres:
//   *  = curva de ligação (sorteada do repertório do lugar)     ~ = reta de ligação     ^ = sobe/desce
// e um recozimento simulado escolhe o que entra nos espaços para a pista não encostar nela mesma, fechar numa reta e respeitar
// visão de obstáculo, turbo que recompensa e caixas em trecho calmo. Mesma geometria de core/track.gd com passo de 4 m;
// a palavra final é de tools/audita.gd.
//   godot --headless --path . -s res://tools/pecas_txt.gd > /tmp/pecas.txt
//   g++ -O3 -march=native -o /tmp/gera tools/gera_pistas.cpp && /tmp/gera /tmp/pecas.txt PISTA(0..4) SEGUNDOS SEMENTE
#include <bits/stdc++.h>
using namespace std; typedef vector<string> VS; typedef double D;
struct V { D x, y, z; }; static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; } static V operator*(V a, D k) { return {a.x * k, a.y * k, a.z * k}; }
static D dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V nrm(V a) { return a * (1 / sqrt(dot(a, a))); } static V rot(V v, V k, D a) { D c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * (dot(k, v) * (1 - c)); }
struct Seg { D L, yaw, pitch, roll, shift, rise, w, ez, wy, bk; int boost, item, obs, gap, ev; };
map<string, vector<Seg>> P; D GS = 1.3, YAW = 110; const D ST = 4, RAD = M_PI / 180;
struct Tema { D L0, L1, H; int X; VS C, U; string R; };
static VS S = {"", "", "reta", "retaL", "retaL reta", "retaXL", "arcos", "reta arcos", "retaL arcos"};
static vector<Tema> TT = {
 {5200, 6400, 70, 1, {"curvaoE", "curvaoD", "curvaLE", "curvaLD", "curvaoE", "curvaoD", "curvaoE", "curvaoD", "curva45E", "curva45D", "curvaLE curvaLE", "curvaLD curvaLD"}, {""},
  "reta itens acel retaL ~ * arcos ~ bifurca ~ * itens ~ * ~ ponte ~ recarga ~ * itens reta acel retaL ~ serpentina ~ * retaL portoes ~ itens ~ * tunel tunel tunel ~ * ~ itens retaL fendaE ~ * recarga ~ retaL pendulos ~ itens ~ * retaL"},
 {7800, 9000, 150, 2, {"curvaLE", "curvaLD", "curvaoE", "curvaoD", "curvaE", "curvaD", "curva45E", "curva45D", "curvaLE curvaLE", "curvaLD curvaLD"}, {"", "subida", "descida", "descida descida", "subida subida", "mergulho"},
  "reta itens acel retaL loopG retaL ~ * salto retaL ~ itens ~ * lombadas ~ * recarga ~ saltoD retaL ~ itens ~ * ponteSG ~ retaL pendulos ~ * ^ itens reta acel retaL looping retaL ~ * bifurca ~ recarga ~ * ^ itens reta acel retaL saltoG retaXL ~ * retaL fendas ~ * recarga ~ itens acel retaL loopG retaL ~ * ^ retaL pistoes ~ itens ~ * retaL"},
 {6600, 8200, 110, 1, {"curvaE", "curvaD", "curvaLE", "curvaLD", "curva45E", "curva45D", "grampoLE", "grampoLD", "sE", "sD"}, {"", "subida", "descida", "ponte"},
  "reta itens acel retaL ~ serpentina ~ * * tunel tunel ~ itens ~ * ~ chicane ~ * ^ acel retaL ~ tubo ~ * recarga ~ itens ~ grampoLE ~ grampoLD ~ retaL portoes ~ * ~ itens ~ estreito serpentina * ~ ponteSG ~ * recarga ~ itens ~ bifurca ~ * ^ parafusoC ~ * itens ~ retaL pendulos ~ * chicane ~ recarga ~ * itens reta acel retaL ~ * retaL fendas ~ * * retaL"},
 {6800, 9000, 260, 2, {"curvaLE", "curvaLD", "curvaoE", "curvaoD", "curvaE", "curvaD", "curva45E", "curva45D"}, {"", "subida", "descida", "subida subida", "descida descida", "ponte"},
  "reta itens acel retaL ~ espiralS espiralS ~ * pareda ~ itens ~ * acel retaL saltoG retaXL ~ * recarga ~ itens ~ tubo ~ * mergulho ~ * itens reta ~ espiralD ~ * ^ acel retaL parafuso ~ * recarga ~ itens reta ~ espiralS ~ curvaLD ~ cascata ~ retaL pendulos ~ * itens ~ bifurca ~ retaL fendas ~ * ^ recarga ~ itens acel retaL salto retaL ~ * espiralD ~ * retaL"},
 {9200, 11000, 260, 3, {"curvaLE", "curvaLD", "curvaoE", "curvaoD", "curvaE", "curvaD", "curva45E", "curva45D", "grampoLE", "grampoLD"}, {"", "subida", "descida", "subida subida", "descida descida", "mergulho"},
  "reta itens acel retaL loop2 retaL ~ * serpentina ~ itens ~ * espiralS ~ * acel retaL saltoG retaL itens retaL ~ * recarga ~ * retaL pistoes ~ * pareda ~ itens ~ mergulho ~ * reta acel retaL tubo ~ * ^ chicane ~ * recarga ~ itens ~ retaL pendulos ~ * ^ acel retaL loopG retaL ~ * itens ~ ponteSG ~ recarga ~ * itens ~ lombadas ~ saltoD retaL ~ * bifurca ~ retaL fendas ~ * ^ itens ~ recarga ~ retaL portoes ~ * itens acel arcos ~ * retaL"}};
static VS sp(const string &s) { VS o; stringstream q(s); string t; while (q >> t) o.push_back(t); return o; }
static mt19937_64 rg; static D rnd() { return (rg() >> 11) * (1.0 / 9007199254740992.0); }
static D ease(D u, D e) { return e > 0 ? min(1.0, min(u, 1 - u) / e) / (1 - e) : 1; }

struct Pt { D x, y, z, w, e, a; };
static int TI = 0;
static int HT[1 << 14], NX[8000];
static D cost(const VS &ids, bool det = false, D lim = 1e18) {     // lim: desiste cedo se já passou do aceitável
  static vector<const Seg *> G; static vector<D> st, ez, sm, K, A; static vector<int> kk; G.clear(); st.clear(); ez.clear(); kk.clear();
  static vector<D> dy, X, Y, Z, W, E; dy.clear();
  for (auto &id : ids) for (auto &g : P[id]) { D gL = g.L * GS; int n = max(1, (int)lround(gL / ST)); for (int k = 0; k < n; k++) { G.push_back(&g); st.push_back(gL / n); ez.push_back(ease((k + .5) / n, g.ez)); kk.push_back(k); dy.push_back(g.yaw * RAD / n); } }
  int N = G.size(), h = lround(YAW / 2 / ST); sm.assign(N + 1, 0);
  for (int i = 0; i < N; i++) if (dy[i] != 0) { int a = max(0, i - h), b = min(N, i + h + 1); D q = dy[i] / (b - a); sm[a] += q; sm[b] -= q; }
  for (int i = 1; i < N; i++) sm[i] += sm[i - 1];
  for (auto v : {&X, &Y, &Z, &W, &E, &K, &A}) v->resize(N);
  V p{0, 0, 0}, F{1, 0, 0}, U{0, 1, 0}, R{0, 0, 1}, up{0, 1, 0}; D len = 0, y0 = 0, y1 = 0;
  for (int i = 0; i < N; i++) { const Seg &g = *G[i]; int n = max(1, (int)lround(g.L * GS / ST));
    if (fabs(sm[i]) > 1e-9) { V ax = g.wy ? up : U; F = rot(F, ax, sm[i]); if (g.wy) U = rot(U, ax, sm[i]); R = cross(F, U); }
    if (g.pitch) { D a = g.pitch * RAD / n * ez[i]; F = rot(F, R, a); U = rot(U, R, a); }
    if (g.roll) U = rot(U, F, g.roll * RAD / n * ez[i]);
    F = nrm(F); R = nrm(cross(F, U)); U = cross(R, F);
    D sh = g.shift * GS / n * ez[i]; p = p + F * st[i] + R * sh; p.y += g.rise * GS / n * ez[i]; len += hypot(st[i], sh);
    X[i] = p.x; Y[i] = p.y; Z[i] = p.z; W[i] = g.w * GS; K[i] = fabs(sm[i]) / st[i]; A[i] = len; y0 = min(y0, p.y); y1 = max(y1, p.y);
    D bk = (g.wy || g.roll || g.shift) ? 0 : min(.44, .42 * (1 - exp(-K[i] * 80)) * g.bk); E[i] = min(1.0, fabs(R.y) + sin(bk)) * W[i] / 2; }
  const Tema &Q = TT[TI];
  D d = -p.x, dc = max(0.0, d), tot = len + dc;
  D cf = max({0.0, 90 - d, d - 280}) / 40 + max(0.0, fabs(p.z) - max(6.0, d * .1)) / 35 + max(0.0, fabs(p.y) - max(3.0, d * .035)) / 12 + max(0.0, acos(max(-1.0, min(1.0, F.x))) - .03) * 6;
  D cl = max({0.0, Q.L0 - tot, tot - Q.L1}) / 150, cH = max(0.0, y1 - y0 - Q.H) / 15 + max(0.0, -y0 - 80) / 15;
  D tb = 0, it = 0, ob = 0, run = 0, best = 0;
  for (int i = 0; i < N; i++) { const Seg &g = *G[i]; bool f = kk[i] == 0;
    if (g.boost && f) { D q = 0; for (int j = i; j < N && A[j] - A[i] < 180; j++) q = max(q, K[j]); tb += max(0.0, q - .006) * 300; }
    if (g.item && f) it += max(0.0, K[min(N - 1, i + 5)] - .0055) * 300;
    if (g.obs && f) { D a = 0; int c = i + 16; for (int j = c; j > 0 && A[c] - A[j] < 130; j--) a += K[j] * st[j]; D q = 0; for (int j = i; j < min(N, i + 32); j++) q = max(q, K[j]); ob += max(0.0, a - .3) * 6 + max(0.0, q - .0033) * 300; }
    if (g.ev || K[i] > .0025 || g.pitch || g.roll) run = 0; else best = max(best, run += st[i]); }
  best = max(best, run + dc + 52); D n45 = 0; for (auto &id : ids) n45 += id == "curva45E" || id == "curva45D";   // 45° só quando ajuda a fechar
  D pa = max(0.0, best - 340) / 60 + max(0.0, n45 - 2) * .15, tt = cf + cl + cH + tb + it + ob + pa;
  if (!det && tt > lim) return tt;
  // folga entre trechos (tabela de dispersão por quadrado de 90 m)
  static vector<Pt> M; M.clear(); for (int i = 0; i < N; i += 2) M.push_back({X[i], Y[i], Z[i], W[i], E[i], A[i]});
  int nc = dc / 9; for (int q = 1; q < nc; q++) { D t = D(q) / nc; M.push_back({p.x * (1 - t), p.y * (1 - t), p.z * (1 - t), 65, 0, len + dc * t}); }
  memset(HT, -1, sizeof HT); D ov = 0; const D CE = 90; int m = M.size(); static set<int> cr; cr.clear(); static map<int, D> lug; lug.clear();
  auto H = [](int a, int b) { return ((a * 73856093) ^ (b * 19349663)) & ((1 << 14) - 1); };
  for (int i = 0; i < m; i++) { const Pt &a = M[i]; int gx = floor(a.x / CE), gz = floor(a.z / CE);
    for (int ax = -1; ax < 2; ax++) for (int az = -1; az < 2; az++) for (int j = HT[H(gx + ax, gz + az)]; j >= 0; j = NX[j]) { const Pt &b = M[j];
      if ((int)floor(b.x / CE) != gx + ax || (int)floor(b.z / CE) != gz + az) continue; D da = a.a - b.a; da = min(da, tot - da); D need = (a.w + b.w) / 2 + 7; if (da < need + 20) continue;
      D dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz; if (d2 > need * need) continue;
      D v = fabs(a.y - b.y) - max(a.e, b.e) * .8; if (v < 19) { D c = (1 - sqrt(d2) / need) * .4 + .06; ov += c; if (det) lug[int(b.a / 100) * 1000 + int(a.a / 100)] += c; } else if (d2 < 900) cr.insert(a.a / 200); }
    int hh = H(gx, gz); NX[i] = HT[hh]; HT[hh] = i; }
  tt += ov * 1.5 + max(0, Q.X - (int)cr.size()) * 1.5;
  if (det) { printf("total %.3f folga %.2f cruz %d fecha %.2f comp %.2f alt %.2f turbo %.2f caixa %.2f obst %.2f parado %.2f | L=%.0f y=%.0f..%.0f fim=(%.0f %.0f %.0f)\n", tt, ov, (int)cr.size(), cf, cl, cH, tb, it, ob, pa, tot, y0, y1, p.x, p.y, p.z); for (auto &l : lug) printf("  encosta %d00 x %d00: %.2f\n", l.first / 1000, l.first % 1000, l.second); }
  return tt; }
int main(int c, char **v) {
  ifstream f(v[1]); string l; while (getline(f, l)) { stringstream q(l); string t, id; q >> t; if (t == "GERAL") q >> GS >> YAW; if (t == "T") { Seg g; q >> id >> g.L >> g.yaw >> g.pitch >> g.roll >> g.shift >> g.rise >> g.w >> g.ez >> g.wy >> g.bk >> g.boost >> g.item >> g.obs >> g.gap >> g.ev; P[id].push_back(g); } }
  TI = atoi(v[2]); D secs = atof(v[3]); rg.seed(atoi(v[4]) * 7919 + TI); if (c > 5) { VS a; for (int i = 5; i < c; i++) a.push_back(v[i]); cost(a, true); return 0; }
  VS R = sp(TT[TI].R); vector<int> sl; for (int i = 0; i < (int)R.size(); i++) if (R[i] == "*" || R[i] == "~" || R[i] == "^") sl.push_back(i);
  auto pool = [&](int i) -> VS & { return R[i] == "*" ? TT[TI].C : R[i] == "~" ? S : TT[TI].U; }; VS s(R.size());
  auto ids = [&]() { VS o; for (int i = 0; i < (int)R.size(); i++) for (auto &t : sp((R[i] == "*" || R[i] == "~" || R[i] == "^") ? s[i] : R[i])) o.push_back(t); return o; };
  auto rp = [&](int i) { VS &p = pool(i); s[i] = p[rg() % p.size()]; }; auto t0 = chrono::steady_clock::now(); auto el = [&]() { return chrono::duration<D>(chrono::steady_clock::now() - t0).count(); };
  D gb = 1e9; VS gi; long ev = 0;
  while (el() < secs) { for (int i : sl) rp(i); D cur = cost(ids()); const int IT = 60000;
    for (int k = 0; k < IT && el() < secs; k++) { D te = 4 * pow(.03 / 4, D(k) / IT); VS b = s; D u = rnd();
      if (u < .25) { int q = rg() % (sl.size() - 1); for (int w = q + 1; w < (int)sl.size(); w++) if (R[sl[w]] == R[sl[q]]) { swap(s[sl[q]], s[sl[w]]); break; } } else { rp(sl[rg() % sl.size()]); if (u < .6) rp(sl[rg() % sl.size()]); }
      D lim = cur - te * log(rnd() + 1e-12), n = cost(ids(), false, lim); ev++; if (n <= lim) { cur = n; if (n < gb) { gb = n; gi = ids(); } } else s = b; if (gb < .01) break; }
    fprintf(stderr, "%.0fs ev=%ld rodada=%.2f melhor=%.3f\n", el(), ev, cur, gb); if (gb < .01) break; }
  cost(gi, true); printf("["); for (int i = 0; i < (int)gi.size(); i++) printf("%s\"%s\"", i ? ", " : "", gi[i].c_str()); puts("]"); }
