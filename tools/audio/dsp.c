// Núcleo de DSP do gerador de áudio do Patrulha Neon (chamado pelo nucleo.py via ctypes).
// gcc -O2 -shared -fPIC -o dsp.so dsp.c -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define PI 3.14159265358979323846

// Filtro de estado variável (TPT/Zavalishin), corte por amostra. modo: 0 LP, 1 BP, 2 HP, 3 notch. Estável com modulação rápida.
void svf(const double* in, const double* fc, double q, double* out, int n, double sr, int modo) {
    double ic1 = 0, ic2 = 0, k = 1.0 / q;
    for (int i = 0; i < n; i++) {
        double f = fc[i]; if (f > sr * 0.45) f = sr * 0.45; if (f < 10) f = 10;
        double g = tan(PI * f / sr);
        double a1 = 1.0 / (1.0 + g * (g + k)), a2 = g * a1, a3 = g * a2;
        double v3 = in[i] - ic2;
        double v1 = a1 * ic1 + a2 * v3;
        double v2 = ic2 + a2 * ic1 + a3 * v3;
        ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
        out[i] = modo == 0 ? v2 : modo == 1 ? v1 : modo == 2 ? in[i] - k * v1 - v2 : in[i] - k * v1;
    }
}

// Passa-baixas de 4 polos com realimentação saturada (escada), corte por amostra; res 0..1 (perto de 1 quase oscila).
void escada(const double* in, const double* fc, double res, double drive, double* out, int n, double sr) {
    double s1 = 0, s2 = 0, s3 = 0, s4 = 0;
    for (int i = 0; i < n; i++) {
        double f = fc[i]; if (f > sr * 0.4) f = sr * 0.4; if (f < 10) f = 10;
        double g = 1.0 - exp(-2 * PI * f / sr);
        // duas passadas por amostra (sobreamostragem simples) para manter a ressonância afinada
        for (int k = 0; k < 2; k++) {
            double x = tanh((in[i] * drive - 4.0 * res * s4));
            double gg = g * 0.5 * 1.15;
            s1 += gg * (x - s1); s2 += gg * (s1 - s2); s3 += gg * (s2 - s3); s4 += gg * (s3 - s4);
        }
        out[i] = s4;
    }
}

// Eco estéreo cruzado (pingue-pongue) com passa-baixas e passa-altas na realimentação. Entrada mono, saída só o efeito.
void eco(const double* in, int n, int dL, int dR, double fb, double lp, double hp, double* outL, double* outR) {
    int m = dL > dR ? dL : dR; m += 4;
    double* bl = calloc(m, sizeof(double)); double* br = calloc(m, sizeof(double));
    double zl = 0, zr = 0, hl = 0, hr = 0; int p = 0;
    for (int i = 0; i < n; i++) {
        double l = bl[(p + m - dL) % m], r = br[(p + m - dR) % m];
        zl += lp * (l - zl); zr += lp * (r - zr);          // passa-baixas
        hl += hp * (zl - hl); hr += hp * (zr - hr);        // passa-altas = sinal - lento
        double fl = zl - hl, fr = zr - hr;
        outL[i] = fl; outR[i] = fr;
        bl[p] = in[i] + fr * fb; br[p] = fl * fb;
        p = (p + 1) % m;
    }
    free(bl); free(br);
}

// Compressor (detector de pico ligado nos dois canais, joelho suave). Grava o ganho linear em g[].
void comp(const double* L, const double* R, int n, double thr, double ratio, double att, double rel, double knee, double sr, double* g) {
    double ca = exp(-1.0 / (att * sr)), cr = exp(-1.0 / (rel * sr)), env = 0;
    for (int i = 0; i < n; i++) {
        double a = fabs(L[i]), b = fabs(R[i]); double x = a > b ? a : b;
        double xd = 20 * log10(x + 1e-9), over = xd - thr, gr;
        if (over <= -knee / 2) gr = 0;
        else if (over >= knee / 2) gr = over * (1 - 1 / ratio);
        else { double t = over + knee / 2; gr = (1 - 1 / ratio) * t * t / (2 * knee); }
        env = gr > env ? ca * env + (1 - ca) * gr : cr * env + (1 - cr) * gr;
        g[i] = pow(10, -env / 20);
    }
}

// Seguidor de envoltória de um polo com ataque e soltura diferentes.
void seguidor(const double* in, int n, double att, double rel, double sr, double* out) {
    double ca = exp(-1.0 / (att * sr)), cr = exp(-1.0 / (rel * sr)), e = 0;
    for (int i = 0; i < n; i++) { double x = fabs(in[i]); e = x > e ? ca * e + (1 - ca) * x : cr * e + (1 - cr) * x; out[i] = e; }
}

// Pente com realimentação filtrada (corda dedilhada / ressonador metálico).
void pente(const double* in, int n, double atraso, double fb, double amort, double* out) {
    int m = (int)atraso + 3; double* b = calloc(m, sizeof(double)); int p = 0; double z = 0, fr = atraso - (int)atraso;
    for (int i = 0; i < n; i++) {
        int i0 = (p + m - (int)atraso) % m, i1 = (i0 + m - 1) % m;
        double d = b[i0] * (1 - fr) + b[i1] * fr;
        z += amort * (d - z);
        double y = in[i] + z * fb; b[p] = y; out[i] = y; p = (p + 1) % m;
    }
    free(b);
}
