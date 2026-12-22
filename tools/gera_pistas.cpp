// Gerador das pistas prontas (dez/2026). Cada pista tem um ROTEIRO (a ordem dos momentos, escolhida à mão) com espaços livres:
// (tools/roteiros.txt)
//   *  = curva de ligação (sorteada do repertório do lugar; < só à esquerda, > só à direita)     ~ = reta de ligação     ^ = sobe/desce
// e um recozimento simulado escolhe o que entra nos espaços para a pista não encostar nela mesma, fechar numa reta e respeitar
// visão de obstáculo, turbo que recompensa e caixas em trecho calmo. Mesma geometria de core/track.gd com passo de 4 m;
// a palavra final é de tools/audita.gd.
//   godot --headless --path . -s res://tools/pecas_txt.gd > /tmp/pecas.txt
//   g++ -O3 -march=native -o /tmp/gera tools/gera_pistas.cpp && /tmp/gera /tmp/pecas.txt PISTA(0..19) SEGUNDOS SEMENTE
#include <bits/stdc++.h>
using namespace std; typedef vector<string> VS; typedef double D;
struct V { D x, y, z; }; static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; } static V operator*(V a, D k) { return {a.x * k, a.y * k, a.z * k}; }
static D dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V nrm(V a) { return a * (1 / sqrt(dot(a, a))); } static V rot(V v, V k, D a) { D c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * (dot(k, v) * (1 - c)); }
struct Seg { D L, yaw, pitch, roll, shift, rise, w, ez, wy, bk; int boost, item, obs, gap, ev, rec; };
map<string, vector<Seg>> P; D GS = 1.3, YAW = 110; const D ST = 4, RAD = M_PI / 180;
struct Tema { string nome; D L0, L1, H; int X; D giro, along; VS C, U; string R; };
static VS S = {"", "", "", "reta", "reta", "retaL", "retaL reta", "arcos", "reta arcos", "itens", "itens reta", "recarga", "recarga reta"};
static vector<Tema> TT;
static VS corta(const string &s, char c) { VS o; string t; stringstream q(s); while (getline(q, t, c)) o.push_back(t == "-" ? "" : t); return o; }
static void roteiros(const char *arq) { ifstream f(arq); string l; while (getline(f, l)) { if (l.empty() || l[0] == '#') continue; VS c = corta(l, '|'); Tema t; t.nome = c[0]; sscanf(c[1].c_str(), "%lf %lf", &t.L0, &t.L1);
  t.H = stod(c[2]); t.X = stoi(c[3]); t.giro = stod(c[4]); t.along = stod(c[5]); t.C = corta(c[6], ','); t.U = corta(c[7], ','); t.R = c[8]; TT.push_back(t); } }
static VS sp(const string &s) { VS o; stringstream q(s); string t; while (q >> t) o.push_back(t); return o; }
static mt19937_64 rg; static D rnd() { return (rg() >> 11) * (1.0 / 9007199254740992.0); }
static D ease(D u, D e) { return e > 0 ? min(1.0, min(u, 1 - u) / e) / (1 - e) : 1; }

struct Pt { D x, y, z, w, e, a; };
static int TI = 0;
static int HT[1 << 14], NX[8000];
static D cost(const VS &ids, bool det = false, D lim = 1e18) {     // lim: desiste cedo se já passou do aceitável
  static vector<const Seg *> G; static vector<D> st, ez, sm, K, A; static vector<int> kk; G.clear(); st.clear(); ez.clear(); kk.clear();
  static vector<D> dy, X, Y, Z, W, E, B; dy.clear();
  for (auto &id : ids) for (auto &g : P[id]) { D gL = g.L * GS; int n = max(1, (int)lround(gL / ST)); for (int k = 0; k < n; k++) { G.push_back(&g); st.push_back(gL / n); ez.push_back(ease((k + .5) / n, g.ez)); kk.push_back(k); dy.push_back(g.yaw * RAD / n); } }
  int N = G.size(), h = lround(YAW / 2 / ST); sm.assign(N + 1, 0);
  for (int i = 0; i < N; i++) if (dy[i] != 0) { int a = max(0, i - h), b = min(N, i + h + 1); D q = dy[i] / (b - a); sm[a] += q; sm[b] -= q; }
  for (int i = 1; i < N; i++) sm[i] += sm[i - 1];
  for (auto v : {&X, &Y, &Z, &W, &E, &K, &A, &B}) v->resize(N);
  V p{0, 0, 0}, F{1, 0, 0}, U{0, 1, 0}, R{0, 0, 1}, up{0, 1, 0}; D len = 0, y0 = 0, y1 = 0;
  for (int i = 0; i < N; i++) { const Seg &g = *G[i]; int n = max(1, (int)lround(g.L * GS / ST));
    if (fabs(sm[i]) > 1e-9) { bool wy = g.wy || g.roll; V ax = wy ? up : U; F = rot(F, ax, sm[i]); if (wy) U = rot(U, ax, sm[i]); R = cross(F, U); }
    if (g.pitch) { D a = g.pitch * RAD / n * ez[i]; F = rot(F, R, a); U = rot(U, R, a); }
    if (g.roll) U = rot(U, F, g.roll * RAD / n * ez[i]);
    F = nrm(F); R = nrm(cross(F, U)); U = cross(R, F);
    D sh = g.shift * GS / n * ez[i]; p = p + F * st[i] + R * sh; p.y += g.rise * GS / n * ez[i]; len += hypot(st[i], sh);
    X[i] = p.x; Y[i] = p.y; Z[i] = p.z; W[i] = g.w * GS; K[i] = fabs(sm[i]) / st[i]; B[i] = g.wy || g.roll ? 0 : sm[i] / st[i]; A[i] = len; y0 = min(y0, p.y); y1 = max(y1, p.y);
    D bk = (g.wy || g.roll || g.shift) ? 0 : min(.44, .42 * (1 - exp(-K[i] * 80)) * g.bk); E[i] = min(1.0, fabs(R.y) + sin(bk)) * W[i] / 2; }
  const Tema &Q = TT[TI];
  D d = -p.x, dc = max(0.0, d), tot = len + dc;
  D cf = max({0.0, 100 - d, d - 240}) / 30 + max(0.0, fabs(p.z) - d * .06) / 30 + max(0.0, fabs(p.y) - d * .03) / 10 + max(0.0, acos(max(-1.0, min(1.0, F.x))) - .03) * 6;
  D cl = max({0.0, Q.L0 - tot, tot - Q.L1}) / 150, cH = max(0.0, y1 - y0 - Q.H) / 15 + max(0.0, -y0 - 80) / 15;
  D tb = 0, it = 0, ob = 0, run = 0, best = 0;
  for (int i = 0; i < N; i++) { const Seg &g = *G[i]; bool f = kk[i] == 0;
    if (g.boost && f) { D q = 0; for (int j = i; j < N && A[j] - A[i] < 180; j++) q = max(q, K[j]); tb += max(0.0, q - .0087) * 500; }
    if (g.item && f) it += max(0.0, K[min(N - 1, i + 5)] - .0055) * 300;
    if (g.obs && f) { D a = 0; int c = i + 16; for (int j = c; j > 0 && A[c] - A[j] < 130; j--) a += K[j] * st[j]; D q = 0; for (int j = i; j < min(N, i + 32); j++) q = max(q, K[j]); ob += max(0.0, a - .3) * 6 + max(0.0, q - .0033) * 300; }
    if (g.ev || K[i] > .0025 || g.pitch || g.roll) run = 0; else best = max(best, run += st[i]); }
  // curvas: contínuas para o mesmo lado (emendadas com menos de 60 m de respiro contam como uma só); fechada pede reta antes e nada de turbo
  D cv = 0; int esp = 0; for (int i = 0; i < N;) { if (fabs(B[i]) < .002) { i++; continue; } int j = i, u = i; D sg = B[i] > 0 ? 1 : -1, mx = 0; bool e = false;
    while (j < N && B[j] * sg > -.002 && A[j] - A[u] < 60) { if (B[j] * sg >= .002) { u = j; mx = max(mx, B[j] * sg); } if (G[j]->rise && G[j]->yaw && !G[j]->wy) e = true; j++; }
    D l = A[u] - A[i], mxl = e ? 362 : 243; esp += e; if (l > mxl) cv += .4 + (l - mxl) / 30;
    if (mx > .00865 && mx < .0098) cv += 1;
    if (mx > .0105 && l > 110) { D q = 0; bool t = false; for (int k = i - 1; k > 0 && A[i] - A[k] < 230; k--) { if (A[i] - A[k] < 85) q = max(q, fabs(B[k])); if (G[k]->boost) t = true; } if (q > .0032) cv += 1; if (t) cv += 1; }
    i = u + 1; }
  cv += max(0, esp - 1);
  { static vector<D> IT, RC; IT.clear(); RC.clear(); for (int i = 0; i < N; i++) if (kk[i] == 0) { if (G[i]->item) IT.push_back(A[i]); if (G[i]->rec) RC.push_back(A[i]); }      // distribuição de caixas e recargas
    auto vao = [&](vector<D> &v, D mx, D mn) { if (v.empty()) return 3.0; D c = 0; for (size_t i = 0; i < v.size(); i++) { D g = i + 1 < v.size() ? v[i + 1] - v[i] : v[0] + tot - v[i]; c += max(0.0, g - mx) / 200 + (g < mn ? .4 : 0); } return c; };
    cv += vao(IT, 1500, 480) + vao(RC, 3700, 1300); }
  D gt = 0; for (auto &id : ids) for (auto &g : P[id]) if (fabs(g.yaw) < 300) gt += g.yaw; cv += fabs(fabs(gt) - TT[TI].giro) / 90 * .9;
  { D mx = 0, mz = 0, xx = 0, zz = 0, xz = 0; int n = 0; for (int i = 0; i < N; i += 8) mx += X[i], mz += Z[i], n++; mx /= n; mz /= n; for (int i = 0; i < N; i += 8) { D a = X[i] - mx, b = Z[i] - mz; xx += a * a; zz += b * b; xz += a * b; }
    D q = sqrt((xx - zz) * (xx - zz) + 4 * xz * xz), ar = sqrt((xx + zz + q) / max(1.0, xx + zz - q)); cv += max(0.0, fabs(log(ar / TT[TI].along)) - .12) * 1.2; }
  best = max(best, run + dc + 52); D n45 = 0; for (auto &id : ids) n45 += id == "curva45E" || id == "curva45D";   // 45° só quando ajuda a fechar
  D pa = max(0.0, best - 290) / 60 + max(0.0, n45 - 4) * .1, tt = cf + cl + cH + tb + it + ob + pa + cv;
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
  if (det) { printf("total %.3f folga %.2f cruz %d fecha %.2f comp %.2f alt %.2f turbo %.2f caixa %.2f obst %.2f parado %.2f curva %.2f | L=%.0f y=%.0f..%.0f fim=(%.0f %.0f %.0f)\n", tt, ov, (int)cr.size(), cf, cl, cH, tb, it, ob, pa, cv, tot, y0, y1, p.x, p.y, p.z); for (auto &l : lug) printf("  encosta %d00 x %d00: %.2f\n", l.first / 1000, l.first % 1000, l.second); }
  if (det) { printf("PLANTA"); for (int k = 0; k < 256; k++) { D q = tot * k / 256; int i = lower_bound(A.begin(), A.end(), q) - A.begin(); if (i < N) printf(" %.0f,%.0f", X[i], Z[i]); else { D t = (q - len) / max(1.0, dc); printf(" %.0f,%.0f", p.x * (1 - t), p.z * (1 - t)); } } puts(""); }
  return tt; }
static bool livre(const string &t) { return t == "*" || t == "~" || t == "^" || t == "<" || t == ">"; }
int main(int c, char **v) {
  ifstream f(v[1]); string l; while (getline(f, l)) { stringstream q(l); string t, id; q >> t; if (t == "GERAL") q >> GS >> YAW; if (t == "T") { Seg g; q >> id >> g.L >> g.yaw >> g.pitch >> g.roll >> g.shift >> g.rise >> g.w >> g.ez >> g.wy >> g.bk >> g.boost >> g.item >> g.obs >> g.gap >> g.ev >> g.rec; P[id].push_back(g); } }
  roteiros(getenv("ROT") ? getenv("ROT") : "tools/roteiros.txt"); TI = atoi(v[2]); D secs = atof(v[3]); rg.seed(atoi(v[4]) * 7919 + TI); if (c > 5) { VS a; for (int i = 5; i < c; i++) a.push_back(v[i]); cost(a, true); return 0; }
  VS R = sp(TT[TI].R); vector<int> sl; for (int i = 0; i < (int)R.size(); i++) if (livre(R[i])) sl.push_back(i);
  VS CE, CD; for (auto &q : TT[TI].C) (q.back() == 'E' ? CE : CD).push_back(q);
  auto pool = [&](int i) -> VS & { return R[i] == "*" ? TT[TI].C : R[i] == "<" ? CE : R[i] == ">" ? CD : R[i] == "~" ? S : TT[TI].U; }; VS s(R.size());
  auto ids = [&]() { VS o; for (int i = 0; i < (int)R.size(); i++) for (auto &t : sp(livre(R[i]) ? s[i] : R[i])) o.push_back(t); return o; };
  auto rp = [&](int i) { VS &p = pool(i); s[i] = p[rg() % p.size()]; }; auto t0 = chrono::steady_clock::now(); auto el = [&]() { return chrono::duration<D>(chrono::steady_clock::now() - t0).count(); };
  D gb = 1e9; VS gi; long ev = 0;
  while (el() < secs) { for (int i : sl) rp(i); D cur = cost(ids()); const int IT = 150000;
    for (int k = 0; k < IT && el() < secs; k++) { D te = 4 * pow(.03 / 4, D(k) / IT); VS b = s; D u = rnd();
      if (u < .25) { int q = rg() % (sl.size() - 1); for (int w = q + 1; w < (int)sl.size(); w++) if (R[sl[w]] == R[sl[q]]) { swap(s[sl[q]], s[sl[w]]); break; } } else { rp(sl[rg() % sl.size()]); if (u < .6) rp(sl[rg() % sl.size()]); }
      D lim = cur - te * log(rnd() + 1e-12), n = cost(ids(), false, lim); ev++; if (n <= lim) { cur = n; if (n < gb) { gb = n; gi = ids(); } } else s = b; if (gb < .02) break; }
    fprintf(stderr, "%.0fs ev=%ld rodada=%.2f melhor=%.3f\n", el(), ev, cur, gb); if (gb < .02) break; }
  cost(gi, true); printf("["); for (int i = 0; i < (int)gi.size(); i++) printf("%s\"%s\"", i ? ", " : "", gi[i].c_str()); puts("]"); }
