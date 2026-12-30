{ const {mirror,horn,slab,ease,P2}=L;
R.define('elder_dragon',{height:3.2,radius:1.15,core:[0,1.75,.8],color:'#ff5a14',
animate(P,s){const t=s.t,a=s.attack,fly=s.fly||0,up=ease(a/.6),hit=ease((a-.6)/.12),bk=ease((a-.85)/.15),k=(x,y)=>(x*up*(1-hit)+y*hit)*(1-bk);
 const fr=1.8+fly*3.2,f=Math.sin(t*fr),am=.18+fly*.5;
 P.body.pos[1]+=Math.sin(t*fr-1.5)*(.03+fly*.1);P.body.rot[0]+=k(-.22,.12)-s.hit*.08-fly*.05;
 mirror((sx,n)=>{P['wing'+n].rot[2]+=sx*(f*am+k(.3,-.1));P['wing'+n].rot[1]+=sx*(.1-fly*.1);P['wtip'+n].rot[2]+=sx*(Math.sin(t*fr-1.1)*am*1.1-.1);
  for(const nm of['f','r']){P['leg'+nm+n].rot[0]+=fly*.8+Math.sin(s.walk+(sx>0?0:3.14)+(nm==='r'?3.14:0))*.35*s.move*(1-fly);P['low'+nm+n].rot[0]+=fly*.5;}});
 for(let i=0;i<4;i++){P['neck'+i].rot[0]+=Math.sin(t*1.4-i*.7)*.045+k(-.14,.2);P['neck'+i].rot[1]+=Math.sin(t*.9-i*.5)*.07*(1-up);}
 P.head.rot[0]+=k(.2,-.55);P.jaw.rot[0]+=Math.sin(t*2)*.05+k(.35,.65);
 for(let i=0;i<6;i++){P['tail'+i].rot[1]+=Math.sin(t*1.8-i*.7)*.17;P['tail'+i].rot[0]+=fly*.05;}}});

R.define('void_titan',{height:3.5,radius:1.1,core:[0,2.25,.55],color:'#b04dff',
animate(P,s){const t=s.t,a=s.attack,up=ease(a/.6),hit=ease((a-.6)/.15),bk=ease((a-.8)/.2);
 P.body.pos[1]+=Math.sin(t*1.1)*.13;P.body.rot[0]-=s.hit*.06;
 const g=1+up*(1-bk)*.35+Math.sin(t*2)*.03;P.eye.scale=[g,g,g];P.eye.rot[1]+=Math.sin(t*.8)*.25*(1-up);P.ring.rot[2]+=t*.5+up*4;P.halo.rot[2]-=t*.25;
 P.lidT.pos[1]+=up*.08+Math.sin(t*.7)*.02;P.lidB.pos[1]-=up*.08;
 let k=0;for(const id of['a','b','c','d'])mirror((sx,n)=>{k++;for(let j=0;j<3;j++){const q=P[id+n+'_'+j];q.rot[2]+=Math.sin(t*1.5-j*1.1+k)*.16+(id==='a'||id==='d'?sx*(up*(1-hit)*.45-hit*(1-bk)*.25):0);q.rot[0]+=Math.cos(t*1.2-j+k*2)*.12-(id==='a'?(up*.15+hit*(1-bk)*.45):0);}});
 for(let i=0;i<6;i++){const F=P['frag'+i];F.pos[0]+=Math.sin(t*.6+i*2)*.1;F.pos[1]+=Math.sin(t*1.3+i)*.12;F.rot[1]+=t*.6+i;F.rot[0]+=Math.sin(t+i)*.3;}}});
}
