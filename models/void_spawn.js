{ R.define('void_spawn',{height:.8,radius:.3,core:[0,.45,0],color:'#9b4dff',
 build(K,root){const o=root.part('orb',[0,.45,0]);o.add(K.sphere(.2,18),{color:'#2a0d55',rough:.3,crack:'#b56bff',crackAmt:.8});
  for(const x of[-.07,.07])o.add(K.sphere(.038,8),{pos:[x,.02,.18],scale:[1,.7,.6],color:'#f0c8ff',emissive:1.3});
  o.glow([0,0,0],.45,'#7a2cff',.55);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,t=o.part('t'+i,[Math.cos(a)*.11,-.12,Math.sin(a)*.11]);
   t.add(K.tube([[0,0,0],[Math.cos(a)*.08,-.12,Math.sin(a)*.08],[Math.cos(a)*.06,-.23,Math.sin(a)*.06-.03],[Math.cos(a)*.12,-.31,Math.sin(a)*.1-.08]],[.05,.034,.02,.003],7),{color:'#6a25c9',emissive:.55});}},
 animate(P,s){P.orb.pos[1]+=Math.sin(s.t*3)*.05;const g=1+.3*Math.sin(Math.PI*s.attack);P.orb.scale=[g,g,g];
  for(let i=0;i<6;i++){P['t'+i].rot[0]+=Math.sin(s.t*4+i)*.3;P['t'+i].rot[2]+=Math.cos(s.t*3+i*2)*.3;}}}); }
