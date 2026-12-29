/* Ember Wisp, Rift Crawler, Grave Priest, Frost Herald */
{ const {mirror,horn}=L;
R.define('ember_wisp',{height:.8,radius:.26,core:[0,.42,0],color:'#ffb43a',
build(K,root){const c=root.part('core',[0,.42,0]);
 c.add(K.sphere(.13,16),{color:'#ffd060',emissive:1.4});c.add(K.rock(.17,.35,7,1),{scale:[1,1.05,1],color:'#2a1208',rough:.9,crack:'#ff7a10',crackAmt:1});
 mirror(s=>{c.add(K.sphere(.03,8),{pos:[s*.055,.03,.16],scale:[1,.6,.5],color:'#fff8d0',emissive:1.5});horn(K,c,[s*.08,.11,0],[s*.19,.33,-.06],.045,[s*.02,0,0],'#3a1a0c',{crack:'#ff8a10',crackAmt:.7});});
 c.glow([0,0,0],.5,'#ff7a10',.8);c.glow([0,.2,-.04],.24,'#ff4a08',.7);
 const ring=c.part('ring',[0,0,0]);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;ring.add(K.rock(.05,.4,20+i,0),{pos:[Math.cos(a)*.3,Math.sin(a*2)*.05,Math.sin(a)*.3],scale:[1,1.5,1],color:'#3a1a0c',rough:.8,crack:'#ffa020',crackAmt:.9});}
 for(let i=0;i<3;i++){const t=c.part('tail'+i,[(i-1)*.07,-.1,-.03]);t.add(K.tube([[0,0,0],[(i-1)*.03,-.12,-.03],[(i-1)*.01,-.22,-.09],[(i-1)*.05,-.3,-.13]],[.055,.035,.018,.002],7),{color:'#ff7a18',emissive:1.1});}},
animate(P,s){const beat=Math.sin(s.t*9);P.core.pos[1]+=Math.sin(s.t*4)*.05;const g=1+beat*.05+s.attack*.4;P.core.scale=[g,g,g];
 P.ring.rot[1]+=s.t*2.6;P.ring.rot[2]+=Math.sin(s.t*1.4)*.25;
 for(let i=0;i<3;i++){P['tail'+i].rot[0]+=s.move*.7+Math.sin(s.t*11+i*2)*.3;P['tail'+i].rot[2]+=Math.cos(s.t*8+i)*.2;}}});

R.define('rift_crawler',{height:.75,radius:.4,core:[0,.38,.1],color:'#7dff3a',
build(K,root){const shell={color:'#191424',rough:.45,metal:.4,crack:'#8a40ff',crackAmt:.35},leg={color:'#241a30',rough:.5,metal:.35},eye={color:'#b8ff60',emissive:1.5};
 const B=root.part('body',[0,.36,0]);
 B.add(K.rock(.17,.14,3,2),{scale:[1,.75,1.15],...shell});
 const A=B.part('abdomen',[0,.04,-.18]);A.add(K.sphere(.23,18),{pos:[0,.05,-.14],scale:[1,.85,1.2],...shell});
 for(let i=0;i<4;i++)horn(K,A,[0,.2-i*.012,-.02-i*.09],[0,.38-i*.03,-.1-i*.11],.035,[0,0,.02],'#4a2a70');
 A.add(K.sphere(.07,10),{pos:[0,.17,-.27],scale:[1,.5,1.3],color:'#8cff40',emissive:1.1});A.glow([0,.24,-.27],.2,'#60ff20',.5);
 const H=B.part('head',[0,.02,.2]);H.add(K.rock(.11,.12,9,2),{scale:[1.1,.8,1],...shell});
 for(const[x,y,r]of[[.04,.045,.028],[.085,.02,.018],[.025,.08,.014]])mirror(s=>H.add(K.sphere(r,8),{pos:[s*x,y,.095],...eye}));
 H.glow([0,.05,.13],.12,'#80ff30',.55);
 mirror(s=>horn(K,H,[s*.055,-.04,.08],[s*.02,-.16,.21],.032,[s*.06,0,.02],'#d8c8a8',{rough:.4}));
 mirror((s,n)=>{for(let i=0;i<4;i++){const l=B.part('leg'+n+i,[s*.13,0,.13-i*.09]),z=(1.5-i)*.17;
   l.add(K.tube([[0,0,0],[s*.19,.19,z*.55],[s*.37,.04,z*1.1],[s*.45,-.34,z*1.35]],[.04,.032,.022,.004],7),leg);l.add(K.sphere(.034,6),{pos:[s*.19,.19,z*.55],...shell});}});},
animate(P,s){const a=s.attack,lunge=a?Math.sin(Math.PI*L.cl((a-.3)/.55)):0,rear=a?L.ease(a/.35)*(1-L.ease((a-.35)/.2)):0;
 P.body.pos[1]+=Math.abs(Math.sin(s.walk*2))*.018*s.move+Math.sin(s.t*2)*.008-rear*.05;P.body.rot[0]+=-rear*.45+lunge*.2;
 P.abdomen.rot[0]+=Math.sin(s.t*2.2)*.07+rear*.3;P.head.rot[1]+=Math.sin(s.t*1.3)*.15*(1-a);P.head.rot[0]+=lunge*.3+s.hit*.4;
 for(const[n,x]of[['L',1],['R',-1]])for(let i=0;i<4;i++){const ph=s.walk*2+(i%2?Math.PI:0)+(x>0?0:Math.PI),l=P['leg'+n+i];
   l.rot[1]+=Math.sin(ph)*.3*s.move;l.rot[2]+=x*Math.max(0,Math.cos(ph))*.25*s.move;
   if(i===0){l.rot[2]+=x*(rear*.8+lunge*.3);l.rot[1]-=x*lunge*.4;}}}});

R.define('grave_priest',{height:1.85,radius:.42,core:[0,1.2,.12],color:'#5dffa8',
build(K,root){const robe={color:'#14241e',rough:.95},trim={color:'#8a7a40',rough:.4,metal:.8},bone={color:'#b5ae90',rough:.6},soul={color:'#7dffbe',emissive:1.4};
 const B=root.part('body',[0,0,0]);
 B.add(K.lathe([[.34,.12],[.27,.4],[.17,.8],[.15,1.02],[.21,1.28],[.13,1.42],[.05,1.46]],18),robe);
 for(let i=0;i<10;i++){const a=i/10*6.283,r=.33;B.add(K.membrane([[Math.cos(a)*r,.16,Math.sin(a)*r],[Math.cos(a+.6)*r,.16,Math.sin(a+.6)*r],[Math.cos(a+.3)*(r+.03),-.02+(i%3)*.05,Math.sin(a+.3)*(r+.03)]]),robe);}
 B.add(K.torus(.17,.022,20),{pos:[0,.94,0],rot:[1.5708,0,0],...trim});B.add(K.torus(.19,.028,20),{pos:[0,1.31,0],rot:[1.5708,0,0],...trim});
 B.add(K.sphere(.06,10),{pos:[0,1.19,.19],...soul});B.add(K.torus(.085,.018,14),{pos:[0,1.19,.18],...trim});B.glow([0,1.19,.26],.22,'#30ff90',.6);
 const H=B.part('head',[0,1.52,.02]);
 H.add(K.sphere(.11,16),{pos:[0,.04,.02],scale:[.9,1.05,1],...bone});
 mirror(s=>{H.add(K.sphere(.026,8),{pos:[s*.04,.055,.115],color:'#050505'});H.add(K.sphere(.012,6),{pos:[s*.04,.053,.133],...soul});H.glow([s*.04,.053,.14],.05,'#40ffa0',.8);});
 H.add(K.membrane([[0,.28,.02],[-.17,.13,.09],[-.19,-.12,.03],[-.1,-.17,-.1],[0,-.05,-.19],[.1,-.17,-.1],[.19,-.12,.03],[.17,.13,.09]]),robe);
 for(let i=-2;i<=2;i++)horn(K,H,[i*.06,.2-Math.abs(i)*.025,-.02],[i*.11,.4-Math.abs(i)*.06,-.04],.022,[0,0,0],'#b09850',{metal:.8});
 mirror((s,n)=>{const A=B.part('arm'+n,[s*.2,1.3,0],[0,0,s*.25]);
  A.add(K.tube([[0,0,0],[s*.08,-.22,.03],[s*.11,-.42,.12]],[.075,.06,.085],10),robe);
  for(let i=-1;i<=1;i++)A.add(K.tube([[s*.11+i*.02,-.43,.14],[s*.11+i*.03,-.49,.19],[s*.11+i*.032,-.54,.19]],[.012,.008,.003],5),bone);
  if(s<0){const st=A.part('staff',[s*.12,-.47,.17],[0,0,-s*.25]);st.add(K.tube([[0,-.75,0],[.01,0,0],[-.01,.45,0],[0,.72,0]],[.018,.025,.022,.026],8),{color:'#2a1c12',rough:.8});
   st.add(K.sphere(.085,12),{pos:[0,.86,0],...soul});st.add(K.torus(.13,.018,20,4.4),{pos:[0,.86,0],rot:[0,0,-.63],...trim});st.glow([0,.86,0],.34,'#30ff90',.75);}
  else A.glow([s*.11,-.5,.18],.16,'#40ffa0',.6);});},
animate(P,s){const a=s.attack,cast=a?Math.sin(Math.PI*L.cl(a)):0;
 P.body.pos[1]+=Math.sin(s.t*1.7)*.05+.03;P.body.rot[0]+=s.move*.1-s.hit*.25;P.body.rot[2]+=Math.sin(s.t*.9)*.03;
 P.head.rot[1]+=Math.sin(s.t*.8)*.2*(1-cast);P.head.rot[0]+=-cast*.25+s.hit*.3;
 P.armL.rot[0]+=-cast*2+Math.sin(s.t*1.4)*.06;P.armR.rot[0]+=-cast*1.3+Math.sin(s.t*1.4+2)*.05;P.staff.rot[0]+=cast*1.2;}});

R.define('frost_herald',{height:2.1,radius:.52,core:[0,1.35,.22],color:'#9fe8ff',
build(K,root){const ice={color:'#7fbfd8',rough:.15,metal:.45,crack:'#d8fbff',crackAmt:.4},dark={color:'#1a2a44',rough:.55,metal:.5},glow={color:'#d8fbff',emissive:1.3};
 const B=root.part('body',[0,0,0]);
 for(let i=0;i<7;i++){const a=i/7*6.283;horn(K,B,[Math.cos(a)*.14,.82,Math.sin(a)*.14],[Math.cos(a)*.3,.14+(i%3)*.12,Math.sin(a)*.3],.09,[0,.05,0],'#6fb0d0',{rough:.15,metal:.4,seg:5});}
 B.add(K.lathe([[.1,.55],[.19,.85],[.15,1.02],[.3,1.34],[.28,1.54],[.11,1.62]],7),dark);
 B.add(K.rock(.12,0,4,0),{pos:[0,1.35,.25],scale:[.85,1.3,.6],...glow});B.add(K.torus(.15,.025,6),{pos:[0,1.35,.24],...ice});B.glow([0,1.35,.33],.34,'#60d0ff',.7);
 const H=B.part('head',[0,1.7,.02]);
 H.add(K.rock(.13,.06,11,1),{pos:[0,.06,0],scale:[.9,1.15,.95],...dark});mirror(s=>{H.add(K.box(.06,.022,.02),{pos:[s*.05,.08,.125],rot:[0,0,s*.25],...glow});H.glow([s*.05,.08,.14],.07,'#80e0ff',.8);});
 for(let i=-2;i<=2;i++)horn(K,H,[i*.055,.17,0],[i*.13,.46-Math.abs(i)*.08,-.05],.036,[0,0,0],'#cdf4ff',{rough:.1,metal:.3,seg:5});
 mirror((s,n)=>{const A=B.part('arm'+n,[s*.36,1.48,0],[0,0,s*.3]);
  A.add(K.rock(.17,.1,30+s,0),{pos:[s*.04,.04,0],scale:[1.2,1,1],...ice});
  for(let i=0;i<3;i++)horn(K,A,[s*(.07+i*.03),.11,-.06+i*.06],[s*(.2+i*.08),.44-i*.05,-.1+i*.08],.05,[0,0,0],'#cdf4ff',{rough:.1,metal:.3,seg:5});
  A.add(K.tube([[0,0,0],[s*.07,-.25,0],[s*.09,-.46,.07]],[.075,.055,.065],7),dark);A.add(K.rock(.11,.12,40+s,0),{pos:[s*.1,-.56,.1],scale:[.9,1.3,.9],...ice});
  for(let i=-1;i<=1;i++)horn(K,A,[s*.1+i*.05,-.62,.13],[s*.1+i*.08,-.84,.2],.028,[0,0,.04],'#cdf4ff',{rough:.1,metal:.3,seg:5});});
 const O=B.part('shards',[0,1.25,0]);for(let i=0;i<5;i++){const a=i/5*6.283;O.add(K.rock(.07,.2,50+i,0),{pos:[Math.cos(a)*.72,Math.sin(a*2)*.12,Math.sin(a)*.72],scale:[.6,2,.6],...ice});}},
animate(P,s){const a=s.attack,up=a?L.ease(a/.55)*(1-L.ease((a-.7)/.25)):0,strike=a?L.ease((a-.6)/.12)*(1-L.ease((a-.85)/.15)):0;
 P.body.pos[1]+=Math.sin(s.t*1.5)*.06+.04;P.body.rot[0]+=s.move*.12-s.hit*.2+strike*.2;
 P.head.rot[1]+=Math.sin(s.t*.6)*.15*(1-up);P.shards.rot[1]+=s.t*1.1+up*2;
 for(const[n,x]of[['L',1],['R',-1]]){P['arm'+n].rot[0]+=-up*1.9+strike*.9+Math.sin(s.t*1.2+x)*.07;P['arm'+n].rot[2]+=x*up*.35;}}}); }
