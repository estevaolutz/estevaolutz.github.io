// Antes do flop, cash 6-max, 100 bb: CFR com desconto, vetorizado nas 169 classes de mão.
// Potes que chegam ao flop valem: equidade*pote líquido + ajuste medido pelo solver de depois do flop.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#define N 169
#define MAXN 6000
static const char*R="23456789TJQKA";static const char*PN[6]={"LJ","HJ","CO","BTN","SB","BB"};
static char NM[N][4];static int H1[N],H2[N],SU[N];static float NC[N][N],EQ[N][N],PR[N];
static int idx(int a,int b,int s){if(a<b){int t=a;a=b;b=t;}return a==b?a*13+b:s?a*13+b:b*13+a;}
static uint32_t rs=2463534242u;static inline uint32_t rnd(){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return rs;}
static int ev7(const int*c){int cr[13]={0},cs[4]={0};unsigned m=0,ms[4]={0};for(int i=0;i<7;i++){int r=c[i]>>2,s=c[i]&3;cr[r]++;cs[s]++;m|=1u<<r;ms[s]|=1u<<r;}
 #define ST(x) ({unsigned y=((x)<<1)|((x)>>12&1);int z=-1;for(int k=9;k>=0;k--)if(((y>>k)&31)==31){z=k;break;}z;})
 for(int s=0;s<4;s++)if(cs[s]>=5){int z=ST(ms[s]);if(z>=0)return 8<<24|z;}
 int q=-1,t=-1,t2=-1,p=-1,p2=-1;for(int r=12;r>=0;r--){if(cr[r]==4)q=r;else if(cr[r]==3){if(t<0)t=r;else if(t2<0)t2=r;}else if(cr[r]==2){if(p<0)p=r;else if(p2<0)p2=r;}}
 int k[5],n;
 #define KK(e1,e2,c) n=0;for(int r=12;r>=0&&n<c;r--)if(cr[r]&&r!=e1&&r!=e2)k[n++]=r;
 if(q>=0){KK(q,q,1)return 7<<24|q<<4|k[0];}
 if(t>=0&&(t2>=0||p>=0)){int b=t2>p?t2:p;return 6<<24|t<<4|b;}
 for(int s=0;s<4;s++)if(cs[s]>=5){int v=0,c=0;for(int r=12;r>=0&&c<5;r--)if(ms[s]>>r&1){v=v<<4|r;c++;}return 5<<24|v;}
 {int z=ST(m);if(z>=0)return 4<<24|z;}
 if(t>=0){KK(t,t,2)return 3<<24|t<<8|k[0]<<4|k[1];}
 if(p2>=0){KK(p,p2,1)return 2<<24|p<<8|p2<<4|k[0];}
 if(p>=0){KK(p,p,3)return 1<<24|p<<12|k[0]<<8|k[1]<<4|k[2];}
 KK(-1,-1,5)return k[0]<<16|k[1]<<12|k[2]<<8|k[3]<<4|k[4];}
static int combos(int h,int c[12][2]){int n=0;for(int a=0;a<4;a++)for(int b=0;b<4;b++){if(H1[h]==H2[h]){if(a<b)c[n][0]=H1[h]*4+a,c[n++][1]=H2[h]*4+b;}else if((a==b)==SU[h])c[n][0]=H1[h]*4+a,c[n++][1]=H2[h]*4+b;}return n;}
static void tabelas(){for(int i=0;i<13;i++)for(int j=0;j<13;j++){int h=i*13+j;H1[h]=i>j?i:j;H2[h]=i>j?j:i;SU[h]=i>j;NM[h][0]=R[H1[h]];NM[h][1]=R[H2[h]];if(i!=j)NM[h][2]=SU[h]?'s':'o';}
 for(int a=0;a<N;a++){int ca[12][2],na=combos(a,ca);PR[a]=na/1326.f;for(int b=0;b<N;b++){int cb[12][2],nb=combos(b,cb),k=0;for(int i=0;i<na;i++)for(int j=0;j<nb;j++)if(ca[i][0]!=cb[j][0]&&ca[i][0]!=cb[j][1]&&ca[i][1]!=cb[j][0]&&ca[i][1]!=cb[j][1])k++;NC[a][b]=k/(float)na/1225.f;}}
 FILE*f=fopen("dados/eq.bin","rb");if(f){if(fread(EQ,sizeof EQ,1,f)!=1)exit(1);fclose(f);return;}
 for(int a=0;a<N;a++)for(int b=a;b<N;b++){int ca[12][2],na=combos(a,ca),cb[12][2],nb=combos(b,cb);double w=0;const int S=30000;for(int s=0;s<S;s++){int i,j;do{i=rnd()%na;j=rnd()%nb;}while(ca[i][0]==cb[j][0]||ca[i][0]==cb[j][1]||ca[i][1]==cb[j][0]||ca[i][1]==cb[j][1]);uint64_t u=1ull<<ca[i][0]|1ull<<ca[i][1]|1ull<<cb[j][0]|1ull<<cb[j][1];int x[7],y[7];for(int k=0;k<5;k++){int c;do c=rnd()%52;while(u>>c&1);u|=1ull<<c;x[k]=y[k]=c;}x[5]=ca[i][0];x[6]=ca[i][1];y[5]=cb[j][0];y[6]=cb[j][1];int p=ev7(x),q=ev7(y);w+=p>q?1:p==q?.5:0;}EQ[a][b]=w/S;EQ[b][a]=1-w/S;if(a==b)EQ[a][b]=.5;}
 f=fopen("dados/eq.bin","wb");fwrite(EQ,sizeof EQ,1,f);fclose(f);}
typedef struct{int term,ator,na,ch[3],np,pl[6];float am[3];char ac[3];float b[6],pote;char nome[96];float *reg,*soma,*est;float *aj[2];float liq;int medido;}No;
static No T[MAXN];static int nT=0;
static const int PO[6]={2,3,4,5,0,1}; // ordem de agir depois do flop
typedef struct{float b[6];int fora[6],vol[6],falta[6],r,quem,call;}Es;
static int prox(Es*e,int p){for(int k=1;k<=6;k++){int q=(p+k)%6;if(e->falta[q]&&!e->fora[q])return q;}return -1;}
static float tam(Es*e,int p){float m=e->b[e->quem<0?5:e->quem];if(e->r==0)return p==4?3:2.5;if(e->r==1){if(e->call)return p==5?14:p==4?13.5:11;if(p==5)return e->quem==4?9:12;return p==4?11:7.5;}
 if(e->r==2)return PO[p]>PO[e->quem]?m*2.2f:m*2.7f;return 100;}
static int cria(Es e,int p,const char*nome){int id=nT++;if(nT>=MAXN){puts("arvore");exit(1);}No*n=&T[id];memset(n,0,sizeof*n);strcpy(n->nome,nome);memcpy(n->b,e.b,sizeof e.b);
 int viv=0;for(int i=0;i<6;i++){n->pote+=e.b[i];if(!e.fora[i])n->pl[viv++]=i;}n->np=viv;
 if(viv==1||p<0){n->term=viv==1?1:e.r>=4?2:3;n->ator=-1;return id;}
 n->ator=p;int k=0;Es f=e;char s[96];
 f.fora[p]=1;f.falta[p]=0;snprintf(s,96,"%s %s:f",nome,PN[p]);int c=cria(f,prox(&f,p),s);n->ch[k]=c;n->ac[k]='f';n->am[k++]=0;
 int podeC=0;if(e.r==1)podeC=e.call==0||p==5;else if(e.r==2)podeC=e.vol[p];else if(e.r==3)podeC=e.vol[p]&&e.b[p]>5;else if(e.r==4)podeC=1;
 if(podeC){f=e;f.b[p]=e.b[e.quem];f.falta[p]=0;f.vol[p]=1;if(e.r==1&&p!=5)f.call=1;snprintf(s,96,"%s %s:c",nome,PN[p]);c=cria(f,prox(&f,p),s);n->ch[k]=c;n->ac[k]='c';n->am[k++]=f.b[p];}
 int podeR=e.r<4&&!(e.r==0&&p==5)&&!(e.r==2&&e.call&&e.vol[p]&&e.b[p]<5&&0);
 if(podeR){f=e;float v=tam(&e,p);v=roundf(v*2)/2;f.b[p]=v;f.r=e.r+1;f.quem=p;f.vol[p]=1;for(int i=0;i<6;i++)f.falta[i]=i!=p&&!e.fora[i];snprintf(s,96,"%s %s:r",nome,PN[p]);c=cria(f,prox(&f,p),s);n->ch[k]=c;n->ac[k]='r';n->am[k++]=v;}
 n->na=k;n->reg=calloc(3*N,4);n->soma=calloc(3*N,4);n->est=calloc(3*N,4);return id;}
#define TX .05f
/* valor de cada classe do jogador i no terminal, já vezes a chance dos outros */
static void terminal(No*n,float pi[6][N],float u[6][N]){float tot[6];for(int i=0;i<6;i++){tot[i]=0;for(int h=0;h<N;h++)tot[i]+=PR[h]*pi[i][h];}
 int in[6]={0};for(int k=0;k<n->np;k++)in[n->pl[k]]=1;
 if(n->term==1||n->np>2){float e[6][N];float med[6]={0},cf=1,sm=0;if(n->term!=1){for(int a=0;a<n->np;a++){int i=n->pl[a];for(int h=0;h<N;h++){float x=1;for(int b=0;b<n->np;b++)if(b!=a){int j=n->pl[b];float s=0,w=0;for(int g=0;g<N;g++){float q=NC[h][g]*pi[j][g];w+=q;s+=q*EQ[h][g];}x*=w>0?s/w:.5f;}e[a][h]=x*(n->term==3?(PO[i]<2?.8f:a==0?.95f:1.12f):1);med[a]+=PR[h]*pi[i][h]*e[a][h];}med[a]=tot[i]>1e-7f?med[a]/tot[i]:1.f/n->np;sm+=med[a];}if(sm>.2f)cf=1/sm;else cf=5;}
  for(int i=0;i<6;i++){float o=1;for(int j=0;j<6;j++)if(j!=i)o*=tot[j];int a=-1;for(int k=0;k<n->np;k++)if(n->pl[k]==i)a=k;float liq=n->pote*(1-TX*(n->term==3?1.35f:1));
   for(int h=0;h<N;h++)u[i][h]=o*((a<0?0:n->term==1?n->pote:liq*e[a][h]*cf)-n->b[i]);}return;}
 int A=n->pl[0],B=n->pl[1];float fo=1;for(int j=0;j<6;j++)if(!in[j])fo*=tot[j];
 for(int i=0;i<6;i++)if(!in[i]){float o=1;for(int j=0;j<6;j++)if(j!=i)o*=tot[j];for(int h=0;h<N;h++)u[i][h]=-n->b[i]*o;}
 for(int z=0;z<2;z++){int i=z?B:A,j=z?A:B;for(int h=0;h<N;h++){float s=0,w=0,aj=0;const float*q=NC[h],*e=EQ[h],*pj=pi[j],*x=n->aj[1-z];
   if(n->term==3)for(int g=0;g<N;g++){float y=q[g]*pj[g];w+=y;s+=y*e[g];aj+=y*x[g];}else for(int g=0;g<N;g++){float y=q[g]*pj[g];w+=y;s+=y*e[g];}
   u[i][h]=fo*(n->term==3?s*n->liq+w*n->aj[z][h]-aj-w*n->b[i]:s*n->pote*(1-TX)-w*n->b[i]);}}}
static double itw,dp,dn;
static void anda(int id,float pi[6][N],float u[6][N],int med){No*n=&T[id];if(n->term){terminal(n,pi,u);return;}int p=n->ator,K=n->na;float sg[3][N];
 for(int h=0;h<N;h++){float*r=med?n->soma:n->reg,s=0;for(int a=0;a<K;a++)s+=r[a*N+h]>0?r[a*N+h]:0;for(int a=0;a<K;a++)sg[a][h]=s>0?(r[a*N+h]>0?r[a*N+h]:0)/s:1.f/K;}
 float ua[3][6][N];memset(u,0,sizeof(float)*6*N);float sv[N];memcpy(sv,pi[p],sizeof sv);
 for(int a=0;a<K;a++){for(int h=0;h<N;h++)pi[p][h]=sv[h]*sg[a][h];anda(n->ch[a],pi,ua[a],med);for(int i=0;i<6;i++)if(i!=p)for(int h=0;h<N;h++)u[i][h]+=ua[a][i][h];else for(int h=0;h<N;h++)u[p][h]+=sg[a][h]*ua[a][p][h];}
 memcpy(pi[p],sv,sizeof sv);if(med==2){for(int a=0;a<K;a++)memcpy(n->est+a*N,ua[a][p],4*N);return;}if(med)return;
 for(int a=0;a<K;a++)for(int h=0;h<N;h++){float*r=&n->reg[a*N+h];*r=*r*(*r>0?dp:dn)+ua[a][p][h]-u[p][h];n->soma[a*N+h]=n->soma[a*N+h]*itw+sv[h]*sg[a][h];}}
/* melhor resposta de um jogador contra a média dos outros */
static void melhor(int id,int eu,float pi[6][N],float*v){No*n=&T[id];if(n->term){float u[6][N];terminal(n,pi,u);memcpy(v,u[eu],4*N);return;}int p=n->ator,K=n->na;float w[N];
 if(p==eu){for(int h=0;h<N;h++)v[h]=-1e9;for(int a=0;a<K;a++){melhor(n->ch[a],eu,pi,w);for(int h=0;h<N;h++)if(w[h]>v[h])v[h]=w[h];}return;}
 float sv[N];memcpy(sv,pi[p],sizeof sv);memset(v,0,4*N);for(int a=0;a<K;a++){for(int h=0;h<N;h++){float s=0;for(int b=0;b<K;b++)s+=n->soma[b*N+h];pi[p][h]=sv[h]*(s>0?n->soma[a*N+h]/s:1.f/K);}melhor(n->ch[a],eu,pi,w);for(int h=0;h<N;h++)v[h]+=w[h];}memcpy(pi[p],sv,sizeof sv);}
static float GP[6][N];
static void chega(int id,float pi[6][N],FILE*fs,FILE*fp){No*n=&T[id];double alc=1;for(int i=0;i<6;i++){double s=0;for(int h=0;h<N;h++)s+=PR[h]*pi[i][h];alc*=s;}
 if(n->term){if(n->term==3&&n->np==2){fprintf(fp,"%d %.3e %g %d %d|%s\n",id,alc,n->pote,n->pl[0],n->pl[1],n->nome);for(int z=0;z<2;z++){for(int h=0;h<N;h++)fprintf(fp,"%.5f ",pi[n->pl[z]][h]>.004f?pi[n->pl[z]][h]:GP[n->pl[z]][h]<.35f?0.f:-1.f);fputc('\n',fp);}}return;}
 int p=n->ator,K=n->na;double tp=0;for(int h=0;h<N;h++)tp+=PR[h]*pi[p][h];fprintf(fs,"N %d %.3e %s%s\n",id,alc,PN[p],n->nome[0]?n->nome:" -");
 double ot=1;for(int j=0;j<6;j++)if(j!=p){double s=0;for(int h=0;h<N;h++)s+=PR[h]*pi[j][h];ot*=s;}
 for(int a=0;a<K;a++){double f=0;fprintf(fs,"%c %g",n->ac[a],n->am[a]);for(int h=0;h<N;h++){float s=0;for(int b=0;b<K;b++)s+=n->soma[b*N+h];float q=s>0?n->soma[a*N+h]/s:1.f/K;f+=PR[h]*pi[p][h]*q;fprintf(fs," %.4f",q);}fprintf(fs," | %.2f",100*f/(tp+1e-15));for(int h=0;h<N;h++)fprintf(fs," %.4f",n->est[a*N+h]/(ot+1e-30)+n->b[p]);fputc('\n',fs);}
 float sv[N],gv[N];memcpy(sv,pi[p],sizeof sv);memcpy(gv,GP[p],sizeof gv);for(int a=0;a<K;a++){for(int h=0;h<N;h++){float s=0,mx=-1e9;for(int b=0;b<K;b++){s+=n->soma[b*N+h];if(n->est[b*N+h]>mx)mx=n->est[b*N+h];}pi[p][h]=sv[h]*(s>0?n->soma[a*N+h]/s:1.f/K);GP[p][h]=gv[h]+(mx-n->est[a*N+h])/(ot+1e-30);}chega(n->ch[a],pi,fs,fp);}memcpy(pi[p],sv,sizeof sv);memcpy(GP[p],gv,sizeof gv);}
/* jogada abaixo de 4% que perde mais de 0,04 bb é ruído da média: vira zero */
static float RT[6][N];
static void limpa(int id,float*o){No*n=&T[id];if(n->term)return;int p=n->ator,K=n->na;double ot=1;for(int j=0;j<6;j++)if(j!=p){double s=0;for(int h=0;h<N;h++)s+=PR[h]*RT[j][h];ot*=s;}
 for(int h=0;h<N;h++){float s=0,mx=-1e9;for(int a=0;a<K;a++){s+=n->soma[a*N+h];if(n->est[a*N+h]>mx)mx=n->est[a*N+h];}if(s>0&&ot>1e-9)for(int a=0;a<K;a++)if(n->soma[a*N+h]/s<.04f&&(mx-n->est[a*N+h])/ot>.04)n->soma[a*N+h]=0;}
 float sv[N];memcpy(sv,RT[p],sizeof sv);for(int a=0;a<K;a++){for(int h=0;h<N;h++){float s=0;for(int b=0;b<K;b++)s+=n->soma[b*N+h];RT[p][h]=sv[h]*(s>0?n->soma[a*N+h]/s:1.f/K);}limpa(n->ch[a],o);}memcpy(RT[p],sv,sizeof sv);}
int main(int c,char**v){int IT=c>1?atoi(v[1]):1000;tabelas();Es e={0};e.b[4]=.5;e.b[5]=1;e.quem=-1;for(int i=0;i<6;i++)e.falta[i]=1;e.falta[5]=1;cria(e,0,"");
 int nf=0;for(int i=0;i<nT;i++)if(T[i].term==3&&T[i].np==2){No*n=&T[i];nf++;n->aj[0]=calloc(N,4);n->aj[1]=calloc(N,4);n->liq=n->pote*(1-TX*1.45f);int A=n->pl[0],B=n->pl[1];float d=(PO[A]>PO[B]?.055f:-.055f)*n->pote*(n->pote<12?1:.6f);for(int h=0;h<N;h++){float s=(SU[h]?.02f:H1[h]==H2[h]?0:-.02f)*n->pote;n->aj[0][h]=d/2+s;n->aj[1][h]=-d/2+s;}}
 FILE*f=fopen("dados/ajustes.txt","r");int lid=0;if(f){int id;float liq;while(fscanf(f,"%d %f",&id,&liq)==2){No*n=&T[id];n->liq=liq;n->medido=1;lid++;for(int z=0;z<2;z++)for(int h=0;h<N;h++)if(fscanf(f,"%f",&n->aj[z][h])!=1)return 1;}fclose(f);}
 fprintf(stderr,"nos %d, potes a dois %d, medidos %d\n",nT,nf,lid);static float pi[6][N],u[6][N];
 for(int t=1;t<=IT;t++){double x=t;dp=pow(x,1.5)/(pow(x,1.5)+1);dn=.5;itw=pow(x/(x+1),2);for(int i=0;i<6;i++)for(int h=0;h<N;h++)pi[i][h]=1;anda(0,pi,u,0);
  if(t%(IT/4)==0){for(int i=0;i<6;i++)for(int h=0;h<N;h++)pi[i][h]=1;anda(0,pi,u,1);double g=0;char b[200]="";for(int i=0;i<6;i++){float w[N];double a=0,m=0;melhor(0,i,pi,w);for(int h=0;h<N;h++)a+=PR[h]*u[i][h],m+=PR[h]*w[h];g+=m-a;sprintf(b+strlen(b)," %s %.4f",PN[i],a);}fprintf(stderr,"it %d folga total %.4f bb | EV%s\n",t,g,b);}}
 for(int z=0;z<2;z++){for(int i=0;i<6;i++)for(int h=0;h<N;h++)pi[i][h]=1;anda(0,pi,u,2);if(!z){for(int i=0;i<6;i++)for(int h=0;h<N;h++)RT[i][h]=1;float o[6]={1,1,1,1,1,1};limpa(0,o);}}FILE*fs=fopen("dados/estrategia.txt","w"),*fp=fopen("dados/potes.txt","w");chega(0,pi,fs,fp);fclose(fs);fclose(fp);return 0;}
