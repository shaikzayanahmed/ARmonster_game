{ const {mirror,horn,slab,biped,walk,ease}=L;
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
