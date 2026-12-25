'use strict';
/* Powers and hand-gesture control. Talks to the game only through window.__game. */
(()=>{
const G=window.__game,V=R.V,$=id=>document.getElementById(id),rand=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const P=[null,
 {n:'Bolt',c:'#5ac4ff',cd:.24},
 {n:'Meteor bomb',c:'#ff7a1a',cd:3},
 {n:'Lightning',c:'#c9a8ff',cd:2.2},
 {n:'Frost nova',c:'#a8f0ff',cd:6}];
const v=$('cam');
let sel=1,ready=[0,0,0,0,0],bombs=[],arcs=[],rings=[];
function select(i){if(i===sel||!P[i])return;sel=i;bar();G.banner(P[i].n);G.tone(300+i*140,600+i*140,.15,'triangle',.1);}
const targets=()=>G.foes().filter(f=>!f.dead&&f.born>.6&&f.alpha>.4);
/* power: 0..1 charge strength */
function cast(power=0){if(G.mode()!=='play'||G.paused()||G.downed())return false;const now=G.time(),p=P[sel];
 if(sel===1){const n=1+Math.round(power*4);if(n===1)G.fire();else{G.volley(n);}return true;}
 if(now<ready[sel])return false;ready[sel]=now+p.cd;const k=1+power;
 const eye=G.eye(),dir=G.fwd();
 if(sel===2){const start=V.add(eye,V.add(V.mul(dir,.5),[0,-.25,0]));bombs.push({p:start,v:V.add(V.mul(dir,7+power*3),[0,2.2,0]),k,t:0});G.tone(160,500,.4,'sawtooth',.12);}
 if(sel===3){let from=V.add(eye,V.add(V.mul(dir,.5),[0,-.3,0])),best=null,bs=.6;const left=targets();
   for(const f of left){const d=V.dot(V.norm(V.sub(G.corePos(f),eye)),dir);if(d>bs){bs=d;best=f;}}
   if(!best)arcs.push({a:from,b:V.add(eye,V.mul(dir,8)),t:0});
   for(let i=0;best&&i<3+Math.round(power*4);i++){const at=G.corePos(best);arcs.push({a:from,b:at,t:0});G.damage(best,90*k*(1-i*.1),at);G.burst(at,'#d8c0ff',14,2.5,.07);
     left.splice(left.indexOf(best),1);from=at;best=null;let near=4.5;for(const f of left){if(f.dead)continue;const d=V.len(V.sub(G.corePos(f),from));if(d<near){near=d;best=f;}}}
   G.noise(.35,.5,5000);G.tone(1800,90,.3,'square',.1);}
 if(sel===4){rings.push({c:[eye[0],G.floor()+.15,eye[2]],t:0,r:4.5+power*3,k,done:new Set()});G.tone(1400,200,.8,'sine',.16);G.noise(.7,.3,2500);}
 bar();return true;}
function explode(at,k){const r=2.4*(.7+k*.3);
 G.burst(at,'#ff4a08',50,6,.22,2);G.burst(at,'#ffd060',30,3.5,.18,1);G.burst(at,'#5a2a18',24,2,.35,-.6);G.shatter(at,'#ff7a1a',26,5,.09);
 for(const f of targets()){const c=G.corePos(f),d=V.len(V.sub(c,at))-f.r;if(d<r){G.damage(f,170*k*(1-clamp(d/r,0,1)*.55),c);if(!f.d.boss){const x=f.p[0]-at[0],z=f.p[2]-at[2],l=Math.hypot(x,z)||1,imp=9*(1-d/r*.6)/f.mass;f.vx+=x/l*imp;f.vz+=z/l*imp;}}}
 for(const b of G.bolts())if(V.len(V.sub(b.p,at))<r)b.hp=0;
 rings.push({c:[at[0],G.floor()+.1,at[2]],t:0,r,fire:true,done:null});G.shake(.45);G.noise(1,.8,420);G.tone(110,28,.8,'sine',.35);}
function update(dt){
 for(const b of bombs){b.t+=dt;b.v[1]-=6*dt;b.p=V.add(b.p,V.mul(b.v,dt));
  G.spark(b.p,'#ff6a10',.14,.3);
  const hit=targets().some(f=>V.len(V.sub(G.corePos(f),b.p))<f.r+.25||(Math.hypot(f.p[0]-b.p[0],f.p[2]-b.p[2])<f.r&&b.p[1]<G.floor()+f.y+f.def.height&&b.p[1]>G.floor()+f.y));
  if(hit||b.p[1]<G.floor()+.12||b.t>3){b.dead=true;explode(b.p,b.k);}}
 bombs=bombs.filter(b=>!b.dead);
 for(const a of arcs)a.t+=dt;arcs=arcs.filter(a=>a.t<.35);
 for(const q of rings){q.t+=dt;if(!q.done)continue;const rad=q.r*Math.min(1,q.t/.6);
  for(const f of targets())if(!q.done.has(f)&&Math.hypot(f.p[0]-q.c[0],f.p[2]-q.c[2])<rad+f.r){q.done.add(f);f.frozen=f.d.boss?1.2:3.5*q.k*.7;G.damage(f,50*q.k,G.corePos(f));G.burst(G.corePos(f),'#d0faff',16,2,.07);}
  for(const b of G.bolts())if(Math.hypot(b.p[0]-q.c[0],b.p[2]-q.c[2])<rad)b.hp=0;}
 rings=rings.filter(q=>q.t<.9);
 if(G.holdingBlast()&&sel!==1)cast(0);}
function render(){const T=G.time();
 for(const b of bombs){R.glow(b.p,.42,'#ff5a08',1);R.glow(b.p,.18,'#fff0c0',1);R.shadow([b.p[0],G.floor()+.01,b.p[2]],.3,.4);}
 for(const a of arcs){const al=1-a.t/.35,n=18;for(let s=0;s<2;s++){let off=[0,0,0];for(let i=0;i<=n;i++){const u=i/n,j=Math.sin(u*Math.PI)*.16;off=[rand(-j,j),rand(-j,j),rand(-j,j)];
    R.glow(V.add(V.add(a.a,V.mul(V.sub(a.b,a.a),u)),off),s?.05:.09,s?'#ffffff':'#9a6aff',al);}}}
 for(const q of rings){const rad=q.r*Math.min(1,q.t/(q.fire?.3:.6)),al=1-q.t/.9,n=56;for(let i=0;i<n;i++){const a=i/n*6.283+T;R.glow([q.c[0]+Math.cos(a)*rad,q.c[1],q.c[2]+Math.sin(a)*rad],q.fire?.3:.2,q.fire?'#ff6a10':'#9ae8ff',al);}}
 for(const f of G.foes())if(f.frozen>0&&!f.dead)for(let i=0;i<6;i++){const a=i*1.047;R.glow([f.p[0]+Math.cos(a)*f.r,G.floor()+f.y+f.def.height*(.15+(i%3)*.3),f.p[2]+Math.sin(a)*f.r],.14,'#a8f0ff',.7);}
 if(hand.on&&hand.fist){const at=G.pointAt(hand.x,hand.y,.9),s=.05+hand.charge*.13;R.glow(at,s*2,P[sel].c,1);R.glow(at,s*.7,'#ffffff',1);
   for(let i=0;i<8;i++){const a=T*7+i*.785,r=s*(2.8-((T*2+i*.13)%1)*2);R.glow(V.add(at,[Math.cos(a)*r,Math.sin(a)*r,0]),.018,P[sel].c,.9);}}}
/* ---- power bar ---- */
function bar(){for(const b of $('powers').querySelectorAll('button[data-p]')){const i=+b.dataset.p;b.setAttribute('aria-pressed',i===sel);const left=ready[i]-G.time();b.style.setProperty('--cd',i>1&&left>0?Math.min(1,left/P[i].cd):0);}}
for(const b of $('powers').querySelectorAll('button[data-p]'))b.addEventListener('click',()=>select(+b.dataset.p));
addEventListener('keydown',e=>{if(+e.key>=1&&+e.key<=4)select(+e.key);if(e.code==='KeyE')cast(1);});

/* ---- hand gestures (pure logic, fed with 21 landmarks) ---- */
const hand={on:false,x:0,y:0,fist:false,charge:0,fingers:-1,since:0,hist:[],lastCast:0,seen:0,fistAt:0,openAt:0};
function analyse(lm,asp,now){const d=(a,b)=>Math.hypot((lm[a].x-lm[b].x)*asp,lm[a].y-lm[b].y);
 const fingers=[[8,6],[12,10],[16,14],[20,18]].filter(([t,p])=>d(t,0)>d(p,0)*1.18).length;
 const thumb=d(4,17)>d(3,17)*1.12&&d(4,5)>d(0,9)*.55;
 return{fingers,thumb,fist:fingers===0,size:(d(0,9)+d(5,17)*1.4)/2,cx:(lm[0].x+lm[9].x)/2,cy:(lm[0].y+lm[9].y)/2};}
function gesture(h,now){
 hand.seen=now;hand.hist.push({t:now,s:h.size});while(hand.hist.length&&now-hand.hist[0].t>450)hand.hist.shift();
 const peak=Math.max(...hand.hist.map(q=>q.s));
 if(h.fist){if(!hand.fist){hand.fist=true;hand.fistAt=now;G.tone(90,300,.6,'sine',.1);}hand.openAt=0;hand.charge=Math.min(1,(now-hand.fistAt)/1400);}
 /* PUSH: the hand moves away from the camera, so it shrinks fast */
 if(h.size<peak*.76&&now-hand.lastCast>500){const c=hand.charge;hand.lastCast=now;hand.hist.length=0;if(cast(c)){G.buzz(30);hand.fist=false;hand.charge=0;}return'push';}
 if(!h.fist){if(hand.fist){hand.openAt=hand.openAt||now;if(now-hand.openAt>600){hand.fist=false;hand.charge=0;}}
  /* SELECT: hold 1 to 4 fingers still */
  const n=h.fingers;if(n!==hand.fingers){hand.fingers=n;hand.since=now;}
  else if(!hand.fist&&n>=1&&n<=4&&!(n===4&&h.thumb)&&now-hand.since>550&&Math.abs(h.size-peak)<peak*.12)select(n);}
 else hand.fingers=0;
 return hand.fist?'charge':'idle';}

/* ---- camera hand tracking (MediaPipe) ---- */
const BASE='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
let tracker=null,loading=null,lastT=-1,lastRun=0;
function status(t){$('handState').textContent=t;}
function load(){return loading=loading||(async()=>{status('Loading hand tracking…');
 const m=await import(BASE+'/vision_bundle.mjs'),files=await m.FilesetResolver.forVisionTasks(BASE+'/wasm');
 const make=delegate=>m.HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate},runningMode:'VIDEO',numHands:1});
 tracker=await make('GPU').catch(()=>make('CPU'));status('Show your hand to the camera');})().catch(e=>{loading=null;status('Hand tracking could not load. Use the power buttons.');});}
function track(){const v=$('cam'),now=performance.now();
 if(G.xr())return; /* floor AR feeds frames through xrHands() */
 if(G.mode()!=='play'||G.paused()||!v.srcObject){hand.on=false;hand.fist=false;return;}
 if(!tracker){load();return;}
 if(v.readyState<2||v.currentTime===lastT||now-lastRun<55)return;lastT=v.currentTime;lastRun=now;
 detect(v,v.videoWidth,v.videoHeight,now);}
/* source is the camera picture, shown "cover" style on screen */
function detect(src,vw,vh,now){let res;try{res=tracker.detectForVideo(src,now);}catch(e){return;}
 const lm=res.landmarks&&res.landmarks[0];
 if(!lm){if(now-hand.seen>500){hand.on=false;hand.fist=false;hand.charge=0;hand.hist.length=0;status('Show your hand to the camera');}return;}
 const W=innerWidth,H=innerHeight,sc=Math.max(W/vw,H/vh),x=u=>u*vw*sc-(vw*sc-W)/2,y=u=>u*vh*sc-(vh*sc-H)/2;
 const h=analyse(lm,vw/vh,now);hand.on=true;hand.x=x(h.cx);hand.y=y(h.cy);hand.lm=lm.map(q=>[x(q.x),y(q.y)]);hand.src=src;hand.sw=vw;hand.sh=vh;
 const state=gesture(h,now);status(state==='push'?'Cast!':hand.fist?'Charging '+Math.round(hand.charge*100)+'%: push to release':P[sel].n+': make a fist to charge');}

/* ---- floor AR: copy the WebXR camera texture to a small canvas for the tracker ---- */
let cap=null;
function capture(gl,tex,cw,ch){const k=384/Math.max(cw,ch),w=Math.round(cw*k),h=Math.round(ch*k);
 if(!cap||cap.gl!==gl||cap.w!==w||cap.h!==h){const prog=gl.createProgram();
  for(const[type,src]of[[gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}'],[gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}']]){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(prog,sh);}
  gl.bindAttribLocation(prog,0,'p');gl.linkProgram(prog);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.activeTexture(gl.TEXTURE1);const out=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,out);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const[n,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,n,v);
  const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,out,0);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');
  cap={gl,w,h,prog,buf,fbo,canvas,ctx,img:ctx.createImageData(w,h),px:new Uint8Array(w*h*4)};}
 gl.bindFramebuffer(gl.FRAMEBUFFER,cap.fbo);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
 gl.useProgram(cap.prog);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(gl.getUniformLocation(cap.prog,'t'),1);
 gl.bindBuffer(gl.ARRAY_BUFFER,cap.buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,cap.px);gl.disableVertexAttribArray(0);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
 for(let r=0;r<h;r++)cap.img.data.set(cap.px.subarray((h-1-r)*w*4,(h-r)*w*4),r*w*4); /* GL rows are bottom-up */
 cap.ctx.putImageData(cap.img,0,0);return cap.canvas;}
function xrHands(gl,binding,view){const now=performance.now();
 if(G.mode()!=='play'||G.paused()){hand.on=false;hand.fist=false;return;}
 if(!binding||!view.camera){status('Hand gestures need camera access here. Use the buttons.');return;}
 if(!tracker){load();return;}
 if(now-lastRun<80)return;lastRun=now;
 let c;try{c=capture(gl,binding.getCameraImage(view.camera),view.camera.width,view.camera.height);}catch(e){status('This phone will not share the camera in floor AR.');return;}
 detect(c,c.width,c.height,now);}
function overlay(g){if(!hand.on||!hand.lm||!hand.src)return;const L=hand.lm,vw=hand.sw,vh=hand.sh,W=innerWidth,H=innerHeight,sc=Math.max(W/vw,H/vh),s=Math.hypot(L[9][0]-L[0][0],L[9][1]-L[0][1]),p=new Path2D();
 for(const [a,b,r] of [[0,1,.25],[1,2,.2],[2,3,.17],[3,4,.15],[0,5,.3],[0,9,.35],[0,13,.3],[0,17,.25],[5,9,.25],[9,13,.25],[13,17,.22],[5,6,.17],[6,7,.15],[7,8,.14],[9,10,.17],[10,11,.15],[11,12,.14],[13,14,.17],[14,15,.15],[15,16,.14],[17,18,.15],[18,19,.14],[19,20,.13]])
  for(let i=0;i<=8;i++){const x=L[a][0]+(L[b][0]-L[a][0])*i/8,y=L[a][1]+(L[b][1]-L[a][1])*i/8;p.moveTo(x+s*r,y);p.arc(x,y,s*r,0,6.283);}
 g.save();g.clip(p);g.drawImage(hand.src,(W-vw*sc)/2,(H-vh*sc)/2,vw*sc,vh*sc);g.restore();
 if(hand.fist){g.strokeStyle=P[sel].c;g.lineWidth=4;g.beginPath();g.arc(hand.x,hand.y,s*(.3+hand.charge*.4),0,6.283);g.stroke();}}
function reset(){ready=[0,0,0,0,0];bombs=[];arcs=[];rings=[];hand.fist=false;hand.charge=0;hand.on=false;bar();}
let tick=0;function frame(){track();if(++tick%6===0)bar();}
window.__powers={xrHands,_use:t=>tracker=t,update,render,overlay,frame,reset,cast,select,selected:()=>sel,_gesture:(h,t)=>gesture(h,t),_analyse:analyse,hand};
})();
