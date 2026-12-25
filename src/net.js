'use strict';
/* Co-op for 2-4 phones in one room. The host simulates monsters; friends mirror them and report hits.
   Peer-to-peer over WebRTC (PeerJS public broker is only used to find each other). */
(()=>{
const C=window.__core,V=R.V,$=id=>document.getElementById(id);
const OFFSET=[0,.8,-.8,1.6],PLACE=['in the middle','one step to the host’s right','one step to the host’s left','two steps to the host’s right'];
const COL=['#8dffb0','#5ac4ff','#ffd060','#ff8ad0'];
const num=(x,a,b)=>Number.isFinite(x)?Math.max(a,Math.min(b,x)):0,vec=a=>Array.isArray(a)?[num(a[0],-99,99),num(a[1],-99,99),num(a[2],-99,99)]:[0,0,0],r2=x=>Math.round(x*100)/100;
const N=window.__net={active:false,guest:false,me:0,target:0,players:{}};
let peer=null,conns=[],host=null,started=false,entered=false,sendAt=0,swarmGame=false,code='';
const status=t=>$('coopStatus').textContent=t;
const loadPeer=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'));};document.head.appendChild(s);});
const send=(c,m)=>{try{c.open!==false&&c.send(m);}catch(e){}};
const toAll=m=>conns.forEach(c=>send(c,m));
function lobby(){const n=1+conns.length;
 $('coopHost').hidden=$('coopJoinRow').hidden=N.active;
 $('coopCode').textContent=code?'Room '+code:'';
 $('coopPlace').textContent=N.active?'You stand '+PLACE[N.me]+'. Everyone face the same wall, then tap Enter battle.':'';
 $('coopSwarm').hidden=!(N.active&&!N.guest&&!started);
 $('coopEnter').hidden=!N.active||(N.guest&&!started)||(!N.guest&&n<2&&!started);
 if(N.active)status(N.guest?(started?'The host has started. Join in.':'Connected. Waiting for the host to start.'):n<2?'Tell your friends this code. Waiting for them to join…':n+' players connected.');}
N.leave=function(){if(peer){try{peer.destroy();}catch(e){}}peer=null;host=null;conns=[];code='';N.active=N.guest=started=entered=false;N.players={};N.me=N.target=0;$('coopList').textContent='';lobby();};
async function open(id){await loadPeer();return new Promise((ok,no)=>{const p=new window.Peer(id);const t=setTimeout(()=>{p.destroy();no(new Error('timeout'));},12000);p.on('open',()=>{clearTimeout(t);ok(p);});p.on('error',e=>{clearTimeout(t);no(e);if(N.active&&e&&e.type!=='peer-unavailable')status('Connection problem. Go back and try again.');});});}
const randomCode=()=>Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
async function doHost(){N.leave();status('Creating room…');
 try{code=randomCode();peer=await open('erift-'+code);}catch(e){code='';status('Could not reach the matchmaking server. Check the internet and try again.');return;}
 N.active=true;N.me=0;
 peer.on('connection',c=>c.on('open',()=>{const used=conns.map(x=>x.pid),pid=[1,2,3].find(i=>!used.includes(i));if(!pid){send(c,{t:'full'});setTimeout(()=>c.close(),500);return;}
   c.pid=pid;conns.push(c);N.players[pid]={x:OFFSET[pid],z:0,hp:100,yaw:0};send(c,{t:'welcome',pid,started});lobby();
   c.on('data',m=>fromGuest(c,m));c.on('close',()=>{conns=conns.filter(x=>x!==c);delete N.players[c.pid];lobby();checkDown();});}));
 lobby();}
async function doJoin(){const want=$('coopInput').value.trim().toUpperCase();if(!/^[A-Z0-9]{4}$/.test(want)){status('Enter the 4-character room code.');return;}
 N.leave();status('Joining…');
 try{peer=await open(undefined);}catch(e){status('Could not reach the matchmaking server. Check the internet and try again.');return;}
 host=peer.connect('erift-'+want,{reliable:true});
 const t=setTimeout(()=>{if(!N.active){N.leave();status('No room with that code. Check it with the host.');}},9000);
 host.on('open',()=>{});host.on('data',m=>{clearTimeout(t);fromHost(m);});
 host.on('close',()=>{if(!N.active)return;N.leave();C.stopCamera();C.menu();C.message('The host left the game.');});
 peer.on('error',()=>{if(!N.active){N.leave();status('No room with that code. Check it with the host.');}});
 code=want;}
/* ---- host side ---- */
function fromGuest(c,m){if(!m||typeof m!=='object')return;const p=N.players[c.pid];if(!p)return;
 if(m.t==='me'){p.x=num(m.x,-60,60);p.z=num(m.z,-60,60);p.hp=num(m.hp,0,100);p.yaw=num(m.yaw,-7,7);p.seen=true;if(p.hp<=0)checkDown();}
 else if(m.t==='hit'){const f=C.foes.find(f=>f.nid===m.id&&!f.dead);if(!f)return;if(m.fr>0)f.frozen=num(m.fr,0,5);const v=m.v?vec(m.v):undefined;C.damage(f,num(m.amt,0,500),vec(m.at),v);}
 else if(m.t==='bolt'){const b=C.bolts.find(b=>b.nid===m.id);if(b)b.hp--;}}
function living(){const out=[];if(C.S().hp>0)out.push({id:0,x:C.eye[0],z:C.eye[2]});for(const c of conns){const p=N.players[c.pid];if(p&&p.seen&&p.hp>0)out.push({id:c.pid,x:p.x,z:p.z});}return out;}
/* each monster hunts whoever is closest to it */
N.think=function(f,dt){const mine=C.eye,list=living();let best=null,bd=1e9;for(const p of list){const d=Math.hypot(p.x-f.p[0],p.z-f.p[2])-(p.id===f.prey?.6:0);if(d<bd){bd=d;best=p;}}
 if(best){f.prey=best.id;N.target=best.id;if(best.id)C.eye=[best.x,mine[1],best.z];}
 C.think(f,dt);C.eye=mine;N.target=0;};
N.redirect=n=>{if(N.guest||!N.target)return false;const c=conns.find(c=>c.pid===N.target);if(c)send(c,{t:'hurt',n});return true;};
const posOf=id=>{const p=N.players[id];return id&&p?[p.x,C.eye[1],p.z]:C.eye;};
N.aim=b=>posOf(b.tid);
N.boltCheck=b=>{if(N.guest)return;for(const p of living()){const at=p.id?[p.x,C.eye[1],p.z]:C.eye;if(V.len(V.sub(b.p,at))<.35+b.s*.5){b.hp=0;if(p.id){const c=conns.find(c=>c.pid===p.id);if(c)send(c,{t:'hurt',n:b.dmg});}else C.hurt(b.dmg);return;}}if(b.t>14)b.hp=0;};
function checkDown(){if(!N.guest&&started&&C.mode()==='play'&&!living().length&&conns.every(c=>N.players[c.pid].hp<=0||!N.players[c.pid].seen)&&C.S().hp<=0)C.end(false);}
N.down=()=>{C.banner('You are down','Your friends can still win the wave');if(!N.guest)checkDown();};
N.over=win=>{if(!N.guest){started=false;entered=false;toAll({t:'over',win});}};
N.sendBanner=(a,b)=>{if(!N.guest)toAll({t:'banner',a,b});};
N.heal=n=>{if(!N.guest)toAll({t:'heal',n});};
function snapshot(){const S=C.S();return{t:'snap',wave:S.wave,kills:S.kills,
 f:C.foes.map(f=>[f.nid,C.ORDER.indexOf(f.id),r2(f.p[0]),r2(f.p[2]),r2(f.y),r2(f.yaw),Math.round(f.hp),r2(f.born),r2(f.attack),r2(f.move),r2(f.dead),r2(f.alpha),r2(f.fly||0),r2(Math.max(0,f.frozen||0)),r2(f.expose),f.phase]),
 b:C.bolts.map(b=>[b.nid,r2(b.p[0]),r2(b.p[1]),r2(b.p[2]),r2(b.v[0]),r2(b.v[1]),r2(b.v[2]),b.c,b.s]),
 c:C.clouds.map(c=>[r2(c.p[0]),r2(c.p[1]),r2(c.p[2]),r2(c.t)]),
 p:[{id:0,x:r2(C.eye[0]),z:r2(C.eye[2]),hp:S.hp},...conns.map(c=>({id:c.pid,x:r2(N.players[c.pid].x),z:r2(N.players[c.pid].z),hp:N.players[c.pid].hp}))]};}
/* ---- guest side ---- */
function fromHost(m){if(!m||typeof m!=='object')return;
 if(m.t==='welcome'){N.active=N.guest=true;N.me=num(m.pid,1,3)|0;started=!!m.started;lobby();}
 else if(m.t==='full'){N.leave();status('That room is full (4 players).');}
 else if(!N.active)return;
 else if(m.t==='start'){started=true;if(C.mode()!=='play'){C.stopCamera();C.menu(true);C.show('coop');}lobby();}
 else if(m.t==='snap'&&Array.isArray(m.f)&&Array.isArray(m.b)){if(!started){started=true;lobby();}apply(m);}
 else if(C.mode()!=='play')return;
 else if(m.t==='hurt')C.hurt(num(m.n,0,60));
 else if(m.t==='heal'){const S=C.S();S.hp=Math.min(100,S.hp+num(m.n,0,60));}
 else if(m.t==='banner'){const clean=s=>String(s||'').replace(/[<>&]/g,'').slice(0,80);C.banner(clean(m.a),clean(m.b));}
 else if(m.t==='over'){started=false;entered=false;C.end(!!m.win);}}
function apply(m){if(C.mode()!=='play')return;const S=C.S();S.wave=num(m.wave,0,999);S.kills=num(m.kills,0,99999);
 const old=new Map(C.foes.map(f=>[f.nid,f])),next=[];
 for(const a of m.f.slice(0,40)){const id=C.ORDER[a[1]];if(!id)continue;let f=old.get(a[0]);
  if(!f){f=C.spawn(id,[num(a[2],-60,60),0,num(a[3],-60,60)],true);f.nid=a[0];f.net={};}
  f.net={x:num(a[2],-60,60),z:num(a[3],-60,60),y:num(a[4],-2,6),yaw:num(a[5],-99,99),attack:num(a[8],0,1),move:num(a[9],0,1)};
  const hp=num(a[6],-9999,9999);if(hp<f.hp)f.hit=1;f.hp=hp;f.born=num(a[7],0,1e4);
  if(a[10]>0&&!f.dead){f.dead=.001;C.burst(C.corePos(f),f.def.color,30,3,.12);}
  f.alpha=num(a[11],0,1);f.fly=num(a[12],0,1);f.frozen=num(a[13],0,6);f.expose=num(a[14],0,9);f.phase=num(a[15],0,999);next.push(f);}
 for(const f of C.foes)if(f.dead&&!next.includes(f))next.push(f);
 C.foes=next;
 const gone=new Set(C.bolts.filter(b=>b.hp<=0).map(b=>b.nid));
 C.bolts=m.b.slice(0,60).filter(a=>!gone.has(a[0])).map(a=>({nid:a[0],p:[num(a[1],-99,99),num(a[2],-9,99),num(a[3],-99,99)],v:[num(a[4],-20,20),num(a[5],-20,20),num(a[6],-20,20)],c:/^#[0-9a-f]{6}$/i.test(a[7])?a[7]:'#b050ff',s:num(a[8],.05,.8),hp:1,sent:1,t:0,h:0}));
 C.clouds=(m.c||[]).slice(0,12).map(a=>({p:[num(a[0],-99,99),num(a[1],-9,9),num(a[2],-99,99)],t:num(a[3],0,6)}));
 const others={};for(const p of (m.p||[]).slice(0,4)){const id=num(p.id,0,3)|0;if(id!==N.me)others[id]={x:num(p.x,-60,60),z:num(p.z,-60,60),hp:num(p.hp,0,100)};}N.players=others;}
/* report a hit instead of applying it */
N.hit=(f,amt,at,v)=>{if(f.dead)return;f.hit=1;if(host)send(host,{t:'hit',id:f.nid,amt,at:at.map(r2),v:v&&v.map(r2),fr:f.frozen>0?f.frozen:0});};
N.guestUpdate=dt=>{const k=Math.min(1,dt*12);for(const f of C.foes){f.t+=f.frozen>0?0:dt;f.hit=Math.max(0,f.hit-dt*4);if(f.dead){f.dead+=dt;continue;}f.born+=dt;const n=f.net;if(!n||n.x===undefined)continue;
  f.p[0]+=(n.x-f.p[0])*k;f.p[2]+=(n.z-f.p[2])*k;f.p[1]=C.floor();f.y+=(n.y-f.y)*k;const d=n.yaw-f.yaw;f.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*k;f.attack+=(n.attack-f.attack)*(n.attack<f.attack?1:k);f.move+=(n.move-f.move)*k;f.walk+=dt*f.move*5;}
 for(const b of C.bolts){if(b.hp<b.sent){b.sent=b.hp;if(host)send(host,{t:'bolt',id:b.nid});}}};
/* ---- shared ---- */
N.tick=dt=>{if(!N.active||C.mode()!=='play')return;sendAt-=dt;if(sendAt>0)return;sendAt=.09;
 if(N.guest){const f=C.fwd();if(host)send(host,{t:'me',x:r2(C.eye[0]),z:r2(C.eye[2]),hp:C.S().hp,yaw:r2(Math.atan2(f[0],f[2]))});}else toAll(snapshot());};
N.render=()=>{for(const[id,p]of Object.entries(N.players)){if(!N.guest&&!p.seen)continue;const c=p.hp>0?COL[id]:'#777777',y=C.floor();
  for(let i=0;i<12;i++){const a=i/12*6.283;R.glow([p.x+Math.cos(a)*.28,y+.03,p.z+Math.sin(a)*.28],.07,c,.9);}R.glow([p.x,y+1.75,p.z],.09,c,1);}
 let t='';for(const[id,p]of Object.entries(N.players))if(N.guest||p.seen)t+=(id==='0'?'Host':'Friend '+id)+' '+(p.hp>0?Math.ceil(p.hp):'down')+'   ';$('coopList').textContent=t;};
/* called once this phone's camera and sensors are ready */
N.begin=()=>{C.swarm=swarmGame;C.begin();C.eye=[OFFSET[N.me],1.5,0];entered=true;if(!N.guest){started=true;for(const c of conns)Object.assign(N.players[c.pid],{hp:100,seen:false});toAll({t:'start'});}};
$('coop').addEventListener('click',e=>{const id=e.target.id;
 if(id==='coopHost')doHost();else if(id==='coopJoin')doJoin();
 else if(id==='coopEnter'){C.unlock();C.enter();}
 else if(id==='coopSwarm'){swarmGame=!swarmGame;e.target.textContent='Mode: '+(swarmGame?'mega swarm':'campaign');}
 else if(id==='coopBack'){N.leave();status('');C.show('menu');}});
$('friends').addEventListener('click',()=>{C.unlock();status(N.active?'':'One person hosts. Everyone else joins with the code.');C.show('coop');lobby();});
N.lobby=lobby;
})();
