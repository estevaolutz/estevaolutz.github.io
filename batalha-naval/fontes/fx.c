#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static float h3(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffff)/65535.f;}
static inline float sm(float t){return t*t*(3-2*t);}
static float ns(float x,float y,float z){int X=floorf(x),Y=floorf(y),Z=floorf(z);float a=sm(x-X),b=sm(y-Y),c=sm(z-Z);
#define L(p,q,t) ((p)+((q)-(p))*(t))
 return L(L(L(h3(X,Y,Z),h3(X+1,Y,Z),a),L(h3(X,Y+1,Z),h3(X+1,Y+1,Z),a),b),L(L(h3(X,Y,Z+1),h3(X+1,Y,Z+1),a),L(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),a),b),c);}
static float fbm(float x,float y,float z,int o){float s=0,a=.5,t=0;for(int i=0;i<o;i++){s+=a*ns(x,y,z);t+=a;a*=.54;float X=x*.8f+y*.6f,Y=(-.6f*x+.8f*y)*.8f+z*.6f,Z=-(-.6f*x+.8f*y)*.6f+z*.8f;x=X*2.03f+11.3f;y=Y*2.03f+5.1f;z=Z*2.03f+7.7f;}return s/t;}
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static int mode;static float T,SEED;
/* devolve densidade e calor */
static float field(float x,float y,float z,int oct,float*heat){
 *heat=0;
 if(mode==0){ float R=.12f+.47f*(1-expf(-7.f*T))+.16f*T, r=sqrtf(x*x+y*y+z*z)/R; if(r>2.1f)return 0;
  float n=fbm(x/R*1.7f+SEED,y/R*1.7f+SEED*2,z/R*1.7f-T*2.4f,oct); float d=1.05f-r+(n-.5f)*3.1f; float th=.05f+ss(.3f,1.f,T)*.95f;
  d=(d-th)*3.6f; if(d<=0)return 0; float m=fbm(x/R*2.6f+40,y/R*2.6f,z/R*2.6f-T*3.f,oct>3?4:2);
  float life=expf(-3.4f*T); float hot=ss(.40f+.34f*(1-life),.72f+.25f*(1-life),m+.18f*(1-r)+.05f); *heat=hot*(.25f+1.25f*life)+1.0f*expf(-20*T); if(T>.6f)*heat*=1-ss(.6f,.8f,T);
  return cl(d,0,1.5f)*(1-ss(.55f,1.f,T)*.9f); }
 if(mode==1){ /* fogo com fumaça levada pelo vento; em ciclo */
  float D=0,Hh=0; x+=.52f;y-=.52f;z+=.45f; float ax=.52f,ay=-.52f,az=.677f,l=x*ax+y*ay+z*az; if(l<-.25f||l>1.75f)return 0;
  float px=x-ax*l,py=y-ay*l,pz=z-az*l,q=sqrtf(px*px+py*py+pz*pz),w=.15f+.25f*cl(l,0,2); if(q>w*1.9f)return 0;
  for(int k=0;k<2;k++){float t=T+k,g=k?1-T:T; g=k?T:1-T; t=k?T-1:T; float u=l*2.6f-t*2.6f; float n=fbm(px*4.6f+SEED,py*4.6f+u*.4f,pz*4.6f-u*1.5f+20,oct);
   float d=1-q/w+(n-.5f)*2.4f-.25f; D+=g*d; Hh+=g*n;}
  D=(D-.02f)*3.4f; if(D<=0)return 0; float f=1-ss(.05f,.85f,l); *heat=cl(f*(.35f+1.5f*ss(.4f,.8f,Hh)),0,1.4f); return cl(D,0,1.3f)*(1-ss(.75f,1.7f,l))*ss(-.2f,.0f,l)*(.55f+.45f*f); }
 { float r=sqrtf(x*x+y*y)+1e-4f,cx=x/r,cy=y/r,R=.10f+.62f*(1-expf(-4.f*T)); if(r>R*1.45f+.05f)return 0;
  float n=fbm(cx*2.6f+SEED,cy*2.6f+SEED,r*2.4f-T*3.5f,oct), n2=fbm(x*5.5f+SEED,y*5.5f,z*4+T*1.2f,oct);
  float up=T<.62f?sinf(T/.62f*3.14159f):0, edge=R*(.72f+.75f*n);
  float D=0; if(up>0){ float hg=up*.75f*ss(1.1f,.1f,r/edge)*(.35f+1.3f*n); if(z>-.05f&&z<hg) D=(1-r/edge)*2.2f+(n2-.46f-.28f*T)*5.f; 
    float c=.20f*(1-T*.9f); if(z>-.05f&&z<up*1.05f) D=fmaxf(D,((1-r/c)*1.6f+(n2-.42f)*4.f)*up); }
  if(z<.03f&&z>-.06f){ float f=ss(1.15f,.55f,r/(R*(.8f+.5f*n)))*1.1f-.55f+(n2-.5f)*4.6f-T*1.25f+.35f; f=fmaxf(f,(1-fabsf(r/R-.93f)/.13f)*1.2f+(n2-.5f)*4.f-T*1.5f); D=fmaxf(D,f*.9f); }
  if(D<=0)return 0; return cl(D*1.6f,0,1.7f)*(1-ss(.5f,1,T)); }
}
int main(int c,char**v){ mode=atoi(v[1]);int N=atoi(v[2]),F=atoi(v[3]),f0=atoi(v[4]),f1=atoi(v[5]);SEED=atof(v[6]);FILE*o=fopen(v[7],"wb");float lx=-.48,ly=-.6,lz=.64;
 for(int f=f0;f<f1;f++){T=mode==1?(float)f/F:(f+.5f)/F;for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=(i+.5f)/N*2-1,y=(j+.5f)/N*2-1,Tr=1,r=0,g=0,b=0;int S=72;float st=2.4f/S;
  for(int k=0;k<S&&Tr>.02f;k++){float z=1.2f-(k+h3(i,j,f))*st,he;float d=field(x,y,z,5,&he);if(d<=0)continue;float sh=0,q;for(int s=1;s<=5;s++)sh+=field(x+lx*s*.09f,y+ly*s*.09f,z+lz*s*.09f,3,&q);
   float sun=expf(-sh*(mode==2?.35f:.62f)),a=1-expf(-d*st*(mode==2?22:mode==1?12:19)),R,G,B;
   if(mode==2){R=.60f*sun+.42f;G=.62f*sun+.47f;B=.62f*sun+.52f;}
   else{float A=mode==1?.10f:.085f;R=A*(sun*2.0f+.32f);G=A*.93f*(sun*1.9f+.34f);B=A*.86f*(sun*1.8f+.38f);
    float h=he;R+=4.4f*powf(h,1.5f);G+=1.55f*powf(h,2.3f);B+=.42f*powf(h,4.2f);}
   r+=Tr*a*R;g+=Tr*a*G;b+=Tr*a*B;Tr*=1-a;}
  float A=1-Tr,e=1; float rr=sqrtf(x*x+y*y); if(mode!=1)e=1-ss(.9f,1.f,rr); else e=1-ss(.86f,1.f,fmaxf(fabsf(x),fabsf(y))); 
  float M=fmaxf(A,1e-3f);float C[3]={r/M,g/M,b/M};unsigned char p[4];for(int q=0;q<3;q++){float w=C[q];w=mode==2?w:w*(1+w/12)/(1+w*.55f)*1.12f;p[q]=cl(powf(cl(w,0,1),1/2.2f)*255,0,255);}p[3]=cl(A*e*255,0,255);fwrite(p,1,4,o);} }
 fclose(o);return 0;}
