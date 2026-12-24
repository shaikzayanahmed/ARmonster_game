// One-off fixes, one commit each. Safe to re-run: applied edits are skipped.
const fs=require('fs'),{execSync:sh}=require('child_process');
const G='src/game.js',P='src/powers.js';
const fixes=[
['Draw the real hand in front of enemies instead of dots',P,[[/function overlay\(g\)\{.*\}/,
`function overlay(g){if(!hand.on||!hand.lm||!v.videoWidth)return;const L=hand.lm,vw=v.videoWidth,vh=v.videoHeight,W=innerWidth,H=innerHeight,sc=Math.max(W/vw,H/vh),s=Math.hypot(L[9][0]-L[0][0],L[9][1]-L[0][1]),p=new Path2D();
 for(const [a,b,r] of [[0,1,.25],[1,2,.2],[2,3,.17],[3,4,.15],[0,5,.3],[0,9,.35],[0,13,.3],[0,17,.25],[5,9,.25],[9,13,.25],[13,17,.22],[5,6,.17],[6,7,.15],[7,8,.14],[9,10,.17],[10,11,.15],[11,12,.14],[13,14,.17],[14,15,.15],[15,16,.14],[17,18,.15],[18,19,.14],[19,20,.13]])
  for(let i=0;i<=8;i++){const x=L[a][0]+(L[b][0]-L[a][0])*i/8,y=L[a][1]+(L[b][1]-L[a][1])*i/8;p.moveTo(x+s*r,y);p.arc(x,y,s*r,0,6.283);}
 g.save();g.clip(p);g.drawImage(v,(W-vw*sc)/2,(H-vh*sc)/2,vw*sc,vh*sc);g.restore();
 if(hand.fist){g.strokeStyle=P[sel].c;g.lineWidth=4;g.beginPath();g.arc(hand.x,hand.y,s*(.3+hand.charge*.4),0,6.283);g.stroke();}}`]]],
['Keep view direction when the motion sensor source changes',G,[['if(first){gyroSeen=true;recentre();}',
"if(first){gyroSeen=true;recentre();}else if(kind!=='tilt')yawOff=Math.atan2(camM[8],camM[10])-Math.atan2(gyro[8],gyro[10]);"]]],
['Spawn enemies around the player in separate directions',G,[
['const spread=boss?.25:S.wave<3?.7:S.wave<6?1.4:2.6','const spread=boss?.25:S.wave<3?1.6:Math.PI'],
['if(g<.4)score-=3*(.4-g);','if(g<.4)score-=3*(.4-g);const da=Math.atan2(x-eye[0],z-eye[2])-Math.atan2(f.p[0]-eye[0],f.p[2]-eye[2]);if(Math.cos(da)>.82)score-=1.5;']]],
['Enemies hold their own spot until approached or hit',G,[
[' if(f.attack){const prev=f.attack;',' if(!d.boss){if(dist<3.5||f.hp<f.max)f.awake=true;if(!f.awake){mv=0;sm=0;f.attack=0;f.pt=0;}}\n if(f.attack){const prev=f.attack;'],
['if(dist>16&&!d.boss)','if(dist>30&&!d.boss)']]],
['Stop active enemies lining up behind each other',G,[['f.p[2]+=z/l*(m-l)*w;}}}',
`f.p[2]+=z/l*(m-l)*w;}}
 if(f.awake)for(const o of foes)if(o!==f&&!o.dead&&!o.d.boss){const x=f.p[0]-eye[0],z=f.p[2]-eye[2],a=Math.atan2(x,z),gap=a-Math.atan2(o.p[0]-eye[0],o.p[2]-eye[2]);
  if(Math.cos(gap)>.86){const n=a+(Math.sin(gap)<0?-1:1)*dt*.6,r=Math.hypot(x,z);f.p[0]=eye[0]+Math.sin(n)*r;f.p[2]=eye[2]+Math.cos(n)*r;}}}`]]]];
for(const [msg,file,edits] of fixes){let t=fs.readFileSync(file,'utf8'),changed=false;
 for(const [a,b] of edits){if(t.includes(b))continue;
  if(typeof a==='string'?!t.includes(a):!a.test(t))throw new Error('Anchor missing: '+msg);
  t=t.replace(a,()=>b);changed=true;}
 if(changed){fs.writeFileSync(file,t);sh(`git commit -m "${msg}" -- ${file}`);console.log(msg);}}
