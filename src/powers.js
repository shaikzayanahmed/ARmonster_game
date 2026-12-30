'use strict';
/* Powers and hand-gesture control. Talks to the game only through window.__game. */
(()=>{
const G=window.__game,V=R.V,$=id=>document.getElementById(id),rand=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const P=[null,
 {n:'Bolt',c:'#5ac4ff',cd:.24},
 {n:'Meteor bomb',c:'#ff7a1a',cd:3},
 {n:'Lightning',c:'#c9a8ff',cd:2.2},
 {n:'Frost nova',c:'#a8f0ff',cd:6},
 {n:'Void lance',c:'#d46bff',cd:5},
 {n:'Gravity well',c:'#7a6bff',cd:9},
 {n:'Sanctuary',c:'#9dff8a',cd:20}];
const ROCK=6,PALM=5; /* hand poses that are not a finger count */
let sel=1,ready=P.map(()=>0),bombs=[],arcs=[],rings=[],beams=[],wells=[];
/* shield: held up by an open palm or the SHIELD button, and it runs on energy */
let energy=100,broken=0,btn=false,palm=false,up=false,upAt=0,flash=0,downAt=0;
const shielded=()=>up;
function lower(){up=false;downAt=G.time();}
function shieldStep(dt){const t=G.time(),want=(btn||palm)&&G.mode()==='play'&&!G.downed()&&t>=broken;
 if(want&&!up){up=true;upAt=t;G.buzz(20);G.tone(300,900,.35,'sine',.12);}else if(!want&&up)lower();
 flash=Math.max(0,flash-dt*3);
 if(up)drain(12*dt);else if(t>=broken&&t-downAt>.6)energy=Math.min(100,energy+22*dt);}
function drain(n){energy-=n;if(energy<=0){energy=0;broken=G.time()+4;lower();G.banner('Shield broken','Recharging');G.noise(.5,.5,3000);G.buzz([60,40,60]);}}
/* is a threat at p on the side the player is facing? */
function facing(p){const e=G.eye(),f=G.fwd(),x=p[0]-e[0],z=p[2]-e[2],l=Math.hypot(x,z),m=Math.hypot(f[0],f[2]);return l<.3||m<.2||(x*f[0]+z*f[2])/(l*m)>.15;}
/* returns true when the shield takes the hit */
function block(n,from){if(!up||!facing(from))return false;flash=1;drain(n*1.2);G.tone(900,1500,.12,'triangle',.1);G.buzz(25);return true;}
function select(i){if(i===sel||!P[i])return;sel=i;bar();G.banner(P[i].n);G.tone(300+i*140,600+i*140,.15,'triangle',.1);}
const targets=()=>G.foes().filter(f=>!f.dead&&f.born>.6&&f.alpha>.4);
/* power: 0..1 charge strength */
function cast(power=0,aim=null){if(G.mode()!=='play'||G.paused()||G.downed())return false;const now=G.time(),p=P[sel];
 if(sel===1){const n=1+Math.round(power*4);if(n===1)G.fire(aim);else{G.volley(n,aim);}return true;}
 if(now<ready[sel])return false;ready[sel]=now+p.cd;const k=1+power;
 const eye=G.eye(),dir=aim||G.fwd();
 if(sel===5)lance(eye,dir,k);
 if(sel===6)well(eye,dir,k);
 if(sel===7){G.heal(Math.round(40*k));energy=100;broken=0;rings.push({c:[eye[0],G.floor()+.1,eye[2]],t:0,r:1.6,heal:true,done:null});G.tone(400,1200,.7,'sine',.14);G.banner('Sanctuary','Health and shield restored');}
 if(sel===2){const start=V.add(eye,V.add(V.mul(dir,.5),[0,-.25,0]));bombs.push({p:start,v:V.add(V.mul(dir,7+power*3),[0,2.2,0]),k,t:0});G.tone(160,500,.4,'sawtooth',.12);}
 if(sel===3){let from=V.add(eye,V.add(V.mul(dir,.5),[0,-.3,0])),best=null,bs=.6;const left=targets().filter(f=>!G.blocked(eye,G.corePos(f)));
   for(const f of left){const d=V.dot(V.norm(V.sub(G.corePos(f),eye)),dir);if(d>bs){bs=d;best=f;}}
   if(!best)arcs.push({a:from,b:V.add(eye,V.mul(dir,8)),t:0});
   for(let i=0;best&&i<3+Math.round(power*4);i++){const at=G.corePos(best);arcs.push({a:from,b:at,t:0});G.damage(best,90*k*(1-i*.1),at);G.burst(at,'#d8c0ff',14,2.5,.07);
     left.splice(left.indexOf(best),1);from=at;best=null;let near=4.5;for(const f of left){if(f.dead)continue;const d=V.len(V.sub(G.corePos(f),from));if(d<near&&!G.blocked(from,G.corePos(f))){near=d;best=f;}}}
   G.noise(.35,.5,5000);G.tone(1800,90,.3,'square',.1);}
 if(sel===4){rings.push({c:[eye[0],G.floor()+.15,eye[2]],t:0,r:4.5+power*3,k,done:new Set()});G.tone(1400,200,.8,'sine',.16);G.noise(.7,.3,2500);}
 bar();return true;}
/* a straight beam that goes through every enemy on its line */
function lance(eye,dir,k){const a=V.add(eye,V.add(V.mul(dir,.4),[0,-.22,0]));let len=10;
 for(let d=.5;d<10;d+=.25)if(G.blocked(eye,V.add(eye,V.mul(dir,d)))){len=d;break;}
 const near=(p,r)=>{const t=clamp(V.dot(V.sub(p,eye),dir),0,len);return V.len(V.sub(p,V.add(eye,V.mul(dir,t))))<r;};
 for(const f of targets()){const c=G.corePos(f);if(near(c,f.r+.25)&&!G.blocked(eye,c)){G.damage(f,220*k,c);G.burst(c,'#e9a8ff',20,3,.09);}}
 for(const b of G.bolts())if(near(b.p,b.s+.3))b.hp--;
 beams.push({a,b:V.add(eye,V.mul(dir,len)),t:0});G.shake(.25);G.noise(.5,.5,4000);G.tone(1200,60,.5,'sawtooth',.14);}
/* a vortex that drags enemies together, then bursts */
function well(eye,dir,k){let at=null,best=.9;
 for(const f of targets()){const c=G.corePos(f),d=V.dot(V.norm(V.sub(c,eye)),dir);if(d>best&&!G.blocked(eye,c)){best=d;at=c.slice();}}
 if(!at){let d=3;if(dir[1]<-.15)d=Math.min(5,(G.floor()+.5-eye[1])/dir[1]);at=V.add(eye,V.mul(dir,d));for(;d>.8&&G.blocked(eye,at);d-=.3)at=V.add(eye,V.mul(dir,d));}
 at[1]=Math.max(at[1],G.floor()+.5);wells.push({p:at,t:0,tick:0,k});G.tone(90,400,1.2,'sine',.2);}
function wellStep(w,dt){w.t+=dt;w.tick+=dt;const hit=w.tick>=.4;if(hit)w.tick=0;
 for(const f of targets()){const x=w.p[0]-f.p[0],z=w.p[2]-f.p[2],l=Math.hypot(x,z);if(l>2.8)continue;
  if(!f.d.boss&&l>.25){const s=Math.min(l-.25,2.4*dt/Math.sqrt(f.mass));f.p[0]+=x/l*s;f.p[2]+=z/l*s;}
  if(hit)G.damage(f,14*w.k,G.corePos(f));}
 for(const b of G.bolts()){const to=V.sub(w.p,b.p),l=V.len(to);if(l<2&&b.s<.4){b.p=V.add(b.p,V.mul(to,Math.min(1,dt*4)));if(l<.4)b.hp=0;}}
 if(w.t>=3.2){for(const f of targets()){const c=G.corePos(f);if(V.len(V.sub(c,w.p))<1.8+f.r)G.damage(f,90*w.k,c);}
  G.burst(w.p,'#9a8aff',45,5,.16,0);G.shake(.3);G.noise(.6,.5,600);}}
function explode(at,k){const r=2.4*(.7+k*.3);
 G.burst(at,'#ff4a08',50,6,.22,2);G.burst(at,'#ffd060',30,3.5,.18,1);G.burst(at,'#5a2a18',24,2,.35,-.6);G.shatter(at,'#ff7a1a',26,5,.09);
 for(const f of targets()){const c=G.corePos(f),d=V.len(V.sub(c,at))-f.r;if(d<r&&!G.blocked(at,c)){G.damage(f,170*k*(1-clamp(d/r,0,1)*.55),c);if(!f.d.boss){const x=f.p[0]-at[0],z=f.p[2]-at[2],l=Math.hypot(x,z)||1,imp=9*(1-d/r*.6)/f.mass;f.vx+=x/l*imp;f.vz+=z/l*imp;}}}
 for(const b of G.bolts())if(V.len(V.sub(b.p,at))<r)b.hp=0;
 rings.push({c:[at[0],G.floor()+.1,at[2]],t:0,r,fire:true,done:null});G.shake(.45);G.buzz(60);G.noise(1,.8,420);G.tone(110,28,.8,'sine',.35);}
function update(dt){
 shieldStep(dt);
 if(up){const eye=G.eye();for(const b of G.bolts())if(b.hp>0&&b.s<.4&&V.len(V.sub(b.p,eye))<1.4&&block(b.dmg*.6,b.p)){b.hp=0;G.burst(b.p,'#8dffd0',14,2,.06);}}
 for(const w of wells)wellStep(w,dt);wells=wells.filter(w=>w.t<3.2);
 for(const b of beams)b.t+=dt;beams=beams.filter(b=>b.t<.4);
 for(const b of bombs){b.t+=dt;b.v[1]-=6*dt;const was=b.p;b.p=V.add(b.p,V.mul(b.v,dt));
  if(G.blocked(was,b.p)){b.dead=true;explode(was,b.k);continue;}
  G.spark(b.p,'#ff6a10',.14,.3);
  const hit=targets().some(f=>V.len(V.sub(G.corePos(f),b.p))<f.r+.25||(Math.hypot(f.p[0]-b.p[0],f.p[2]-b.p[2])<f.r&&b.p[1]<G.floor()+f.y+f.def.height&&b.p[1]>G.floor()+f.y));
  if(hit||b.p[1]<G.floor()+.12||b.t>3){b.dead=true;explode(b.p,b.k);}}
 bombs=bombs.filter(b=>!b.dead);
 for(const a of arcs)a.t+=dt;arcs=arcs.filter(a=>a.t<.35);
 for(const q of rings){q.t+=dt;if(!q.done)continue;const rad=q.r*Math.min(1,q.t/.6);
  for(const f of targets())if(!q.done.has(f)&&Math.hypot(f.p[0]-q.c[0],f.p[2]-q.c[2])<rad+f.r&&!G.blocked(G.eye(),G.corePos(f))){q.done.add(f);f.frozen=f.d.boss?1.2:3.5*q.k*.7;G.damage(f,50*q.k,G.corePos(f));G.burst(G.corePos(f),'#d0faff',16,2,.07);}
  for(const b of G.bolts())if(Math.hypot(b.p[0]-q.c[0],b.p[2]-q.c[2])<rad)b.hp=0;}
 rings=rings.filter(q=>q.t<.9);
 if(G.holdingBlast()&&sel!==1)cast(0);}
function render(){const T=G.time();
 for(const b of bombs){R.glow(b.p,.42,'#ff5a08',1);R.glow(b.p,.18,'#fff0c0',1);R.shadow([b.p[0],G.floor()+.01,b.p[2]],.3,.4);}
 for(const a of arcs){const al=1-a.t/.35,n=18;for(let s=0;s<2;s++){let off=[0,0,0];for(let i=0;i<=n;i++){const u=i/n,j=Math.sin(u*Math.PI)*.16;off=[rand(-j,j),rand(-j,j),rand(-j,j)];
    R.glow(V.add(V.add(a.a,V.mul(V.sub(a.b,a.a),u)),off),s?.05:.09,s?'#ffffff':'#9a6aff',al);}}}
 for(const q of rings){const rad=q.r*Math.min(1,q.t/(q.fire?.3:.6)),al=1-q.t/.9,n=56,col=q.fire?'#ff6a10':q.heal?'#9dff8a':'#9ae8ff';for(let i=0;i<n;i++){const a=i/n*6.283+T;R.glow([q.c[0]+Math.cos(a)*rad,q.c[1]+(q.heal?q.t*1.6*(1+(i%3)*.3):0),q.c[2]+Math.sin(a)*rad],q.fire?.3:.2,col,al);}}
 for(const f of G.foes())if(f.frozen>0&&!f.dead)for(let i=0;i<6;i++){const a=i*1.047;R.glow([f.p[0]+Math.cos(a)*f.r,G.floor()+f.y+f.def.height*(.15+(i%3)*.3),f.p[2]+Math.sin(a)*f.r],.14,'#a8f0ff',.7);}
 for(const b of beams){const al=1-b.t/.4,d=V.sub(b.b,b.a),n=Math.min(70,V.len(d)*9|0);for(let i=0;i<=n;i++){const p=V.add(b.a,V.mul(d,i/n));R.glow(p,.2*al+.04,'#b43cff',al);R.glow(p,.06*al,'#ffffff',al);}R.bolt(b.a,b.b,.035,'#e8b8ff',al);}
 for(const w of wells){const grow=Math.min(1,w.t*3);R.glow(w.p,.55*grow,'#3a1c9a',.9);R.glow(w.p,.14*grow,'#e0d8ff',1);
   for(let i=0;i<36;i++){const u=(i/36+T*.5)%1,a=i*2.4+T*5,r=(1-u)*1.5*grow;R.glow([w.p[0]+Math.cos(a)*r,w.p[1]+Math.sin(i*1.7)*r*.35,w.p[2]+Math.sin(a)*r],.05+.05*u,'#8a7aff',.35+.6*u);}}
 if(hand.on&&hand.fist){const at=G.pointAt(hand.x,hand.y,.9),s=.05+hand.charge*.13;R.glow(at,s*2,P[sel].c,1);R.glow(at,s*.7,'#ffffff',1);
   for(let i=0;i<8;i++){const a=T*7+i*.785,r=s*(2.8-((T*2+i*.13)%1)*2);R.glow(V.add(at,[Math.cos(a)*r,Math.sin(a)*r,0]),.018,P[sel].c,.9);}}}
/* ---- power bar ---- */
function bar(){const sb=$('shield');sb.style.setProperty('--e',energy/100);sb.setAttribute('aria-pressed',up);sb.textContent=G.time()<broken?'BROKEN':'SHIELD';
 for(const b of $('powers').querySelectorAll('button[data-p]')){const i=+b.dataset.p;b.setAttribute('aria-pressed',i===sel);const left=ready[i]-G.time();b.style.setProperty('--cd',i>1&&left>0?Math.min(1,left/P[i].cd):0);}}
for(const b of $('powers').querySelectorAll('button[data-p]'))b.addEventListener('click',()=>select(+b.dataset.p));
addEventListener('keydown',e=>{if(+e.key>=1&&+e.key<P.length)select(+e.key);if(e.code==='KeyE')cast(1);if(e.code==='KeyQ')btn=true;});
addEventListener('keyup',e=>{if(e.code==='KeyQ')btn=false;});
$('shield').addEventListener('pointerdown',e=>{e.preventDefault();$('shield').setPointerCapture(e.pointerId);btn=true;});
for(const ev of['pointerup','pointercancel','lostpointercapture'])$('shield').addEventListener(ev,()=>btn=false);

/* ---- hand gestures (pure logic, fed with 21 landmarks) ---- */
const HOLD=550,GLITCH=180,GAP=250,PUSH=.22,RAISE=200;
const hand={on:false,x:0,y:0,fist:false,charge:0,cand:0,since:0,match:0,hold:0,ext:[],thumb:false,hist:[],lastCast:0,seen:0,zeroAt:0,openAt:0,label:'',aim:null};
let filters=[];
/* One Euro filter: heavy smoothing when still, light when moving fast */
function euro(min,beta){let x=null,dx=0,t=0;const al=(fc,dt)=>1/(1+1/(6.283*fc*dt));
 return(v,now)=>{if(x===null){x=v;t=now;return x;}const dt=Math.max(.001,(now-t)/1000);t=now;dx+=al(1,dt)*((v-x)/dt-dx);x+=al(min+beta*Math.abs(dx),dt)*(v-x);return x;};}
function smooth(pts,slot,beta,now){const f=filters[slot]||(filters[slot]=Array.from({length:63},()=>euro(1.7,beta)));
 return pts.map((q,i)=>({x:f[i*3](q.x,now),y:f[i*3+1](q.y,now),z:f[i*3+2](q.z||0,now)}));}
function drop(){palm=false;hand.on=false;hand.fist=false;hand.charge=0;hand.hold=0;hand.cand=0;hand.ext=[];hand.thumb=false;hand.zeroAt=0;hand.openAt=0;hand.hist.length=0;hand.label='';hand.aim=null;filters=[];}
/* finger bends are measured in 3D (world landmarks when given), so turning the hand does not change the count */
function analyse(lm,asp,world){const p=world||lm.map(q=>({x:q.x*asp,y:q.y,z:(q.z||0)*asp}));
 const sub=(a,b)=>[p[a].x-p[b].x,p[a].y-p[b].y,p[a].z-p[b].z],d=(a,b)=>Math.hypot(...sub(a,b));
 const cos=(a,b,c)=>{const u=sub(b,a),w=sub(c,b);return(u[0]*w[0]+u[1]*w[1]+u[2]*w[2])/(Math.hypot(...u)*Math.hypot(...w)||1);};
 /* hysteresis: a straight finger stays "up" until clearly bent, a bent one stays "down" until clearly straight */
 const fingers=[5,9,13,17].filter((m,i)=>{const was=hand.ext[i],c=cos(m,m+1,m+3),far=d(m+3,0)/d(m+1,0);return hand.ext[i]=was?c>.3&&far>1:c>.65&&far>1.12;}).length;
 const reach=d(4,17)/d(3,17),spread=d(4,5)/d(0,9);
 const thumb=hand.thumb=hand.thumb?reach>1.04&&spread>.45:reach>1.12&&spread>.6;
 /* apparent scale: on-screen palm length against its real 3D length, so tilting the wrist is not read as a push */
 const bones=[[0,5],[0,9],[0,17],[5,17]],flat=(q,a,b,k)=>Math.hypot((q[a].x-q[b].x)*k,q[a].y-q[b].y);
 let seen=0,real=0;for(const[a,b]of bones){seen+=flat(lm,a,b,asp);real+=world?flat(world,a,b,1):0;}
 const size=world&&real>.05?seen/real*.09:(flat(lm,0,9,asp)+flat(lm,5,17,asp)*1.4)/2;
 const rock=fingers===2&&!!hand.ext[0]&&!!hand.ext[3];
 return{fingers,thumb,rock,fist:fingers===0,size,cx:(lm[0].x+lm[9].x)/2,cy:(lm[0].y+lm[9].y)/2};}
/* ray through the hand's place on screen, snapping gently to an enemy close to it */
function handAim(x,y){const eye=G.eye();let dir=V.norm(V.sub(G.pointAt(x,y,8),eye)),best=.96;
 for(const f of targets()){if(G.blocked(eye,G.corePos(f)))continue;const to=V.norm(V.sub(G.corePos(f),eye)),d=V.dot(to,V.norm(V.sub(G.pointAt(x,y,8),eye)));if(d>best){best=d;dir=to;}}
 return dir;}
function gesture(h,now){
 if(now-hand.seen>GAP){hand.hist.length=0;hand.cand=0;hand.hold=0;hand.zeroAt=0;} /* a tracking dropout never counts as movement */
 hand.seen=now;const H=hand.hist,prev=H[H.length-1];
 H.push({t:now,s:h.size,x:hand.x,y:hand.y});while(H.length&&now-H[0].t>400)H.shift();
 let peak=H[0];for(const q of H)if(q.s>peak.s)peak=q;
 const fell=Math.log(peak.s/h.size);
 /* fist: must be seen twice before it charges; opening needs longer before the charge is lost */
 if(h.fist){hand.openAt=0;hand.zeroAt=hand.zeroAt||now;
  if(!hand.fist&&now-hand.zeroAt>=100){hand.fist=true;hand.fistAt=now;G.tone(90,300,.6,'sine',.1);}}
 else{hand.zeroAt=0;if(hand.fist){hand.openAt=hand.openAt||now;if(now-hand.openAt>600){hand.fist=false;hand.charge=0;}}}
 if(hand.fist&&h.fist)hand.charge=Math.min(1,(now-hand.fistAt)/1400);
 /* PUSH: a fast shrink (not slow drift), confirmed by two samples in a row */
 if(hand.fist&&now-hand.lastCast>600&&fell>PUSH&&prev&&Math.log(peak.s/prev.s)>PUSH*.4&&fell/Math.max(.08,(now-peak.t)/1000)>.6){
  hand.lastCast=now;H.length=0;hand.aim=handAim(peak.x,peak.y);
  if(cast(hand.charge,hand.aim)){G.buzz(30);hand.fist=false;hand.charge=0;hand.zeroAt=0;hand.label='Cast!';return'push';}}
 /* HOLD: 1 to 4 fingers selects, open palm (thumb out) raises the shield. Short misreads do not restart the hold. */
 const n=hand.fist||h.fist||fell>.12?0:h.fingers===4&&h.thumb?PALM:h.rock?ROCK:h.fingers;
 if(n&&n===hand.cand)hand.match=now;else if(now-hand.match>GLITCH||!hand.cand){hand.cand=n;hand.since=hand.match=now;}
 hand.hold=0;
 if(hand.cand>0&&hand.cand<PALM){if(hand.cand===sel)hand.since=now;else{hand.hold=Math.min(1,(now-hand.since)/HOLD);if(hand.hold>=1&&n===hand.cand){select(n);hand.hold=0;}}}
 /* rock sign steps through the three great powers, once per sign */
 if(hand.cand!==ROCK)hand.stepped=false;else if(!hand.stepped){hand.hold=Math.min(1,(now-hand.since)/HOLD);if(hand.hold>=1&&n===ROCK){hand.stepped=true;hand.hold=0;select(sel>=5&&sel<P.length-1?sel+1:5);}}
 /* the shield stays for as long as the palm does */
 if(hand.cand!==PALM)palm=false;else if(!palm){hand.hold=Math.min(1,(now-hand.since)/RAISE);if(hand.hold>=1){palm=true;hand.hold=0;}}
 shieldStep(0);
 hand.label=hand.fist?'Charging '+Math.round(hand.charge*100)+'%: push to release':up?'Shield up':hand.cand===PALM?'Shield recharging':hand.cand===ROCK?P[sel].n:hand.cand&&hand.cand!==sel?'Hold: '+P[hand.cand].n:P[sel].n+': make a fist to charge';
 return hand.fist?'charge':up?'shield':'idle';}
/* one detection: smooth, place on screen, read the gesture */
function feed(lm,world,vw,vh,now){if(now-hand.seen>GAP)filters=[];
 const L=smooth(lm,0,6,now),Wd=world&&smooth(world,1,30,now);
 const W=innerWidth,H=innerHeight,sc=Math.max(W/vw,H/vh),x=u=>u*vw*sc-(vw*sc-W)/2,y=u=>u*vh*sc-(vh*sc-H)/2;
 const h=analyse(L,vw/vh,Wd);hand.on=true;hand.x=x(h.cx);hand.y=y(h.cy);hand.lm=L.map(q=>[x(q.x),y(q.y)]);
 return gesture(h,now);}

/* ---- camera hand tracking (MediaPipe) ---- */
const BASE='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let tracker=null,loading=null,lastT=-1,lastRun=0,gap=60,cost=0,frameMs=16;
/* detect less often when the phone struggles (slow frames or a slow model), more often when it has room */
function pace(ms){frameMs+=(ms-frameMs)*.05;gap=clamp(gap+(frameMs>24?.6:frameMs<19?-.4:0),45,130);}
function status(t){$('handState').textContent=t;}
function load(){return loading=loading||(async()=>{status('Loading hand tracking…');
 const m=await import(BASE+'/vision_bundle.mjs'),files=await m.FilesetResolver.forVisionTasks(BASE+'/wasm');
 const make=delegate=>m.HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL,delegate},runningMode:'VIDEO',numHands:1});
 tracker=await make('GPU').catch(()=>make('CPU'));status('Show your hand to the camera');})().catch(e=>{loading=null;status('Hand tracking could not load. Use the power buttons.');});}
/* what the tracker saw in a picture vw x vh, shown "cover" style on screen */
function handle(res,vw,vh,now){const lm=res&&res.landmarks&&res.landmarks[0];
 if(!lm){if(now-hand.seen>500){drop();status('Show your hand to the camera');}return;}
 feed(lm,res.worldLandmarks&&res.worldLandmarks[0],vw,vh,now);status(hand.label);}
/* on the game's own thread: only where the background tracker cannot run */
function detect(src,vw,vh,now){let res;const t0=performance.now();try{res=tracker.detectForVideo(src,now);}catch(e){return;}
 spent.model=performance.now()-t0;cost+=(spent.model-cost)*.2;handle(res,vw,vh,now);}

/* ---- the background tracker: the hand model runs on another processor core, so the game never waits for it ---- */
const WORKER=`let t=null;
onmessage=async e=>{const m=e.data;
 if(m.base){try{const src=await(await fetch(m.base+'/vision_bundle.cjs')).text(),mod={exports:{}};new Function('module','exports',src)(mod,mod.exports);
   const v=mod.exports,files=await v.FilesetResolver.forVisionTasks(m.base+'/wasm');
   const make=delegate=>v.HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:m.model,delegate},runningMode:'VIDEO',numHands:1});
   t=await make('GPU').catch(()=>make('CPU'));postMessage({ready:true});}catch(err){postMessage({fail:String(err&&err.message||err)});}return;}
 const s=performance.now();try{const r=t.detectForVideo(new ImageData(new Uint8ClampedArray(m.px),m.w,m.h),m.now);
   postMessage({res:{landmarks:r.landmarks,worldLandmarks:r.worldLandmarks},w:m.w,h:m.h,now:m.now,ms:performance.now()-s});}catch(err){postMessage({error:true});}};`;
let worker=null,workerReady=false,noWorker=false,busy=false,failures=0,giveUp=0;
const spent={copy:0,model:0};
function dropWorker(){clearTimeout(giveUp);if(worker)worker.terminate();worker=null;workerReady=busy=false;noWorker=true;load();}
function start(){if(tracker||worker)return;if(noWorker){load();return;}status('Loading hand tracking…');
 try{worker=new Worker(URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'})));}catch(e){noWorker=true;load();return;}
 worker.onerror=dropWorker;giveUp=setTimeout(dropWorker,30000);
 worker.onmessage=e=>{const m=e.data;
  if(m.ready){clearTimeout(giveUp);workerReady=true;status('Show your hand to the camera');return;}
  busy=false;if(m.fail){dropWorker();return;}if(m.error){if(++failures>3)dropWorker();return;}
  failures=0;spent.model=m.ms;if(G.mode()==='play'&&!G.paused())handle(m.res,m.w,m.h,m.now);};
 worker.postMessage({base:BASE,model:MODEL});}

/* ---- floor AR: shrink the WebXR camera texture for the tracker ---- */
let cap=null;
function setup(gl,w,h){const prog=gl.createProgram();
 for(const[type,src]of[[gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}'],[gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}']]){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(prog,sh);}
 gl.bindAttribLocation(prog,0,'p');gl.linkProgram(prog);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.activeTexture(gl.TEXTURE1);const out=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,out);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const[n,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,n,v);
 const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,out,0);
 /* WebGL 2 can hand the pixels over a frame or two later instead of making the game wait for them */
 let pbo=null;if(gl.fenceSync){pbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,w*h*4,gl.STREAM_READ);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');
 cap={gl,w,h,prog,buf,fbo,pbo,sync:null,at:0,t:gl.getUniformLocation(prog,'t'),canvas,ctx,px:new Uint8Array(w*h*4),up:new Uint8ClampedArray(w*h*4)};}
/* draw the camera picture small and start copying it out */
function grab(gl,tex,cw,ch,now){const k=256/Math.max(cw,ch),w=Math.round(cw*k),h=Math.round(ch*k);
 if(!cap||cap.gl!==gl||cap.w!==w||cap.h!==h)setup(gl,w,h);
 gl.bindFramebuffer(gl.FRAMEBUFFER,cap.fbo);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
 gl.useProgram(cap.prog);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(cap.t,1);
 gl.bindBuffer(gl.ARRAY_BUFFER,cap.buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
 cap.at=now;
 if(cap.pbo){gl.bindBuffer(gl.PIXEL_PACK_BUFFER,cap.pbo);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);cap.sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();}
 else gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,cap.px);
 gl.disableVertexAttribArray(0);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);}
/* true once the copy has arrived */
function arrived(gl){if(!cap.sync)return true;const s=gl.clientWaitSync(cap.sync,0,0);if(s===gl.TIMEOUT_EXPIRED)return false;
 gl.deleteSync(cap.sync);cap.sync=null;if(s===gl.WAIT_FAILED)return false;
 gl.bindBuffer(gl.PIXEL_PACK_BUFFER,cap.pbo);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,cap.px);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);return true;}
/* GL rows are bottom-up */
function deliver(){const{w,h,px,up,at}=cap;for(let r=0;r<h;r++)up.set(px.subarray((h-1-r)*w*4,(h-r)*w*4),r*w*4);
 if(workerReady){const copy=up.slice().buffer;busy=true;worker.postMessage({px:copy,w,h,now:at},[copy]);}
 else if(tracker){cap.ctx.putImageData(new ImageData(up,w,h),0,0);detect(cap.canvas,w,h,at);}}
let waiting=false;
function xrHands(gl,binding,view){const now=performance.now();
 if(G.mode()!=='play'||G.paused()){drop();return;}
 if(!binding||!view.camera){status('Hand gestures need camera access here. Use the buttons.');return;}
 if(!tracker&&!workerReady){start();return;}
 if(waiting){if(cap.gl===gl&&!arrived(gl))return;waiting=false;const t0=performance.now();if(cap.gl===gl)deliver();spent.copy=performance.now()-t0;return;}
 /* with no hand in sight there is nothing to follow, so look far less often */
 if(busy||now-lastRun<(now-hand.seen>1500?250:Math.max(66,gap,tracker?Math.min(130,cost*2.5):0)))return;lastRun=now;
 try{grab(gl,binding.getCameraImage(view.camera),view.camera.width,view.camera.height,now);waiting=true;}catch(e){status('This phone will not share the camera in floor AR.');}}
/* a hexagonal ward, centred on the palm that raised it or in front of the player for the button */
let at=null;
function drawShield(g,onHand){const W=innerWidth,H=innerHeight,T=G.time(),grow=Math.min(1,(T-upAt)/.16);let tx=W/2,ty=H*.52,r=Math.min(W,H)*.4;
 if(onHand){const L=hand.lm;tx=(L[0][0]+L[9][0])/2;ty=(L[0][1]+L[9][1])/2;r=clamp(Math.hypot(L[9][0]-L[0][0],L[9][1]-L[0][1])*2.3,W*.3,W*.52);}
 if(!at||T-upAt<.05)at=[tx,ty,r];else at=at.map((v,i)=>v+([tx,ty,r][i]-v)*.45);
 const[x,y]=at,R0=at[2]*(.5+.5*grow),hex=(cx,cy,rad,turn=0)=>{g.beginPath();for(let i=0;i<6;i++){const a=turn+i*1.0472-1.5708;g[i?'lineTo':'moveTo'](cx+Math.cos(a)*rad,cy+Math.sin(a)*rad);}g.closePath();};
 g.save();g.globalAlpha=grow*(energy<25?.65+.35*Math.sin(T*18):1);
 const fill=g.createRadialGradient(x,y,R0*.1,x,y,R0);fill.addColorStop(0,'rgba(60,255,200,'+(.04+flash*.4)+')');fill.addColorStop(.75,'rgba(60,220,255,'+(.16+flash*.35)+')');fill.addColorStop(1,'rgba(150,255,230,'+(.42+flash*.4)+')');
 hex(x,y,R0);g.fillStyle=fill;g.fill();
 g.save();g.clip();g.lineWidth=1.5;g.strokeStyle='rgba(180,255,235,'+(.28+flash*.5)+')';const c=R0*.2;
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const cx=x+(i+(j&1)*.5)*c*1.732,cy=y+j*c*1.5;hex(cx,cy,c*.96);g.stroke();}g.restore();
 hex(x,y,R0);g.lineWidth=16;g.strokeStyle='rgba(77,255,200,.28)';g.stroke();g.lineWidth=5;g.strokeStyle='#d6fff1';g.stroke();
 g.lineWidth=2;hex(x,y,R0*1.09,T*.6);g.stroke();
 g.lineWidth=5;g.lineCap='round';g.strokeStyle=energy<25?'#ff8a6a':'#8dffd0';g.beginPath();g.arc(x,y,R0*1.2,-1.571,-1.571+6.283*energy/100);g.stroke();
 g.restore();}
/* the real hand already shows through the camera, so only the ring and shield are drawn over it */
let shown=null;
function overlay(g){const seen=hand.on&&hand.lm;
 /* the hand is read a few times a second; glide between readings */
 shown=seen?shown?[shown[0]+(hand.x-shown[0])*.45,shown[1]+(hand.y-shown[1])*.45]:[hand.x,hand.y]:null;
 if(up)drawShield(g,seen&&palm);if(seen)drawRing(g);}
function drawRing(g){const L=hand.lm,W=innerWidth,H=innerHeight,s=Math.hypot(L[9][0]-L[0][0],L[9][1]-L[0][1]);
 const r=Math.max(34,s*.8),prog=hand.fist?hand.charge:hand.hold,col=hand.fist?P[sel].c:hand.cand===PALM?'#8dffd0':P[hand.cand===ROCK?sel:hand.cand||sel].c;
 g.save();g.lineWidth=5;g.lineCap='round';g.strokeStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(shown[0],shown[1],r,0,6.283);g.stroke();
 if(prog>0){g.strokeStyle=col;g.beginPath();g.arc(shown[0],shown[1],r,-1.571,-1.571+6.283*prog);g.stroke();}
 g.font='700 14px system-ui,sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.7)';g.fillStyle='#fff';
 const half=g.measureText(hand.label).width/2+8,tx=clamp(shown[0],half,W-half),ty=clamp(shown[1]-r-12,70,H-20);g.strokeText(hand.label,tx,ty);g.fillText(hand.label,tx,ty);
 g.restore();}
function reset(){ready=P.map(()=>0);bombs=[];arcs=[];rings=[];beams=[];wells=[];energy=100;broken=0;btn=false;up=false;flash=0;downAt=0;at=null;drop();bar();}
let tick=0,lastFrame=0;function frame(){const now=performance.now();if(lastFrame)pace(Math.min(100,now-lastFrame));lastFrame=now;if(++tick%6===0)bar();}
window.__powers={xrHands,_use:t=>tracker=t,update,render,overlay,frame,reset,cast,select,selected:()=>sel,_gesture:(h,t)=>gesture(h,t),_analyse:analyse,_feed:feed,_pace:pace,interval:()=>gap,looks:()=>({where:workerReady?'background':tracker?'game thread':'not loaded',copy:spent.copy,model:spent.model}),shielded,block,energy:()=>energy,hand};
})();
