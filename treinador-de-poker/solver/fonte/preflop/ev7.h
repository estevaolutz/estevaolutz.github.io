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
