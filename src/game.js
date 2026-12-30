'use strict';
(()=>{
const $=id=>document.getElementById(id),V=R.V,M=R.M,TAU=Math.PI*2,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const cv=$('gl'),fx=$('fx'),g=fx.getContext('2d');
/* ---- roster (HP from the blueprint book) ---- */
const E={
 void_spawn:{n:'Void Spawn',hp:60,spd:1.7,dmg:4,ai:'swarm',range:1.0,fly:1.1,d:'Summoned minion. Swarms, lunges and tugs at you.'},
 bone_reaper:{n:'Bone Reaper',hp:120,spd:1.6,dmg:9,ai:'dodge',range:1.4,d:'Fast skeleton. Sidesteps, then strikes with its bone blade.'},
 infernal_demon:{n:'Infernal Demon',hp:250,spd:.75,dmg:16,ai:'charge',range:1.6,d:'Melee brute. Charges at short range and slams.'},
 ancient_golem:{n:'Ancient Golem',hp:600,spd:.45,dmg:22,ai:'golem',range:1.8,d:'Armoured tank. Takes half damage until its attack exposes the core.'},
 shadow_wraith:{n:'Shadow Wraith',hp:180,spd:1.4,dmg:10,ai:'wraith',range:3.5,fly:.25,d:'Flying assassin. Vanishes, reappears, throws shadow bolts.'},
 plague_beast:{n:'Plague Beast',hp:200,spd:1.3,dmg:12,ai:'plague',range:1.5,d:'Toxic quadruped. Leaves poison clouds, lunges and retreats.'},
 arcane_mage:{n:'Arcane Mage',hp:150,spd:.7,dmg:12,ai:'mage',range:5,d:'Keeps its distance and launches homing magic. Hit it mid-charge to interrupt.'},
 stone_sentinel:{n:'Stone Sentinel',hp:300,spd:.6,dmg:18,ai:'guard',range:1.8,d:'Blocks behind its shields. Strike while it swings the hammer.'},
 ember_wisp:{n:'Ember Wisp',hp:70,spd:1.7,dmg:18,ai:'kamikaze',range:1,fly:1.1,d:'Living cinder. Rushes in and explodes. Shoot it early or take the blast on your shield.'},
 rift_crawler:{n:'Rift Crawler',hp:90,spd:1.8,dmg:8,ai:'leap',range:1.1,d:'Fast spider. Scuttles low, rears up and pounces.'},
 grave_priest:{n:'Grave Priest',hp:170,spd:.8,dmg:7,ai:'healer',range:5,d:'Heals the monsters around it. Kill it first.'},
 frost_herald:{n:'Frost Herald',hp:260,spd:.6,dmg:8,ai:'herald',range:5,armor:130,d:'Throws ice shards. Its ice armour soaks damage until a heavy hit cracks it.'},
 elder_dragon:{n:'Elder Dragon',hp:3000,spd:1,dmg:14,ai:'dragon',boss:1,d:'Boss. Circles overhead, rains meteors, then lands and breathes fire.'},
 void_titan:{n:'Void Titan',hp:5000,spd:.4,dmg:18,ai:'titan',boss:1,d:'Final boss. Summons spawn and charges a collapse you must shoot down.'}
};
const ORDER=Object.keys(E);
const WAVES=[['void_spawn','void_spawn','void_spawn','void_spawn'],['bone_reaper','rift_crawler','rift_crawler'],['infernal_demon','ember_wisp','ember_wisp','bone_reaper'],['arcane_mage','plague_beast','void_spawn','void_spawn'],['grave_priest','bone_reaper','rift_crawler','rift_crawler'],['ancient_golem','shadow_wraith','shadow_wraith'],['elder_dragon'],['frost_herald','ember_wisp','ember_wisp','ember_wisp'],['stone_sentinel','infernal_demon','grave_priest','plague_beast'],['frost_herald','stone_sentinel','arcane_mage','shadow_wraith','rift_crawler'],['void_titan']];
const MINIONS=ORDER.filter(id=>!E[id].boss);

/* ---- sound ---- */
let ac;
function tone(f,f2,dur,type='sine',vol=.15,out){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(a).connect(out||ac.destination);o.start(t);o.stop(t+dur);}
function noise(dur,vol,freq,out){if(!ac)return;const n=ac.sampleRate*dur|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();f.type='lowpass';f.frequency.value=freq;a.gain.value=vol;s.buffer=b;s.connect(f).connect(a).connect(out||ac.destination);s.start();}
const sfx={blast(){tone(880,120,.18,'sawtooth',.07);tone(1500,300,.12,'sine',.09);},hit(o){noise(.12,.25,1800,o);tone(150,45,.12,'sine',.2,o);},die(o){noise(.6,.5,700,o);tone(220,30,.6,'square',.1,o);},hurt(){tone(130,45,.3,'sawtooth',.25);noise(.2,.3,500);},spawn(o){tone(60,400,.7,'triangle',.14,o);},roar(o){tone(95,40,1.2,'sawtooth',.25,o);noise(1.2,.35,350,o);},wave(){[392,523,784].forEach((f,i)=>setTimeout(()=>tone(f,f,.35,'triangle',.12),i*130));}};
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p);}catch(e){}};

/* sounds that come from a place in the room */
const from=p=>window.__audio.at(ac,p,eye,camM);
let warnAt=0;
/* an attack starting out of view behind the player gets its own double pip and buzz */
function warnBehind(p){if(!window.__audio.behind(window.__audio.rel(p,eye,camM))||T<warnAt)return;warnAt=T+1.2;window.__audio.warnings=(window.__audio.warnings||0)+1;
 const o=from(p);tone(1250,1100,.09,'square',.12,o);setTimeout(()=>tone(1250,1100,.09,'square',.12,o),130);buzz([30,50,30]);}

/* ---- camera pose ---- */
let W=1,H=1,DPR=1,yawOff=0,pitchOff=0,camM=M.id(),proj=M.id(),eye=[0,1.5,0],xr=null,floorY=0;
const rotX=a=>[1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1];
const rotY=a=>[Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1];
/* The AR session drives the camera. updateCam() is only the desktop preview used by the tests. */
function updateCam(){camM=M.mul(rotY(yawOff),rotX(pitchOff-.06));camM[12]=eye[0];camM[13]=eye[1];camM[14]=eye[2];
 const asp=W/H,fov=asp<1?1.15:.85;proj=M.persp(fov,asp,.05,100);}
const fwd=()=>V.norm([-camM[8],-camM[9],-camM[10]]);
const heading=()=>{const f=fwd();return Math.atan2(f[0],-f[2]);};
function project(p){const v=M.point(M.rigidInv(camM),p),x=(v[0]*proj[0]+v[2]*proj[8])/-v[2],y=(v[1]*proj[5]+v[2]*proj[9])/-v[2];return{x:(x+1)*W/2,y:(1-y)*H/2,front:v[2]<-.1,vx:v[0],vy:v[1]};}
function rayAt(px,py){const x=(px/W*2-1+proj[8])/proj[0],y=(1-py/H*2+proj[9])/proj[5];return V.norm([camM[0]*x+camM[4]*y-camM[8],camM[1]*x+camM[5]*y-camM[9],camM[2]*x+camM[6]*y-camM[10]]);}

/* ---- game state ---- */
let mode='menu',foes=[],shots=[],bolts=[],parts=[],clouds=[],nums=[],queue=[],S={hp:100,wave:0,kills:0,endless:false},T=0,spawnT=0,waveT=0,cool=0,holding=false,hurtA=0,shake=0,bannerT=0,paused=false,viewIdx=0,viewT=0,practice=false;
function banner(t,sub=''){const b=$('banner');b.innerHTML=t+(sub?'<small>'+sub+'</small>':'');b.style.opacity=1;bannerT=2.6;}
function burst(p,col,n=14,sp=2.5,size=.09,grav=3){for(let i=0;i<n&&parts.length<220;i++){const d=V.norm([rand(-1,1),rand(-1,1),rand(-1,1)]);parts.push({p:p.slice(),v:V.mul(d,rand(.3,1)*sp),c:col,s:rand(.5,1.3)*size,life:rand(.35,.8),t:0,g:grav});}}

/* what we know about the real room (filled by room-scan AR) */
const world={floor:new Map(),block:new Map(),wall:new Set(),known:false,reach:Infinity};
const CELL=.35,cell=(x,z)=>Math.round(x/CELL)+','+Math.round(z/CELL);
const room={hits:new Map(),bins:new Map(),planes:[],found:false,reticle:null,hit:'pending',next:0,since:0};
function clearRoom(){window.__occlude&&window.__occlude.clear();window.__nav.reset();world.floor.clear();world.block.clear();world.wall.clear();world.known=false;world.reach=Infinity;room.locked=false;room.hits.clear();room.bins.clear();room.planes=[];room.found=false;room.reticle=null;floorY=0;}
/* one hit-test pose matrix: column 1 is the surface normal */
function noteHit(m){const x=m[12],y=m[13],z=m[14],up=m[5],k=cell(x,z);
 if(up>.85?y>eye[1]-.4:Math.abs(up)>.35)return;
 let c=room.hits.get(k);if(!c)room.hits.set(k,c={x:Math.round(x/CELL)*CELL,z:Math.round(z/CELL)*CELL,y:0,n:0,wall:0,top:-1e9});
 if(up<=.85){c.wall++;c.top=Math.max(c.top,y);return;}
 if(y<eye[1]-.6&&y>eye[1]-2.4){const b=Math.round(y/.05);room.bins.set(b,(room.bins.get(b)||0)+1);}
 /* the lowest surface seen in a cell wins */
 if(!c.n||y<c.y-.15){c.y=y;c.n=1;}else if(y<c.y+.15){c.n++;c.y+=(y-c.y)/Math.min(c.n,20);}}
/* lowest height that enough hits agree on */
function hitFloor(){const B=room.bins;for(const b of[...B.keys()].sort((a,c)=>a-c)){let n=0,sum=0;for(let i=b;i<b+3;i++){const q=B.get(i)||0;n+=q;sum+=q*i*.05;}if(n>=8)return sum/n;}return null;}
function readPlanes(fr,space){const out=[];for(const pl of fr.detectedPlanes){const pose=fr.getPose(pl.planeSpace,space);if(!pose)continue;const m=Array.from(pose.transform.matrix),pts=Array.from(pl.polygon,q=>M.point(m,[q.x,q.y,q.z]));if(pts.length<3)continue;
  let area=0;pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];area+=a[0]*b[2]-b[0]*a[2];});
  out.push({pts,flat:pl.orientation?pl.orientation.toLowerCase()==='horizontal':Math.abs(m[5])>.85,y:pts.reduce((s,q)=>s+q[1],0)/pts.length,low:Math.min(...pts.map(q=>q[1])),area:Math.abs(area)/2,label:pl.semanticLabel||''});}
 return out;}
function fillPolygon(pts,map){const xs=pts.map(q=>q[0]),zs=pts.map(q=>q[2]),lo=v=>Math.ceil(Math.max(Math.min(...v),-12)/CELL),hi=v=>Math.floor(Math.min(Math.max(...v),12)/CELL);
 for(let i=lo(xs);i<=hi(xs);i++)for(let j=lo(zs);j<=hi(zs);j++){const x=i*CELL,z=j*CELL;let inside=false;
   for(let a=0,b=pts.length-1;a<pts.length;b=a++){const p=pts[a],q=pts[b];if((p[2]>z)!==(q[2]>z)&&x<(q[0]-p[0])*(z-p[2])/(q[2]-p[2])+p[0])inside=!inside;}
   if(inside)map.set(i+','+j,{x,z});}}
function fillOutline(pts,map){pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length],n=Math.min(80,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.2))||1;
  for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[2]+(b[2]-a[2])*k/n;map.set(cell(x,z),{x:Math.round(x/CELL)*CELL,z:Math.round(z/CELL)*CELL});}});}
/* height most hits agree on; used to nudge the floor once a fight has started */
function agreedFloor(){const B=room.bins;let best=null,bn=39;for(const b of B.keys()){let n=0,sum=0;for(let i=b;i<b+3;i++){const q=B.get(i)||0;n+=q;sum+=q*i*.05;}if(n>bn){bn=n;best=sum/n;}}return best;}
/* ---- staying inside the room ---- */
const wallAt=(x,z)=>world.wall.has(cell(x,z));
/* do walls or furniture stop an attack or a sight line from a to b? */
const blocked=(a,b)=>!!window.__occlude&&window.__occlude.blocked(a,b,(p,q)=>!crossFree(p[0],p[2],q[0],q[2]));
/* no detected wall on the straight line from a to b */
function crossFree(ax,az,bx,bz){if(!world.wall.size)return true;const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.15);for(let i=1;i<=n;i++)if(wallAt(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;return true;}
const clear=(x,z)=>crossFree(eye[0],eye[2],x,z);
function onFloor(x,z){if(wallAt(x,z))return false;if(!world.known)return true;const i=Math.round(x/CELL),j=Math.round(z/CELL);
 for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)if(Math.hypot(x-a*CELL,z-b*CELL)<.6&&world.floor.has(a+','+b))return true;return false;}
function blockedAt(x,z,rad){const d=Math.min(rad,.6)*.6+.18,i=Math.round(x/CELL),j=Math.round(z/CELL);
 for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)if(world.block.has(a+','+b)&&Math.hypot(x-a*CELL,z-b*CELL)<d)return true;return false;}
const inRoom=(x,z,rad)=>onFloor(x,z)&&clear(x,z)&&!blockedAt(x,z,rad);
/* could something of half-width w walk straight from a to b, past walls and furniture? */
function walkFree(ax,az,bx,bz,w=0){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.15),nx=d?-(bz-az)/d*w:0,nz=d?(bx-ax)/d*w:0;
 for(let i=1;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;for(const s of w?[-1,0,1]:[0]){const k=cell(x+nx*s,z+nz*s);if(world.wall.has(k)||world.block.has(k))return false;}}return true;}
/* draw a point back toward the player until no wall is in between */
function pull(p){for(let i=0;i<8&&!clear(p[0],p[2]);i++){p[0]=eye[0]+(p[0]-eye[0])*.75;p[2]=eye[2]+(p[2]-eye[2])*.75;}return p;}
/* undo a step that went through a wall or off the floor, sliding along it if possible */
function confine(f){const o=f.ok,ok=(x,z)=>onFloor(x,z)&&(!o||crossFree(o[0],o[1],x,z));
 if(o&&onFloor(o[0],o[1])&&!ok(f.p[0],f.p[2])){if(ok(f.p[0],o[1])){f.p[2]=o[1];f.vz=0;}else if(ok(o[0],f.p[2])){f.p[0]=o[0];f.vx=0;}else{f.p[0]=o[0];f.p[2]=o[1];f.vx=f.vz=0;}}
 if(onFloor(f.p[0],f.p[2]))f.ok=[f.p[0],f.p[2]];}
/* rebuild world.floor / world.block from hit tests and planes */
function mapRoom(){const flat=room.planes.filter(p=>p.flat&&p.y<eye[1]-.6&&p.y>eye[1]-2.4),named=flat.filter(p=>p.label==='floor');
 const ys=(named.length?named:flat.filter(p=>p.area>.6)).map(p=>p.y),h=hitFloor();if(h!==null)ys.push(h);
  /* free to settle while scanning; locked once the rift is open, then only slow, well-supported changes */
 if(!room.locked){room.found=ys.length>0;if(room.found){floorY=Math.min(...ys);room.locked=mode==='play';}}
 else{const a=agreedFloor();if(a!==null&&Math.abs(a-floorY)<.3)floorY+=clamp(a-floorY,-.01,.01);}
 world.floor.clear();world.block.clear();world.wall.clear();
 for(const[k,c]of room.hits){const rise=c.y-floorY;
  if(c.n&&Math.abs(rise)<.15)world.floor.set(k,{x:c.x,z:c.z});
  if((c.n>=4&&rise>.2&&rise<1.3)||(c.wall>=4&&c.top>floorY+.1))world.block.set(k,{x:c.x,z:c.z});
  if(c.wall>=4&&c.top>floorY+1.2)world.wall.add(k);}
 for(const p of room.planes){if(p.flat){const rise=p.y-floorY;if(Math.abs(rise)<.15)fillPolygon(p.pts,world.floor);else if(rise>.2&&rise<1.3)fillPolygon(p.pts,world.block);}
  else if(p.low<floorY+1.2){fillOutline(p.pts,world.block);if(Math.max(...p.pts.map(q=>q[1]))>floorY+1.4){const m=new Map();fillOutline(p.pts,m);for(const k of m.keys())world.wall.add(k);}}}
 /* where the player has walked is free floor, whatever the sensors said */
 for(const[x,z]of window.__nav.crumbs){const k=cell(x,z);world.block.delete(k);world.wall.delete(k);world.floor.set(k,{x:Math.round(x/CELL)*CELL,z:Math.round(z/CELL)*CELL});}
 /* where the player is standing is free by definition */
 for(const[k,o]of world.block)if(Math.hypot(o.x-eye[0],o.z-eye[2])<.3){world.block.delete(k);world.wall.delete(k);}
 world.known=world.floor.size>=20;
 const ei=Math.round(eye[0]/CELL),ej=Math.round(eye[2]/CELL);for(let i=ei-1;i<=ei+1;i++)for(let j=ej-1;j<=ej+1;j++)world.floor.set(i+','+j,{x:i*CELL,z:j*CELL});
 /* how far from the player the mapped room reaches */
 let far=1.5;if(world.known)for(const q of world.floor.values()){const d=Math.hypot(q.x-eye[0],q.z-eye[2]);if(d>far&&clear(q.x,q.z))far=d;}world.reach=world.known?far:Infinity;}
function findSpawn(rad,boss,near,far,arc){const spread=arc||(boss?.25:S.wave<3?1.6:Math.PI),h=heading(),R_=world.reach;let best=null,bs=-1e9;
 const hi=Math.min(far||(boss?8:xr?4.8:6),R_),lo=Math.min(near||(boss?6.5:xr?2:3.2),R_*.6);
 for(let i=0;i<120;i++){if(i===40&&best)break;const wide=i>=40,a=h+(wide?rand(-Math.PI,Math.PI):rand(-spread,spread)),r=wide?rand(Math.min(.9,lo),hi):rand(lo,hi);
  const x=eye[0]+Math.sin(a)*r,z=eye[2]-Math.cos(a)*r;if(!inRoom(x,z,rad))continue;let score=Math.random()+(wide?r*.5:0);
  for(const f of foes){const g=Math.hypot(x-f.p[0],z-f.p[2])-(rad+f.r);if(g<.4)score-=3*(.4-g);const da=Math.atan2(x-eye[0],z-eye[2])-Math.atan2(f.p[0]-eye[0],f.p[2]-eye[2]);if(Math.cos(da)>.82)score-=1.5;}
  if(score>bs){bs=score;best=[x,floorY,z];}}
 if(!best){const p=pull([eye[0]+Math.sin(h)*2,floorY,eye[2]-Math.cos(h)*2]);best=p;}
 return best;}
function spawn(id,at,quiet){const d=E[id],def=R.defs[id];let p=at;
 if(!p||!inRoom(p[0],p[2],def.radius))p=findSpawn(def.radius,d.boss);
 const f={id,d,def,inst:R.instance(id),p:p.slice(),y:d.fly||0,yaw:Math.atan2(eye[0]-p[0],eye[2]-p[2]),hp:d.hp,max:d.hp,born:0,t:rand(0,9),walk:0,move:0,attack:0,cd:rand(1.5,3),hit:0,dead:0,fly:0,phase:0,pt:0,alpha:1,expose:0,side:pick([-1,1]),r:def.radius,armor:d.armor||0,vx:0,vz:0,mass:Math.max(1,d.hp/90)};
 foes.push(f);if(!quiet){sfx.spawn(from(p));if(d.boss){sfx.roar(from(p));banner(d.n.toUpperCase(),id==='void_titan'?'Shoot the charging orb to stop the collapse':'Shoot down the meteors');}}
 burst([p[0],floorY+.1,p[2]],def.color,26,2.2,.13,-1);return f;}
const corePos=f=>{const c=f.def.core,s=Math.sin(f.yaw),co=Math.cos(f.yaw);return[f.p[0]+c[0]*co+c[2]*s,floorY+f.y+c[1],f.p[2]-c[0]*s+c[2]*co];};

function fire(dir){if(cool>0||mode!=='play'||paused||S.hp<=0)return;cool=.24;
 /* gentle aim assist toward the nearest target inside a small cone */
 let best=.985,aim=null;const cand=[...foes.filter(f=>!f.dead&&f.born>.5&&f.alpha>.5).map(corePos),...bolts.map(b=>b.p)];
 for(const c of cand){if(blocked(eye,c))continue;const to=V.norm(V.sub(c,eye)),d=V.dot(to,dir);if(d>best){best=d;aim=c;}}
 const right=[camM[0],camM[1],camM[2]],up=[camM[4],camM[5],camM[6]],start=V.add(V.add(V.add(eye,V.mul(dir,.5)),V.mul(right,.14)),V.mul(up,-.22));
 const target=aim||V.add(eye,V.mul(dir,12));shots.push({p:start,v:V.mul(V.norm(V.sub(target,start)),20),life:1.4});sfx.blast();buzz(12);}

function damage(f,amt,at,v){const d=f.d;
 if(v&&!d.boss){const l=Math.hypot(v[0],v[2])||1,imp=4.5/f.mass;f.vx+=v[0]/l*imp;f.vz+=v[2]/l*imp;}let k=1,label='';
 if(V.len(V.sub(at,corePos(f)))<f.r*.55){k=1.6;label='WEAK POINT ';}
 if(f.armor>0){f.armor-=amt*k;k*=.35;label='ARMOUR ';if(f.armor<=0){label='SHATTERED ';f.pt=0;shatter(corePos(f),'#9fe8ff',24,3,.08);noise(.4,.5,5000,from(at));}}
 if(d.ai==='golem'){k*=f.expose>0?1.8:.55;}
 if(d.ai==='guard'){const open=f.attack>.3||f.expose>0;k*=open?1.5:.4;if(!open)label='BLOCKED ';}
 if(d.ai==='dragon')k*=f.phase===0?.6:1.25;
 if(d.ai==='mage'&&f.attack>0&&f.attack<.6){f.attack=0;f.cd=2.5;f.expose=1.5;label='INTERRUPTED ';}
 const n=Math.round(amt*k*rand(.9,1.1));f.hp-=n;f.hit=1;nums.push({p:at,t:0,s:label+n,c:k>1?'#ffe08a':k<1?'#9aa':'#fff'});sfx.hit(from(at));if(k>1)buzz(18);
 if(f.hp<=0&&!f.dead){f.dead=.001;S.kills++;sfx.die(from(at));buzz(d.boss?[80,60,200]:40);burst(corePos(f),f.def.color,d.boss?120:40,d.boss?5:3,d.boss?.22:.12);shatter(corePos(f),f.def.color,d.boss?60:18,d.boss?5:3,d.boss?.16:.08);}}
/* rigid debris: gravity, floor bounce, friction, spin */
let debris=[],chunk=null;
R.define('chunk',{height:1,radius:1,build(K,root){root.add(K.rock(1,.45,7,0),{color:'#3a3034',rough:.9,crack:'#ff9a50',crackAmt:.25});}});
function shatter(p,col,n,sp,size){const c=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)/255*.35);
 for(let i=0;i<n&&debris.length<90;i++)debris.push({p:p.slice(),v:[rand(-1,1)*sp,rand(.3,1.4)*sp,rand(-1,1)*sp],a:[rand(0,6),rand(0,6),rand(0,6)],w:[rand(-9,9),rand(-9,9),rand(-9,9)],s:size*rand(.5,1.6),c,t:0});}
function physics(dt){for(const d of debris){d.t+=dt;d.v[1]-=9.81*dt;for(let k=0;k<3;k++){d.p[k]+=d.v[k]*dt;d.a[k]+=d.w[k]*dt;}
  if(d.p[1]<floorY+d.s*.6){d.p[1]=floorY+d.s*.6;d.v[1]=Math.abs(d.v[1])>.7?-d.v[1]*.38:0;const fr=Math.pow(.04,dt);d.v[0]*=fr;d.v[2]*=fr;for(let k=0;k<3;k++)d.w[k]*=fr;}}
 debris=debris.filter(d=>d.t<3.5);}
function hurt(n,src){if(S.hp<=0||mode!=='play')return;if(src&&window.__powers&&window.__powers.block(n,src))return;if(practice)n=Math.ceil(n*.5);S.hp-=n;hurtA=.9;shake=Math.max(shake,Math.min(.45,.2+n*.012));sfx.hurt();buzz(n>12?[110,30,60]:70);if(S.hp<=0){S.hp=0;end(false);}}
function bolt(from_,speed,col,dmg,size=.14,hp=1,homing=.8){bolts.push({p:from_.slice(),v:V.mul(V.norm(V.sub(eye,from_)),speed),sp:speed,c:col,dmg,s:size,hp,h:homing,t:0});const o=from(from_);noise(.3,.3,1600,o);tone(620,210,.35,'sawtooth',.08,o);warnBehind(from_);}

/* ---- enemy brains ---- */
function think(f,dt){const d=f.d;f.born+=dt;f.t+=dt;f.hit=Math.max(0,f.hit-dt*4);f.expose=Math.max(0,f.expose-dt);
 if(f.dead){f.dead+=dt;return;}if(f.born<1)return;
 /* a monster hidden behind a wall or outside the room for a while comes back in, so every fight can be finished */
 /* no straight way to the player: hunt along the trail */
 if(!d.boss&&(f.navAt||0)<=f.born){f.navAt=f.born+.25;f.via=walkFree(f.p[0],f.p[2],eye[0],eye[2])?null:window.__nav.target(f.p[0],f.p[2],walkFree);}
 f.hidden=!clear(f.p[0],f.p[2])?(f.hidden||0)+dt:0;
 f.lost=!(f.via&&f.awake&&f.hidden<20)&&(!onFloor(f.p[0],f.p[2])||!clear(f.p[0],f.p[2])||blocked(eye,corePos(f)))?(f.lost||0)+dt:0;
 if(f.lost>4){burst(corePos(f),f.def.color,16,1.5);f.p=findSpawn(f.r,false,d.boss?2:0,d.boss?5:0,d.boss?1:0);f.ok=null;f.lost=0;f.vx=f.vz=0;burst(corePos(f),f.def.color,20,1.5);}
 if(f.frozen>0){f.frozen-=dt;f.t-=dt;const k=Math.pow(.02,dt);f.vx*=k;f.vz*=k;f.p[0]+=f.vx*dt;f.p[2]+=f.vz*dt;confine(f);return;}
 const to=[eye[0]-f.p[0],0,eye[2]-f.p[2]],dist=Math.hypot(to[0],to[2]),dir=[to[0]/(dist||1),0,to[2]/(dist||1)],side=[dir[2],0,-dir[0]];
 let turn=Math.atan2(to[0],to[2])-f.yaw;turn=Math.atan2(Math.sin(turn),Math.cos(turn));f.yaw+=turn*Math.min(1,dt*5);
 let mv=0,sm=0;const near=clamp(world.reach/5.5,.35,1),rng=Math.min((d.range||2),Math.max(1,world.reach-1))+f.r*.4;f.cd-=dt;
 const attack=(dur,fn)=>{if(!f.attack&&f.cd<=0){f.attack=.001;f.dur=dur;f.fn=fn;f.done=false;if(!f.via){const c=corePos(f);tone(d.boss?120:260,d.boss?60:130,.3,'sawtooth',.1,from(c));warnBehind(c);}}};
 const melee=()=>{if(!blocked(corePos(f),eye)&&Math.hypot(eye[0]-f.p[0],eye[2]-f.p[2])<rng+.7){hurt(d.dmg,f.p);burst(V.add(eye,V.mul(fwd(),1)),f.def.color,8,1,.05);}};
 switch(d.ai){
  case'swarm':if(dist>rng){mv=1;sm=Math.sin(f.t*2)*.7;}else attack(.9,melee);f.y=1.05+Math.sin(f.t*2.3)*.25;break;
  case'dodge':if(dist>rng){mv=1;sm=Math.sin(f.t*2.6)*1.1;}else attack(1,melee);break;
  case'charge':if(dist>rng){mv=dist<3.6&&Math.sin(f.t*1.3)>.2?2.6:1;}else attack(1.6,()=>{melee();shake=.3;noise(.4,.6,200,from(f.p));burst([f.p[0]+dir[0],floorY+.1,f.p[2]+dir[2]],'#ff7a1a',30,3,.11);});break;
  case'golem':if(dist>rng)mv=1;else attack(2.1,()=>{melee();shake=.45;f.expose=3;burst([f.p[0]+dir[0],floorY+.1,f.p[2]+dir[2]],'#6fc4ff',34,3,.12);});
   if(dist>rng&&dist>4*near&&f.cd<=0&&!f.attack)attack(1.8,()=>{bolt(corePos(f),3,'#6fc4ff',14,.25,2,0);f.expose=2;});break;
  case'guard':if(dist>rng)mv=1;else attack(1.7,()=>{melee();shake=.35;f.expose=1.6;});break;
  case'wraith':if(dist>rng+.5)mv=1;else if(dist<rng-1)mv=-1;sm=f.side*.7;f.y=.25+Math.sin(f.t*1.7)*.25;
   attack(1.3,()=>bolt(corePos(f),3.6,'#b050ff',d.dmg));f.pt+=dt;
   if(f.pt>5&&!f.attack){f.alpha=Math.max(0,1-(f.pt-5)*3);if(f.pt>5.8){burst(corePos(f),'#8a20ff',16,1.5);f.p=findSpawn(f.r,false,3,5,1.3);f.ok=null;f.pt=0;burst(corePos(f),'#8a20ff',20,1.5);}}else f.alpha=Math.min(1,f.alpha+dt*2);break;
  case'mage':if(dist>5.5*near)mv=1;else if(dist<3.5*near)mv=-1;sm=Math.sin(f.t*.7)*.5;f.y=.12;
   attack(2.2,()=>{bolt(corePos(f),2.6,'#d070ff',d.dmg,.2,1,1.6);});f.pt+=dt;
   if(f.pt>9&&!f.attack){burst(corePos(f),'#c05cff',22);f.p=findSpawn(f.r,false,4,6,1.2);f.ok=null;f.pt=0;burst(corePos(f),'#c05cff',22);}break;
  case'plague':if(f.pt>0){f.pt-=dt;mv=-1.3;}else if(dist>rng)mv=1;else attack(1.3,()=>{melee();clouds.push({p:[f.p[0],floorY+.5,f.p[2]],t:0});f.pt=1.6;});
   if(!f.attack&&f.cd<=0&&dist>3){attack(1.4,()=>bolt(corePos(f),3,'#7dff3a',8,.2,1,.3));}break;
  case'kamikaze':f.y=1.1+Math.sin(f.t*3.1)*.2;if(dist>1){mv=dist<3?1.5:1;sm=Math.sin(f.t*4)*.6;}
   else if(!blocked(corePos(f),eye)){const c=corePos(f);f.hp=0;f.dead=.001;hurt(d.dmg,f.p);burst(c,'#ff7a10',60,5,.16,1);shatter(c,f.def.color,18,3.5,.07);shake=.4;noise(.7,.6,500,from(c));buzz(60);}break;
  case'leap':{if(f.attack){const u=clamp((f.attack-.35)/.4,0,1);f.y=Math.sin(Math.PI*u)*.45;if(u>0&&u<1&&dist>rng*.8){f.p[0]+=dir[0]*dt*4;f.p[2]+=dir[2]*dt*4;}}
    else{f.y=0;if(dist>rng){mv=1;sm=Math.sin(f.t*3.4)*.9;}if(dist<3)attack(1.1,melee);}break;}
  case'healer':if(dist>5*near)mv=1;else if(dist<3.2*near)mv=-1;sm=Math.sin(f.t*.8)*.4;f.y=.1;
   attack(1.6,()=>{const hurtOnes=foes.filter(o=>o!==f&&!o.dead&&!o.d.boss&&o.hp<o.max);if(!hurtOnes.length){bolt(corePos(f),2.8,'#5dffa8',d.dmg,.18,1,1);return;}
     for(const o of hurtOnes){const n=Math.round(Math.min(o.max-o.hp,o.max*.3));o.hp+=n;nums.push({p:corePos(o),t:0,s:'+'+n,c:'#8dffb0'});burst(corePos(o),'#5dffa8',18,1.4,.08,-2);}
     burst(corePos(f),'#5dffa8',24,2,.1,-1);tone(500,1100,.5,'sine',.15,from(corePos(f)));});break;
  case'herald':if(dist>5*near)mv=1;else if(dist<3.2*near)mv=-1;sm=Math.sin(f.t*.6)*.5;f.y=.1;
   if(f.armor<=0){f.pt+=dt;if(f.pt>9){f.armor=d.armor;f.pt=0;burst(corePos(f),'#bfefff',30,2,.1,0);}}
   attack(2,()=>{for(const sx of[-1,0,1])bolt(V.add(corePos(f),V.mul(side,sx*.7)),3.2,'#bfefff',d.dmg,.16,1,.6);});break;
  case'dragon':{const enr=f.hp<f.max*.45;f.pt+=dt;
   if(f.phase===0){f.fly=Math.min(1,f.fly+dt);/* circle as wide as the room allows; hover higher when close */
    const big=clamp(world.reach-.4,1.5,7.5),was=Math.atan2(f.p[0]-eye[0],-(f.p[2]-eye[2]));f.y+=(1.3+(7.5-big)*.1-f.y)*dt;f.move=0;
    orbit:for(const k of[1,.75,.5])for(const way of[f.side,-f.side]){const a=was+dt*(enr?.42:.28)*way,x=eye[0]+Math.sin(a)*big*k,z=eye[2]-Math.cos(a)*big*k;if(onFloor(x,z)&&clear(x,z)){f.p[0]=x;f.p[2]=z;f.side=way;break orbit;}}
    attack(1.8,()=>{for(let i=0;i<(enr?5:3);i++){const s=[eye[0]+rand(-4,4),floorY+rand(3,4.5),eye[2]+(f.p[2]-eye[2])*.6+rand(-2,2)];pull(s);bolt(s,rand(1.7,2.6),'#ff6a10',8,.28,1,0);}sfx.roar();});
    if(f.pt>(enr?9:12)){f.phase=1;f.pt=0;banner('It lands!','Strike now');}}
   else{f.fly=Math.max(0,f.fly-dt*1.3);f.y*=1-dt*2.5;if(dist>5*near)mv=1.2;else if(dist<4*near)mv=-1;
    attack(2.6,()=>{f.breath=1.3;sfx.roar(from(corePos(f)));});if(f.pt>11){f.phase=0;f.pt=0;f.side*=-1;sfx.roar();}}
   if(f.breath>0){f.breath-=dt;const m=V.add(corePos(f),[dir[0]*1.2,.75,dir[2]*1.2]),aim=V.norm(V.sub([eye[0],eye[1]-.35,eye[2]],m));
    for(let i=0;i<4&&parts.length<220;i++)parts.push({p:m.slice(),v:V.mul(V.norm(V.add(aim,[rand(-.16,.16),rand(-.16,.16),rand(-.16,.16)])),rand(4,6)),c:pick(['#ff4a08','#ff9a18','#ffd060']),s:rand(.12,.26),life:dist/5,t:0,g:0});
    f.tick=(f.tick||0)+dt;if(f.tick>.45){f.tick=0;if(!blocked(m,eye))hurt(6,f.p);}}break;}
  case'titan':{const enr=f.hp<f.max*.5;f.y=.15+Math.sin(f.t*.8)*.12;if(dist>6*near)mv=1;f.pt+=dt;
   attack(2.2,()=>{for(const sx of enr?[-1,0,1]:[-1,1])bolt(V.add(corePos(f),V.add(V.mul(side,sx*1.3),[0,rand(-.5,.5),0])),enr?3.2:2.5,'#c060ff',9,.2,1,1);});
   if(f.pt>(enr?7:10)){f.pt=0;f.phase++;
    if(f.phase%2){const n=foes.filter(x=>x.id==='void_spawn'&&!x.dead).length;for(let i=0;i<Math.min(3,5-n);i++){const c=corePos(f);spawn('void_spawn',[c[0]+side[0]*(i-1)*1.4+dir[0],floorY,c[2]+side[2]*(i-1)*1.4+dir[2]],true);}banner('The Titan summons');}
    else{bolt(V.add(corePos(f),V.mul(dir,1.2)),.75,'#ff40ff',35,.6,7,.2);banner('VOID COLLAPSE','Shoot the orb before it reaches you');sfx.roar();}}break;}
 }
 if(!d.boss){if(!f.awake){const c=corePos(f),q=project(c);if(q.front&&q.x>0&&q.x<W&&q.y>0&&q.y<H&&!(blocked(eye,c)))f.seen=(f.seen||0)+dt;
   /* close, hurt, watched for a second, or just tired of waiting */
   if(dist<3.5||f.hp<f.max||f.seen>1||f.born>7){f.awake=true;tone(220,70,.5,'sawtooth',.12,from(corePos(f)));}}
  if(!f.awake){mv=0;sm=0;f.attack=0;f.pt=0;}}
 /* following: walk at the crumb, facing it, and hold attacks until there is a way through */
 let gx=dir[0],gz=dir[2];const via=f.awake&&!d.boss&&f.via;
 if(via){const x=via[0]-f.p[0],z=via[1]-f.p[2],l=Math.hypot(x,z)||1;gx=x/l;gz=z/l;mv=1;sm=0;let a=Math.atan2(x,z)-f.yaw;f.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*8)-turn*Math.min(1,dt*5);
  if(f.attack&&!f.done)f.attack=0;}
 if(f.attack){const prev=f.attack;f.attack+=dt/f.dur;if(!f.done&&f.attack>=.7){f.done=true;f.fn();}if(f.attack>=1){f.attack=0;f.cd=rand(1.6,3.2)*(d.boss?.8:1);}mv*=.15;sm*=.15;}
 const slow=f.hit>.5?.35:1,chase=mv>0&&dist>7&&!d.boss?1.9:1,sp=d.spd*slow*chase;
 /* momentum: enemies accelerate toward where they want to go; knockback decays the same way */
 const k=Math.min(1,dt*(d.boss?2:6/Math.sqrt(f.mass)));
 f.vx+=((gx*mv+side[0]*sm*.6)*sp-f.vx)*k;f.vz+=((gz*mv+side[2]*sm*.6)*sp-f.vz)*k;
 f.p[0]+=f.vx*dt;f.p[2]+=f.vz*dt;
 const push=(x,z,min)=>{const dx=f.p[0]-x,dz=f.p[2]-z,l=Math.hypot(dx,dz);if(l<min&&l>.001){f.p[0]+=dx/l*(min-l);f.p[2]+=dz/l*(min-l);return[dx/l,dz/l];}};
 for(const o of foes)if(o!==f&&!o.dead&&!o.d.boss){const x=f.p[0]-o.p[0],z=f.p[2]-o.p[2],l=Math.hypot(x,z),m=(f.r+o.r)*.9;if(l<m&&l>.001){const w=o.mass/(f.mass+o.mass);f.p[0]+=x/l*(m-l)*w;f.p[2]+=z/l*(m-l)*w;}}
 if(f.awake&&!via)for(const o of foes)if(o!==f&&!o.dead&&!o.d.boss){const x=f.p[0]-eye[0],z=f.p[2]-eye[2],a=Math.atan2(x,z),gap=a-Math.atan2(o.p[0]-eye[0],o.p[2]-eye[2]);
  if(Math.cos(gap)>.86){const n=a+(Math.sin(gap)<0?-1:1)*dt*.6,r=Math.hypot(x,z);f.p[0]=eye[0]+Math.sin(n)*r;f.p[2]=eye[2]+Math.cos(n)*r;}}
 push(eye[0],eye[2],f.r+.4);
 if(!d.fly&&f.y<.5&&!d.boss){let nx=0,nz=0;for(const o of world.block.values()){const n=push(o.x,o.z,f.r*.6+.18);if(n){nx+=n[0];nz+=n[1];}}
  /* slide around the obstacle, and try the other way if that gets no closer */
  if((nx||nz)&&!via){const l=Math.hypot(nx,nz)||1;f.slide=f.slide||f.side;f.p[0]-=nz/l*f.slide*sp*dt;f.p[2]+=nx/l*f.slide*sp*dt;
   f.stuck=(f.stuck||0)+dt;if(!(dist>f.near-.3)){f.near=dist;f.stuck=0;}else if(f.stuck>2.5){f.slide*=-1;f.stuck=0;f.near=dist;}}}
 confine(f);
 if(dist>30&&!d.boss){f.p=findSpawn(f.r,false);f.ok=null;f.born=0;f.vx=f.vz=0;}
 const real=Math.hypot(f.vx,f.vz);f.move+=(Math.min(1,real/(d.spd*.8))-f.move)*Math.min(1,dt*6);f.walk+=dt*Math.max(real*4.2/Math.max(.6,f.def.height*.55),f.move*2);
 /* footsteps, or a wing beat for fliers, so you can hear them coming */
 const beat=d.fly||f.y>.5?Math.floor(f.t/1.1):f.move>.25?Math.floor(f.walk/Math.PI):f.beat;
 if(beat!==f.beat){if(f.beat!==undefined&&f.awake!==false){const o=from([f.p[0],floorY+f.y,f.p[2]]);if(d.fly||f.y>.5)noise(.18,.16,900,o);else noise(.09,Math.min(.6,.25+f.mass*.05),260,o);}f.beat=beat;}
}

/* ---- update ---- */
function segDist(a,b,p){const ab=V.sub(b,a),t=clamp(V.dot(V.sub(p,a),ab)/(V.dot(ab,ab)||1),0,1),q=V.add(a,V.mul(ab,t));return[V.len(V.sub(p,q)),q];}
function update(dt){
 T+=dt;cool-=dt;hurtA=Math.max(0,hurtA-dt*1.6);shake=Math.max(0,shake-dt);bannerT-=dt;if(bannerT<0)$('banner').style.opacity=0;
 if(holding&&(!window.__powers||window.__powers.selected()===1))fire(fwd());
 window.__nav.record(eye[0],eye[2]);
 window.__powers&&window.__powers.update(dt);
 if(queue.length){spawnT-=dt;if(spawnT<=0&&prepared(queue[0])){spawn(queue.shift());spawnT=1.1;}}
 else if(!foes.length&&mode==='play'){waveT+=dt;if(waveT>2.2)nextWave();}
 for(const f of foes.slice())think(f,dt);
 physics(dt);
 foes=foes.filter(f=>f.dead<1.1);
 for(const s of shots){const np=V.add(s.p,V.mul(s.v,dt));s.life-=dt;let done=false;
  if(blocked(s.p,np)){burst(s.p,'#8fdcff',8,1.2,.06);s.life=0;continue;}
  for(const b of bolts){if(segDist(s.p,np,b.p)[0]<b.s+.14){b.hp--;burst(b.p,b.c,10,2,.08);done=true;sfx.hit();break;}}
  if(!done)for(const f of foes){if(f.dead||f.born<.6||f.alpha<.4)continue;const h=f.def.height,base=floorY+f.y;let hit=null;
    const c=corePos(f);for(const q of[c,[f.p[0],base+h*.3,f.p[2]],[f.p[0],base+h*.6,f.p[2]],[f.p[0],base+h*.85,f.p[2]]]){const[dd,pt]=segDist(s.p,np,q);if(dd<f.r*(q===c?1:.72)+.08){hit=pt;break;}}
    if(hit){damage(f,40,hit,s.v);shatter(hit,f.def.color,3,1.6,.035);burst(hit,'#8fdcff',12,2.4,.08);done=true;break;}}
  s.p=np;if(done)s.life=0;else if(Math.random()<.9&&parts.length<220)parts.push({p:np.slice(),v:[rand(-.2,.2),rand(-.2,.2),rand(-.2,.2)],c:'#4ab8ff',s:.07,life:.22,t:0,g:0});}
 shots=shots.filter(s=>s.life>0);
 for(const b of bolts){b.t+=dt;if(b.h){const want=V.mul(V.norm(V.sub(eye,b.p)),b.sp);b.v=V.add(b.v,V.mul(V.sub(want,b.v),Math.min(1,dt*b.h)));}const np=V.add(b.p,V.mul(b.v,dt));if(blocked(b.p,np)){b.hp=0;burst(b.p,b.c,10,1.2,.07);continue;}b.p=np;
  if(V.len(V.sub(b.p,eye))<.35+b.s*.5){b.hp=0;hurt(b.dmg,V.sub(eye,b.v));}else if(b.t>14)b.hp=0;}
 bolts=bolts.filter(b=>b.hp>0&&mode==='play');
 for(const c of clouds){c.t+=dt;if(Math.hypot(c.p[0]-eye[0],c.p[2]-eye[2])<1.3&&!blocked(c.p,eye)&&(c.tick=(c.tick||0)+dt)>1){c.tick=0;hurt(3);}
  if(Math.random()<.5&&parts.length<220)parts.push({p:[c.p[0]+rand(-.6,.6),c.p[1]+rand(-.4,.3),c.p[2]+rand(-.6,.6)],v:[0,.25,0],c:'#2f7a10',s:rand(.18,.35),life:.9,t:0,g:0});}
 clouds=clouds.filter(c=>c.t<6);
 for(const p of parts){p.t+=dt;p.v[1]-=p.g*dt;p.p[0]+=p.v[0]*dt;p.p[1]+=p.v[1]*dt;p.p[2]+=p.v[2]*dt;if(p.p[1]<floorY&&p.g>0){p.p[1]=floorY;p.v[1]*=-.4;}}
 parts=parts.filter(p=>p.t<p.life);
 for(const n of nums)n.t+=dt;nums=nums.filter(n=>n.t<.8);}

function nextWave(){waveT=0;S.wave++;
 if(S.wave>WAVES.length&&!S.endless){end(true);return;}
 queue=S.wave<=WAVES.length?WAVES[S.wave-1].slice():Array.from({length:Math.min(9,3+(S.wave-WAVES.length))},()=>pick(MINIONS));
 if(S.wave>1)S.hp=Math.min(100,S.hp+35);spawnT=1.6;sfx.wave();banner('Wave '+S.wave,S.wave===1?'Tap an enemy or hold BLAST':'');}

/* ---- render ---- */
function scene(){
 for(const f of foes){const b=clamp(f.born/1,0,1),die=f.dead?clamp(f.dead/1.1,0,1):0,base=floorY+f.y;
  R.pose(f.inst,{t:f.t,move:f.move,walk:f.walk,attack:f.attack,hit:f.hit,fly:f.fly});
  const rise=(1-b*b*(3-2*b))*f.def.height*.8,sc=(1-die*.25);
  const fall=die*die,m=M.trs([f.p[0],base-rise-f.y*fall,f.p[2]],[-1.45*fall*(f.d.boss?.3:1),f.yaw,0],[sc*(.4+.6*b),sc,sc*(.4+.6*b)]);
  R.shadow([f.p[0],floorY+.01,f.p[2]],f.r*1.5*(f.y>.5?.7:1),.55*b*(1-die)*f.alpha);
  const al=(1-die)*f.alpha*clamp(b*1.6,0,1);
  if(al>.02)R.draw(f.inst,m,{fade:al,flash:Math.max(0,f.hit-.5)*1.2+die*.8,tint:f.frozen>0?[.15,.4,.6]:f.armor>0?[.04,.12,.2]:f.expose>0&&f.d.ai==='golem'?[.05,.18,.3]:[0,0,0]});
  if(b<1||die){const col=f.def.color,r=f.r*1.5;for(let i=0;i<22;i++){const a=i/22*TAU+T*3;R.glow([f.p[0]+Math.cos(a)*r,floorY+.04,f.p[2]+Math.sin(a)*r],.17,col,(die?1-die:1-b*.6));}
   if(b<1)R.glow([f.p[0],floorY+f.def.height*.4,f.p[2]],f.def.height*.6,col,(1-b)*.7);}}
 chunk=chunk||R.instance('chunk');for(const d of debris){const al=clamp((3.5-d.t)/.8,0,1);R.draw(chunk,M.trs(d.p,d.a,[d.s,d.s*.7,d.s]),{fade:al,tint:d.c});}
 window.__powers&&window.__powers.render();
 for(const s of shots){const d=V.norm(s.v);for(let i=0;i<4;i++)R.glow(V.sub(s.p,V.mul(d,i*.13)),.17-i*.03,'#5ac4ff',1-i*.2);}
 for(const b of bolts){R.glow(b.p,b.s*2.4*(1+.1*Math.sin(T*20)),b.c,1);R.glow(b.p,b.s,'#ffffff',.8);}
 for(const p of parts){const k=1-p.t/p.life;R.glow(p.p,p.s*(.4+.6*k),p.c,k);}}
function overlay(){g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);if(mode!=='play')return;
 const cx=W/2,cy=H/2;g.strokeStyle='rgba(200,240,255,.9)';g.lineWidth=2;g.beginPath();g.arc(cx,cy,15,0,TAU);g.stroke();g.fillStyle='#dff6ff';g.fillRect(cx-1.5,cy-1.5,3,3);
 window.__powers&&window.__powers.overlay(g);
 g.font='700 13px system-ui';g.textAlign='center';
 for(const n of nums){const s=project(n.p);if(!s.front)continue;g.globalAlpha=1-n.t/.8;g.fillStyle='#000';g.fillText(n.s,s.x+1,s.y-20-n.t*40+1);g.fillStyle=n.c;g.fillText(n.s,s.x,s.y-20-n.t*40);}g.globalAlpha=1;
 const marks=[...foes.filter(f=>!f.dead).map(f=>({f,p:corePos(f),c:f.def.color})),...bolts.map(b=>({p:b.p,c:b.c}))];
 for(const m of marks){const s=project(m.p),on=s.front&&s.x>0&&s.x<W&&s.y>0&&s.y<H;
  if(on){if(m.f&&!m.f.d.boss&&m.f.born>1&&!(blocked(eye,m.p))){const t=project([m.f.p[0],floorY+m.f.y+m.f.def.height+.12,m.f.p[2]]),w=54;g.fillStyle='rgba(0,0,0,.65)';g.fillRect(t.x-w/2,t.y,w,6);g.fillStyle=m.f.expose>0?'#ffd060':'#ff4d5e';g.fillRect(t.x-w/2+1,t.y+1,(w-2)*Math.max(0,m.f.hp/m.f.max),4);}
    if(!m.f){g.strokeStyle=m.c;g.beginPath();g.arc(s.x,s.y,20,0,TAU);g.stroke();}}
  else{let a=Math.atan2(-s.vy,s.vx);if(!s.front&&Math.abs(s.vx)<.3&&Math.abs(s.vy)<.3)a=0;const x=cx+Math.cos(a)*(W/2-28),y=cy+Math.sin(a)*(H/2-110);g.save();g.translate(x,y);g.rotate(a);g.fillStyle=m.c;g.strokeStyle='#000';g.beginPath();g.moveTo(16,0);g.lineTo(-9,-11);g.lineTo(-4,0);g.lineTo(-9,11);g.closePath();g.fill();g.stroke();g.restore();}}}
function hud(){$('hp').style.width=S.hp+'%';$('hpn').textContent=Math.ceil(S.hp);$('hurt').style.opacity=hurtA;
 const w=$('wave');w.firstChild.textContent=practice?'Practice':'Wave '+Math.max(1,S.wave);w.querySelector('span').textContent=S.kills+' slain';
 const b=foes.find(f=>f.d.boss&&!f.dead),el=$('boss');el.hidden=!b;if(b){el.firstElementChild.textContent=b.d.n;el.querySelector('i').style.width=Math.max(0,b.hp/b.max*100)+'%';}}

function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,1.5);for(const c of[cv,fx]){c.width=W*DPR;c.height=H*DPR;}}
addEventListener('resize',resize);
let last=0;
/* Fewer pixels when frames run late, more again when there is room. `best` is the phone's own frame time,
   learned while little is on screen, so a 30 Hz AR camera is not mistaken for a struggling one. */
const res={scale:.85,avg:0,best:1e3,next:0,was:0,hold:0};
function adapt(t,ms){res.avg=res.avg?res.avg+(Math.min(ms,100)-res.avg)*.08:ms;if(t<res.next)return;res.next=t+1000;res.best=Math.max(11,Math.min(res.best,res.avg));
 if(res.avg>res.best*1.2){if(t<res.hold)return;
  /* if fewer pixels did not speed things up, pixels are not the problem: go back to a sharp picture */
  if(res.was&&res.avg>res.was*.92){res.scale=.85;res.was=0;res.hold=t+60000;}else if(res.scale>.65){res.was=res.avg;res.scale-=.1;}}
 else{res.was=0;if(res.avg<res.best*1.07)res.scale=Math.min(1,res.scale+.05);}}
window.__res=res;
function frame(now){requestAnimationFrame(frame);window.__powers&&window.__powers.frame();if(xr)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;const gl=R.gl;
 if(mode==='view'){viewT+=dt;const id=ORDER[viewIdx],def=R.defs[id],h=Math.max(def.height,def.radius*3,id==='void_spawn'?1:0),asp=W/H,dist=h*(asp<1?2.9:2.2)+.6;
  const cm=[1,0,0,0,0,1,0,0,0,0,1,0,0,h*.45,dist,1];R.gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  R.begin({proj:M.persp(.7,asp,.05,100),view:M.rigidInv(cm),eye:[0,h*.45,dist],time:viewT});
  R.pose(viewInst,{t:viewT,move:viewT%6<3?.8:0,walk:viewT*4,attack:viewT%6>4?(viewT%6-4)/2:0,hit:0,fly:0});
  R.shadow([0,0,0],def.radius*1.6,.6);R.draw(viewInst,M.trs([0,0,0],[0,viewT*.6,0],[1,1,1]));R.end();overlay();return;}
 updateCam();
 if(mode==='play'&&!paused){update(dt);hud();}
 gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const sm=camM.slice();if(shake>0){sm[12]+=rand(-1,1)*shake*.06;sm[13]+=rand(-1,1)*shake*.06;}
 const j=shake>0&&mode==='play'&&!paused?shake*16:0;shakeView(j?rand(-j,j):0,j?rand(-j,j):0);
 R.begin({proj,view:M.rigidInv(sm),eye,time:T});
 if(mode!=='menu')arena();
 scene();R.end();overlay();}
function shakeView(x,y){const t=x||y?`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(1.04)`:'';if(cv.style.transform!==t)cv.style.transform=t;}
function arena(){for(let r=2;r<=10;r+=2){const n=r*9;for(let i=0;i<n;i++){const a=i/n*TAU;R.glow([Math.cos(a)*r,floorY,Math.sin(a)*r],.05,r%4?'#4a3a9a':'#2a6a9a',.7);}}}

/* ---- flow ---- */
let viewInst=null;
function show(id){for(const s of['menu','paused','over'])$(s).hidden=s!==id;}
function clearFight(){foes=[];shots=[];bolts=[];parts=[];clouds=[];nums=[];queue=[];debris=[];holding=false;hurtA=0;shake=0;$('boss').hidden=true;$('hurt').style.opacity=0;}
function reset(){if(!xr)eye=[0,1.5,0];clearFight();window.__powers&&window.__powers.reset();waveT=0;window.__nav.reset();paused=false;S={hp:100,wave:0,kills:0,endless:false};}
let soloId=null;
function begin(solo){reset();soloId=solo||null;practice=!!solo;mode='play';show(null);$('info').hidden=true;$('scan').hidden=true;$('hud').hidden=false;
 if(solo){S.wave=WAVES.length+1;if(!xr)updateCam();if(prepared(solo))spawn(solo);else{queue=[solo];spawnT=0;}}else{waveT=1.2;}
 const n=$('note');n.textContent='Walk around. Tap where you want to cast.';n.style.opacity=1;setTimeout(()=>n.style.opacity=0,5000);
 if(xr)setTimeout(()=>{const m=window.__occlude&&window.__occlude.mode;if(mode!=='play'||!xr)return;n.textContent={depth:'Walls and furniture now hide monsters.',planes:'Detected walls hide monsters. Look at your walls to map them.',none:'No walls mapped yet. Look slowly at your walls.'}[m]||'';n.style.opacity=1;setTimeout(()=>n.style.opacity=0,4000);},5500);}
/* the AR session stays open, so "play again" does not need a new room scan */
function end(win){mode='over';$('hud').hidden=true;clearFight();show('over');
 $('overT').textContent=win?(practice?'Creature defeated':'The rift is sealed'):'You fell';
 $('overP').textContent=win?(practice?'You beat it.':'All '+WAVES.length+' waves cleared with '+S.kills+' kills.'):(practice?'Practice':'Wave '+S.wave)+', '+S.kills+' slain. Shoot down bolts and watch the edge arrows.';
 $('endless').hidden=!(win&&!practice);}
function menu(){mode='menu';reset();$('hud').hidden=true;$('info').hidden=true;$('scan').hidden=true;show('menu');}
function leave(){if(xr)xr.end().catch(()=>{});menu();}
function view(i){viewIdx=(i+ORDER.length)%ORDER.length;const id=ORDER[viewIdx],d=E[id];viewInst=R.instance(id);viewT=0;mode='view';show(null);$('info').hidden=false;$('iname').textContent=d.n;$('idesc').textContent='HP '+d.hp+'. '+d.d;}

function unlock(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();}catch(e){}}

/* ---- WebXR: true floor-anchored AR where the browser allows it ---- */
let starting=false,pending=null,arOK=true;
/* Sculpting a creature takes seconds on a phone, so a second processor core does it, in the order they appear.
   Where that is not possible they are built one at a time while no fight is on. */
const warmList=[...new Set(WAVES.flat())];let sculptor=null;
function ask(){while(warmList.length&&R.ready(warmList[0]))warmList.shift();if(warmList.length)sculptor.postMessage(warmList[0]);else{sculptor.terminate();sculptor=null;}}
function warm(){if(mode!=='play'&&warmList.length)R.instance(warmList.shift());if(warmList.length)setTimeout(warm,700);}
function noWorker(){if(sculptor)sculptor.terminate();sculptor=null;setTimeout(warm,900);}
/* true once the creature can appear without building it here; otherwise moves it to the front of the line */
function prepared(id){if(R.ready(id)||!sculptor)return true;const i=warmList.indexOf(id);if(i>1)warmList.splice(1,0,...warmList.splice(i,1));else if(i<0)return true;return false;}
function startSculptor(){try{const code="'use strict';\n"+$('models').textContent+"\nonmessage=e=>{const t=R.build(e.data),move=[],walk=p=>{if(p.data)move.push(p.data.buffer,p.idx.buffer);p.kids.forEach(walk);};walk(t);postMessage({id:e.data,tree:t},move);};";
 sculptor=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
 sculptor.onmessage=e=>{R.adopt(e.data.id,e.data.tree);if(warmList[0]===e.data.id)warmList.shift();ask();};
 sculptor.onerror=e=>{console.error('Background model builder failed: '+e.message);noWorker();};ask();}catch(e){noWorker();}}
function noAR(){arOK=false;$('startXR').disabled=true;$('fight').hidden=true;
 $('msg').textContent='This browser cannot run room AR. Open the page in Chrome on an Android phone with Google Play Services for AR. iPhone Safari does not support it.';}
if(navigator.xr&&navigator.xr.isSessionSupported)navigator.xr.isSessionSupported('immersive-ar').then(ok=>{let allowed=true;try{const p=document.permissionsPolicy||document.featurePolicy;if(p)allowed=p.allowsFeature('xr-spatial-tracking');}catch(e){}if(!(ok&&allowed))noAR();},noAR);
else noAR();
const scanReady=()=>room.hit==='none'||performance.now()-room.since>12000||!!(room.found&&room.reticle&&room.reticle[5]>.85&&Math.abs(room.reticle[13]-floorY)<.15);
function scanText(){const late=performance.now()-room.since>12000;
 const t=room.hit==='none'?'Floor detection is not available here. Tap to open the rift.':scanReady()&&room.found?'Floor found. Look around to map furniture and walls, then tap to open the rift.':late?'Tap to open the rift.':room.found?'Aim at the floor, then tap.':'Point at the floor and move your phone slowly.';
 const el=$('scanText');if(el.textContent!==t)el.textContent=t;}
function drawScan(){let n=0;for(const q of world.floor.values()){if(++n>250)break;R.glow([q.x,floorY+.01,q.z],.03,'#5ac4ff',.6);}
 n=0;for(const q of world.block.values()){if(++n>250)break;R.glow([q.x,floorY+.05,q.z],.04,'#ff7a1a',.7);}
 const m=room.reticle;if(!m)return;const col=scanReady()?'#8dffb0':'#ffb070';
 for(let i=0;i<32;i++){const a=i/32*TAU;R.glow(M.point(m,[Math.cos(a)*.18,.01,Math.sin(a)*.18]),.035,col,1);}R.glow(M.point(m,[0,.01,0]),.05,col,1);}
function openRift(){if(!scanReady())return;room.locked=room.found;const m=room.reticle;$('scan').hidden=true;begin(pending);
 const at=m&&m[5]>.85?[m[12],floorY+.1,m[14]]:V.add(eye,[fwd()[0]*2,floorY+.1-eye[1],fwd()[2]*2]);burst(at,'#a060ff',60,2.5,.16,-1);sfx.roar();}
async function startXR(solo){if(starting||xr||!arOK)return;pending=solo||null;starting=true;unlock();const gl=R.gl;let s=null;try{
  s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local-floor'],optionalFeatures:['hit-test','plane-detection','dom-overlay','camera-access','depth-sensing'],depthSensing:{usagePreference:['cpu-optimized'],dataFormatPreference:['luminance-alpha','float32']},domOverlay:{root:$('app')}});
  let ended=false;s.addEventListener('end',()=>{ended=true;if(xr!==s)return;xr=null;cv.style.visibility='';gl.bindFramebuffer(gl.FRAMEBUFFER,null);eye=[0,1.5,0];clearRoom();$('scan').hidden=true;$('handState').textContent='';if(mode!=='menu'&&mode!=='view')menu();});
  await gl.makeXRCompatible();const layer=new XRWebGLLayer(s,gl,{framebufferScaleFactor:window.XRView&&XRView.prototype.requestViewportScale?1:.8});s.updateRenderState({baseLayer:layer});const space=await s.requestReferenceSpace('local-floor');
  if(ended)throw new Error('session ended');
  reset();clearRoom();shakeView(0,0);xr=s;mode='scan';cv.style.visibility='hidden';show(null);$('info').hidden=true;$('hud').hidden=true;$('scan').hidden=false;$('msg').textContent='';
  $('handState').textContent='Pick a power, then tap the room to cast';
  room.hit='pending';room.next=0;room.since=performance.now();let source=null;
  (async()=>{try{const viewer=await s.requestReferenceSpace('viewer');source=await s.requestHitTestSource({space:viewer});room.hit='on';}catch(e){room.hit='none';}})();
  let binding=null;try{if(window.XRWebGLBinding)binding=new XRWebGLBinding(s,gl);}catch(e){}
  if(space.addEventListener)space.addEventListener('reset',clearRoom);
  /* a tap on the room casts toward the tapped point */
  s.addEventListener('select',e=>{if(mode==='scan'){openRift();return;}if(mode!=='play'||paused)return;let d=null;
   const p=e.frame&&e.inputSource&&e.inputSource.targetRaySpace&&e.frame.getPose(e.inputSource.targetRaySpace,space);if(p){const m=p.transform.matrix;d=V.norm([-m[8],-m[9],-m[10]]);}
   const P=window.__powers;if(P&&P.selected()!==1)P.cast(0,d);else fire(d||fwd());});
  let lt=0;res.avg=0;res.best=1e3;res.scale=.85;res.was=0;res.hold=0;
  const loop=(t,fr)=>{s.requestAnimationFrame(loop);const pose=fr.getViewerPose(space);if(!pose)return;if(lt)adapt(t,t-lt);const dt=Math.min(.05,(t-lt)/1000||.016);lt=t;
   const view0=pose.views[0];camM=Array.from(view0.transform.matrix);proj=Array.from(view0.projectionMatrix);eye=[camM[12],camM[13],camM[14]];
   room.reticle=null;if(source){const hit=fr.getHitTestResults(source)[0],hp=hit&&hit.getPose(space);if(hp){room.reticle=Array.from(hp.transform.matrix);noteHit(room.reticle);}}
   if(t>=room.next){room.next=t+300;try{if(fr.detectedPlanes)room.planes=readPlanes(fr,space);}catch(e){}mapRoom();}
   window.__powers&&window.__powers.frame();
   if(mode==='scan'){T+=dt;scanText();}
   if(mode==='play'&&!paused){update(dt);hud();}
   window.__powers&&window.__powers.xrHands(gl,binding,view0);
   gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(const v of pose.views){if(v.requestViewportScale)v.requestViewportScale(res.scale);const vp=layer.getViewport(v);gl.viewport(vp.x,vp.y,vp.width,vp.height);const P_=Array.from(v.projectionMatrix),W_=Array.from(v.transform.inverse.matrix);R.begin({proj:P_,view:W_,eye,time:T});if(mode==='scan')drawScan();else{window.__occlude&&window.__occlude.draw(gl,fr,v,P_,W_,room.planes,floorY);scene();}R.end();}
   overlay();};
  s.requestAnimationFrame(loop);
 }catch(e){xr=null;if(s)s.end().catch(()=>{});menu();$('msg').textContent='Room AR could not start ('+((e&&e.name)||'error')+'). Allow the camera when Chrome asks, and check that Google Play Services for AR is installed.';}
 finally{starting=false;}}
/* taps on buttons must not also count as a tap on the room */
$('app').addEventListener('beforexrselect',e=>{if(e.target.closest&&e.target.closest('button,#tray,#info,.screen'))e.preventDefault();});

/* ---- input ---- (dragging only turns the desktop preview) */
let drag=null;
fx.addEventListener('pointerdown',e=>{if(xr)return;drag={x:e.clientX,y:e.clientY,lx:e.clientX,moved:false};});
fx.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.lx;drag.lx=e.clientX;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10)drag.moved=true;if(drag.moved)yawOff+=dx*.006;});
fx.addEventListener('pointerup',e=>{if(drag&&!drag.moved&&mode==='play'){if(!window.__powers||window.__powers.selected()===1)fire(rayAt(e.clientX,e.clientY));else window.__powers.cast(0);}drag=null;});
fx.addEventListener('pointercancel',()=>drag=null);
const bb=$('blast');bb.addEventListener('pointerdown',e=>{e.preventDefault();unlock();bb.setPointerCapture(e.pointerId);holding=true;if(window.__powers&&window.__powers.selected()!==1)window.__powers.cast(0);});
for(const ev of['pointerup','pointercancel','lostpointercapture'])bb.addEventListener(ev,()=>holding=false);
addEventListener('keydown',e=>{if(e.code==='Space'&&mode==='play'){e.preventDefault();fire(fwd());}});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'){paused=true;holding=false;show('paused');}});
const click=(id,fn)=>$(id).addEventListener('click',()=>{unlock();fn();});
click('scanCancel',leave);click('startXR',()=>startXR());click('best',()=>view(0));
click('prev',()=>view(viewIdx-1));click('next',()=>view(viewIdx+1));click('back',menu);click('fight',()=>startXR(ORDER[viewIdx]));
click('pause',()=>{paused=true;holding=false;show('paused');});click('resume',()=>{paused=false;show(null);});click('quit',leave);click('toMenu',leave);
click('again',()=>{if(xr)begin(soloId);else startXR(soloId);});
click('endless',()=>{S.endless=true;S.wave=WAVES.length;S.hp=100;mode='play';show(null);$('hud').hidden=false;waveT=0;nextWave();});
try{R.init(cv,{xr:true});resize();requestAnimationFrame(frame);startSculptor();}catch(e){$('msg').textContent=e.message;}
window.__game={xr:()=>!!xr,downed:()=>S.hp<=0,foes:()=>foes,bolts:()=>bolts,mode:()=>mode,paused:()=>paused,time:()=>T,eye:()=>eye,fwd,floor:()=>floorY,corePos,damage,burst,shatter,banner,tone,noise,buzz,
 shake:v=>shake=Math.max(shake,v),heal:n=>S.hp=Math.min(100,S.hp+n),holdingBlast:()=>holding,blocked,
 spark:(p,c,s,life)=>{if(parts.length<220)parts.push({p:p.slice(),v:[rand(-.3,.3),rand(-.3,.3),rand(-.3,.3)],c,s,life,t:0,g:0});},
 fire:d=>fire(d||fwd()),volley(n,dir){const d=dir||fwd(),r=[camM[0],camM[1],camM[2]];for(let i=0;i<n;i++){cool=0;fire(V.norm(V.add(d,V.mul(r,(i-(n-1)/2)*.09))));}},
 pointAt:(x,y,dist)=>V.add(eye,V.mul(rayAt(x,y),dist))};
window.__room={world,room,walkFree,mapRoom,clearRoom,noteHit,findSpawn,inRoom,spawn,think};
window.__core={ORDER,get foes(){return foes;},set foes(v){foes=v;},get bolts(){return bolts;},set bolts(v){bolts=v;},get clouds(){return clouds;},set clouds(v){clouds=v;},
 get eye(){return eye;},set eye(v){eye=v;},S:()=>S,mode:()=>mode,floor:()=>floorY,fwd,corePos,spawn,think,damage,hurt,end,begin,menu,show,banner,burst,unlock};
window.__rift={eye:()=>eye,cam:()=>camM,S:()=>S,foes:()=>foes,spawn,fire:()=>fire(fwd()),look:y=>yawOff=y,view,begin,mode:()=>mode};
})();
