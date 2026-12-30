/* Ember Wisp, Rift Crawler, Grave Priest, Frost Herald */
{ const {mirror,horn}=L;
R.define('ember_wisp',{height:.8,radius:.26,core:[0,.42,0],color:'#ffb43a',
animate(P,s){const beat=Math.sin(s.t*9);P.core.pos[1]+=Math.sin(s.t*4)*.05;const g=1+beat*.05+s.attack*.4;P.core.scale=[g,g,g];
 P.ring.rot[1]+=s.t*2.6;P.ring.rot[2]+=Math.sin(s.t*1.4)*.25;
 for(let i=0;i<3;i++){P['tail'+i].rot[0]+=s.move*.7+Math.sin(s.t*11+i*2)*.3;P['tail'+i].rot[2]+=Math.cos(s.t*8+i)*.2;}}});

R.define('grave_priest',{height:1.85,radius:.42,core:[0,1.2,.12],color:'#5dffa8',
animate(P,s){const a=s.attack,cast=a?Math.sin(Math.PI*L.cl(a)):0;
 P.body.pos[1]+=Math.sin(s.t*1.7)*.05+.03;P.body.rot[0]+=s.move*.1-s.hit*.25;P.body.rot[2]+=Math.sin(s.t*.9)*.03;
 P.head.rot[1]+=Math.sin(s.t*.8)*.2*(1-cast);P.head.rot[0]+=-cast*.25+s.hit*.3;
 P.armL.rot[0]+=-cast*2+Math.sin(s.t*1.4)*.06;P.armR.rot[0]+=-cast*1.3+Math.sin(s.t*1.4+2)*.05;P.staff.rot[0]+=cast*1.2;}});

R.define('frost_herald',{height:2.1,radius:.52,core:[0,1.35,.22],color:'#9fe8ff',
animate(P,s){const a=s.attack,up=a?L.ease(a/.55)*(1-L.ease((a-.7)/.25)):0,strike=a?L.ease((a-.6)/.12)*(1-L.ease((a-.85)/.15)):0;
 P.body.pos[1]+=Math.sin(s.t*1.5)*.06+.04;P.body.rot[0]+=s.move*.12-s.hit*.2+strike*.2;
 P.head.rot[1]+=Math.sin(s.t*.6)*.15*(1-up);P.shards.rot[1]+=s.t*1.1+up*2;
 for(const[n,x]of[['L',1],['R',-1]]){P['arm'+n].rot[0]+=-up*1.9+strike*.9+Math.sin(s.t*1.2+x)*.07;P['arm'+n].rot[2]+=x*up*.35;}}}); }
