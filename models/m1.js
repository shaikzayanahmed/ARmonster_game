{ const {mirror,horn,slab,biped,walk,ease}=L;
R.define('ancient_golem',{height:2.35,radius:.75,core:[0,1.45,.45],color:'#3aa8ff',
animate(P,s){walk(P,s,'slam',{h:2.35,hip:.92,thigh:.44,ankle:.085,heavy:1});P.torso.rot[0]+=.1;}});
}
