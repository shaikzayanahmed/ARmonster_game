{ const {mirror,horn,slab,ease,P2}=L;
R.define('elder_dragon',{height:3.2,radius:1.15,core:[0,1.75,.8],color:'#ff5a14',
build(K,root){const sc={color:'#231619',rough:.55,metal:.25,crack:'#ff4a08',crackAmt:.4},pl={color:'#150e11',rough:.5,metal:.3},belly={color:'#6b2413',rough:.6,crack:'#ff7a10',crackAmt:.6},mem={color:'#6e160e',rough:.7,crack:'#ff4a08',crackAmt:.18},hn='#8a7866';
 const B=root.part('body',[0,1.45,0]);
 B.add(K.tube([[0,-.2,-.85],[0,-.08,-.5],[0,.08,0],[0,.22,.4],[0,.32,.68]],[.22,.42,.55,.46,.24],20),sc);
 for(let i=0;i<9;i++){const z=-.55+i*.15,y=-.34+Math.max(0,i-3)*.075;B.add(K.rock(1,.06,i+2,1),{pos:[0,y,z],scale:[.25-Math.abs(i-4)*.015,.1,.11],...belly});}
 B.glow([0,.1,.75],.55,'#ff5a08',.45);
 for(let i=0;i<8;i++){const z=-.65+i*.18,y=.38+Math.sin(i/7*2.6)*.24;horn(K,B,[0,y,z],[0,y+.32,z-.2],.085,[0,0,.06],hn);}
 const rnd=K.rng(3);for(let i=0;i<60;i++){const z=-.55+rnd()*1.05,a=rnd()*2.6-1.3,r=.5-Math.abs(z)*.14;B.add(K.rock(.09,.2,i+40,0),{pos:[Math.sin(a)*r,.08+z*.22+Math.cos(a)*r,z],rot:[z*.2,0,-a],scale:[1,.35,1.35],...(i%3?pl:sc)});}
 let prev=B,pp=[0,.3,.62];const neck=[[0,.24,.17],[0,.28,.1],[0,.25,.1],[0,.17,.16]];
 neck.forEach((d,i)=>{const N=prev.part('neck'+i,pp),r=.25-i*.028;N.add(K.tube([[0,-.05,-.03],[0,d[1]/2,d[2]/2+.02],d],[r*1.04,r*.92,r*.82],14),sc);
  N.add(K.rock(1,.06,i,1),{pos:[0,d[1]*.45,d[2]*.45+r*.7],rot:[-.9,0,0],scale:[r*.65,r*.9,r*.4],...belly});horn(K,N,[0,d[1]*.5,d[2]*.5-r*.75],[0,d[1]+.12,d[2]-r-.22],.06,[0,.03,0],hn);prev=N;pp=d;});
 const H=prev.part('head',pp);
 H.add(K.rock(.21,.1,6,2),{pos:[0,.04,.06],scale:[1,.82,1.1],...sc});H.add(K.tube([[0,.04,.15],[0,.01,.38],[0,-.01,.58]],[.16,.11,.08],10),{scale:[1,.85,1],...sc});
 slab(K,H,[0,.13,.3],[.09,.05,.2],44,pl);horn(K,H,[0,.08,.54],[0,.2,.6],.045,[0,0,-.03],hn);
 mirror(s=>{slab(K,H,[s*.13,.14,.14],[.09,.055,.14],45,pl);H.add(K.sphere(.042,8),{pos:[s*.155,.08,.2],scale:[.7,.7,1.3],color:'#ffc830',emissive:1.5});H.glow([s*.18,.08,.22],.14,'#ff8a10',.9);
  H.add(K.tube([[s*.1,.16,0],[s*.2,.3,-.22],[s*.25,.37,-.46],[s*.24,.38,-.7]],[.075,.052,.03,.002],9),{color:hn,rough:.4});
  horn(K,H,[s*.17,.04,-.02],[s*.4,.1,-.34],.055,[0,.04,0],hn);horn(K,H,[s*.15,-.08,.02],[s*.3,-.16,-.22],.04,[0,0,0],hn);
  for(let i=0;i<5;i++)horn(K,H,[s*(.06+i*.014),-.05,.56-i*.085],[s*(.065+i*.015),-.16+(i%2)*.04,.57-i*.085],.022,[0,0,.012],'#e8d8b8');});
 const J=H.part('jaw',[0,-.08,.04],[.16,0,0]);
 J.add(K.tube([[0,-.01,0],[0,-.06,.24],[0,-.05,.5]],[.12,.075,.045],9),{scale:[1.1,.7,1],...sc});J.add(K.tube([[0,0,.05],[0,-.03,.42]],[.055,.02],6),{color:'#ff8a18',emissive:1.2});J.glow([0,0,.2],.2,'#ff6a08',.7);
 mirror(s=>{for(let i=0;i<4;i++)horn(K,J,[s*(.04+i*.012),-.04,.48-i*.09],[s*(.045+i*.013),.06,.49-i*.09],.02,[0,0,.01],'#e8d8b8');});
 mirror((s,n)=>{const W=B.part('wing'+n,[s*.32,.45,.2]),O=W.part('wtip'+n,[s*1.15,.62,-.05]);
  W.add(K.tube([[0,0,0],[s*.45,.45,.02],[s*1.15,.62,-.05]],[.16,.09,.065],10),sc);
  W.add(K.membrane([[s*.45,.4,0],[s*1.15,.62,-.05],[s*1.05,-.35,-.3],[s*.75,-.1,-.3],[s*.6,-.55,-.5],[s*.32,-.3,-.45],[s*.05,-.35,-.55],[0,-.05,-.1],[0,.02,0]]),mem);
  horn(K,O,[0,0,0],[s*.08,.42,.12],.07,[s*.04,0,.04],hn);
  const tips=[[s*1.45,.2,-.1],[s*1.2,-.62,-.25],[s*.62,-1.0,-.35]];
  for(const t of tips){O.add(K.tube([[0,0,0],[t[0]*.5,t[1]*.45+.14,t[2]*.5],t],[.055,.032,.006],7),sc);}
  O.add(K.membrane([[0,0,0],[s*.72,.22,-.05],tips[0],[s*.95,-.12,-.16],tips[1],[s*.62,-.4,-.25],tips[2],[s*.25,-.52,-.3],[-s*.1,-.97,-.25]]),mem);
  for(const[nm,x,y,z,k]of[['f',.34,-.12,.34,.85],['r',.36,-.2,-.48,1.15]]){const L1=B.part('leg'+nm+n,[s*x,y,z]),L2=L1.part('low'+nm+n,[s*.1,-.52*(nm==='r'?.95:1),nm==='r'?.12:0]);
   L1.add(K.tube([[-s*.05,.1,0],[s*.08,-.2,nm==='r'?.14:.02],[s*.1,-.5,nm==='r'?.12:0]],[.22*k,.16*k,.095*k],12),sc);
   const dn=-1.45-y+.52*(nm==='r'?.95:1);
   L2.add(K.tube([[0,0,0],[0,dn*.55,nm==='r'?-.18:-.02],[0,dn+.08,.08]],[.1*k,.075*k,.065*k],10),sc);L2.add(K.rock(.12*k,.1,51,1),{pos:[0,dn+.07,.14],scale:[1.1,.6,1.3],...pl});
   for(let i=-1;i<=1;i++)horn(K,L2,[i*.08,dn+.06,.24],[i*.12,dn+.005,.45],.04*k,[0,.07,0],'#c8b090');}});
 let tp=B,tpos=[0,-.2,-.82];
 for(let i=0;i<6;i++){const T=tp.part('tail'+i,tpos),r=.23-i*.033,d=[0,[-.22,-.2,-.12,-.02,.06,.1][i],-.36];
  T.add(K.tube([[0,0,0],[0,d[1]/2,-.18],d],[r,r-.016,r-.033],12),sc);horn(K,T,[0,r*.7,-.14],[0,r+.17-i*.01,-.34],.055-i*.006,[0,0,.04],hn);
  if(i===5)T.add(K.membrane([[0,d[1],-.33],[-.24,d[1]+.02,-.54],[0,d[1]+.02,-.82],[.24,d[1]+.02,-.54]]),mem);tp=T;tpos=d;}
},
animate(P,s){const t=s.t,a=s.attack,fly=s.fly||0,up=ease(a/.6),hit=ease((a-.6)/.12),bk=ease((a-.85)/.15),k=(x,y)=>(x*up*(1-hit)+y*hit)*(1-bk);
 const fr=1.8+fly*3.2,f=Math.sin(t*fr),am=.18+fly*.5;
 P.body.pos[1]+=Math.sin(t*fr-1.5)*(.03+fly*.1);P.body.rot[0]+=k(-.22,.12)-s.hit*.08-fly*.05;
 mirror((sx,n)=>{P['wing'+n].rot[2]+=sx*(f*am+k(.3,-.1));P['wing'+n].rot[1]+=sx*(.1-fly*.1);P['wtip'+n].rot[2]+=sx*(Math.sin(t*fr-1.1)*am*1.1-.1);
  for(const nm of['f','r']){P['leg'+nm+n].rot[0]+=fly*.8+Math.sin(s.walk+(sx>0?0:3.14)+(nm==='r'?3.14:0))*.35*s.move*(1-fly);P['low'+nm+n].rot[0]+=fly*.5;}});
 for(let i=0;i<4;i++){P['neck'+i].rot[0]+=Math.sin(t*1.4-i*.7)*.045+k(-.14,.2);P['neck'+i].rot[1]+=Math.sin(t*.9-i*.5)*.07*(1-up);}
 P.head.rot[0]+=k(.2,-.55);P.jaw.rot[0]+=Math.sin(t*2)*.05+k(.35,.65);
 for(let i=0;i<6;i++){P['tail'+i].rot[1]+=Math.sin(t*1.8-i*.7)*.17;P['tail'+i].rot[0]+=fly*.05;}}});

R.define('void_titan',{height:3.5,radius:1.1,core:[0,2.25,.55],color:'#b04dff',
build(K,root){const fl={color:'#26123f',rough:.45,crack:'#9b30ff',crackAmt:.55},fl2={color:'#3b1a63',rough:.4,crack:'#d060ff',crackAmt:.4},ar={color:'#17131f',rough:.35,metal:.7,crack:'#8a2cff',crackAmt:.22},v={color:'#efbcff',emissive:1.3};
 const rnd=K.rng(11),B=root.part('body',[0,2.15,0]);
 B.add(K.rock(.55,.16,4,3),{scale:[1,1.05,.75],...fl});
 B.add(K.tube([[0,-.3,0],[0,-.75,-.08],[0,-1.15,-.05]],[.42,.24,.08],14),fl);
 for(let i=0;i<24;i++){const a=rnd()*P2,y=rnd()*1.1-.45;B.add(K.rock(.1+rnd()*.12,.25,i+60,1),{pos:[Math.cos(a)*.45,y,Math.sin(a)*.26-.1],...(i%3?fl:fl2)});}
 const E=B.part('eye',[0,.1,.42]);
 E.add(K.sphere(.23,24),{scale:[1,1,.6],color:'#d890ff',emissive:1.05,crack:'#5a00b0',crackAmt:.7});E.add(K.sphere(.085,14),{pos:[0,0,.125],scale:[.55,1.6,.5],color:'#06000c'});E.glow([0,0,.2],.6,'#8a10ff',.7);
 const Rg=B.part('ring',[0,.1,.43]);Rg.add(K.torus(.32,.055,28),ar);for(let i=0;i<10;i++){const a=i/10*P2,c=Math.cos(a),s=Math.sin(a);horn(K,Rg,[c*.33,s*.33,0],[c*.55,s*.55,.12],.045,[0,0,.06],'#2c2238',{metal:.6});}
 const lid=(n,y,sg)=>{const l=B.part(n,[0,y,.45]);l.add(K.tube([[-.34,0,-.05],[-.18,sg*.11,.1],[0,sg*.13,.14],[.18,sg*.11,.1],[.34,0,-.05]],[.04,.09,.11,.09,.04],10),ar);};lid('lidT',.3,1);lid('lidB',-.1,-1);
 for(let i=0;i<7;i++){const a=(i-3)*.33;horn(K,B,[Math.sin(a)*.42,.42+Math.cos(a)*.12,-.05],[Math.sin(a)*1.05,.6+Math.cos(a)*.75,-.2],.11,[Math.sin(a)*.2,.1,.05],'#1e1230',{crack:'#9b30ff',crackAmt:.4,seg:9});}
 const HL=B.part('halo',[0,.2,-.55]);HL.add(K.torus(1.15,.018,48),v);HL.add(K.torus(.92,.01,40),{color:'#8a3cff',emissive:1});for(let i=0;i<12;i++){const a=i/12*P2;HL.add(K.rock(.05,0,3,0),{pos:[Math.cos(a)*1.15,Math.sin(a)*1.15,0],rot:[0,0,a],scale:[2.2,.6,.6],...v});}
 const arm=(id,base,dirs,r)=>{let p=B,pos=base;dirs.forEach((d,j)=>{const T=p.part(id+'_'+j,pos),r0=r*(1-j*.3),r1=j===2?.008:r*(1-(j+1)*.3),mid=[d[0]*.5+(j%2?-.08:.08),d[1]*.5+.06,d[2]*.5];
   T.add(K.tube([[0,0,0],mid,d],[r0,(r0+r1)/2,r1],12),j?fl2:fl);T.add(K.sphere(r0*.98,10),fl);
   for(let q=1;q<5;q++){const u=q/5,pt=[0,1,2].map(k=>(1-u)*(1-u)*0+2*(1-u)*u*(2*mid[k]-d[k]/2)+u*u*d[k]),rr=r0+(r1-r0)*u;T.add(K.sphere(rr*.3,6),{pos:[pt[0],pt[1],pt[2]+rr*.9],...v});}
   if(j===2)horn(K,T,d,[d[0]+d[0]*.3,d[1]+d[1]*.3,d[2]+.18],.035,[0,0,.08],'#d890ff',{emissive:.7});p=T;pos=d;});};
 mirror((s,n)=>{arm('a'+n,[s*.42,.2,.05],[[s*.55,.12,.05],[s*.35,-.45,.2],[s*.05,-.5,.25]],.2);
  arm('b'+n,[s*.4,-.2,0],[[s*.4,-.45,.1],[s*.3,-.55,0],[s*.45,-.38,.15]],.18);
  arm('c'+n,[s*.18,-.55,.05],[[s*.12,-.5,.12],[s*.18,-.52,-.05],[s*.35,-.3,.22]],.17);
  arm('d'+n,[s*.3,.35,-.25],[[s*.45,.38,-.1],[s*.45,.1,.1],[s*.18,-.38,.25]],.13);});
 [[-1.25,.75,.1],[1.3,.6,0],[-1.5,-.35,-.1],[1.45,-.55,.15],[-.7,1.15,-.1],[.75,1.2,.05]].forEach((q,i)=>{const F=B.part('frag'+i,q);slab(K,F,[0,0,0],[.2,.3,.08],70+i,{...ar,jit:.35});F.add(K.rock(.05,0,2,0),{pos:[0,0,.09],scale:[1,2,.5],...v});});
},
animate(P,s){const t=s.t,a=s.attack,up=ease(a/.6),hit=ease((a-.6)/.15),bk=ease((a-.8)/.2);
 P.body.pos[1]+=Math.sin(t*1.1)*.13;P.body.rot[0]-=s.hit*.06;
 const g=1+up*(1-bk)*.35+Math.sin(t*2)*.03;P.eye.scale=[g,g,g];P.eye.rot[1]+=Math.sin(t*.8)*.25*(1-up);P.ring.rot[2]+=t*.5+up*4;P.halo.rot[2]-=t*.25;
 P.lidT.pos[1]+=up*.08+Math.sin(t*.7)*.02;P.lidB.pos[1]-=up*.08;
 let k=0;for(const id of['a','b','c','d'])mirror((sx,n)=>{k++;for(let j=0;j<3;j++){const q=P[id+n+'_'+j];q.rot[2]+=Math.sin(t*1.5-j*1.1+k)*.16+(id==='a'||id==='d'?sx*(up*(1-hit)*.45-hit*(1-bk)*.25):0);q.rot[0]+=Math.cos(t*1.2-j+k*2)*.12-(id==='a'?(up*.15+hit*(1-bk)*.45):0);}});
 for(let i=0;i<6;i++){const F=P['frag'+i];F.pos[0]+=Math.sin(t*.6+i*2)*.1;F.pos[1]+=Math.sin(t*1.3+i)*.12;F.rot[1]+=t*.6+i;F.rot[0]+=Math.sin(t+i)*.3;}}});
}
