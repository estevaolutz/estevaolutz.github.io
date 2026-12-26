#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
static uint32_t rs=99991;static inline uint32_t rnd(){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return rs;}
#include "ev7.h"
int main(){static char seen[52][52][52];int per[24][4],np=0;for(int a=0;a<4;a++)for(int b=0;b<4;b++)for(int c=0;c<4;c++)if(a!=b&&b!=c&&a!=c){per[np][0]=a;per[np][1]=b;per[np][2]=c;per[np++][3]=6-a-b-c;}
 for(int a=0;a<52;a++)for(int b=a+1;b<52;b++)for(int c=b+1;c<52;c++){if(seen[a][b][c])continue;int m=0;for(int p=0;p<24;p++){int x[3]={(a>>2)*4+per[p][a&3],(b>>2)*4+per[p][b&3],(c>>2)*4+per[p][c&3]};for(int i=0;i<2;i++)for(int j=0;j<2-i;j++)if(x[j]>x[j+1]){int t=x[j];x[j]=x[j+1];x[j+1]=t;}if(!seen[x[0]][x[1]][x[2]]){seen[x[0]][x[1]][x[2]]=1;m++;}}
  printf("%d %d %d %d",a,b,c,m);for(int h=0;h<169;h++){int i=h/13,j=h%13,r1=i>j?i:j,r2=i>j?j:i;double w=0;int n=0;for(int s=0;s<260;s++){int s1=rnd()&3,s2=i>j?s1:rnd()&3;int p=r1*4+s1,q=r2*4+s2;if(p==q||(i<j&&s1==s2))continue;uint64_t u=1ull<<a|1ull<<b|1ull<<c;if((u>>p&1)||(u>>q&1))continue;u|=1ull<<p|1ull<<q;int k[4];for(int z=0;z<4;z++){int d;do d=rnd()%52;while(u>>d&1);u|=1ull<<d;k[z]=d;}int x[7]={a,b,c,k[0],k[1],p,q},y[7]={a,b,c,k[0],k[1],k[2],k[3]};int v=ev7(x),o=ev7(y);w+=v>o?1:v==o?.5:0;n++;}printf(" %.3f",n?w/n:.5);}putchar('\n');}}
