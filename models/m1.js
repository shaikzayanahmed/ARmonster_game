{ const {mirror,horn,slab,biped,walk,ease}=L;
R.define('infernal_demon',{height:1.95,radius:.55,core:[0,1.3,.3],color:'#ff6a1a',
build(K,root){const skin={color:'#2b1c19',rough:.85,crack:'#ff5a0a',crackAmt:.75},plate={color:'#1c1414',rough:.7,crack:'#ff7a10',crackAmt:.45},bone='#3a2a22';
 const P=biped(root,{hip:.88,neck:.62,neckZ:.14,sw:.44,sh:.45,upper:.42,ex:.06,hw:.19,thigh:.42,splay:.22,elbow:-.4});
 P.hips.add(K.rock(.2,.15,3,2),{scale:[1.2,.85,.9],...skin});
 for(let i=0;i<5;i++)horn(K,P.hips,[(i-2)*.09,0,.15],[(i-2)*.11,-.27-(i%2)*.06,.2],.05,[0,0,.03],'#241817');
 const T=P.torso;
 T.add(K.tube([[0,0,0],[0,.17,.01],[0,.36,.04],[0,.52,.02]],[.17,.2,.31,.22],16),{scale:[1.1,1,.8],...skin});
 mirror(s=>{slab(K,T,[s*.15,.42,.18],[.19,.14,.11],11+s,plate);slab(K,T,[s*.13,.19,.14],[.09,.07,.06],21,plate);slab(K,T,[s*.11,.07,.13],[.08,.06,.05],23,plate);slab(K,T,[s*.17,.42,-.2],[.2,.22,.11],31+s,plate);
  slab(K,T,[s*.3,.55,-.02],[.2,.15,.17],41+s,plate);
  for(let i=0;i<3;i++)horn(K,T,[s*(.34+i*.05),.62-i*.03,-.04-i*.05],[s*(.46+i*.13),.95-i*.1,-.12-i*.07],.065,[s*.05,0,-.04],bone,{crack:'#ff6a10',crackAmt:.4});});
 T.add(K.sphere(.085),{pos:[0,.34,.25],color:'#ffb020',emissive:1.3});T.add(K.torus(.11,.032,14),{pos:[0,.34,.24],...plate});T.glow([0,.34,.32],.3,'#ff7a10',.7);
 for(let i=0;i<5;i++)horn(K,T,[0,.12+i*.11,-.2],[0,.25+i*.13,-.36],.05,[0,0,-.03],bone);
 const H=P.head;
 H.add(K.rock(.16,.12,5,2),{scale:[1,.95,1],...skin});slab(K,H,[0,.06,.09],[.17,.055,.09],7,plate);slab(K,H,[0,-.09,.09],[.11,.06,.09],9,plate);
 H.add(K.box(.15,.035,.02),{pos:[0,-.045,.165],color:'#ffa020',emissive:1.2});
 mirror(s=>{H.add(K.sphere(.028,8),{pos:[s*.062,.018,.148],scale:[1.3,.6,1],color:'#ffd040',emissive:1.4});
  H.add(K.tube([[s*.1,.08,0],[s*.25,.15,-.04],[s*.33,.3,0],[s*.3,.45,.1],[s*.24,.53,.17]],[.07,.06,.042,.022,.002],9),{color:'#4a3a32',rough:.4,crack:'#ff5a0a',crackAmt:.3});
  horn(K,H,[s*.05,.13,.06],[s*.07,.28,.06],.03,[s*.02,0,0],bone);
  for(let i=0;i<3;i++)horn(K,H,[s*(.02+i*.028),-.065,.17],[s*(.02+i*.028),-.02,.18],.011,[0,0,0],'#d8c8a8');});
 mirror((s,n)=>{const A=P['arm'+n],F=P['fore'+n],l=P['leg'+n],sh=P['shin'+n];
  A.add(K.sphere(.17),{...skin});slab(K,A,[s*.05,.08,0],[.21,.14,.2],51+s,plate);
  A.add(K.tube([[0,0,0],[s*.05,-.18,0],[s*.06,-.42,0]],[.14,.15,.1],12),skin);
  F.add(K.tube([[0,0,0],[s*.03,-.18,.02],[s*.03,-.44,.05]],[.11,.17,.11],12),skin);
  for(let i=0;i<3;i++)slab(K,F,[s*.12,-.1-i*.11,0],[.08,.085,.11],61+i,plate);
  horn(K,F,[0,0,-.08],[s*.05,.12,-.28],.06,[0,0,-.04],bone);
  F.add(K.rock(.12,.15,71,1),{pos:[s*.03,-.52,.07],scale:[1,1.1,.95],...skin});
  for(let i=-1;i<=1;i++)horn(K,F,[s*.03+i*.065,-.57,.13],[s*.03+i*.085,-.75,.2],.033,[0,0,.07],'#c9a477',{crack:'#ff5a0a',crackAmt:.25});
  l.add(K.tube([[0,0,0],[s*.02,-.2,.08],[0,-.42,.04]],[.15,.13,.085],12),skin);slab(K,l,[s*.04,-.18,.13],[.1,.16,.07],81,plate);
  sh.add(K.tube([[0,0,0],[0,-.2,-.09],[0,-.38,0]],[.1,.085,.065],10),skin);horn(K,sh,[0,0,.05],[0,.04,.24],.05,[0,.03,0],bone);
  slab(K,sh,[0,-.4,.07],[.13,.07,.19],91,plate);
  for(let i=-1;i<=1;i++)horn(K,sh,[i*.07,-.42,.2],[i*.1,-.455,.34],.035,[0,.02,0],'#c9a477');});
},
animate(P,s){walk(P,s,'slam',{h:1.95,hip:.88,thigh:.42,ankle:.06,heavy:.6});P.torso.rot[0]+=.14;P.head.rot[0]-=.1;}});

R.define('bone_reaper',{height:1.8,radius:.38,core:[0,1.22,.12],color:'#9fd8ff',
build(K,root){const bone={color:'#b5a684',rough:.6},dark={color:'#3b3530',rough:.5,metal:.7},cloth={color:'#2a2422',rough:1};
 const P=biped(root,{hip:.93,neck:.56,neckZ:.08,sw:.25,sh:.42,upper:.36,ex:.04,hw:.12,thigh:.45,splay:.16,elbow:-.45});
 P.hips.add(K.torus(.11,.035,14),{rot:[1.57,0,0],scale:[1.15,.8,1],...bone});P.hips.add(K.torus(.13,.02,16),{rot:[1.57,0,0],pos:[0,.06,0],color:'#2a1c14'});
 for(let i=0;i<7;i++){const x=(i-3)*.045;P.hips.add(K.membrane([[x-.03,.03,.11],[x+.03,.03,.11],[x+.02,-.28-(i%3)*.08,.14],[x-.005,-.2,.13],[x-.028,-.32+(i%2)*.1,.14]]),cloth);}
 const T=P.torso;
 for(let i=0;i<8;i++)T.add(K.sphere(.034,8),{pos:[0,i*.065,-.05-Math.sin(i/7*3.14)*.05],scale:[1.2,.75,1],...bone});
 for(let i=0;i<5;i++){const y=.2+i*.062,r=.11+Math.sin((i+1)/6*3.14)*.085;mirror(s=>T.add(K.tube([[0,y+.03,-.09],[s*r*.8,y+.02,-.07],[s*r,y,.02],[s*r*.75,y-.03,.1],[s*.02,y-.025,.13]],[.016,.017,.015,.013,.01],6),bone));}
 T.add(K.tube([[0,.18,.13],[0,.48,.12]],.022,6),bone);T.add(K.sphere(.05),{pos:[0,.34,.02],color:'#62c8ff',emissive:1.1});T.glow([0,.34,.08],.2,'#40b0ff',.55);
 mirror(s=>{T.add(K.tube([[0,.47,.09],[s*.14,.5,.07],[s*.25,.45,0]],.022,6),bone);T.add(K.membrane([[s*.05,.47,-.11],[s*.2,.46,-.08],[s*.1,.27,-.12]]),bone);});
 T.add(K.tube([[-.19,.45,.08],[0,.24,.16],[.14,.06,.08]],.019,5),{color:'#3a2416'});
 const H=P.head;
 H.add(K.sphere(.1,18),{pos:[0,.08,-.01],scale:[.95,1,1.12],...bone});H.add(K.rock(.062,.1,4,1),{pos:[0,.005,.06],scale:[1.1,.8,.9],...bone});
 H.add(K.tube([[-.068,-.005,.02],[-.04,-.07,.09],[0,-.082,.11],[.04,-.07,.09],[.068,-.005,.02]],.018,7),bone);
 mirror(s=>{H.add(K.sphere(.031,8),{pos:[s*.038,.065,.087],scale:[1,.85,.6],color:'#050505'});H.add(K.sphere(.013,6),{pos:[s*.038,.063,.108],color:'#8fe0ff',emissive:1.5});H.glow([s*.038,.063,.12],.05,'#50c0ff',.8);});
 for(let i=-3;i<=3;i++)H.add(K.box(.01,.025,.01),{pos:[i*.012,-.04,.112-i*i*.002],color:'#e8dcc0'});
 H.add(K.membrane([[0,.2,-.02],[-.11,.13,-.03],[-.13,-.08,-.08],[0,-.02,-.14],[.13,-.08,-.08],[.11,.13,-.03]]),cloth);
 mirror((s,n)=>{const A=P['arm'+n],F=P['fore'+n],l=P['leg'+n],sh=P['shin'+n];
  A.add(K.sphere(.045,8),bone);A.add(K.tube([[0,0,0],[s*.02,-.18,0],[s*.04,-.36,0]],[.035,.022,.035],8),bone);
  if(s>0){A.add(K.lathe([[.13,-.06],[.12,.02],[.07,.07],[.01,.09]],12),{pos:[.02,.01,0],rot:[0,0,-.35],...dark});for(let i=0;i<3;i++)horn(K,A,[.08,.05,-.07+i*.07],[.2,.17,-.1+i*.1],.022,[0,0,0],'#6a6058',{metal:.7});}
  for(const x of[-.018,.018])F.add(K.tube([[x,0,0],[x*1.4,-.17,.01],[x*.7,-.34,.02]],[.022,.014,.018],6),bone);
  F.add(K.cylinder(.047,.04,.14,10),{pos:[0,-.24,.015],...dark});F.add(K.rock(.04,.1,8,1),{pos:[0,-.38,.03],scale:[1,1.1,.7],...bone});
  for(let i=-1;i<=2;i++)F.add(K.tube([[i*.02,-.39,.04],[i*.027,-.44,.07],[i*.028,-.47,.055]],[.01,.008,.003],5),bone);
  l.add(K.tube([[0,0,0],[0,-.22,.02],[0,-.45,.04]],[.045,.028,.042],8),bone);l.add(K.membrane([[s*.02,0,.07],[s*.1,0,0],[s*.11,-.2,.04],[s*.05,-.26,.08]]),dark);
  sh.add(K.sphere(.043,8),{pos:[0,0,.01],...bone});sh.add(K.tube([[0,0,0],[0,-.22,-.01],[0,-.43,-.04]],[.035,.024,.028],8),bone);
  sh.add(K.cylinder(.05,.042,.2,8),{pos:[0,-.2,.01],...dark});sh.add(K.rock(.05,.1,9,1),{pos:[0,-.45,.04],scale:[1,.55,2],...bone});});
 const F=P.foreR;
 F.add(K.cylinder(.018,.018,.16,8),{pos:[0,-.39,.07],rot:[1.57,0,0],color:'#2a1c14'});F.add(K.box(.04,.15,.025),{pos:[0,-.39,.15],color:'#4a4038',metal:.8});
 F.add(K.membrane([[0,-.36,.16],[0,-.3,.4],[0,-.3,.75],[0,-.38,1.02],[0,-.45,.7],[0,-.43,.4],[0,-.42,.16]]),{color:'#9aa6ad',metal:.9,rough:.25});
 F.add(K.tube([[0,-.385,.16],[0,-.37,.6],[0,-.38,1.0]],[.012,.009,.002],5),{color:'#6fd0ff',emissive:.8});
},
animate(P,s){walk(P,s,'slash',{h:1.8,hip:.93,thigh:.45,ankle:.035,heavy:.25});P.torso.rot[0]+=.18;P.head.rot[0]-=.14;P.armR.rot[0]-=.25;}});

R.define('ancient_golem',{height:2.35,radius:.75,core:[0,1.45,.45],color:'#3aa8ff',
build(K,root){const st={color:'#5d6066',rough:.95},st2={color:'#43464d',rough:.95},run={color:'#5d6066',rough:.95,crack:'#2a9dff',crackAmt:.5},glowC={color:'#7fd0ff',emissive:1.3};
 const P=biped(root,{hip:.92,neck:.9,neckZ:.22,sw:.66,sh:.66,upper:.5,ex:.1,hw:.3,thigh:.44,splay:.2,elbow:-.3});
 slab(K,P.hips,[0,0,0],[.36,.2,.27],2,st2);slab(K,P.hips,[0,-.1,.22],[.16,.16,.07],6,run);
 const T=P.torso;
 slab(K,T,[0,.22,0],[.3,.26,.24],3,st2);slab(K,T,[0,.6,-.04],[.56,.36,.36],4,{...run,detail:2,jit:.12});
 mirror(s=>{slab(K,T,[s*.27,.68,.22],[.27,.21,.17],12+s,st);slab(K,T,[s*.2,.38,.24],[.19,.14,.12],14+s,st);slab(K,T,[s*.32,.82,-.18],[.3,.24,.27],16+s,run);slab(K,T,[s*.19,.22,.19],[.13,.11,.1],18,st);
  for(let i=0;i<3;i++)slab(K,T,[s*(.3+i*.09),1.02-i*.07,-.18-i*.03],[.08,.19-i*.03,.09],90+i+s,{color:'#4d5058',jit:.3});
  T.add(K.tube([[s*.05,.3,-.33],[s*.14,.55,-.41],[s*.1,.78,-.4]],.022,5),glowC);});
 T.add(K.rock(.13,.1,9,1),{pos:[0,.53,.33],color:'#9fe0ff',emissive:1.3});T.add(K.torus(.165,.04,8),{pos:[0,.53,.33],...st2});T.glow([0,.53,.45],.42,'#2a9dff',.75);
 const H=P.head;
 slab(K,H,[0,0,0],[.2,.17,.18],22,st);slab(K,H,[0,.1,.04],[.23,.08,.2],24,st2);slab(K,H,[0,-.1,.08],[.15,.08,.12],26,st2);
 mirror(s=>{H.add(K.box(.07,.028,.02),{pos:[s*.072,0,.185],rot:[0,0,s*.25],...glowC});H.glow([s*.072,0,.2],.1,'#2a9dff',.8);});
 mirror((sx,n)=>{const A=P['arm'+n],F=P['fore'+n],l=P['leg'+n],sh=P['shin'+n],k=sx>0?1:1.1;
  slab(K,A,[sx*.06,.08,0],[.34*k,.27*k,.31],30+sx,{...run,detail:2,jit:.16});slab(K,A,[sx*.12,.28,-.02],[.13,.17,.13],33,st2);
  slab(K,A,[sx*.03,-.25,0],[.17,.25,.18],35+sx,st);slab(K,F,[0,-.02,0],[.12,.11,.12],37,st2);
  slab(K,F,[sx*.02,-.3,.02],[.24*k,.3,.24*k],39+sx,{...run,detail:2,jit:.14});
  F.add(K.torus(.2*k,.025,14),{pos:[sx*.02,-.47,.02],rot:[1.57,0,0],...glowC});
  slab(K,F,[sx*.02,-.66,.05],[.23*k,.19,.22*k],41+sx,st);
  for(let i=-1;i<=1;i++)slab(K,F,[sx*.02+i*.12,-.82,.12],[.065,.11,.08],43+i,st2);
  slab(K,F,[-sx*.18,-.7,.1],[.07,.1,.08],47,st2);
  slab(K,l,[0,-.2,0],[.2,.25,.2],51+sx,st);slab(K,sh,[0,.01,.14],[.13,.12,.09],53,run);
  slab(K,sh,[0,-.2,0],[.2,.23,.2],55+sx,st2);slab(K,sh,[0,-.39,.09],[.27,.12,.34],57+sx,st);
  for(let i=-1;i<=1;i++)slab(K,sh,[i*.14,-.43,.4],[.075,.06,.1],59+i,st2);});
},
animate(P,s){walk(P,s,'slam',{h:2.35,hip:.92,thigh:.44,ankle:.085,heavy:1});P.torso.rot[0]+=.1;}});
}
