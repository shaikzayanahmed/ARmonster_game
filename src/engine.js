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
      for(let k=0;k<g.p.length;k+=3){const p=M.point(m,[g.p[k],g.p[k+1],g.p[k+2]]);
        const nl=[g.n[k]/(s[0]*s[0]||1),g.n[k+1]/(s[1]*s[1]||1),g.n[k+2]/(s[2]*s[2]||1)];
        const n=V.norm([m[0]*nl[0]+m[4]*nl[1]+m[8]*nl[2],m[1]*nl[0]+m[5]*nl[1]+m[9]*nl[2],m[2]*nl[0]+m[6]*nl[1]+m[10]*nl[2]]);
        this.data.push(...p,...n,...col,o.emissive||0,o.rough??.75,o.metal||0,o.crack?(o.crackAmt??.6):0,...cr);}
      for(const k of g.i)this.idx.push(base+k);return this;}
    /* soft additive light halo attached to this part */
    glow(pos,size,color,alpha=.8){this.glows.push({pos,size,color:hex(color),alpha});return this;}
  }
  const kit={V,sphere,box,rock,tube,cylinder,cone,lathe,torus,membrane,rng};
  const defs={};
  function define(id,def){defs[id]=def;def.id=id;}

  /* ---------- GL ---------- */
  let gl,prog,fx,fxBuf,white;
  const VS=`attribute vec3 p,n,c,cc;attribute vec4 mt;uniform mat4 M,VP;varying vec3 vN,vC,vW,vO,vCC;varying vec4 vM;
  void main(){vec4 w=M*vec4(p,1.);vW=w.xyz;vO=p;vN=mat3(M)*n;vC=c;vM=mt;vCC=cc;gl_Position=VP*w;}`;
  const FS=`precision highp float;varying vec3 vN,vC,vW,vO,vCC;varying vec4 vM;uniform vec3 eye,tint;uniform float time,fade,flash,amb;
  float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){
   vec3 N=normalize(vN);vec3 E=normalize(eye-vW);if(dot(N,E)<0.)N=-N;
   float a=ns(vO*14.),b=ns(vO*41.);
   vec3 bump=vec3(ns(vO*23.+7.),ns(vO*23.+19.),ns(vO*23.+31.))-.5;N=normalize(N+bump*.55*vM.y);
   vec3 base=vC*(.72+.4*a+.2*b);
   vec3 L=normalize(vec3(.45,.8,.55)),L2=normalize(vec3(-.6,.2,-.7));
   float d=max(dot(N,L),0.);float hemi=.5+.5*N.y;
   vec3 light=mix(vec3(.16,.13,.14),vec3(.55,.6,.72),hemi)*amb+vec3(1.15,1.04,.9)*d*amb+vec3(.25,.3,.5)*max(dot(N,L2),0.);
   float sp=pow(max(dot(N,normalize(L+E)),0.),mix(80.,6.,vM.y))*(1.-vM.y*.8);
   vec3 col=base*light*(1.-vM.z*.45)+mix(vec3(.6),vC*2.2,vM.z)*sp*(.5+vM.z);
   float fr=pow(1.-max(dot(N,E),0.),3.);
   col+=mix(vec3(.18,.22,.34),vC*1.5,vM.z)*fr*(.5+vM.z);
   float pulse=.8+.2*sin(time*3.+vO.y*6.);
   col=mix(col,vC*(1.25+.25*a)*pulse,clamp(vM.x,0.,1.))+vC*max(vM.x-1.,0.);
   if(vM.w>0.){float v=abs(ns(vO*6.5+vec3(0,time*.15,0))+.5*ns(vO*13.)-.75);float k=1.-smoothstep(0.,.11*vM.w,v);col+=vCC*k*1.6*pulse;col+=vCC*(1.-smoothstep(0.,.3*vM.w,v))*.25;}
   col=mix(col,vec3(1.),flash*.7)+tint*(fr+.12);
   col=col/(1.+col*.22)*1.12;
   gl_FragColor=vec4(col*fade,fade);}`;
  const FVS=`attribute vec3 p;attribute vec2 uv;attribute vec4 c;uniform mat4 VP;varying vec2 u;varying vec4 k;void main(){u=uv;k=c;gl_Position=VP*vec4(p,1.);}`;
  const FFS=`precision mediump float;varying vec2 u;varying vec4 k;uniform float add;void main(){float d=length(u);float a=max(0.,1.-d);a*=a;
   if(add>.5){float core=pow(max(0.,1.-d*2.6),2.);gl_FragColor=vec4((k.rgb+core*.8)*a*k.a,a*k.a*.45);}else gl_FragColor=vec4(0.,0.,0.,min(1.,(1.-d)*1.6)*step(d,1.)*k.a);}`;
  function compile(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    const loc={a:{},u:{}};let n=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const x=gl.getActiveAttrib(p,i).name;loc.a[x]=gl.getAttribLocation(p,x);}
    n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const x=gl.getActiveUniform(p,i).name;loc.u[x]=gl.getUniformLocation(p,x);}return{p,...loc};}
  function init(canvas,opts={}){gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,xrCompatible:!!opts.xr,preserveDrawingBuffer:!!opts.preserve});
    if(!gl)throw new Error('WebGL is not available on this device');prog=compile(VS,FS);fx=compile(FVS,FFS);fxBuf=gl.createBuffer();return gl;}
  const cache={};
  /* builds (once) the GPU meshes for a definition and returns a fresh posable instance */
  function instance(id){const def=defs[id];
    if(!cache[id]){const root=new Part('root');def.build(kit,root);let tris=0;
      (function up(p){if(p.idx.length){if(p.data.length/16>65535)throw new Error(id+': part '+p.name+' exceeds 65535 vertices, split it');
        p.vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p.vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(p.data),gl.STATIC_DRAW);
        p.ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(p.idx),gl.STATIC_DRAW);
        p.count=p.idx.length;tris+=p.count/3;p.data=null;p.idx=null;}p.kids.forEach(up);})(root);
      cache[id]={root,tris};}
    const parts={},clone=s=>{const c=new Part(s.name,s.rest.pos,s.rest.rot);c.vbo=s.vbo;c.ibo=s.ibo;c.count=s.count;c.glows=s.glows;parts[c.name]=c;c.kids=s.kids.map(clone);return c;};
    const root=clone(cache[id].root);parts.root=root;return{def,root,parts,tris:cache[id].tris};}
  function pose(inst,state){for(const n in inst.parts){const p=inst.parts[n];for(let k=0;k<3;k++){p.pos[k]=p.rest.pos[k];p.rot[k]=p.rest.rot[k];p.scale[k]=1;}}
    if(inst.def.animate)inst.def.animate(inst.parts,state);}
  function walk(part,parent,fn){if(!part.vis)return;const m=M.mul(parent,M.trs(part.pos,part.rot,part.scale));fn(part,m);for(const c of part.kids)walk(c,m,fn);}

  /* frame */
  let F=null;
  function begin(cam){F={proj:cam.proj,view:cam.view,vp:M.mul(cam.proj,cam.view),eye:cam.eye,time:cam.time||0,glows:[],shadows:[]};
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog.p);gl.uniformMatrix4fv(prog.u.VP,false,F.vp);gl.uniform3fv(prog.u.eye,F.eye);gl.uniform1f(prog.u.time,F.time);}
  const L=[['p',3,0],['n',3,3],['c',3,6],['mt',4,9],['cc',3,13]];
  function draw(inst,m,o={}){gl.useProgram(prog.p);gl.uniform1f(prog.u.fade,o.fade??1);gl.uniform1f(prog.u.flash,o.flash||0);gl.uniform1f(prog.u.amb,o.amb??1);gl.uniform3fv(prog.u.tint,o.tint||[0,0,0]);
    walk(inst.root,m,(p,w)=>{
      if(p.count){gl.bindBuffer(gl.ARRAY_BUFFER,p.vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.ibo);
        for(const[n,s,off]of L){const l=prog.a[n];if(l===undefined)continue;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,64,off*4);}
        gl.uniformMatrix4fv(prog.u.M,false,w);gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,0);}
      if(p.glows.length){const s=Math.hypot(w[0],w[1],w[2]);for(const g of p.glows)F.glows.push({p:M.point(w,g.pos),s:g.size*s,c:g.color,a:g.alpha*(o.fade??1)});}});
    for(const n in prog.a)gl.disableVertexAttribArray(prog.a[n]);}
  const glow=(p,s,c,a=1)=>F.glows.push({p,s,c:hex(c),a});
  const shadow=(p,r,a=.5)=>F.shadows.push({p,s:r,a});
  function quads(list,add){if(!list.length)return;const v=F.view,right=[v[0],v[4],v[8]],up=[v[1],v[5],v[9]],d=[];
    for(const q of list){const r=add?V.mul(right,q.s):[q.s,0,0],u=add?V.mul(up,q.s):[0,0,q.s],c=add?q.c:[0,0,0];
      for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])d.push(q.p[0]+r[0]*x+u[0]*y,q.p[1]+r[1]*x+u[1]*y,q.p[2]+r[2]*x+u[2]*y,x,y,c[0],c[1],c[2],q.a);}
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STREAM_DRAW);gl.uniform1f(fx.u.add,add?1:0);gl.drawArrays(gl.TRIANGLES,0,d.length/9);}
  function end(){gl.useProgram(fx.p);gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);gl.uniformMatrix4fv(fx.u.VP,false,F.vp);gl.depthMask(false);
    for(const[n,s,off]of[['p',3,0],['uv',2,3],['c',4,5]]){gl.enableVertexAttribArray(fx.a[n]);gl.vertexAttribPointer(fx.a[n],s,gl.FLOAT,false,36,off*4);}
    quads(F.shadows,false);quads(F.glows,true);for(const n in fx.a)gl.disableVertexAttribArray(fx.a[n]);gl.depthMask(true);}
  return{V,M,kit,defs,define,init,instance,pose,draw,begin,end,glow,shadow,get gl(){return gl;}};
})();
