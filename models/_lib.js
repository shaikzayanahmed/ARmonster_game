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
  const cl=x=>x<0?0:x>1?1:x, lerp=(a,b,t)=>a+(b-a)*t;
  /* weighted attack timing (damage lands at .7): wind-up, hang, whip, impact shudder, settle.
     lag delays a limb for follow-through. k(wound,struck) gives the offset for this frame */
  function atk(a,lag=0){
    const x=a?cl(a-lag):0, up=ease(x/.52), hang=ease((x-.5)/.12), q=cl((x-.61)/.11), hit=q*q, back=ease((x-.81)/.19);
    const imp=a>.7?Math.exp(-(a-.7)*16)*Math.sin((a-.7)*48)*(1-back):0;
    return{a,up,hang,hit,back,imp,k:(w,y)=>lerp(w*(up+hang*.1),y,hit)*(1-back)};
  }
  /* 1..0 hit timer to a stagger: snap (o) and rebound wobble (w) */
  const flinch=h=>({o:h*h*(3-2*h),w:Math.sin(h*9)*h});
  /* two-bone sagittal IK: puts the foot of a hanging leg at (z,y) relative to its hip joint.
     knee/foot are [y,z] rest offsets. dir=+1 knee bends forward, -1 backward */
  function ik(leg,shin,knee,foot,z,y,dir=1){
    const l1=Math.hypot(...knee),l2=Math.hypot(...foot),d=Math.max(Math.abs(l1-l2)+.01,Math.min(l1+l2-.001,Math.hypot(z,y)));
    const b=Math.atan2(z,-y), al=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))));
    const t1=b+dir*al, kz=Math.sin(t1)*l1, ky=-Math.cos(t1)*l1, t2=Math.atan2(Math.sin(b)*d-kz,ky+Math.cos(b)*d);
    const r1=-(t1-Math.atan2(knee[1],-knee[0])), r2=-(t2-Math.atan2(foot[1],-foot[0]));
    leg.rot[0]+=r1; shin.rot[0]+=r2-r1;
  }
  /* foot path for gait phase u (0..1): planted and sliding back for duty d, then lifted forward */
  function step(u,d,E,lift){u-=Math.floor(u);
    if(u<d)return[E*(.5-u/d),0];
    const t=(u-d)/(1-d);return[E*(ease(t)-.5),lift*Math.sin(Math.PI*Math.pow(t,.8))];}
  /* keeps a foot on its ground target while the body moves and pitches. hip: [y,z] leg pivot in body space;
     tgt: [y,z] of the foot relative to the body's rest origin; w blends the result (1 = planted) */
  function plant(body,leg,shin,hip,knee,foot,tgt,dir,w=1){
    const th=body.rot[0],c=Math.cos(th),n=Math.sin(th),oy=body.pos[1]-body.rest.pos[1],oz=body.pos[2]-body.rest.pos[2];
    const y=tgt[0]-oy-(hip[0]*c-hip[1]*n), z=tgt[1]-oz-(hip[0]*n+hip[1]*c);
    const a=leg.rot[0],b=shin.rot[0];
    ik(leg,shin,knee,foot,z*c-y*n,y*c+z*n,dir);
    leg.rot[0]=a+(leg.rot[0]-a)*w;shin.rot[0]=b+(shin.rot[0]-b)*w;
  }
  /* shared biped gait + attacks. style slam | slash | hammer. c: {h,hip,thigh,ankle,heavy} */
  function walk(P,s,style,c){
    const m=s.move,w=s.walk,a=s.attack,hv=c.heavy??.5,u=w/P2,A=atk(a),F=atk(a,.04),{o:hit,w:wob}=flinch(s.hit);
    const br=Math.sin(s.t*1.8),sway=Math.sin(s.t*.8)*(1-m),lg=c.hip-c.ankle,d=.56;
    const E=Math.min(d*.82*c.h,lg*.95)*m, lift=c.h*.07*m;
    const fl=step(u,d,E,lift),fr=step(u+.5,d,E,lift);
    /* lead foot steps into the blow, rear foot braces; a hit knocks a foot back */
    const zl=fl[0]+A.k(-.06,.22)*c.h/2, zr=fr[0]+A.k(.04,-.1)*c.h/2-hit*.14*c.h/2;
    const hz=A.k(-.1,.13)*c.h/2-hit*.09*c.h/2;
    let hy=A.k(-.015,-.09)*c.h/2+A.imp*.03*c.h/2-hit*.05+(br*.006-.012)*(1-m);
    /* sink the hips until both feet can reach: gives the natural up-down of a walk */
    for(const[z,y]of[[zl,fl[1]],[zr,fr[1]]]){const r=lg*.997,dz=z-hz;hy=Math.min(hy,y-lg+Math.sqrt(Math.max(0,r*r-dz*dz))+(y>0?.02:0));}
    hy-=Math.pow(Math.abs(Math.sin(w)),6)*.02*hv*m;
    P.hips.pos[1]+=hy;P.hips.pos[2]+=hz;
    const sw=Math.sin(u*P2+.3)*m;                       /* +1 while the left foot carries the weight */
    P.hips.pos[0]+=(sw*.035*(.5+hv)+sway*.02)*c.h/2;
    const tw=Math.cos(u*P2)*.07*m;                      /* pelvis leads with the forward leg */
    P.hips.rot[1]-=tw;P.hips.rot[2]+=sw*.05*hv;
    for(const[n,z,y,x]of[['L',zl,fl[1],1],['R',zr,fr[1],-1]]){
      const knee=[-c.thigh,.04],foot=[-(c.hip-c.thigh-c.ankle),0];
      P['leg'+n].rot[2]-=P.hips.rot[2];P['leg'+n].rot[1]-=P.hips.rot[1];
      ik(P['leg'+n],P['shin'+n],knee,foot,knee[1]+z-hz,-lg+y-hy);}
    const bob=Math.cos(2*w-1)*m;                        /* lags the hips: follow-through */
    P.torso.rot[0]+=.07*m+bob*.035*(.4+hv)+br*.018+A.imp*.09-hit*.42+wob*.08;
    P.torso.rot[1]+=tw*2.3+wob*.12;P.torso.rot[2]-=sw*.07*hv+sway*.02;
    P.head.rot[0]+=-.05*m-bob*.04-br*.012-hit*.35+wob*.2+A.imp*.14;
    P.head.rot[1]+=Math.sin(s.t*.7)*.14*(1-A.up*(1-A.back))-tw*1.3;P.head.rot[2]+=sw*.04+wob*.15;
    for(const[n,x,ph]of[['L',1,0],['R',-1,Math.PI]]){
      const q=Math.cos(w+ph-.45)*m;                     /* arm swings against its leg */
      P['arm'+n].rot[0]+=q*.42+br*.03-hit*.5;P['arm'+n].rot[2]+=x*(.025*br+hit*.3+Math.abs(sw)*.03);
      P['fore'+n].rot[0]+=(Math.cos(w+ph-1.3)*.22-.12)*m-br*.025-hit*.25+wob*.2;
      P['arm'+n].pos[1]+=br*.008;}
    if(!a)return;
    if(style==='slam'){for(const n of['L','R']){P['arm'+n].rot[0]+=A.k(-2.7,-.85)+A.imp*.12;P['arm'+n].rot[2]+=(n==='L'?1:-1)*A.k(.25,-.12);P['fore'+n].rot[0]+=F.k(-.8,-.05);}
      P.torso.rot[0]+=A.k(-.42,.68);P.head.rot[0]+=A.k(.2,-.45);}
    if(style==='slash'){P.armR.rot[0]+=A.k(-2.5,-.45);P.armR.rot[2]+=A.k(-.8,.65);P.foreR.rot[0]+=F.k(-.9,.15);
      P.torso.rot[1]+=A.k(-.8,.75);P.torso.rot[0]+=A.k(-.15,.28);P.head.rot[1]+=A.k(.6,-.55);P.armL.rot[0]+=F.k(.5,-.7);P.armL.rot[2]+=F.k(.5,.1);}
    if(style==='hammer'){P.armR.rot[0]+=A.k(-2.85,-.65)+A.imp*.1;P.foreR.rot[0]+=F.k(-.7,.1);P.armL.rot[0]+=F.k(-1.1,.2);
      P.torso.rot[0]+=A.k(-.34,.55);P.torso.rot[1]+=A.k(-.45,.35);P.head.rot[1]+=A.k(.35,-.25);P.head.rot[0]+=A.k(.15,-.35);}
  }
  return{P2,mirror,ease,cl,lerp,atk,flinch,ik,step,plant,horn,slab,biped,walk};
})();
