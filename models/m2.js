{ const {mirror,horn,slab,biped,walk,ease,P2,cl,atk,flinch,step,plant}=L;
R.define('stone_sentinel',{height:2.2,radius:.6,core:[0,1.45,.3],color:'#ffab2e',
build(K,root){const a={color:'#8a6a45',rough:.55,metal:.35},b={color:'#3f3128',rough:.6,metal:.3},trim={color:'#d09a45',rough:.35,metal:.9},amb={color:'#ffc050',emissive:1.3};
 const P=biped(root,{hip:1.05,neck:.72,neckZ:.05,sw:.46,sh:.55,upper:.43,ex:.04,hw:.19,thigh:.5,splay:.14,elbow:-.35});
 const oct=(p,pos,rt,rb,h,m,extra={})=>p.add(K.cylinder(rt,rb,h,6),{pos,...m,...extra});
 oct(P.hips,[0,0,0],.2,.14,.18,b);P.hips.add(K.membrane([[0,.04,.2],[-.13,.02,.18],[-.08,-.38,.2],[0,-.52,.21],[.08,-.38,.2],[.13,.02,.18]]),a);
 const T=P.torso;
 oct(T,[0,.17,0],.14,.16,.3,b);oct(T,[0,.5,0],.42,.19,.42,a,{scale:[1,1,.66]});oct(T,[0,.72,0],.24,.4,.1,trim,{scale:[1,1,.66]});
 T.add(K.rock(.12,0,1,0),{pos:[0,.5,.27],scale:[.9,1.2,.6],...amb});T.add(K.torus(.15,.028,6),{pos:[0,.5,.26],rot:[0,0,.52],...trim});T.glow([0,.5,.36],.36,'#ff9a10',.75);
 mirror(s=>{T.add(K.box(.2,.05,.06),{pos:[s*.2,.6,.24],rot:[0,s*.2,s*.45],...trim});T.add(K.tube([[s*.1,.1,-.13],[s*.18,.36,-.24],[s*.14,.66,-.27]],.022,6),amb);T.add(K.box(.17,.42,.07),{pos:[s*.18,.48,-.27],rot:[.1,0,s*.18],...b});});
 const H=P.head;
 oct(H,[0,.08,0],.1,.14,.22,a);H.add(K.membrane([[0,.34,-.02],[0,.18,.13],[0,.18,-.14]]),trim);H.add(K.box(.17,.032,.03),{pos:[0,.085,.115],...amb});H.glow([0,.085,.14],.14,'#ff9a10',.7);
 mirror(s=>{H.add(K.membrane([[s*.11,.14,0],[s*.28,.38,-.06],[s*.13,.02,-.02]]),trim);H.add(K.box(.05,.14,.14),{pos:[s*.12,.04,.05],rot:[0,0,s*.2],...b});});
 mirror((s,n)=>{const A=P['arm'+n],F=P['fore'+n],l=P['leg'+n],sh=P['shin'+n];
  A.add(K.rock(.2,0,2,0),{pos:[s*.08,.07,0],scale:[1.15,1,1],...a});horn(K,A,[s*.14,.18,0],[s*.34,.48,-.05],.07,[0,0,0],'#d09a45',{metal:.9,seg:5});
  oct(A,[s*.02,-.24,0],.09,.075,.36,b);
  F.add(K.sphere(.085,8),amb);oct(F,[0,-.26,0],.13,.09,.42,a);
  const sz=s>0?1:.72,pl=[[0,.18],[.24,.02],[.19,-.34],[0,-.62],[-.19,-.34],[-.24,.02]].map(v=>[s*.14+v[0]*sz,-.2+v[1]*sz]);
  F.add(K.membrane([[s*.14,-.3,.21],...pl.map(v=>[v[0],v[1],.14]),[pl[0][0],pl[0][1],.14]]),a);
  F.add(K.tube([...pl,pl[0]].map(v=>[v[0],v[1],.14]),.026,6),trim);F.add(K.rock(.06,0,3,0),{pos:[s*.14,-.3,.2],...amb});F.glow([s*.14,-.3,.24],.14,'#ff9a10',.5);
  F.add(K.box(.14,.14,.14),{pos:[0,-.54,0],...b});
  l.add(K.sphere(.085,8),b);oct(l,[0,-.24,0],.13,.08,.42,a);
  sh.add(K.sphere(.075,8),amb);sh.add(K.rock(.09,0,4,0),{pos:[0,0,.09],...trim});oct(sh,[0,-.28,0],.09,.15,.46,a);sh.add(K.box(.22,.1,.36),{pos:[0,-.49,.07],...b});sh.add(K.box(.24,.05,.1),{pos:[0,-.47,.24],...trim});});
 const F=P.foreR;
 F.add(K.cylinder(.03,.03,.8,8),{pos:[0,-.54,.25],rot:[1.57,0,0],...b});F.add(K.box(.22,.38,.22),{pos:[0,-.54,.72],...a});
 for(const y of[-.19,.19])F.add(K.box(.25,.04,.25),{pos:[0,-.54+y,.72],...trim});F.add(K.box(.232,.1,.1),{pos:[0,-.54,.72],...amb});
},
animate(P,s){walk(P,s,'hammer',{h:2.2,hip:1.05,thigh:.5,ankle:.06,heavy:.8});const g=s.attack?0:1;P.armL.rot[0]+=.05*g;P.foreL.rot[0]+=.2*g;P.armL.rot[1]-=.35*g;}});

R.define('shadow_wraith',{height:2.0,radius:.5,core:[0,1.4,.15],color:'#a24bff',
build(K,root){const cl={color:'#171022',rough:.95},cl2={color:'#2b1745',rough:.9},v={color:'#d79bff',emissive:1.3},bn={color:'#3a2458',rough:.6,crack:'#9a3cff',crackAmt:.4};
 const rnd=K.rng(7),B=root.part('body',[0,1.3,0]);
 B.add(K.tube([[0,-.3,-.05],[0,0,0],[0,.22,.02],[0,.36,0]],[.07,.13,.2,.08],14),{scale:[1,1,.7],...bn});
 for(let i=0;i<4;i++)mirror(s=>B.add(K.tube([[s*.02,.22-i*.08,.13],[s*.11,.25-i*.08,.11],[s*.16-s*i*.015,.23-i*.08,0]],[.018,.015,.006],5),{color:'#6a3aa0',emissive:.4}));
 B.add(K.sphere(.06),{pos:[0,.14,.14],...v});B.glow([0,.14,.2],.3,'#8a20ff',.8);
 const H=B.part('head',[0,.5,.05]);
 H.add(K.lathe([[.14,-.14],[.165,-.02],[.15,.1],[.08,.18],[.002,.25]],16),{pos:[0,0,-.04],...cl2});
 H.add(K.sphere(.095,14),{pos:[0,-.01,.045],scale:[.85,1.1,.75],color:'#050208'});
 mirror(s=>{H.add(K.sphere(.027,8),{pos:[s*.038,.012,.12],scale:[1.4,.5,.6],rot:[0,0,s*.45],...v});H.glow([s*.038,.012,.14],.09,'#b050ff',1);
  horn(K,H,[s*.11,.1,-.02],[s*.24,.42,-.1],.045,[s*.09,0,0],'#2a1840');});
 for(let i=-2;i<=2;i++)H.add(K.tube([[i*.018,-.055,.11],[i*.02,-.1-(i&1)*.02,.1]],[.008,.001],4),v);
 const tails=(name,n,r,y,len,col)=>{for(let j=0;j<n;j++){const an=j/n*P2,c=Math.cos(an),sn=Math.sin(an),t=B.part(name+j,[c*r,y,sn*r*.7]),ln=len*(.7+rnd()*.5),w=.075,tx=-sn*w,tz=c*w;
   t.add(K.membrane([[-tx,0,-tz],[tx,0,tz],[tx*.9+c*.06,-ln*.5,tz*.9+sn*.05],[c*.1,-ln,sn*.06-.12],[c*.05,-ln*.65,sn*.05-.05],[-tx*.6+c*.04,-ln*.82,-tz*.6-.06],[-tx+c*.05,-ln*.4,-tz+sn*.04]]),col);}};
 tails('ta',9,.12,-.02,.95,cl);tails('tb',7,.09,-.18,.75,cl2);
 mirror((s,n)=>{const W=B.part('wing'+n,[s*.14,.25,-.12]),O=W.part('wtip'+n,[s*.55,.32,-.08]);
  W.add(K.tube([[0,0,0],[s*.28,.24,-.05],[s*.55,.32,-.08]],[.045,.032,.026],7),bn);
  W.add(K.membrane([[s*.02,-.03,0],[s*.28,.24,-.05],[s*.55,.32,-.08],[s*.5,-.2,-.1],[s*.36,-.05,-.07],[s*.28,-.42,-.08],[s*.17,-.14,-.05],[s*.06,-.32,-.03]]),cl2);
  horn(K,O,[0,0,0],[s*.04,.26,0],.026,[s*.03,0,0],'#b070ff',{emissive:.6});
  const tips=[[s*.72,.12,-.05],[s*.62,-.38,-.06],[s*.36,-.68,-.08],[s*.08,-.66,-.06]];
  for(const t of tips)O.add(K.tube([[0,0,0],[t[0]*.55,t[1]*.45+.08,t[2]],t],[.022,.013,.002],5),bn);
  O.add(K.membrane([[0,0,0],tips[0],[s*.5,-.08,-.06],tips[1],[s*.33,-.3,-.07],tips[2],[s*.14,-.34,-.06],tips[3],[-s*.05,-.52,-.02]]),cl);
  const A=B.part('arm'+n,[s*.2,.28,.02],[-.2,0,s*.3]),F=A.part('fore'+n,[s*.03,-.3,0],[-.8,0,0]);
  A.add(K.tube([[0,0,0],[s*.03,-.15,0],[s*.03,-.3,0]],[.05,.034,.028],8),bn);A.add(K.membrane([[-s*.02,.04,0],[s*.1,-.05,-.04],[s*.08,-.42,-.08],[s*.02,-.24,-.03]]),cl);
  F.add(K.tube([[0,0,0],[0,-.16,0],[0,-.32,0]],[.03,.028,.018],8),bn);F.add(K.sphere(.038,8),{pos:[0,-.34,0],...v});F.glow([0,-.36,0],.16,'#8a20ff',.8);
  for(let i=-1;i<=2;i++)horn(K,F,[i*.02,-.35,0],[i*.06,-.52,.05],.013,[0,0,.05],'#c890ff',{emissive:.5});});
},
animate(P,s){const t=s.t,m=s.move,A=atk(s.attack),F=atk(s.attack,.06),{o,w}=flinch(s.hit),br=Math.sin(t*2.2),sw=Math.sin(t*1.1);
 P.body.pos[0]+=sw*.07+w*.06;P.body.pos[1]+=br*.08+Math.sin(t*4.4)*.012+A.k(.16,-.2)-o*.08;P.body.pos[2]+=A.k(-.22,.42)-o*.25;
 P.body.rot[0]+=.22*m+br*.025+A.k(-.3,.55)+A.imp*.1-o*.55;P.body.rot[1]+=w*.35;P.body.rot[2]+=-sw*.06+w*.12;
 P.head.rot[0]+=-.12*m-Math.sin(t*2.2-.8)*.06+A.k(.22,-.35)-o*.35+w*.2;P.head.rot[1]+=Math.sin(t*.7)*.2*(1-A.up*(1-A.back));P.head.rot[2]+=w*.25;
 const fr=2.6,f=Math.sin(t*fr+m*Math.sin(t*1.3)),f2=Math.sin(t*fr-1.1+m*Math.sin(t*1.3));
 mirror((sx,n)=>{P['wing'+n].rot[1]+=sx*(f*.35-.1+m*.25+F.k(-.3,.55));P['wing'+n].rot[2]+=sx*(f*.16+F.k(.38,-.38)+o*.3);P['wtip'+n].rot[1]+=sx*(f2*.45+F.k(-.3,.4)+w*.3);
  P['arm'+n].rot[0]+=A.k(-2.1,-1.05)+A.imp*.15+Math.sin(t*1.7+sx)*.1+m*.25-o*.5;P['arm'+n].rot[2]+=sx*(Math.sin(t*1.3+sx*2)*.08+A.k(.55,-.4)+o*.45);
  P['fore'+n].rot[0]+=Math.sin(t*1.7+sx-1)*.15+F.k(-.7,.55)-o*.3+w*.25;});
 /* cloth trails behind the motion and whips after the strike */
 for(const[nm,c]of[['ta',9],['tb',7]])for(let j=0;j<c;j++){P[nm+j].rot[0]+=Math.sin(t*3+j)*.12+Math.sin(t*2.2-1.4)*.08+.4*m+F.k(-.25,.5)-o*.45+w*.2;P[nm+j].rot[2]+=Math.cos(t*2.3+j*1.7)*.1-Math.sin(t*1.1-1)*.1+w*.15;}}});

R.define('arcane_mage',{height:2.0,radius:.45,core:[0,1.35,.2],color:'#c05cff',
build(K,root){const r1={color:'#241446',rough:.85},r2={color:'#3a1f6e',rough:.8},gold={color:'#c99a48',rough:.3,metal:.9},v={color:'#e0a8ff',emissive:1.3};
 const B=root.part('body',[0,1.15,0]);
 B.add(K.lathe([[.34,-.85],[.3,-.68],[.21,-.35],[.15,0],[.18,.22],[.2,.36],[.09,.46]],20),{scale:[1,1,.75],...r1});
 for(let i=0;i<14;i++){const a=i/14*P2,c=Math.cos(a),s=Math.sin(a);B.add(K.membrane([[c*.3-s*.07,-.76,s*.23+c*.05],[c*.3+s*.07,-.76,s*.23-c*.05],[c*.38,-1.0-(i%3)*.05,s*.29]]),i%2?r2:r1);}
 for(const[y,r]of[[-.66,.3],[-.35,.215],[-.02,.155]])B.add(K.torus(r,.012,28),{pos:[0,y,0],rot:[1.57,0,0],scale:[1,.75,1],...gold});
 mirror(s=>{B.add(K.membrane([[s*.02,-.02,.14],[s*.14,-.04,.12],[s*.22,-.72,.2],[s*.05,-.66,.25]]),r2);B.add(K.tube([[s*.02,-.02,.145],[s*.05,-.66,.257]],.009,5),gold);
  B.add(K.lathe([[.15,-.04],[.12,.03],[.06,.07],[.001,.09]],10),{pos:[s*.21,.36,0],rot:[0,0,-s*.45],...r2});horn(K,B,[s*.27,.38,0],[s*.42,.6,-.04],.035,[s*.03,0,0],'#c99a48',{metal:.9});});
 B.add(K.rock(.055,0,2,0),{pos:[0,.25,.15],...v});B.add(K.torus(.085,.012,8),{pos:[0,.25,.145],...gold});B.glow([0,.25,.2],.18,'#a040ff',.7);
 for(let i=0;i<5;i++)B.add(K.box(.025,.05,.008),{pos:[(i-2)*.05,-.52,.25],rot:[0,0,i],...v});
 const H=B.part('head',[0,.56,.02]);
 H.add(K.lathe([[.15,-.13],[.16,.02],[.13,.12],[.07,.22],[.002,.34]],16),{pos:[0,0,-.035],...r2});
 H.add(K.sphere(.095),{pos:[0,-.015,.045],scale:[.85,1,.8],color:'#06030c'});H.add(K.tube([[-.11,-.09,.06],[-.11,.07,.09],[0,.17,.1],[.11,.07,.09],[.11,-.09,.06]],.014,6),gold);
 mirror(s=>{H.add(K.sphere(.019,8),{pos:[s*.034,0,.118],scale:[1.3,.6,.6],...v});H.glow([s*.034,0,.13],.06,'#b050ff',1);});
 mirror((s,n)=>{const A=B.part('arm'+n,[s*.2,.3,0],[-.45,0,s*.45]),F=A.part('fore'+n,[s*.02,-.27,0],[-1.0,0,0]);
  A.add(K.tube([[0,0,0],[s*.01,-.14,0],[s*.02,-.27,0]],[.075,.065,.07],10),r2);
  F.add(K.tube([[0,0,0],[0,-.13,0],[0,-.25,0]],[.065,.075,.11],12),r1);F.add(K.torus(.11,.012,16),{pos:[0,-.25,0],rot:[1.57,0,0],...gold});
  F.add(K.membrane([[0,-.02,-.05],[0,-.26,-.11],[0,-.55,-.2],[0,-.2,-.13]]),r2);
  F.add(K.rock(.04,.1,5,1),{pos:[0,-.3,0],scale:[1,1.2,.6],color:'#8d7a9c'});
  for(let i=-1;i<=2;i++)F.add(K.tube([[i*.022,-.33,0],[i*.04,-.39,.02],[i*.047,-.43,.045]],[.011,.008,.002],5),{color:'#8d7a9c'});
  F.glow([0,-.4,.05],.12,'#a040ff',.7);});
 const O=B.part('orb',[0,.02,.5]);O.add(K.sphere(.085),{...v,crack:'#ffffff',crackAmt:.6});O.glow([0,0,0],.34,'#8a20ff',.85);
 const Rg=O.part('ring',[0,0,0],[1.2,0,0]);Rg.add(K.torus(.15,.007,30),gold);for(let i=0;i<4;i++)Rg.add(K.rock(.02,0,3,0),{pos:[Math.cos(i*1.57)*.15,Math.sin(i*1.57)*.15,0],...v});
},
animate(P,s){const t=s.t,m=s.move,A=atk(s.attack),F=atk(s.attack,.06),{o,w}=flinch(s.hit),br=Math.sin(t*1.9),sw=Math.sin(t*.95),on=A.up*(1-A.back);
 P.body.pos[0]+=sw*.05+w*.05;P.body.pos[1]+=br*.065+A.k(.14,-.08)-o*.07;P.body.pos[2]+=A.k(-.12,.24)-o*.22;
 P.body.rot[0]+=.18*m+br*.015+A.k(-.2,.34)+A.imp*.08-o*.45;P.body.rot[1]+=A.k(-.35,.15)+w*.3;P.body.rot[2]+=-sw*.04+w*.1;
 P.head.rot[0]+=-.1*m-Math.sin(t*1.9-.9)*.05+A.k(.12,-.28)-o*.4+w*.2;P.head.rot[1]+=Math.sin(t*.6)*.18*(1-on)+A.k(.25,-.1);P.head.rot[2]+=w*.2;
 mirror((sx,n)=>{const ar=P['arm'+n],fo=P['fore'+n];
  ar.rot[0]+=Math.sin(t*1.9+sx-.7)*.09+m*.3+A.k(-.75,-1.25)+A.imp*.2-o*.55;ar.rot[2]+=sx*(br*.04+A.k(.6,-.15)+o*.35);
  fo.rot[0]+=Math.sin(t*1.9+sx-1.6)*.1+F.k(-.55,.75)-o*.35+w*.3;});
 const charge=on*(1-A.hit),g=1+charge*1.6+A.imp*.5;P.orb.scale=[g,g,g];
 P.orb.pos[0]+=Math.sin(t*1.3)*.04*(1-on);P.orb.pos[1]+=Math.sin(t*3)*.03+A.k(.34,.02);P.orb.pos[2]+=A.k(-.12,.55)-o*.15;
 P.ring.rot[1]+=t*3+A.up*5;P.ring.rot[2]+=t*1.3+A.hit*3;}});

R.define('plague_beast',{height:1.35,radius:.65,core:[0,.85,.35],color:'#7dff3a',
build(K,root){const sk={color:'#3c4a26',rough:.75,crack:'#63d61c',crackAmt:.28},dk={color:'#27301b',rough:.85},sac={color:'#8cff2e',emissive:.85,rough:.25,crack:'#e8ff90',crackAmt:.7},cl={color:'#c4bf8a',rough:.4};
 const B=root.part('body',[0,.72,0]);
 B.add(K.tube([[0,-.05,-.52],[0,.06,-.3],[0,.2,0],[0,.14,.24],[0,0,.42]],[.12,.23,.35,.3,.17],18),sk);
 const rnd=K.rng(5);for(const[x,y,z,r]of[[-.2,.46,-.02,.17],[-.31,.32,.18,.11],[.14,.5,.08,.1],[.27,.3,-.22,.13],[-.05,.45,-.27,.09],[.3,.15,.16,.075],[-.3,.1,-.2,.09]]){
  B.add(K.rock(r,.14,Math.round(r*999),2),{pos:[x,y,z],...sac});B.add(K.torus(r*.82,r*.2,12),{pos:[x*.93,y-r*.45,z],rot:[1.57,0,0],...dk});B.glow([x*1.15,y+r*.3,z],r*1.7,'#55ff10',.3);}
 for(let i=0;i<7;i++)horn(K,B,[0,.34+Math.sin(i/6*3.14)*.18,-.4+i*.12],[rnd()*.1-.05,.55+Math.sin(i/6*3.14)*.25,-.52+i*.12],.045,[0,0,.04],'#1f2416');
 mirror(s=>{for(let i=0;i<3;i++)B.add(K.tube([[s*.2,.25-i*.03,.2-i*.2],[s*.34,.05,.2-i*.2],[s*.2,-.1,.24-i*.2]],[.04,.035,.02],7),dk);});
 const H=B.part('head',[0,.04,.5]);
 H.add(K.rock(.2,.14,8,2),{pos:[0,.03,.05],scale:[1.1,.8,1.05],...sk});H.add(K.rock(.12,.14,9,1),{pos:[0,.01,.23],scale:[1.15,.6,1],...sk});
 slab(K,H,[0,.14,.12],[.2,.06,.11],12,dk);
 mirror(s=>{for(const[x,y,z,r]of[[.1,.1,.22,.028],[.16,.07,.16,.019]])if(s>0||r>.02){H.add(K.sphere(r,8),{pos:[s*x,y,z],color:'#f4ff60',emissive:1.4});H.glow([s*x,y,z+.02],r*3,'#aaff20',.8);}
  for(let i=0;i<4;i++)horn(K,H,[s*(.03+i*.038),-.035,.34-i*.045],[s*(.035+i*.042),-.13+(i%2)*.03,.35-i*.045],.018,[0,0,.015],'#d8d4a0');
  horn(K,H,[s*.17,.1,0],[s*.38,.25,-.15],.06,[s*.02,.08,0],'#2a2f1c');});
 const J=H.part('jaw',[0,-.07,.02],[.2,0,0]);
 J.add(K.tube([[0,-.03,0],[0,-.09,.16],[0,-.08,.31]],[.14,.12,.07],10),{scale:[1.25,.7,1],...sk});
 mirror(s=>{for(let i=0;i<4;i++)horn(K,J,[s*(.04+i*.036),-.06,.33-i*.05],[s*(.045+i*.04),.045-(i?.02:-.02),.34-i*.05],.02,[0,0,.012],'#d8d4a0');});
 J.add(K.tube([[0,-.05,.05],[0,-.04,.22],[.03,-.09,.38],[.02,-.22,.44]],[.05,.042,.028,.004],7),{color:'#7ab82a',emissive:.4});
 for(const[n,x,z,k]of[['FL',.29,.28,1.2],['FR',-.29,.28,1],['BL',.24,-.36,.9],['BR',-.24,-.36,.95]]){const s=Math.sign(x),f=z>0,A=B.part('leg'+n,[x,.02,z]),F=A.part('low'+n,[s*.08,-.32,f?-.02:.05]);
  A.add(K.tube([[-s*.05,.06,0],[s*.06,-.12,f?-.03:.08],[s*.08,-.32,f?-.02:.05]],[.14*k,.11*k,.07*k],10),sk);
  F.add(K.tube([[0,0,0],[s*.01,-.17,f?.05:-.1],[0,-.34,.04]],[.075*k,.07*k,.05*k],9),sk);F.add(K.rock(.085*k,.14,13,1),{pos:[0,-.36,.08],scale:[1.1,.6,1.2],...dk});
  for(let i=-1;i<=1;i++)horn(K,F,[i*.055,-.36,.15],[i*.09,-.4,.3],.027*k,[0,.04,0],'#c4bf8a');
  if(n==='FL')for(let i=0;i<3;i++)F.add(K.rock(.05-i*.008,.15,20+i,1),{pos:[.07,-.04-i*.09,0],...sac});}
 let prev=B,pp=[0,-.04,-.52];
 for(let i=0;i<4;i++){const T=prev.part('tail'+i,pp),r=.11-i*.022;T.add(K.tube([[0,0,0],[0,i<2?.01:.04,-.11],[0,i<2?0:.08,-.22]],[r,r*.88,r*.76],9),sk);horn(K,T,[0,r*.6,-.1],[0,r+.12,-.2],.028,[0,0,0],'#1f2416');
  if(i===3){T.add(K.rock(.08,.16,31,1),{pos:[0,.11,-.25],...sac});T.glow([0,.11,-.25],.16,'#55ff10',.6);}prev=T;pp=[0,i<2?0:.08,-.22];}
},
animate(P,s){const t=s.t,m=s.move,A=atk(s.attack),F=atk(s.attack,.05),{o,w}=flinch(s.hit),u=s.walk/P2,br=Math.sin(t*2.2),sw=Math.sin(u*P2)*m;
 const g=1+br*.03*(1-m*.5);P.body.scale=[g,g,1];
 P.body.pos[0]+=sw*.04+w*.05;P.body.pos[1]+=-.035*m+Math.cos(u*P2*2)*.03*m+br*.008+A.k(-.15,.1)+A.imp*.05-o*.08;P.body.pos[2]+=A.k(-.2,.42)-o*.2;
 P.body.rot[0]+=Math.sin(u*P2*2-.8)*.045*m+A.k(.2,-.18)+A.imp*.09-o*.22+w*.07;P.body.rot[1]+=Math.cos(u*P2)*.09*m+w*.15;P.body.rot[2]+=sw*.07+w*.1;
 for(const[n,x,z,ph]of[['FL',.29,.28,0],['BR',-.24,-.36,.04],['FR',-.29,.28,.5],['BL',.24,-.36,.54]]){
  const f=z>0,kz=f?-.02:.05,[dz,dy]=step(u+ph,.54,.46*m,.13*m);
  const az=f?A.k(-.04,.5):A.k(-.06,.08), ay=f?Math.sin(Math.PI*cl((s.attack-.45)/.27))*.3:0;
  const L=P['leg'+n];L.rot[2]-=P.body.rot[2];
  plant(P.body,L,P['low'+n],[.02,z],[-.32,kz],[-.36,.08],[-.66+dy+ay,z+kz+.08+dz+az-(f?0:o*.1)],f?-1:1);}
 P.head.rot[1]+=Math.sin(t*.9)*.2*(1-A.up*(1-A.back))-Math.cos(u*P2)*.1*m+w*.3;P.head.rot[0]+=-Math.sin(u*P2*2-1.6)*.06*m+br*.03+F.k(-.38,.22)+A.imp*.12-o*.35;P.head.rot[2]+=w*.2;
 P.jaw.rot[0]+=.08+Math.sin(t*4)*.06+A.k(.75,-.12)+A.imp*.25+o*.45;
 for(let i=0;i<4;i++){P['tail'+i].rot[1]+=Math.sin(t*2-i*.9)*.16+Math.sin(u*P2-i*.8-1)*.2*m+w*.25;P['tail'+i].rot[0]+=Math.sin(u*P2*2-i*.8)*.08*m+F.k(.18,-.14)+o*.15;}}});
}
