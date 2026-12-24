/* shared anatomy helpers */
const L = (() => {
  const P2 = Math.PI*2;
  const mirror = fn => { fn(1,'L'); fn(-1,'R'); };
  const ease = x => x<0?0:x>1?1:x*x*(3-2*x);
  /* horn / claw / spike: curved taper from a toward b, bulging by bend */
  function horn(K,p,a,b,r,bend,color,o={}){const m=[(a[0]+b[0])/2+bend[0],(a[1]+b[1])/2+bend[1],(a[2]+b[2])/2+bend[2]];
    const q=(u,v,w,t)=>[0,1,2].map(k=>(1-t)*(1-t)*u[k]+2*(1-t)*t*v[k]+t*t*w[k]);
    p.add(K.tube([a,q(a,m,b,.33),q(a,m,b,.66),b],[r,r*.72,r*.4,.002],o.seg||7),{color,rough:.45,...o});}
  function slab(K,p,pos,size,seed,o){p.add(K.rock(1,o.jit??.2,seed,o.detail??1),{pos,scale:size,...o});}
  /* jointed biped. returns parts {hips,torso,head,arm:[L,R],fore,leg,shin} */
  function biped(root,c){const hips=root.part('hips',[0,c.hip,0]),torso=hips.part('torso',[0,.05,0]),head=torso.part('head',[0,c.neck,c.neckZ||0]),r={hips,torso,head};
    mirror((s,n)=>{const a=torso.part('arm'+n,[s*c.sw,c.sh,0],[0,0,s*(c.splay??.1)]),f=a.part('fore'+n,[s*(c.ex||0),-c.upper,0],[c.elbow??-.25,0,0]);
      const l=hips.part('leg'+n,[s*c.hw,0,0]),sh=l.part('shin'+n,[0,-c.thigh,.04]);
      r['arm'+n]=a;r['fore'+n]=f;r['leg'+n]=l;r['shin'+n]=sh;});return r;}
  /* shared gait + attacks: style slam | slash | hammer | cast */
  function walk(P,s,style,amp=.6){const w=Math.sin(s.walk),m=s.move,a=s.attack;
    P.hips.pos[1]+=Math.abs(Math.cos(s.walk))*.05*m+Math.sin(s.t*2)*.008;
    P.torso.rot[0]+=.08*m+Math.sin(s.t*2)*.02-s.hit*.3;P.torso.rot[1]+=w*.1*m;
    P.head.rot[1]+=Math.sin(s.t*.7)*.15;
    P.legL.rot[0]+=w*amp*m;P.legR.rot[0]-=w*amp*m;
    P.shinL.rot[0]+=Math.max(0,-Math.cos(s.walk))*amp*1.3*m;P.shinR.rot[0]+=Math.max(0,Math.cos(s.walk))*amp*1.3*m;
    P.armL.rot[0]-=w*amp*.7*m;P.armR.rot[0]+=w*amp*.7*m;
    if(!a)return;
    const up=ease(a/.6), hit=ease((a-.6)/.15), back=ease((a-.8)/.2), k=(x,y)=>(x*up*(1-hit)+y*hit)*(1-back);
    if(style==='slam'){for(const n of['L','R']){P['arm'+n].rot[0]+=k(-2.7,-.8);P['fore'+n].rot[0]+=k(-.6,-.1);}P.torso.rot[0]+=k(-.35,.6);P.hips.pos[1]-=hit*(1-back)*.15;}
    if(style==='slash'){P.armR.rot[0]+=k(-2.5,-.5);P.armR.rot[2]+=k(-.7,.6);P.torso.rot[1]+=k(-.7,.7);P.armL.rot[0]+=k(.4,-.6);}
    if(style==='hammer'){P.armR.rot[0]+=k(-2.8,-.7);P.armL.rot[0]+=k(-1.1,-.3);P.torso.rot[0]+=k(-.3,.5);}
    if(style==='cast'){for(const n of['L','R']){P['arm'+n].rot[0]+=k(-1.2,-1.6);P['fore'+n].rot[0]+=k(-1,-.1);}P.torso.rot[0]+=k(-.2,.25);}
  }
  return{P2,mirror,ease,horn,slab,biped,walk};
})();
