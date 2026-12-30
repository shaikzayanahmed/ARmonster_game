{ const {mirror,horn,slab,biped,walk,ease,P2,cl,atk,flinch,step,plant}=L;
R.define('stone_sentinel',{height:2.2,radius:.6,core:[0,1.45,.3],color:'#ffab2e',
animate(P,s){walk(P,s,'hammer',{h:2.2,hip:1.05,thigh:.5,ankle:.06,heavy:.8});const g=s.attack?0:1;P.armL.rot[0]+=.05*g;P.foreL.rot[0]+=.2*g;P.armL.rot[1]-=.35*g;}});

R.define('shadow_wraith',{height:2.0,radius:.5,core:[0,1.4,.15],color:'#a24bff',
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
