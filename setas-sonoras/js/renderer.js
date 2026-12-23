/* Setas Sonoras — Lutz Lab
 * renderer.js: renderização em WebGL2, sem bibliotecas.
 *
 * Passos por quadro:
 *  1. fundo (shader): cenário do mundo (cortinas da aurora, luz na água, areia riscada, cidade, sol do sertão, lua,
 *     facetas, pautas) em baixa resolução e atualizado a cada 3 quadros; por cima, nítidos, estrelas, painel e ondas;
 *  2. sombra curta das formas (escurece o painel; é o que destaca a seta do fundo, sem halo);
 *  3. formas (quads instanciados com SDF): tubos com volume, pontas facetadas, cadeados, chaves, portais — mistura MAX;
 *  4. faíscas (riscos curtos, mistura aditiva);
 *  5. bloom discreto em duas escalas e composição final. Aparelho lento: cai a resolução e, por último, o bloom.
 */
(function (SS) {
  'use strict';
  let gl, canvas, dpr = 1, W = 0, H = 0, maxDpr = 2;
  let progBg, progNeb, progShape, progBright, progBlur, progComp, progDown;
  let quadVao, shapeVao, shapeBuf, instData, instCount = 0;
  let fbScene, fbA4, fbB4, fbA8, fbB8, fbNeb;
  const MAX_INST = 6000, FLOATS = 12;
  const parts = [];
  const ripples = [];
  let pal = null, boardRect = { x: 0, y: 0, w: 100, h: 100 }, cols = 4, rows = 4, cs = 20, ox = 0, oy = 0;
  let time = 0, level = 0, flash = 0, shake = 0, boardAlpha = 0, boardTarget = 0, panelK = 1, lockDpr = false;
  let soma = 0, quadros = 0, nq = 0, semBloom = false, versao = 0, cena = 0, sujo = true;
  const ripPos = new Float32Array(32), ripCol = new Float32Array(24), marcas = [];
  let lost = false;

  // ---------- shaders ----------
  const VS_QUAD = `#version 300 es
  layout(location=0) in vec2 a_pos; out vec2 v_uv;
  void main(){ v_uv=a_pos*0.5+0.5; gl_Position=vec4(a_pos,0.,1.); }`;

  // nebulosa (ruído caro) renderizada em 1/4 da resolução; o fundo nítido a amostra
  const FS_NEB = `#version 300 es
  precision highp float;
  in vec2 v_uv; out vec4 o;
  uniform vec2 u_res; uniform float u_time, u_level, u_motion; uniform int u_cena;
  uniform vec3 u_bg0, u_bg1, u_bg2, u_acc;
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float s=0., a=.55; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
  void main(){
    vec2 uv = vec2(v_uv.x*u_res.x/u_res.y, 1.-v_uv.y);
    float t = u_time*u_motion;
    vec2 q = uv*1.6+vec2(t*.012,-t*.018);
    vec2 wv = vec2(fbm(q+vec2(0.,t*.03)), fbm(q+vec2(5.2,1.3)-t*.02));
    float n = fbm(q*1.3+wv*1.6);
    vec3 col = mix(u_bg0, u_bg1, smoothstep(1.15,-0.2,uv.y)*.85);
    col = mix(col, u_bg1, .25*smoothstep(.3,1.,n));
    col += u_bg2 * pow(n,3.) * (.55 + u_level*2.6);
    col += u_acc * pow(max(n-.58,0.),2.)*(.25+u_level*2.2);
    // cenário próprio de cada mundo: sempre fraco e escuro, só para dar lugar às setas
    float x=uv.x, y=uv.y, w=u_res.x/u_res.y; vec3 a=u_acc;
    if(u_cena==0){                                    // Aurora: cortinas de luz
      for(int i=0;i<3;i++){ float k=float(i); float yc=.13+.09*k+.05*sin(x*(4.+k)+t*.16+k*2.1)+.03*sin(x*11.-t*.11);
        float d=y-yc; float r=.55+.45*vn(vec2(x*26.+k*9.,t*.25)); col+=mix(a,vec3(.55,.3,1.),k*.45)*smoothstep(-.012,.006,d)*exp(-max(d,0.)*(9.-k*2.))*r*(.17-.035*k); }
    } else if(u_cena==1){                             // Maré: luz que dança na água e feixes vindos de cima
      vec2 c=vec2(x,y)*7.; float v=0.; for(int i=0;i<3;i++){ c+=vec2(sin(c.y*1.3+t*.35),cos(c.x*1.2-t*.3))*.7; v+=abs(sin(c.x+c.y*.6)); } v=pow(1.-v/3.,3.);
      col+=a*v*.3*smoothstep(1.,.0,y); float f=vn(vec2((x+y*.35)*9.,t*.12)); col+=a*pow(f,3.)*.16*smoothstep(.75,0.,y);
    } else if(u_cena==2){                             // Jardim Zen: areia riscada em volta de duas pedras, sol baixo
      vec2 p1=vec2(w*.12,.93), p2=vec2(w*.98,.12); float d1=length(vec2(x,y)-p1), d2=length((vec2(x,y)-p2));
      float l=min(d1,d2*1.05); col+=mix(u_bg2,a,.3)*pow(.5+.5*sin(l*105.+n*2.5),4.)*.13*smoothstep(.62,.08,l); col*=mix(.45,1.,smoothstep(.055,.068,d1));
      col+=a*.2*smoothstep(.135,.12,d2)+a*.09*exp(-d2*5.);
    } else if(u_cena==3){                             // Portal Blues: cidade à noite, janelas e fumaça
      for(int i=0;i<2;i++){ float k=float(i); float q=x*(15.-k*5.)+k*3.7; float id=floor(q); float hb=.74+.05*k-.15*h21(vec2(id,k+2.)); float m=smoothstep(hb,hb+.004,y);
        col=mix(col,u_bg0*(1.2-k*.4)+u_bg1*.18*(1.-k),m*.75); vec2 j=vec2(fract(q)*4.,(y-hb)*(75.)); float jn=step(.78,h21(floor(j)+id*7.+k))*step(.25,fract(j.x))*step(.35,fract(j.y)); col+=mix(vec3(1.,.75,.35),a,h21(vec2(id,9.)))*jn*m*.2*step(.012,y-hb); }
      col+=a*.08*pow(n,2.)*smoothstep(1.,.5,y);
    } else if(u_cena==4){                             // Sertão Neon: sol listrado e serras
      float d=length(vec2(x-w*.5,y-.2)); float ls=smoothstep(-.1,.25,sin((y-.2)*150.)+(.2-y)*9.+.6); col+=mix(a,vec3(1.,.2,.35),smoothstep(.1,.32,y))*smoothstep(.135,.13,d)*ls*.2+a*exp(-d*7.)*.09;
      for(int i=0;i<3;i++){ float k=float(i); float hs=.72+.09*k-.07*vn(vec2(x*(5.+k*2.)+k*7.,k)); float m=smoothstep(hs,hs+.004,y); col=mix(col,mix(u_bg1,u_bg0,.35+.3*k),m*.9); col+=a*exp(-abs(y-hs)*190.)*.1; }
    } else if(u_cena==5){                             // Noturno: lua e nuvens
      float d=length(vec2(x-w*.8,y-.13)); float mo=smoothstep(.075,.07,d); col+=vec3(.86,.82,1.)*mo*(.13+.09*vn(vec2(x,y)*28.)); col+=a*exp(-d*7.)*.13;
      float nu=smoothstep(.45,.95,fbm(vec2(x*2.2-t*.02,y*5.5))); col=mix(col,u_bg1*.8+a*.06,nu*.55*smoothstep(.55,.05,y));
    } else if(u_cena==6){                             // Cristal: facetas
      vec2 g=vec2(x,y)*5.5, gi=floor(g); float m1=9., m2=9., idc=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=gi+vec2(float(i),float(j)); vec2 o2=vec2(h21(c),h21(c+17.3)); o2=.5+.38*sin(t*.12+6.28*o2); float d=length(c+o2-g); if(d<m1){m2=m1;m1=d;idc=h21(c+3.);} else if(d<m2) m2=d; }
      col+=a*(idc*idc*.14+smoothstep(.09,.0,m2-m1)*.12)*(.35+.65*n);
    } else {                                          // Sinfonia: pautas que ondulam
      for(int i=0;i<2;i++){ float k=float(i); float yc=.17+.68*k+.045*sin(x*5.+t*.14+k*2.)+.02*sin(x*12.-t*.1); float d=(y-yc)*58.; float l=smoothstep(.2,.02,abs(fract(d+.5)-.5))*step(abs(d),2.5); col+=a*l*.16*(.5+.5*sin(x*6.+k*2.-t*.2)); }
      float f=vn(vec2((x-y*.3)*6.,t*.08)); col+=a*pow(f,4.)*.2*smoothstep(.8,.0,y);
    }
    o = vec4(col,1.);
  }`;

  const FS_BG = `#version 300 es
  precision highp float;
  in vec2 v_uv; out vec4 o;
  uniform sampler2D u_neb;
  uniform vec2 u_res; uniform float u_time, u_dpr, u_boardA, u_panelA, u_flash;
  uniform vec3 u_bg0, u_bg1, u_acc;
  uniform vec4 u_board; uniform vec2 u_grid, u_shake;
  uniform vec4 u_rip[8]; uniform vec3 u_ripc[8];
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float sdRound(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  void main(){
    vec2 px = vec2(gl_FragCoord.x, u_res.y-gl_FragCoord.y);
    vec3 col = texture(u_neb, v_uv).rgb;
    // estrelas
    vec2 sg = px/(22.*u_dpr); vec2 si=floor(sg); float sh=h21(si);
    if(sh>.93){ vec2 sp=fract(sg)-.5-(vec2(h21(si+3.1),h21(si+7.7))-.5)*.6; float tw=.5+.5*sin(u_time*(1.+sh*3.)+sh*40.);
      col += vec3(.75,.85,1.)*smoothstep(.09,0.,length(sp))*tw*.5; }
    // painel do tabuleiro
    vec2 bc = u_board.xy+u_board.zw*.5 + u_shake;
    float cell = u_board.z/u_grid.x;
    float dB = sdRound(px-bc, u_board.zw*.5+cell*.28, cell*.32);
    float inside = smoothstep(.8*u_dpr, -.8*u_dpr, dB), alto = (px.y-u_board.y)/max(u_board.w,1.);
    float dS = sdRound(px-bc-vec2(0.,7.*u_dpr), u_board.zw*.5+cell*.28, cell*.32);
    col *= 1. - .5*(1.-inside)*exp(-max(dS,0.)/(11.*u_dpr))*u_panelA;                        // sombra do painel
    col = mix(col, col*.2 + u_bg0*.5 + u_bg1*.1*(1.-alto), inside*.94*u_panelA);              // vidro escuro
    float fio = smoothstep(1.3*u_dpr, .3*u_dpr, abs(dB+.6*u_dpr));
    col += mix(u_acc, vec3(1.), .35)*fio*(.16+.42*smoothstep(.7,0.,alto))*u_panelA;           // filete, mais claro em cima
    col += u_acc*smoothstep(-cell*.45,0.,dB)*inside*.045*u_panelA;
    // pontos da grade
    vec2 lc = (px-u_board.xy-u_shake)/cell;
    float dotv = 0.;
    if(lc.x>0. && lc.y>0. && lc.x<u_grid.x && lc.y<u_grid.y){
      vec2 f = fract(lc)-.5; dotv = smoothstep(.055,.03,length(f));
      col += mix(vec3(.6,.66,.9),u_acc,.35)*dotv*.2*u_panelA;
    }
    // ondas de luz das notas
    for(int i=0;i<8;i++){
      vec4 r = u_rip[i];
      if(r.z<0.) continue;
      float d = length(px-r.xy-u_shake);
      float rad = r.z*cell*7.;
      float ring = exp(-pow((d-rad)/(cell*.5),2.))*exp(-r.z*1.5)*r.w;
      float core = exp(-d/(cell*1.1))*exp(-r.z*5.)*r.w;
      col += u_ripc[i]*(ring*(.05+dotv*2.4*u_boardA)+core*.16);
    }
    float vg = length((v_uv-.5)*vec2(1.,1.3));
    col += vec3(1.,.08,.15)*u_flash*smoothstep(.35,.85,vg)*.7;
    o = vec4(col,1.);
  }`;

  const VS_SHAPE = `#version 300 es
  layout(location=0) in vec2 a_corner;
  layout(location=1) in vec4 a_seg;
  layout(location=2) in vec4 a_data;
  layout(location=3) in vec4 a_col;
  uniform vec2 u_res; uniform vec2 u_shake;
  out vec2 v_local; out float v_hl; flat out vec4 v_data; flat out vec4 v_col; flat out vec2 v_dir;
  void main(){
    vec2 p0=a_seg.xy+u_shake, p1=a_seg.zw+u_shake;
    vec2 d=p1-p0; float len=length(d);
    vec2 dir = len>0.001 ? d/len : vec2(1.,0.);
    vec2 nrm = vec2(-dir.y, dir.x);
    float R = a_data.x + a_data.y + a_data.z + 2.;
    float hl = len*.5 + R;
    vec2 mid=(p0+p1)*.5;
    vec2 lp = vec2(a_corner.x*hl, a_corner.y*R);
    vec2 pos = mid + dir*lp.x + nrm*lp.y;
    v_local = lp; v_hl = len*.5; v_data=a_data; v_col=a_col; v_dir=dir;
    gl_Position = vec4(pos/u_res*2.-1., 0., 1.); gl_Position.y=-gl_Position.y;
  }`;

  const FS_SHAPE = `#version 300 es
  precision highp float;
  in vec2 v_local; in float v_hl; flat in vec4 v_data; flat in vec4 v_col; flat in vec2 v_dir;
  uniform float u_time, u_dpr, u_sombra; out vec4 o;
  const vec2 LUZ = vec2(-.42,-.907);   // luz de cima, um pouco da esquerda (tela: y para baixo)
  float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2){
    vec2 e0=p1-p0,e1=p2-p1,e2=p0-p2, v0=p-p0,v1=p-p1,v2=p-p2;
    vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.), q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.), q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
    float s=sign(e0.x*e2.y-e0.y*e2.x);
    vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));
    return -sqrt(d.x)*sign(d.y);
  }
  float sdBox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  void main(){
    int kind = int(v_data.w+.5);
    float core=v_data.x, glow=v_data.y, prm=v_data.z;
    vec2 p=v_local; float d; float hot=1e5; float luz=0., lustro=0.; vec2 nr=vec2(-v_dir.y,v_dir.x);
    float aa = 1.1*u_dpr;
    if(kind==0){ d = length(vec2(max(abs(p.x)-v_hl,0.),p.y)) - core;
      vec2 q=vec2(p.x-clamp(p.x,-v_hl,v_hl),p.y)/max(core,.001); luz=dot(v_dir*q.x+nr*q.y,LUZ); lustro=smoothstep(.34,.0,abs(luz-.42))*smoothstep(1.,.55,length(q)); }
    else if(kind==1){ float L=v_hl; d = sdTri(p, vec2(L,0.), vec2(-L,prm), vec2(-L,-prm)) - core;
      float lado=smoothstep(-1.2*u_dpr,1.2*u_dpr,p.y)*2.-1.; luz=dot(nr,LUZ)*lado*.62; lustro=smoothstep(aa*1.3,0.,abs(d+core*1.5+aa*.6))*smoothstep(-.1,.5,luz)*.7; }
    else if(kind==2){ d = abs(length(p)-core) - prm; }
    else if(kind==3){ d = length(p) - core; }
    else if(kind==4){ float s=core; vec2 b=p-vec2(0.,s*.22);
      float body = sdBox(b, vec2(s*.62,s*.46), s*.14);
      vec2 sp = p-vec2(0.,-s*.18 - prm*s*.35);
      float arc = abs(length(sp)-s*.38)-s*.1; arc = max(arc, sp.y);
      float side = sdBox(sp-vec2(s*.38,s*.18), vec2(s*.1,s*.22), 0.);
      d = min(body, min(arc, side)); }
    else if(kind==5){ d = (abs(p.x)+abs(p.y)-core)*.7071; hot = d + core*.35; }
    else { // portal
      float r=length(p), a=atan(p.y,p.x);
      d = abs(r-core)-prm*(.75+.25*sin(a*5.+u_time*3.));
      float spiral = .5+.5*sin(a*3.-r*.35+u_time*4.);
      d -= spiral*prm*.6; }
    float fill = clamp(.5 - d/aa, 0., 1.);
    if(u_sombra>0.){ float m=2.6*u_dpr; o=vec4(0.,0.,0.,(kind==3||kind==2||kind==6)?0.:smoothstep(m,-m,d)*u_sombra*min(v_col.a,1.)); return; }
    float g = exp(-max(d,0.)/max(glow,1.)*2.6);
    vec3 c = v_col.rgb;
    float h = clamp(.5 - hot/aa,0.,1.);
    vec3 corpo = (kind<=1) ? mix(c*(.9+.3*luz), vec3(1.), lustro*.62) : mix(c*1.05, vec3(1.), h*.72);   // material: corpo cheio, lado de baixo mais escuro, lustro fino
    vec3 colr = corpo * fill + c * g * (kind<=1 ? .2 : .28) * (1.-fill);
    if(kind==3){ colr = c*(fill + g*.35); }
    o = vec4(colr * v_col.a, 1.);
  }`;

  const FS_BRIGHT = `#version 300 es
  precision mediump float; in vec2 v_uv; out vec4 o; uniform sampler2D u_tex; uniform vec2 u_texel;
  void main(){
    vec3 c = texture(u_tex,v_uv+u_texel*vec2(-.5,-.5)).rgb + texture(u_tex,v_uv+u_texel*vec2(.5,-.5)).rgb
           + texture(u_tex,v_uv+u_texel*vec2(-.5,.5)).rgb + texture(u_tex,v_uv+u_texel*vec2(.5,.5)).rgb;
    c*=.25; float l=max(c.r,max(c.g,c.b));
    float k = smoothstep(.3,.95,l);
    o = vec4(c*k*1.1,1.);
  }`;
  const FS_DOWN = `#version 300 es
  precision mediump float; in vec2 v_uv; out vec4 o; uniform sampler2D u_tex; uniform vec2 u_texel;
  void main(){ o = vec4((texture(u_tex,v_uv+u_texel*vec2(-1,-1)).rgb+texture(u_tex,v_uv+u_texel*vec2(1,-1)).rgb+texture(u_tex,v_uv+u_texel*vec2(-1,1)).rgb+texture(u_tex,v_uv+u_texel*vec2(1,1)).rgb)*.25,1.); }`;
  const FS_BLUR = `#version 300 es
  precision mediump float; in vec2 v_uv; out vec4 o; uniform sampler2D u_tex; uniform vec2 u_dir;
  void main(){
    vec3 c = texture(u_tex,v_uv).rgb*.227027;
    c += (texture(u_tex,v_uv+u_dir*1.3846).rgb + texture(u_tex,v_uv-u_dir*1.3846).rgb)*.316216;
    c += (texture(u_tex,v_uv+u_dir*3.2308).rgb + texture(u_tex,v_uv-u_dir*3.2308).rgb)*.070270;
    o = vec4(c,1.);
  }`;
  const FS_COMP = `#version 300 es
  precision highp float; in vec2 v_uv; out vec4 o;
  uniform sampler2D u_scene, u_b4, u_b8; uniform float u_bloom, u_time; uniform vec2 u_res;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){
    vec2 c = v_uv-.5;
    vec3 s = texture(u_scene, v_uv).rgb;   // sem aberração cromática: borda limpa
    vec3 b = texture(u_b4, v_uv).rgb*.7 + texture(u_b8, v_uv).rgb*.35;
    vec3 col = s + b*u_bloom;
    col *= 1.14; col = mix(col, .74+.26*(1.-exp(-(col-.74)/.26)), step(.74,col));   // linear até 74%, ombro macio: cores cheias
    col *= 1. - dot(c*vec2(.9,.7),c*vec2(.9,.7))*.75;
    col += (h(gl_FragCoord.xy+fract(u_time))-.5)/255.;
    o = vec4(col,1.);
  }`;

  // ---------- utilidades GL ----------
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    p.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const name = info.name.replace(/\[0\]$/, ''); p.u[name] = gl.getUniformLocation(p, info.name); }
    return p;
  }
  function makeFb(w, h) {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fb, tex, w, h };
  }
  function freeFb(f) { if (f) { gl.deleteFramebuffer(f.fb); gl.deleteTexture(f.tex); } }

  function setup() {
    progBg = program(VS_QUAD, FS_BG); progNeb = program(VS_QUAD, FS_NEB); progShape = program(VS_SHAPE, FS_SHAPE);
    progBright = program(VS_QUAD, FS_BRIGHT); progBlur = program(VS_QUAD, FS_BLUR);
    progComp = program(VS_QUAD, FS_COMP); progDown = program(VS_QUAD, FS_DOWN);
    quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    shapeVao = gl.createVertexArray(); gl.bindVertexArray(shapeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    shapeBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuf);
    instData = new Float32Array(MAX_INST * FLOATS);
    gl.bufferData(gl.ARRAY_BUFFER, instData.byteLength, gl.DYNAMIC_DRAW);
    const stride = FLOATS * 4;
    [[1, 0], [2, 4], [3, 8]].forEach(([loc, off]) => {
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, stride, off * 4); gl.vertexAttribDivisor(loc, 1);
    });
    gl.bindVertexArray(null);
    resize(true);
  }

  function resize(force) {
    sujo = false;
    const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const nw = Math.max(1, Math.round(cw * dpr)), nh = Math.max(1, Math.round(ch * dpr));
    if (!force && nw === W && nh === H) return;
    W = nw; H = nh; canvas.width = W; canvas.height = H;
    [fbScene, fbA4, fbB4, fbA8, fbB8, fbNeb].forEach(freeFb);
    fbScene = makeFb(W, H);
    fbA4 = makeFb(Math.max(1, W >> 2), Math.max(1, H >> 2)); fbB4 = makeFb(fbA4.w, fbA4.h);
    fbA8 = makeFb(Math.max(1, W >> 3), Math.max(1, H >> 3)); fbB8 = makeFb(fbA8.w, fbA8.h);
    { const k = Math.min(1, 640 / H); fbNeb = makeFb(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k))); nq = 0; }   // cenário: no máximo 640 linhas
    layoutBoard();
  }

  function layoutBoard() {
    versao++;
    const bw = boardRect.w * dpr, bh = boardRect.h * dpr;
    cs = Math.min(bw / cols, bh / (rows + 0.6), 74 * dpr);   // folga na altura: a moldura do painel não encosta nos botões
    ox = boardRect.x * dpr + (bw - cs * cols) / 2;
    oy = boardRect.y * dpr + (bh - cs * rows) / 2;
  }

  // ---------- emissão de formas ----------
  function push(x0, y0, x1, y1, core, glow, prm, kind, c, a) {
    if (instCount >= MAX_INST) return;
    const o = instCount * FLOATS;
    instData[o] = x0; instData[o + 1] = y0; instData[o + 2] = x1; instData[o + 3] = y1;
    instData[o + 4] = core; instData[o + 5] = glow; instData[o + 6] = prm; instData[o + 7] = kind;
    instData[o + 8] = c[0]; instData[o + 9] = c[1]; instData[o + 10] = c[2]; instData[o + 11] = a;
    instCount++;
  }
  const cx = x => ox + (x + 0.5) * cs, cy = y => oy + (y + 0.5) * cs;
  const WHITE = [1, 1, 1], SELO = [0.17, 0.2, 0.3], VERM = [1, 0.2, 0.25];
  // cores dos pares de portais: uma por par, bem distintas entre si (o mundo dos portais chega a 4 pares)
  const PORTALCOL = [[0.62, 0.42, 1], [0.3, 1, 0.75], [1, 0.55, 0.15], [1, 0.3, 0.55], [0.95, 0.95, 0.3], [0.35, 0.65, 1]];
  const LOCKCOL = [SS.hexToRgb('#ffd54a'), SS.hexToRgb('#ff5ca8'), SS.hexToRgb('#5cf2ff')];

  /** Desenha um "tubo" ao longo de uma lista de pontos [x,y,jump] entre os parâmetros s0..s1. */
  function tubeAlong(path, s0, s1, core, glow, col, alpha) {
    s0 = Math.max(0, s0); s1 = Math.min(path.length - 1, s1);
    if (s1 <= s0) return;
    let i = Math.floor(s0), sx = 0, sy = 0, ex = 0, ey = 0, tem = false;
    while (i < s1) {
      const j = i + 1; if (j >= path.length) break;
      const a0 = Math.max(s0, i), a1 = Math.min(s1, j);
      if (!path[j][2] && a1 > a0) {
        const f0 = a0 - i, f1 = a1 - i, P = path[i], Q = path[j];
        const ax = P[0] + (Q[0] - P[0]) * f0, ay = P[1] + (Q[1] - P[1]) * f0, bx = P[0] + (Q[0] - P[0]) * f1, by = P[1] + (Q[1] - P[1]) * f1;
        // trechos retos seguidos viram um só (menos instâncias e nenhum brilho nas emendas)
        if (tem && Math.abs((ex - sx) * (by - ey) - (ey - sy) * (bx - ex)) < 0.5 && Math.abs(ax - ex) + Math.abs(ay - ey) < 0.5) { ex = bx; ey = by; }
        else { if (tem) push(sx, sy, ex, ey, core, glow, 0, 0, col, alpha); sx = ax; sy = ay; ex = bx; ey = by; tem = true; }
      } else if (tem) { push(sx, sy, ex, ey, core, glow, 0, 0, col, alpha); tem = false; }
      i = j;
    }
    if (tem) push(sx, sy, ex, ey, core, glow, 0, 0, col, alpha);
  }
  function pointAt(path, s) {
    s = SS.clamp(s, 0, path.length - 1);
    const i = Math.min(Math.floor(s), path.length - 2), f = s - i, P = path[i], Q = path[i + 1] || P;
    if (Q[2]) return [Q[0], Q[1], Q[0] - P[0], Q[1] - P[1], true];
    return [P[0] + (Q[0] - P[0]) * f, P[1] + (Q[1] - P[1]) * f, Q[0] - P[0], Q[1] - P[1], false];
  }
  function head(x, y, vx, vy, col, alpha, scale) {
    const l = Math.hypot(vx, vy) || 1; vx /= l; vy /= l;
    const s = scale || 1;
    push(x - vx * cs * 0.1 * s, y - vy * cs * 0.1 * s, x + vx * cs * 0.34 * s, y + vy * cs * 0.34 * s, cs * 0.03, cs * 0.28, cs * 0.25 * s, 1, col, alpha);
  }

  /** Faíscas: riscos curtos e nítidos na direção do movimento (nada de bolinha borrada). */
  function emit(x, y, col, n, speed, life, size, dir) {
    n = SS.reducedMotion() ? Math.ceil(n / 3) : n;
    for (let k = 0; k < n && parts.length < 420; k++) {
      const a = dir == null ? Math.random() * Math.PI * 2 : dir + (Math.random() - 0.5) * 0.9, v = speed * (0.35 + Math.random() * 0.65) * dpr;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.55 + Math.random() * 0.45), max: life, size: (size || 1.1) * dpr * (0.7 + Math.random() * 0.6), c: col });
    }
  }

  /** Caminho da seta em pixels (refeito só quando o tabuleiro muda de tamanho). */
  function pontos(v) {
    if (v.ptsV !== versao) { v.ptsV = versao; v.pts = v.cells.map(c => [cx(c[0]), cy(c[1]), false]); if (v.pts.length === 1) { const p = v.pts[0]; v.pts1 = [[p[0], p[1], false], [p[0], p[1], false]]; } }
    return v.pts;
  }
  const fr = x => x - Math.floor(x), sorte = k => fr(Math.sin(k * 127.1) * 43758.5453);
  /** Vida discreta do cenário, em volta do tabuleiro: bolhas, pétalas, brasas, poeira… (posição só depende do tempo). */
  function ambiente() {
    if (!pal || SS.reducedMotion()) return;
    const x0 = ox - cs * 0.35, x1 = ox + cs * cols + cs * 0.35, y0 = oy - cs * 0.35, y1 = oy + cs * rows + cs * 0.35, dentro = boardAlpha * panelK > 0.3;
    for (let k = 0; k < 22; k++) {
      const a = sorte(k + 1), b = sorte(k + 31), c = sorte(k + 61), v = 0.012 + 0.022 * c, col = pal.notes[k % 6]; let x, y, al = 0.32 + 0.3 * b, u;
      if (cena === 1 || cena === 4) u = 1 - fr(b + time * v * (cena === 4 ? 1.5 : 1)); else if (cena === 2) u = fr(b + time * v); else u = b + 0.02 * Math.sin(time * 0.3 + k);
      y = u * H; x = (a + 0.03 * Math.sin(time * (0.4 + c) + k * 2) + (cena === 2 ? 0.12 * u : 0)) * W; al *= Math.min(1, 6 * Math.min(u, 1 - u) + (cena === 1 || cena === 2 || cena === 4 ? 0 : 1));
      if (dentro && x > x0 && x < x1 && y > y0 && y < y1) continue;
      const r = dpr * (0.9 + 1.6 * c);
      if (cena === 1) push(x, y, x, y, r * 1.9, dpr, dpr * 0.45, 2, pal.acc, al * 0.7);
      else if (cena === 2) { const g = time * (0.5 + c) + k; push(x - Math.cos(g) * r * 1.6, y - Math.sin(g) * r * 1.6, x + Math.cos(g) * r * 1.6, y + Math.sin(g) * r * 1.6, r * (0.7 + 0.5 * Math.abs(Math.sin(g * 1.3))), dpr, 0, 0, pal.notes[k % 2], al * 0.7); }
      else if (cena === 6) push(x, y, x, y, r * 1.5, dpr, 0, 5, col, al * (0.4 + 0.6 * Math.abs(Math.sin(time * 0.7 + k))));
      else push(x, y, x, y, r * 0.6, dpr * 1.5, 0, 3, cena === 4 ? pal.notes[k % 2] : col, al * (0.35 + 0.65 * Math.abs(Math.sin(time * (0.5 + c) + k))));
    }
  }

  // ---------- quadro ----------
  function drawScene(view, dt) {
    instCount = 0;
    const rm = SS.reducedMotion(); ambiente();
    const core = cs * 0.098, glow = cs * 0.12;   // brilho curto: setas nítidas (pedido do dono)
    if (view && view.level && boardAlpha > 0.01) {
      const L = view.level, ba = boardAlpha;
      // portais
      L.portals.forEach((p, k) => {
        const col = PORTALCOL[k % PORTALCOL.length];   // cada par com a sua cor (pedido do dono)
        [p.a, p.b].forEach(i => push(cx(i % L.w), cy((i / L.w) | 0), cx(i % L.w), cy((i / L.w) | 0), cs * 0.27, cs * 0.5, cs * 0.045, 6, col, 0.9 * ba));
      });
      // cursor de teclado
      if (view.cursor && view.cursor.on) {
        const cv = view.cursorId >= 0 ? view.vis[view.cursorId] : null, br = 0.62 + 0.2 * Math.sin(time * 6);
        if (cv && cv.alive) { const q = pontos(cv); tubeAlong(cv.pts1 || q, 0, 9999, cs * 0.27, 1, SELO, ba * 0.9); if (cv.pts1) push(q[0][0], q[0][1], q[0][0], q[0][1], cs * 0.3, 1, 0, 3, SELO, ba * 0.9); }
        push(cx(view.cursor.x), cy(view.cursor.y), cx(view.cursor.x), cy(view.cursor.y), cs * 0.45, cs * 0.06, cs * 0.022, 2, WHITE, br);
      }
      // marcas: a casa por onde a seta passou guarda a cor por um instante
      for (let i = marcas.length - 1; i >= 0; i--) { const m = marcas[i]; m.t += dt; if (m.t > 1.1) { marcas.splice(i, 1); continue; } if (m.t > 0) { const k = 1 - m.t / 1.1; push(cx(m.x), cy(m.y), cx(m.x), cy(m.y), cs * (0.04 + 0.05 * k), cs * 0.08, 0, 3, m.c, k * 0.9); } }
      view.vis.forEach(v => {
        const col = v.col;
        if (v.leaving) {
          const lv = v.leaving, Ls = Math.max(v.cells.length - 1, 0.4);
          const sHead = lv.s, sTail = lv.s - Ls;
          const fade = SS.clamp(1 - (lv.s - lv.edge) / (Ls + 3), 0, 1);
          // rastro: três faixas que afinam, nítidas; o corpo estica um pouco com a velocidade
          const est = rm ? 0 : Math.min(0.5, lv.t * 1.6);
          tubeAlong(lv.path, sTail - 2.6, sTail - 1.2, core * 0.22, 1, col, 0.3 * fade);
          tubeAlong(lv.path, sTail - 1.2, sTail - 0.45, core * 0.4, 1, col, 0.5 * fade);
          tubeAlong(lv.path, sTail - 0.45, sTail, core * 0.65, glow * 0.6, col, 0.75 * fade);
          tubeAlong(lv.path, sTail, sHead, core * (1.08 - est * 0.3), glow, col, 1.05 * fade);
          const hp = pointAt(lv.path, sHead);
          if (!hp[4]) head(hp[0], hp[1], hp[2], hp[3], col, 1.08 * fade, 1 + est * 0.18);
          if (!lv.saiu && lv.s >= lv.edge + 0.7) { lv.saiu = true; emit(hp[0], hp[1], col, 9, 330, 0.42, 1.1, Math.atan2(hp[3], hp[2])); }   // cruzou a borda do painel
          return;
        }
        if (!v.alive) return;
        const ap = SS.clamp(v.appear, 0, 1), aA = Math.min(1, ap * 2.5) * ba;
        if (aA <= 0.01) return;
        let alpha = aA * (v.locked ? 0.42 : 1);
        if (v.hint > 0) alpha *= 1 + 0.7 * (0.5 + 0.5 * Math.sin(time * 9));
        if (v.flash > 0) alpha *= 1 + v.flash * 1.5;
        const dv = SS.DIRS[v.dir];
        let bx = 0, by = 0;
        if (v.bump > 0) { const k = Math.sin(Math.min(1, v.bump) * Math.PI) * v.bumpDist * cs; bx = dv[0] * k; by = dv[1] * k; }
        if (v.shake > 0) { bx += Math.sin(time * 70) * v.shake * cs * 0.06; }
        const fcol = v.flash > 0 ? mixc(col, VERM, v.flash) : col;
        // toque errado: a seta avança pelo próprio caminho (o corpo segue a cabeça, como na saída) até o obstáculo e volta
        if (v.bump > 0 && v.bumpPath && !v.rotor) {
          const Ls = v.cells.length - 1, k = Math.sin(Math.min(1, v.bump) * Math.PI) * v.bumpDist;
          const sh = v.shake > 0 ? Math.sin(time * 70) * v.shake * cs * 0.06 : 0;
          const path = sh ? v.bumpPath.map(q => [q[0] + sh, q[1], q[2]]) : v.bumpPath;
          tubeAlong(path, k, Ls + k, core, glow, fcol, alpha);
          const hp = pointAt(path, Ls + k), tp = pointAt(path, k);
          push(tp[0], tp[1], tp[0], tp[1], core * 0.42, 1, 0, 3, WHITE, 0.8 * alpha);
          const hl = Math.hypot(hp[2], hp[3]) || 1, ux = hp[2] / hl, uy = hp[3] / hl;
          head(hp[0] + ux * cs * 0.06, hp[1] + uy * cs * 0.06, ux, uy, fcol, alpha);
          if (v.taps > 1) head(hp[0] - ux * cs * 0.3, hp[1] - uy * cs * 0.3, ux, uy, fcol, alpha * 0.9, 0.8);
          return;
        }
        const base = pontos(v), pts = bx || by ? base.map(q => [q[0] + bx, q[1] + by, false]) : base;
        if (v.rotor) {
          const [x, y] = pts[0], a = v.angle, ux = Math.cos(a), uy = Math.sin(a);
          push(x, y, x, y, cs * 0.36, cs * 0.25, cs * 0.018, 2, fcol, 0.45 * alpha);
          // marcas de giro
          for (let k = 0; k < 4; k++) { const b = a + Math.PI / 4 + k * Math.PI / 2; push(x + Math.cos(b) * cs * 0.36, y + Math.sin(b) * cs * 0.36, x + Math.cos(b) * cs * 0.36, y + Math.sin(b) * cs * 0.36, cs * 0.035, cs * 0.1, 0, 3, fcol, 0.0 + 0.6 * alpha); }
          push(x - ux * cs * 0.26, y - uy * cs * 0.26, x + ux * cs * 0.08, y + uy * cs * 0.08, core, glow, 0, 0, fcol, alpha);
          head(x + ux * cs * 0.06, y + uy * cs * 0.06, ux, uy, fcol, alpha, 0.85);
          return;
        }
        if (ap < 1 && !rm && !v.bump) {   // entrada: a seta se desenha da cauda até a ponta (já dá para tocar nela)
          const e = SS.ease.outCubic(ap), Ls = pts.length - 1, sH = Ls * e, h0 = Ls ? pointAt(pts, sH) : pts[0], ux = Ls ? h0[2] : dv[0], uy = Ls ? h0[3] : dv[1];
          tubeAlong(pts, 0, sH, core, glow, fcol, alpha);
          if (!Ls) push(h0[0] - dv[0] * cs * 0.22 * e, h0[1] - dv[1] * cs * 0.22 * e, h0[0], h0[1], core, glow, 0, 0, fcol, alpha);
          const hl = Math.hypot(ux, uy) || 1; head(h0[0] + ux / hl * cs * 0.06, h0[1] + uy / hl * cs * 0.06, ux, uy, fcol, alpha, 0.4 + 0.6 * e);
          return;
        }
        tubeAlong(pts, 0, pts.length - 1, core, glow, fcol, alpha);
        const hp = pts[pts.length - 1], tp = pts[0];
        if (pts.length === 1) push(hp[0] - dv[0] * cs * 0.22, hp[1] - dv[1] * cs * 0.22, hp[0], hp[1], core, glow, 0, 0, fcol, alpha);
        if (pts.length > 1) push(tp[0], tp[1], tp[0], tp[1], core * 0.42, 1, 0, 3, WHITE, 0.8 * alpha);
        head(hp[0] + dv[0] * cs * 0.06, hp[1] + dv[1] * cs * 0.06, dv[0], dv[1], fcol, alpha);
        if (v.taps > 1) head(hp[0] - dv[0] * cs * 0.3, hp[1] - dv[1] * cs * 0.3, dv[0], dv[1], fcol, alpha * 0.9, 0.8);
        if (v.armed > 0) push(hp[0], hp[1], hp[0], hp[1], cs * 0.4, cs * 0.3, cs * 0.025, 2, fcol, v.armed * 0.8);
        if (v.lock >= 0) {
          const m = pts[Math.floor((pts.length - 1) / 2)], open = v.lockOpen || 0;
          push(m[0], m[1], m[0], m[1], cs * 0.42, cs * 0.2, 0.004, 2, LOCKCOL[v.lock], aA * 0.6 * (1 - open));
          push(m[0], m[1], m[0], m[1], cs * 0.3, cs * 0.22, open, 4, LOCKCOL[v.lock], aA * (1 - open * 0.8));
        }
        if (v.key >= 0) { push(tp[0], tp[1], tp[0], tp[1], cs * 0.34, cs * 0.18, cs * 0.012, 2, LOCKCOL[v.key], aA * 0.7); push(tp[0], tp[1], tp[0], tp[1], cs * 0.2, cs * 0.3, 0, 5, LOCKCOL[v.key], aA); }
        if (v.hint > 0) push(hp[0], hp[1], hp[0], hp[1], cs * (0.3 + 0.15 * ((time * 1.5) % 1)), cs * 0.3, cs * 0.02, 2, WHITE, 0.7 * (1 - ((time * 1.5) % 1)));
      });
      // ponteiro do tutorial: anéis que se expandem sobre a seta indicada
      if (view.pointer) {
        const x = cx(view.pointer.x), y = cy(view.pointer.y);
        for (let k = 0; k < 2; k++) { const ph = (time * 0.9 + k * 0.5) % 1; push(x, y, x, y, cs * (0.2 + 0.45 * ph), cs * 0.25, cs * 0.022, 2, WHITE, 0.95 * (1 - ph)); }
        push(x, y, x, y, cs * 0.09, cs * 0.25, 0, 3, WHITE, 0.6 + 0.3 * Math.sin(time * 6));
      }
    }
    return instCount;
  }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  function drawParticles(dt) {
    instCount = 0; const at = Math.pow(0.06, dt);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vx *= at; p.vy *= at;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.life / p.max;
      const r = 0.035; push(p.x - p.vx * r, p.y - p.vy * r, p.x, p.y, p.size * (0.5 + 0.5 * k), dpr, 0, 0, p.c, Math.min(1, k * 1.6));
    }
    return instCount;
  }

  /** modo: 'sombra' (escurece o painel), 'max' (formas) ou 'soma' (faíscas). A sombra usa as mesmas instâncias, deslocadas. */
  function flushShapes(modo) {
    if (!instCount) return;
    gl.useProgram(progShape);
    gl.uniform2f(progShape.u.u_res, W, H);
    gl.uniform1f(progShape.u.u_time, time);
    gl.uniform1f(progShape.u.u_dpr, dpr);
    const sk = shakeOffset();
    const so = modo === 'sombra', dy = so ? Math.max(2 * dpr, cs * 0.075) : 0; gl.uniform2f(progShape.u.u_shake, sk[0] + dy * 0.35, sk[1] + dy); gl.uniform1f(progShape.u.u_sombra, so ? 0.62 : 0);
    gl.bindVertexArray(shapeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuf);
    if (modo !== 'max') gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData, 0, instCount * FLOATS);   // 'max' reaproveita o que a sombra já enviou
    gl.enable(gl.BLEND);
    if (so) { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); }
    else if (modo === 'max') { gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); }
    else { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, instCount);
    gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
  }
  function shakeOffset() {
    if (shake <= 0 || SS.reducedMotion()) return [0, 0];
    return [Math.sin(time * 61) * shake * 7 * dpr, Math.cos(time * 53) * shake * 5 * dpr];
  }

  function pass(prog, target, tex, uniforms) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, target ? target.w : W, target ? target.h : H);
    gl.useProgram(prog);
    if (tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.tex); gl.uniform1i(prog.u.u_tex, 0); }
    if (uniforms) uniforms(prog);
    gl.bindVertexArray(quadVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  SS.Renderer = {
    init(cv) {
      canvas = cv;
      try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
      if (!gl) return false;
      try { setup(); } catch (e) { console.error(e); gl = null; return false; }
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { lost = false; try { setup(); } catch (e) { console.error(e); } });
      window.addEventListener('resize', () => { sujo = true; }); if (window.ResizeObserver) new ResizeObserver(() => { sujo = true; }).observe(canvas);
      return true;
    },
    ok() { return !!gl; },
    resize,
    setWorld(world) {
      pal = { bg: world.bg.map(SS.hexToRgb), notes: world.notes.map(SS.hexToRgb), acc: SS.hexToRgb(world.accent) }; cena = SS.WORLDS.indexOf(world); nq = 0;
    },
    noteColor(i) { return pal ? pal.notes[i % pal.notes.length] : WHITE; },
    setBoard(level, rect) {
      if (level) { cols = level.w; rows = level.h; }
      if (rect) boardRect = rect;
      layoutBoard();
    },
    showBoard(on, panel) { boardTarget = on ? 1 : 0; panelK = panel === false ? 0 : 1; },
    lockResolution(v) { lockDpr = v; maxDpr = 2; if (gl) resize(true); },
    /** Converte coordenadas CSS do toque em célula fracionária do tabuleiro. */
    toCell(px, py) { return [(px * dpr - ox) / cs - 0.5, (py * dpr - oy) / cs - 0.5]; },
    cellToCss(x, y) { return [cx(x) / dpr, cy(y) / dpr]; },
    pathPoint(x, y) { return [cx(x), cy(y)]; },
    cellSize() { return cs / dpr; },
    ripple(x, y, col, strength) {
      ripples.push({ x: cx(x), y: cy(y), t0: time, c: col, s: strength == null ? 1 : strength });
      if (ripples.length > 8) ripples.shift();
    },
    burst(x, y, col, n, speed) { emit(cx(x), cy(y), col, n || 14, speed || 220, 0.6, 1.1); },
    burstPx(x, y, col, n, speed) { emit(x * dpr, y * dpr, col, n || 14, speed || 220, 0.9, 1.1); },
    /** Deixa a cor da seta nas casas que ela ocupava, da ponta para a cauda. */
    marcar(cells, col) { if (SS.reducedMotion()) return; for (let i = cells.length - 1, k = 0; i >= 0 && marcas.length < 160; i--, k++) marcas.push({ x: cells[i][0], y: cells[i][1], c: col, t: -k * 0.03 }); },
    limparMarcas() { marcas.length = 0; },
    flash(v) { flash = Math.max(flash, v); },
    shake(v) { shake = Math.max(shake, v); },
    frame(dt, view) {
      if (!gl || lost) return;
      time += dt;
      // adaptação de resolução para manter 60 qps
      soma += dt; quadros++;
      if (quadros >= 90) {
        const avg = soma / quadros; soma = 0; quadros = 0;
        if (avg > 0.020 && !lockDpr) { if (maxDpr > 1) { maxDpr = Math.max(1, Math.min(maxDpr, dpr) - 0.25); sujo = true; } else semBloom = true; }
      }
      if (sujo) resize(false);
      const lv = SS.Audio.level();
      level += (Math.min(lv * 3, 1) - level) * Math.min(1, dt * 8);
      flash = Math.max(0, flash - dt * 2.2); shake = Math.max(0, shake - dt * 3);
      boardAlpha += (boardTarget - boardAlpha) * Math.min(1, dt * 6);
      const rm = SS.reducedMotion();
      // 1. fundo: nebulosa em baixa resolução + camada nítida
      const b = pal ? pal.bg : [[0, 0, 0.1], [0, 0.05, 0.3], [0.2, 0, 0.3]];
      const acc = pal ? pal.acc : [0.2, 0.9, 1];
      if (nq++ % 3 === 0) pass(progNeb, fbNeb, null, p => {   // o cenário anda devagar: 1 quadro em 3 basta
        gl.uniform1i(p.u.u_cena, cena);
        gl.uniform2f(p.u.u_res, W, H); gl.uniform1f(p.u.u_time, time); gl.uniform1f(p.u.u_level, level);
        gl.uniform1f(p.u.u_motion, rm ? 0.25 : 1);
        gl.uniform3fv(p.u.u_bg0, b[0]); gl.uniform3fv(p.u.u_bg1, b[1]); gl.uniform3fv(p.u.u_bg2, b[2]); gl.uniform3fv(p.u.u_acc, acc);
      });
      pass(progBg, fbScene, fbNeb, p => {
        gl.uniform1i(p.u.u_neb, 0);
        gl.uniform2f(p.u.u_res, W, H); gl.uniform1f(p.u.u_time, time);
        gl.uniform1f(p.u.u_dpr, dpr); gl.uniform1f(p.u.u_boardA, boardAlpha); gl.uniform1f(p.u.u_panelA, boardAlpha * panelK); gl.uniform1f(p.u.u_flash, flash);
        gl.uniform3fv(p.u.u_bg0, b[0]); gl.uniform3fv(p.u.u_bg1, b[1]); gl.uniform3fv(p.u.u_acc, acc);
        gl.uniform4f(p.u.u_board, ox, oy, cs * cols, cs * rows); gl.uniform2f(p.u.u_grid, cols, rows);
        const sk = shakeOffset(); gl.uniform2f(p.u.u_shake, sk[0], sk[1]);
        const rp = ripPos.fill(-1), rc = ripCol;
        ripples.forEach((r, i) => { const age = time - r.t0; rp[i * 4] = r.x; rp[i * 4 + 1] = r.y; rp[i * 4 + 2] = age < 3 ? age * (rm ? 0.5 : 1) : -1; rp[i * 4 + 3] = r.s; rc[i * 3] = r.c[0]; rc[i * 3 + 1] = r.c[1]; rc[i * 3 + 2] = r.c[2]; });
        gl.uniform4fv(p.u.u_rip, rp); gl.uniform3fv(p.u.u_ripc, rc);
      });
      // 2. formas
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbScene.fb); gl.viewport(0, 0, W, H);
      drawScene(view, dt); flushShapes('sombra'); flushShapes('max');
      // 3. partículas
      drawParticles(dt); flushShapes('soma');
      // 4. bloom
      if (!semBloom) {
      pass(progBright, fbA4, fbScene, p => gl.uniform2f(p.u.u_texel, 1 / W, 1 / H));
      pass(progBlur, fbB4, fbA4, p => gl.uniform2f(p.u.u_dir, 1 / fbA4.w, 0));
      pass(progBlur, fbA4, fbB4, p => gl.uniform2f(p.u.u_dir, 0, 1 / fbA4.h));
      pass(progDown, fbA8, fbA4, p => gl.uniform2f(p.u.u_texel, 0.5 / fbA4.w, 0.5 / fbA4.h));
      pass(progBlur, fbB8, fbA8, p => gl.uniform2f(p.u.u_dir, 1.5 / fbA8.w, 0));
      pass(progBlur, fbA8, fbB8, p => gl.uniform2f(p.u.u_dir, 0, 1.5 / fbA8.h));
      }
      pass(progComp, null, null, p => {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fbScene.tex); gl.uniform1i(p.u.u_scene, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fbA4.tex); gl.uniform1i(p.u.u_b4, 1);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fbA8.tex); gl.uniform1i(p.u.u_b8, 2);
        gl.uniform1f(p.u.u_bloom, semBloom ? 0 : 0.24 + level * 0.12); gl.uniform1f(p.u.u_time, time); gl.uniform2f(p.u.u_res, W, H);
      });
      gl.activeTexture(gl.TEXTURE0);
    },
    stats() { return { W, H, dpr, semBloom, parts: parts.length, inst: instCount }; }
  };
})(window.SS);
