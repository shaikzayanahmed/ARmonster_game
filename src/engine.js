/* Elemental Rift engine: tiny dependency-free WebGL renderer + procedural model kit.
   Units are metres, +Y up, models face +Z (toward the player), feet at y=0. */
'use strict';
const R = (() => {
  const V = {
    add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
    mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
    cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    len:a=>Math.hypot(a[0],a[1],a[2]), norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
  };
  const M = {
    id:()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
    mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;},
    /* translate * rotY * rotX * rotZ * scale */
    trs(p,r,s){const[x,y,z]=r,cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
      const a=cy*cz+sy*sx*sz,b=cx*sz,c=-sy*cz+cy*sx*sz,d=-cy*sz+sy*sx*cz,e=cx*cz,f=sy*sz+cy*sx*cz,g=sy*cx,h=-sx,i=cy*cx;
      return[a*s[0],b*s[0],c*s[0],0,d*s[1],e*s[1],f*s[1],0,g*s[2],h*s[2],i*s[2],0,p[0],p[1],p[2],1];},
    point:(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]],
    persp(fovy,asp,n,f){const t=1/Math.tan(fovy/2);return[t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];},
    /* inverse of a rigid camera matrix (rotation+translation) */
    rigidInv(m){const t=[m[12],m[13],m[14]];return[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,
      -(m[0]*t[0]+m[1]*t[1]+m[2]*t[2]),-(m[4]*t[0]+m[5]*t[1]+m[6]*t[2]),-(m[8]*t[0]+m[9]*t[1]+m[10]*t[2]),1];}
  };

  function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

  /* ---------- geometry: every primitive returns {p:[...],n:[...],i:[...]} ---------- */
  function grid(nu,nv,fn){ // fn(u,v)->[pos,normal]
    const p=[],n=[],i=[];
    for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++){const[q,m]=fn(u/nu,v/nv);p.push(...q);n.push(...m);}
    for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){const a=v*(nu+1)+u,b=a+1,c=a+nu+1,d=c+1;i.push(a,b,c,b,d,c);}
    return{p,n,i};
  }
  const sphere=(r=1,seg=16)=>grid(seg,Math.max(4,seg*3>>2),(u,v)=>{const a=u*Math.PI*2,b=v*Math.PI;const m=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return[V.mul(m,r),m];});
  function faceted(tris){const p=[],n=[],i=[];for(const[a,b,c]of tris){const m=V.norm(V.cross(V.sub(b,a),V.sub(c,a)));const k=p.length/3;p.push(...a,...b,...c);n.push(...m,...m,...m);i.push(k,k+1,k+2);}return{p,n,i};}
  function box(w=1,h=1,d=1){const x=w/2,y=h/2,z=d/2,c=[[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],t=[];
    for(const[a,b,e,f]of[[1,0,3,2],[4,5,6,7],[0,4,7,3],[5,1,2,6],[7,6,2,3],[0,1,5,4]])t.push([c[a],c[b],c[e]],[c[a],c[e],c[f]]);return faceted(t);}
  /* jagged flat-shaded boulder; great for stone, armour, scales */
  function rock(r=1,jitter=.25,seed=1,detail=1){const rand=rng(seed),P=(1+Math.sqrt(5))/2;
    let vs=[[-1,P,0],[1,P,0],[-1,-P,0],[1,-P,0],[0,-1,P],[0,1,P],[0,-1,-P],[0,1,-P],[P,0,-1],[P,0,1],[-P,0,-1],[-P,0,1]].map(V.norm);
    let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    for(let d=0;d<detail;d++){const cache={},mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(cache[k]===undefined){cache[k]=vs.length;vs.push(V.norm(V.add(vs[a],vs[b])));}return cache[k];},nf=[];
      for(const[a,b,c]of f){const x=mid(a,b),y=mid(b,c),z=mid(c,a);nf.push([a,x,z],[b,y,x],[c,z,y],[x,y,z]);}f=nf;}
    const pts=vs.map(v=>V.mul(v,r*(1+(rand()-.5)*2*jitter)));return faceted(f.map(t=>t.map(k=>pts[k])));}
  /* smooth tube along points; radii is a number or per-point array. Use for limbs, horns, tails, tentacles. */
  function tube(points,radii=.1,seg=10){const n=points.length,rad=k=>Array.isArray(radii)?radii[Math.min(k,radii.length-1)]:radii;
    let ref=[0,0,1];const rings=[];
    for(let k=0;k<n;k++){const t=V.norm(V.sub(points[Math.min(n-1,k+1)],points[Math.max(0,k-1)]));
      let a=V.sub(ref,V.mul(t,V.dot(ref,t)));if(V.len(a)<1e-3)a=V.cross(t,[1,0,0]);a=V.norm(a);ref=a;rings.push([a,V.cross(t,a),t]);}
    const g=grid(seg,n-1,(u,v)=>{const k=Math.round(v*(n-1)),[a,b]=rings[k],th=u*Math.PI*2,m=V.add(V.mul(a,Math.cos(th)),V.mul(b,Math.sin(th)));return[V.add(points[k],V.mul(m,rad(k))),m];});
    for(const[k,dir]of[[0,-1],[n-1,1]]){if(rad(k)<.004)continue;const t=V.mul(rings[k][2],dir),base=g.p.length/3;
      g.p.push(...points[k]);g.n.push(...t);
      for(let u=0;u<=seg;u++){const s=k*(seg+1)+u;g.p.push(g.p[s*3],g.p[s*3+1],g.p[s*3+2]);g.n.push(...t);}
      for(let u=0;u<seg;u++)g.i.push(base,base+1+u,base+2+u);}
    return g;}
  const cylinder=(rt=.5,rb=.5,h=1,seg=14)=>tube([[0,-h/2,0],[0,h/2,0]],[rb,rt],seg);
  const cone=(r=.5,h=1,seg=12)=>tube([[0,-h/2,0],[0,h/2,0]],[r,0.001],seg);
  /* surface of revolution around Y; profile = [[radius,y],...] bottom to top */
  function lathe(profile,seg=18){const n=profile.length;return grid(seg,n-1,(u,v)=>{const k=Math.round(v*(n-1)),[r,y]=profile[k],a=u*Math.PI*2,
    p0=profile[Math.max(0,k-1)],p1=profile[Math.min(n-1,k+1)],dr=p1[0]-p0[0],dy=p1[1]-p0[1];
    return[[r*Math.cos(a),y,r*Math.sin(a)],V.norm([dy*Math.cos(a),-dr,dy*Math.sin(a)])];});}
  const torus=(r=1,t=.1,seg=24,arc=Math.PI*2)=>grid(seg,8,(u,v)=>{const a=u*arc,b=v*Math.PI*2,m=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];return[[Math.cos(a)*r+m[0]*t,Math.sin(a)*r+m[1]*t,m[2]*t],m];});
  /* thin double-sided sheet from 3D points as a triangle fan (first point is the hub): wings, cloth, blades */
  function membrane(pts){const t=[];for(let k=1;k<pts.length-1;k++)t.push([pts[0],pts[k],pts[k+1]]);return faceted(t);}

  /* ---------- parts (rigid animated joints) ---------- */
  const hex=c=>{if(Array.isArray(c))return c;const v=parseInt(c.slice(1),16);return[(v>>16&255)/255,(v>>8&255)/255,(v&255)/255];};
  class Part{
    constructor(name,pos=[0,0,0],rot=[0,0,0]){this.name=name;this.pos=pos.slice();this.rot=rot.slice();this.scale=[1,1,1];this.rest={pos:pos.slice(),rot:rot.slice()};this.kids=[];this.data=[];this.idx=[];this.glows=[];this.vis=true;}
    part(name,pos,rot){const c=new Part(name,pos,rot);this.kids.push(c);return c;}
    /* o: {pos,rot,scale,color,emissive(0..1.5),rough(0..1),metal(0..1),crack(glowing vein hex colour),crackAmt(0..1)} */
    add(g,o={}){const m=M.trs(o.pos||[0,0,0],o.rot||[0,0,0],typeof o.scale==='number'?[o.scale,o.scale,o.scale]:o.scale||[1,1,1]);
      const s=typeof o.scale==='number'?[1,1,1]:o.scale||[1,1,1],col=hex(o.color||'#888888'),cr=o.crack?hex(o.crack):[0,0,0];
      const base=this.data.length/16;
      const sh=g.shade;
      for(let k=0;k<g.p.length;k+=3){const p=M.point(m,[g.p[k],g.p[k+1],g.p[k+2]]);
        const nl=[g.n[k]/(s[0]*s[0]||1),g.n[k+1]/(s[1]*s[1]||1),g.n[k+2]/(s[2]*s[2]||1)];
        const n=V.norm([m[0]*nl[0]+m[4]*nl[1]+m[8]*nl[2],m[1]*nl[0]+m[5]*nl[1]+m[9]*nl[2],m[2]*nl[0]+m[6]*nl[1]+m[10]*nl[2]]);
        const vc=o.paint?o.paint(p,n,sh?sh[k/3]:1):sh?col.map(x=>x*sh[k/3]):col;
        this.data.push(...p,...n,...vc,o.emissive||0,o.rough??.75,o.metal||0,o.crack?(o.crackAmt??.6):0,...cr);}
      for(const k of g.i)this.idx.push(base+k);return this;}
    /* soft additive light halo attached to this part */
    glow(pos,size,color,alpha=.8){this.glows.push({pos,size,color:hex(color),alpha});return this;}
  }
  const kit={V,sphere,box,rock,tube,cylinder,cone,lathe,torus,membrane,rng};
  const defs={};
  function define(id,def){defs[id]=def;def.id=id;}

  /* ---------- GL ---------- */
  let gl,prog,fx,fxBuf,noise,fxData=new Float32Array(0);
  /* value noise comes from one small texture: a single fetch per octave instead of eight hashes */
  const NOISE=`uniform sampler2D NT;
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 t=texture2D(NT,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;return mix(t.r,t.g,f.z);}
  vec3 ns3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec4 t=texture2D(NT,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.);return vec3(mix(t.r,t.g,f.z),mix(t.b,t.a,f.z),mix(t.a,t.r,f.z));}
  `;
  const VS=`attribute vec3 p,n,c,cc;attribute vec4 mt;uniform mat4 M,VP;varying vec3 vN,vC,vW,vO,vCC;varying vec4 vM;
  void main(){vec4 w=M*vec4(p,1.);vW=w.xyz;vO=p;vN=mat3(M)*n;vC=c*c;vM=mt;vCC=cc*cc;gl_Position=VP*w;}`;
  /* lighting is done in linear space (gamma 2), then filmic (ACES fit) tone mapped */
  const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  varying vec3 vN,vC,vW,vO,vCC;varying vec4 vM;uniform vec3 eye,tint;uniform float time,fade,flash,amb,baseY,hgt;
  ${NOISE}
  void main(){
   vec3 N=normalize(vN),E=normalize(eye-vW);if(dot(N,E)<0.)N=-N;
   float a=ns(vO*14.),b=ns(vO*41.);
   N=normalize(N+(ns3(vO*31.+7.)-.5)*(.2+.6*vM.y));
   float rough=clamp(vM.y+(b-.5)*.25,.08,1.),metal=vM.z;
   vec3 base=vC*(.7+.5*a+.3*b);base=mix(vec3(dot(base,vec3(.3,.55,.15))),base,.86);
   float y=clamp((vW.y-baseY)/hgt,0.,1.);
   float ao=mix(.32,1.,smoothstep(0.,.55,y))*(.8+.2*smoothstep(-.9,.3,N.y));
   vec3 L=vec3(.4319,.7678,.4727),L2=vec3(-.636,.212,-.742),H=normalize(L+E);
   float nl=max(dot(N,L),0.),nv=max(dot(N,E),.001),nh=max(dot(N,H),0.),vh=max(dot(E,H),0.);
   float wrap=max(dot(N,L)*.75+.25,0.);
   vec3 F0=mix(vec3(.04),base*1.6+.04,metal);
   float al=rough*rough,a2=al*al+.0005,den=nh*nh*(a2-1.)+1.;
   vec3 Fr=F0+(1.-F0)*pow(1.-vh,5.);
   vec3 spec=Fr*min(a2/(den*den*4.*(nl*(1.-al*.5)+al*.5)*(nv*(1.-al*.5)+al*.5)+1e-4),24.)*.25;
   vec3 sky=vec3(.42,.5,.66),ground=vec3(.17,.13,.1);
   vec3 hemi=mix(ground,sky,.5+.5*N.y);
   vec3 sun=vec3(2.5,2.25,1.95);
   vec3 col=base*(1.-metal*.85)*(hemi*.82+sun*mix(nl,wrap*wrap,.5*rough))+spec*sun*nl*2.2;
   vec3 R0=reflect(-E,N);
   vec3 env=mix(ground,sky*1.5,smoothstep(-.35,.6,R0.y))+vec3(1.3)*pow(max(dot(R0,L),0.),mix(40.,4.,rough));
   col+=env*F0*(1.-rough*.7)*(.25+metal);
   col*=ao*amb;
   float f1=1.-nv,fr=f1*f1*f1;
   col+=(vec3(.34,.42,.75)*(.2+1.5*max(dot(N,L2),0.))+vC*metal)*fr*(1.25-.5*rough)*(.35+.65*ao);
   col+=base*vec3(.9,.28,.12)*max(dot(N,vec3(.3,-.9,.31)),0.)*.55;
   float pulse=.8+.2*sin(time*3.+vO.y*6.);
   col=mix(col,vC*(1.7+.5*a)*pulse,clamp(vM.x,0.,1.))+vC*max(vM.x-1.,0.)*2.2;
   if(vM.w>0.){float v=abs(ns(vO*6.5+vec3(0,time*.15,0))+.5*ns(vO*13.)-.75);float patch_=smoothstep(.42,.66,ns(vO*3.7+11.));float k=(1.-smoothstep(0.,.07*vM.w,v))*patch_;
    col+=vCC*(k*2.6+(1.-smoothstep(0.,.26*vM.w,v))*.18*patch_)*pulse;}
   col+=tint*tint*(fr*2.5+.12)+tint*fr;
   col=clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.);
   col=sqrt(col);
   col=mix(col,vec3(1.),flash*.7);
   gl_FragColor=vec4(col*fade,fade);}`;
  /* camera-facing gaussian splats. kind: 0 glow, 1 fire, 2 smoke, 3 frost, 4 bolt, 9 ground shadow */
  const FVS=`attribute vec3 p;attribute vec2 uv,ks;attribute vec4 c;uniform mat4 VP;varying vec2 u,t;varying vec4 k;void main(){u=uv;k=c;t=ks;gl_Position=VP*vec4(p,1.);}`;
  const FFS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  varying vec2 u,t;varying vec4 k;uniform float time;
  ${NOISE}
  float g(float d2,float s){return max(0.,exp(-d2*s)-exp(-s))/(1.-exp(-s));}
  void main(){float d2=dot(u,u);vec3 col;float a;
   if(t.x>8.){a=min(.92,k.a*(1.05*g(d2,2.6)+.8*g(d2,11.)));gl_FragColor=vec4(vec3(.012,.014,.03)*a,a);return;}
   if(t.x<.5){float core=g(d2,22.);a=g(d2,5.)*k.a;col=(k.rgb*1.15+core*.85)*a;a*=.4+.3*core;}
   else if(t.x<1.5){vec2 q=u*vec2(1.25,1.);float n=ns(vec3(q*2.6+t.y,time*2.))-.5,m=ns(vec3(q*5.5-vec2(0.,time*5.)+t.y,time*3.))-.5;
    q+=vec2(n,m)*(.35+.45*max(u.y,0.));q.y*=q.y>0.?.75:1.25;float e=dot(q,q);a=g(e,4.5)*(1.+m*1.2)*k.a*(1.-smoothstep(.7,1.,d2));
    float hot=g(e,11.);col=(mix(k.rgb*vec3(1.,.6,.4),k.rgb*1.3,g(e,3.))+vec3(1.,.82,.42)*hot)*a;a*=.55;}
   else if(t.x<2.5){float n=ns(vec3(u*2.4+t.y,time*.7))*.7+ns(vec3(u*5.5-t.y,time))*.3;
    a=clamp(g(d2,3.)*(n*2.2-.45),0.,1.)*k.a;col=k.rgb*(.7+.5*n+.25*u.y)*a;}
   else if(t.x<3.5){float an=atan(u.y,u.x+1e-4)+t.y,ray=pow(abs(cos(an*3.)),24.);float n=ns(vec3(u*9.+t.y,t.y));
    a=(g(d2,6.)*(.65+.7*n)+ray*g(d2,3.5)*.55)*k.a;col=(k.rgb+g(d2,18.))*a;a*=.45;}
   else{float x2=u.x*u.x;a=g(x2,5.)*k.a;col=(k.rgb*.9+g(x2,60.)*1.2)*a;a*=.4;}
   gl_FragColor=vec4(col,min(a,1.));}`;
  function compile(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    const loc={a:{},u:{}};let n=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const x=gl.getActiveAttrib(p,i).name;loc.a[x]=gl.getAttribLocation(p,x);}
    n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const x=gl.getActiveUniform(p,i).name;loc.u[x]=gl.getUniformLocation(p,x);}return{p,...loc};}
  function init(canvas,opts={}){const o={alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'high-performance',xrCompatible:!!opts.xr,preserveDrawingBuffer:!!opts.preserve};
    gl=canvas.getContext('webgl2',o)||canvas.getContext('webgl',o);
    if(!gl)throw new Error('WebGL is not available on this device');prog=compile(VS,FS);fx=compile(FVS,FFS);fxBuf=gl.createBuffer();noise=noiseTexture();return gl;}
  function noiseTexture(){const N=256,d=new Uint8Array(N*N*4),r=rng(1337),a=new Uint8Array(N*N),b=new Uint8Array(N*N);
    for(let i=0;i<N*N;i++){a[i]=r()*256;b[i]=r()*256;}
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,j=((y+17)&255)*N+((x+37)&255);d[i*4]=a[i];d[i*4+1]=a[j];d[i*4+2]=b[i];d[i*4+3]=b[j];}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,d);
    for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;}
  const cache={};
  /* shape a definition into plain arrays. No GL here, so a background worker can do it. */
  function build(id){const def=defs[id],root=new Part('root');def.build(kit,root);
    const pack=p=>{const n=p.data.length/16;if(n>65535)throw new Error(id+': part '+p.name+' exceeds 65535 vertices, split it');
      return{name:p.name,pos:p.rest.pos,rot:p.rest.rot,glows:p.glows,data:p.idx.length?new Float32Array(p.data):null,idx:p.idx.length?new Uint16Array(p.idx):null,kids:p.kids.map(pack)};};
    return pack(root);}
  /* put a shaped model into GPU memory */
  function adopt(id,tree){if(cache[id])return;let tris=0;
    const up=t=>{const c=new Part(t.name,t.pos,t.rot);c.glows=t.glows;
      if(t.idx){c.vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,c.vbo);gl.bufferData(gl.ARRAY_BUFFER,t.data,gl.STATIC_DRAW);
        c.ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,c.ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,t.idx,gl.STATIC_DRAW);c.count=t.idx.length;tris+=c.count/3;}
      c.kids=t.kids.map(up);return c;};
    cache[id]={root:up(tree),tris};}
  /* returns a fresh posable instance, building now if it was not prepared earlier */
  function instance(id){const def=defs[id];
    if(!cache[id])adopt(id,build(id));
    const parts={},clone=s=>{const c=new Part(s.name,s.rest.pos,s.rest.rot);c.vbo=s.vbo;c.ibo=s.ibo;c.count=s.count;c.glows=s.glows;parts[c.name]=c;c.kids=s.kids.map(clone);return c;};
    const root=clone(cache[id].root);parts.root=root;return{def,root,parts,tris:cache[id].tris};}
  const ready=id=>!!cache[id];
  function pose(inst,state){for(const n in inst.parts){const p=inst.parts[n];for(let k=0;k<3;k++){p.pos[k]=p.rest.pos[k];p.rot[k]=p.rest.rot[k];p.scale[k]=1;}}
    if(inst.def.animate)inst.def.animate(inst.parts,state);}
  function walk(part,parent,fn){if(!part.vis)return;const m=M.mul(parent,M.trs(part.pos,part.rot,part.scale));fn(part,m);for(const c of part.kids)walk(c,m,fn);}

  /* frame */
  let F=null;
  function begin(cam){F={proj:cam.proj,view:cam.view,vp:M.mul(cam.proj,cam.view),eye:cam.eye,time:cam.time||0,glows:[],smoke:[],bolts:[],shadows:[]};
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,noise);
    gl.useProgram(prog.p);gl.uniform1i(prog.u.NT,0);gl.uniformMatrix4fv(prog.u.VP,false,F.vp);gl.uniform3fv(prog.u.eye,F.eye);gl.uniform1f(prog.u.time,F.time%600);}
  const L=[['p',3,0],['n',3,3],['c',3,6],['mt',4,9],['cc',3,13]];
  function draw(inst,m,o={}){gl.useProgram(prog.p);gl.uniform1f(prog.u.fade,o.fade??1);gl.uniform1f(prog.u.flash,o.flash||0);gl.uniform1f(prog.u.amb,o.amb??1);gl.uniform3fv(prog.u.tint,o.tint||[0,0,0]);
    gl.uniform1f(prog.u.baseY,m[13]);gl.uniform1f(prog.u.hgt,Math.max(.05,(inst.def.height||1)*Math.hypot(m[4],m[5],m[6])));
    walk(inst.root,m,(p,w)=>{
      if(p.count){gl.bindBuffer(gl.ARRAY_BUFFER,p.vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.ibo);
        for(const[n,s,off]of L){const l=prog.a[n];if(l===undefined)continue;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,64,off*4);}
        gl.uniformMatrix4fv(prog.u.M,false,w);gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,0);}
      if(p.glows.length){const s=Math.hypot(w[0],w[1],w[2]);for(const g of p.glows)glow(M.point(w,g.pos),g.size*s,g.color,g.alpha*(o.fade??1));}});
    for(const n in prog.a)gl.disableVertexAttribArray(prog.a[n]);}
  const KIND={glow:0,fire:1,smoke:2,frost:3};
  /* warm glows burn and larger icy glows sparkle unless a kind is given */
  const kindOf=(c,s)=>c[0]>.85&&c[1]<.7&&c[2]<.35&&s>=.14?1:c[2]>.85&&c[1]>.7&&c[0]<.75&&s>=.12?3:0;
  function glow(p,s,c,a=1,kind){const col=hex(c),k=kind===undefined?kindOf(col,s):KIND[kind]||0;
    if(k===2){F.smoke.push({p,s,c:col,a,k});return;}
    F.glows.push({p,s:k===1?s*1.2:s,c:col,a,k});
    if(k===1&&s>=.25)F.smoke.push({p:[p[0],p[1]+s*.8,p[2]],s:s*1.3,c:[.16,.13,.12],a:a*.35,k:2});}
  const smoke=(p,s,c='#2a2422',a=.6)=>glow(p,s,c,a,'smoke');
  /* jagged lightning from a to b */
  function bolt(a,b,w=.06,c='#9a6aff',al=1){const col=hex(c),d=V.sub(b,a),len=V.len(d),n=Math.max(3,Math.min(14,len*5|0));let q=a;
    for(let i=1;i<=n;i++){const j=i<n?len*.06:0,e=V.add(V.add(a,V.mul(d,i/n)),[(Math.random()-.5)*j*2,(Math.random()-.5)*j*2,(Math.random()-.5)*j*2]);
      F.bolts.push({a:q,b:e,s:w,c:col,al});q=e;}
    glow(a,w*3,col,al*.8,'glow');glow(b,w*4,col,al,'glow');}
  const shadow=(p,r,a=.5)=>F.shadows.push({p,s:r*1.3,a,c:[0,0,0],k:9});
  const CORNERS=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  function flush(list,bolts){const count=(list.length+bolts.length)*6;if(!count)return;
    if(fxData.length<count*11)fxData=new Float32Array(count*22);
    const v=F.view,right=[v[0],v[4],v[8]],up=[v[1],v[5],v[9]],d=fxData;let o=0;
    const put=(x,y,z,u,w,c,a,k,seed)=>{d[o++]=x;d[o++]=y;d[o++]=z;d[o++]=u;d[o++]=w;d[o++]=c[0];d[o++]=c[1];d[o++]=c[2];d[o++]=a;d[o++]=k;d[o++]=seed;};
    for(let i=0;i<list.length;i++){const q=list[i],flat=q.k===9,r=flat?[q.s,0,0]:V.mul(right,q.s),u=flat?[0,0,q.s]:V.mul(up,q.s),p=q.p,seed=(i*7.31)%19;
      for(const[x,y]of CORNERS)put(p[0]+r[0]*x+u[0]*y,p[1]+r[1]*x+u[1]*y,p[2]+r[2]*x+u[2]*y,x,y,q.c,q.a,q.k,seed);}
    for(const q of bolts){const side=V.mul(V.norm(V.cross(V.sub(q.b,q.a),V.sub(F.eye,q.a))),q.s);
      for(const[x,y]of CORNERS){const p=y<0?q.a:q.b;put(p[0]+side[0]*x,p[1]+side[1]*x,p[2]+side[2]*x,x,0,q.c,q.al,4,0);}}
    gl.bufferData(gl.ARRAY_BUFFER,d.subarray(0,o),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,count);}
  function end(){gl.useProgram(fx.p);gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);gl.uniformMatrix4fv(fx.u.VP,false,F.vp);gl.uniform1i(fx.u.NT,0);gl.uniform1f(fx.u.time,F.time%600);gl.depthMask(false);
    for(const[n,s,off]of[['p',3,0],['uv',2,3],['c',4,5],['ks',2,9]]){gl.enableVertexAttribArray(fx.a[n]);gl.vertexAttribPointer(fx.a[n],s,gl.FLOAT,false,44,off*4);}
    const depth=q=>F.view[2]*q.p[0]+F.view[6]*q.p[1]+F.view[10]*q.p[2];
    F.smoke.sort((a,b)=>depth(a)-depth(b));
    flush(F.shadows,[]);flush(F.smoke,[]);flush(F.glows,F.bolts);
    for(const n in fx.a)gl.disableVertexAttribArray(fx.a[n]);gl.depthMask(true);}
  return{V,M,kit,defs,define,init,instance,build,adopt,ready,pose,draw,begin,end,glow,smoke,bolt,shadow,get gl(){return gl;}};
})();
