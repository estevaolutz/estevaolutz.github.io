// DSP da trilha (compilado e chamado por musica_lib.py): voz subtrativa/FM com PolyBLEP a 2x, corda dedilhada,
// filtro com varredura e compressor. Todas as escritas são circulares (módulo N): a cauda dobra sobre o começo do laço.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define SR 44100.0
#define OSR 88200.0
#define PI 3.14159265358979323846
typedef struct {
  double freq, freq0, glide, gate, vel, pan;
  double saw, pulse, pw, pwm, pwmr, sub, sine, noise;
  double uni, det, spread, prand, seed;
  double fc, fenv, fend, res, fa, fd, fs, fr, lfor, lfod, lfoph;
  double a, d, s, r;
  double drive, vib, vibr, vibd;
  double fm1, r1, d1, fm2, r2, d2;
  double hp, trem, tremr;
} P;
static unsigned rs;
static inline double rnd(void){ rs ^= rs<<13; rs ^= rs>>17; rs ^= rs<<5; return rs/4294967296.0; }
static inline double blep(double t, double dt){
  if(t<dt){ t/=dt; return t+t-t*t-1; }
  if(t>1-dt){ t=(t-1)/dt; return t*t+t+t+1; }
  return 0; }
static inline double fsat(double x){ if(x>3)return 1; if(x<-3)return -1; double q=x*x; return x*(27+q)/(27+9*q); }
typedef struct { double a,b; } Svf;
static inline double lp(Svf*z,double x,double g,double k,double h){
  double v3=x-z->b, v1=h*(z->a+g*v3), v2=z->b+g*v1; z->a=2*v1-z->a; z->b=2*v2-z->b; return v2; }
static double FIR[47]; static int firok=0;
static void fir(void){ double s=0; for(int i=0;i<47;i++){ double x=(i-23)*.5*.92; double w=.42-.5*cos(2*PI*(i+.5)/47)+.08*cos(4*PI*(i+.5)/47);
  FIR[i]=(x==0?1:sin(PI*x)/(PI*x))*w; s+=FIR[i]; } for(int i=0;i<47;i++)FIR[i]/=s; firok=1; }
// envelope ADSR exponencial em função do tempo
static inline double env(double t,double gate,double a,double d,double s,double r){
  double v; double tt=t<gate?t:gate;
  if(tt<a) v=tt/a; else v=s+(1-s)*exp(-(tt-a)/d);
  if(t>=gate) v*=exp(-(t-gate)/r);
  return v; }
void synth(float*L,float*R,long N,long st,const P*p){
  if(!firok)fir();
  rs=(unsigned)(p->seed*7919)+12345u; for(int i=0;i<8;i++)rnd();
  int U=(int)p->uni; if(U<1)U=1; if(U>16)U=16;
  double ph[16],mu[16],gl[16],gr[16];
  for(int u=0;u<U;u++){ double x=U>1?2.0*u/(U-1)-1:0; mu[u]=pow(2,x*(1+.06*(rnd()-.5))*p->det/1200); ph[u]=rnd()*p->prand;
    double pn=(u&1?1:-1)*(U>1?(.35+.65*fabs(x)):0)*p->spread; if(U==1)pn=0; pn+=p->pan; if(pn>1)pn=1; if(pn<-1)pn=-1;
    gl[u]=cos((pn+1)*PI/4)*1.41421/sqrt(U); gr[u]=sin((pn+1)*PI/4)*1.41421/sqrt(U); }
  double npl=cos((p->pan+1)*PI/4)*1.41421,npr=sin((p->pan+1)*PI/4)*1.41421;
  double psub=0,ps=0,pm1=0,pm2=0; Svf z[2][3]; memset(z,0,sizeof z);
  double len=p->gate+p->r*6.9; long n2=(long)(len*OSR)+64; double hl[47]={0},hr[47]={0}; int hi=0;
  double g=.1,k=1,h=1,kb=1.2,hb=1,am=0,fq=p->freq,hg=0,hh=1; double lt=log(p->freq0/p->freq);
  double nl=0,nr=0; double gtot=p->vel, pwv=p->pw;
  for(long i=0;i<n2;i++){ double t=i/OSR;
    if((i&15)==0){
      double gg=p->glide>0?exp(lt*exp(-t/p->glide)):1; double vd=t<p->vibd?0:(t-p->vibd<.4?(t-p->vibd)/.4:1);
      fq=p->freq*gg*pow(2,p->vib*vd*sin(2*PI*p->vibr*t)/1200);
      double fe=env(t,p->gate,p->fa,p->fd,p->fs,p->fr);
      double x=p->fenv*fe+p->fend*(t/p->gate>1?1:t/p->gate)+p->lfod*sin(2*PI*(p->lfor*t+p->lfoph));
      double fc=p->fc*pow(2,x); if(fc>20000)fc=20000; if(fc<20)fc=20;
      g=tan(PI*fc/OSR); k=2-1.96*p->res; h=1/(1+g*(g+k)); kb=1.6-.6*p->res; hb=1/(1+g*(g+kb));
      if(p->hp>0){ hg=tan(PI*p->hp/OSR); hh=1/(1+hg*(hg+1.414)); }
      am=1; pwv=p->pw+p->pwm*sin(2*PI*p->pwmr*t+p->seed);
    }
    double l=0,r=0;
    if(p->saw!=0||p->pulse!=0) for(int u=0;u<U;u++){ double dt=fq*mu[u]/OSR; ph[u]+=dt; if(ph[u]>=1)ph[u]-=1; double a=ph[u],o=0;
      if(p->saw!=0) o+=p->saw*(2*a-1-blep(a,dt));
      if(p->pulse!=0){ double b=a+1-pwv; if(b>=1)b-=1; o+=p->pulse*((a<pwv?1:-1)+blep(a,dt)-blep(b,dt)-(2*pwv-1)); }
      l+=o*gl[u]; r+=o*gr[u]; }
    double m=0;
    if(p->sub!=0){ psub+=fq*.5/OSR; if(psub>=1)psub-=1; m+=p->sub*sin(2*PI*psub); }
    if(p->sine!=0){ double mod=0;
      if(p->fm1!=0){ pm1+=fq*p->r1/OSR; if(pm1>=1)pm1-=1; mod+=p->fm1*exp(-t/p->d1)*sin(2*PI*pm1); }
      if(p->fm2!=0){ pm2+=fq*p->r2/OSR; if(pm2>=1)pm2-=1; mod+=p->fm2*exp(-t/p->d2)*sin(2*PI*pm2); }
      ps+=fq/OSR; if(ps>=1)ps-=1; m+=p->sine*sin(2*PI*ps+mod); }
    l+=m*npl; r+=m*npr;
    if(p->noise!=0){ nl=2*rnd()-1; nr=2*rnd()-1; l+=p->noise*nl*npl; r+=p->noise*nr*npr; }
    if(p->fc<19000){ l=lp(&z[0][0],l,g,k,h); r=lp(&z[1][0],r,g,k,h);
      if(p->res>.3){ l=1.5*fsat(l/1.5); r=1.5*fsat(r/1.5); }
      l=lp(&z[0][1],l,g,kb,hb); r=lp(&z[1][1],r,g,kb,hb); }
    if(p->drive>0){ double dg=1+p->drive*4, c=1/pow(dg,.72); l=fsat(l*dg)*c; r=fsat(r*dg)*c; }
    if(p->hp>0){ Svf*q=&z[0][2]; double v3=l-q->b,v1=hh*(q->a+hg*v3),v2=q->b+hg*v1; q->a=2*v1-q->a;q->b=2*v2-q->b; l=l-1.414*v1-v2;
      q=&z[1][2]; v3=r-q->b;v1=hh*(q->a+hg*v3);v2=q->b+hg*v1; q->a=2*v1-q->a;q->b=2*v2-q->b; r=r-1.414*v1-v2; }
    double e=env(t,p->gate,p->a,p->d,p->s,p->r); if(p->trem>0) e*=1-p->trem*(.5+.5*sin(2*PI*p->tremr*t));
    double tail=(n2-i)/2000.0; if(tail<1)e*=tail; e*=gtot;
    hl[hi]=l*e; hr[hi]=r*e; hi=(hi+1)%47;
    if(i&1){ double a=0,b=0; int j=hi; for(int q=0;q<47;q++){ a+=FIR[q]*hl[j]; b+=FIR[q]*hr[j]; if(++j==47)j=0; }
      long o=(st+(i>>1)-12)%N; if(o<0)o+=N; L[o]+=a; R[o]+=b; }
  }
}
// corda dedilhada (Karplus-Strong com atraso fracionário, posição de palheta e alavanca de afinação)
void pluck(float*L,float*R,long N,long st,double f,double dur,double t60,double bright,double pos,double vel,double pan,double bend,double bendt,double vib,double vibr,double seed){
  rs=(unsigned)(seed*7919)+777u; for(int i=0;i<8;i++)rnd();
  enum{M=8192}; static double d[M]; memset(d,0,sizeof d); long n=(long)((dur+.25)*SR); int w=0; double per=SR/f; int ip=(int)per+1;
  static double ex[M]; double lpz=0; double sm=0; for(int i=0;i<ip;i++){ double x=2*rnd()-1; lpz+=(x-lpz)*(.15+.8*bright); ex[i]=lpz; sm+=lpz; } sm/=ip;
  for(int i=0;i<ip;i++)ex[i]-=sm; int pp=(int)(per*pos); if(pp<1)pp=1;
  double y1=0,dc=0,dcx=0; double gl=cos((pan+1)*PI/4)*1.414*vel,gr=sin((pan+1)*PI/4)*1.414*vel;
  for(long i=0;i<n;i++){ double t=i/SR; double ff=f*pow(2,(bend*exp(-t/bendt)+vib*(t>.25?1:t/.25)*sin(2*PI*vibr*t))/12);
    double b=.5+.5*bright; double D=SR/ff-(1-b)/b-1; if(D<2)D=2; if(D>M-4)D=M-4; int k=(int)D; double fr=D-k;
    double a=d[(w-k)&(M-1)],c=d[(w-k-1)&(M-1)],a0=d[(w-k+1)&(M-1)],c1=d[(w-k-2)&(M-1)];
    double x=a+.5*fr*(c-a0+fr*(2*a0-5*a+4*c-c1+fr*(3*(a-c)+c1-a0)));
    y1+=(x-y1)*b; double g=pow(.001,1/(f*t60)); double e=(i<ip?ex[i]:0)-((i>=pp&&i<ip+pp)?ex[i-pp]:0);
    double v=y1*g+e; if(t>dur)v*=.997; d[(++w)&(M-1)]=v; dc=v-dcx+.995*dc; dcx=v;
    double o=dc; double tl=(n-i)/1000.0; if(tl<1)o*=tl; long q=(st+i)%N; L[q]+=o*gl; R[q]+=o*gr; }
}
// SVF estéreo com corte por amostra (modo 0 pb, 1 pa, 2 pf, 3 rejeita); duas voltas para fechar o laço
void svfmod(float*x,long N,const float*fc,double res,int mode){
  double a=0,b=0,k=2-1.96*res; for(int pass=0;pass<2;pass++) for(long i=0;i<N;i++){ double f=fc[i]; if(f>19000)f=19000; double g=tan(PI*f/SR),h=1/(1+g*(g+k));
    double in=x[i],v3=in-b,v1=h*(a+g*v3),v2=b+g*v1; a=2*v1-a;b=2*v2-b;
    if(pass) x[i]=mode==0?v2:mode==1?in-k*v1-v2:mode==2?k*v1:in-k*v1; } }
// compressor estéreo ligado (joelho suave), laço fechado; devolve redução média em dB
double comp(float*L,float*R,const float*sc,long N,double thr,double ratio,double att,double rel,double knee,double mk){
  double e=0,ca=exp(-1/(att*SR)),cr=exp(-1/(rel*SR)),rms=0,cs=exp(-1/(.005*SR)),sum=0; mk=pow(10,mk/20);
  for(int pass=0;pass<2;pass++) for(long i=0;i<N;i++){ double s=sc[i]; rms=s*s+(rms-s*s)*cs; double db=4.3429448*log(rms+1e-12)-thr,gr;
    if(db<-knee/2)gr=0; else if(db>knee/2)gr=db*(1-1/ratio); else gr=(1-1/ratio)*(db+knee/2)*(db+knee/2)/(2*knee);
    e=gr>e?gr+(e-gr)*ca:gr+(e-gr)*cr; if(pass){ double g=pow(10,-e/20)*mk; L[i]*=g; R[i]*=g; sum+=e; } }
  return sum/N; }
