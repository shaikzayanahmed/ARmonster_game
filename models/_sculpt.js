/* Sculpting kit: shapes melted into one skin (signed distance field, surface nets), with noise for
   folds and lumps, carved hollows, and cavity shading baked into the vertices. */
{
/* value noise for surface displacement */
const H=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1440662683);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
function noise(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u*=u*(3-2*u);v*=v*(3-2*v);w*=w*(3-2*w);
 const l=(a,b,t)=>a+(b-a)*t;
 return l(l(l(H(i,j,k),H(i+1,j,k),u),l(H(i,j+1,k),H(i+1,j+1,k),u),v),l(l(H(i,j,k+1),H(i+1,j,k+1),u),l(H(i,j+1,k+1),H(i+1,j+1,k+1),u),v),w);}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};

/* shapes: ['c',a,b,ra,rb] tapered capsule, ['e',centre,radii] ellipsoid. Append {cut:1} to carve it out.
   o: {cell, k (melt radius), lump, lumpF, ridge, ridgeF} */
/* thin the mesh out: collapse the edges whose removal moves the surface least (quadric error) */
function simplify(g,keep){const P=Float64Array.from(g.p),nv=P.length/3,T=Int32Array.from(g.i),nt=T.length/3,Q=new Float64Array(nv*10),dead=new Uint8Array(nt),tris=Array.from({length:nv},()=>[]);
 const cross=(a,b,c)=>{const ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],vx=P[c*3]-P[a*3],vy=P[c*3+1]-P[a*3+1],vz=P[c*3+2]-P[a*3+2];return[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];};
 for(let t=0;t<nt;t++){const a=T[t*3],b=T[t*3+1],c=T[t*3+2],m=cross(a,b,c),l=Math.hypot(...m)||1,x=m[0]/l,y=m[1]/l,z=m[2]/l,d=-(x*P[a*3]+y*P[a*3+1]+z*P[a*3+2]),q=[x*x,x*y,x*z,x*d,y*y,y*z,y*d,z*z,z*d,d*d];
  for(const v of[a,b,c]){tris[v].push(t);for(let k=0;k<10;k++)Q[v*10+k]+=q[k]*l;}}
 const err=(a,b,x,y,z)=>{const q=k=>Q[a*10+k]+Q[b*10+k];return q(0)*x*x+2*q(1)*x*y+2*q(2)*x*z+2*q(3)*x+q(4)*y*y+2*q(5)*y*z+2*q(6)*y+q(7)*z*z+2*q(8)*z+q(9);};
 let live=nt;const want=nt*keep,stamp=new Int32Array(nv);
 for(let pass=1,limit=2e-10;pass<=40&&live>want;pass++,limit*=1.7){
  for(let t=0;t<nt&&live>want;t++){if(dead[t])continue;for(let e=0;e<3;e++){const a=T[t*3+e],b=T[t*3+(e+1)%3];if(stamp[a]===pass||stamp[b]===pass)continue;
    let best=null,be=limit;for(const u of[.5,0,1]){const x=P[a*3]+(P[b*3]-P[a*3])*u,y=P[a*3+1]+(P[b*3+1]-P[a*3+1])*u,z=P[a*3+2]+(P[b*3+2]-P[a*3+2])*u,c=err(a,b,x,y,z);if(c<be){be=c;best=[x,y,z,u];}}
    if(!best)continue;
    /* refuse collapses that would fold a neighbouring triangle over */
    let bad=false;for(const v of[a,b]){for(const s of tris[v]){if(dead[s])continue;const i=[T[s*3],T[s*3+1],T[s*3+2]];if(i.includes(a)&&i.includes(b))continue;
       const before=cross(...i),old=[P[v*3],P[v*3+1],P[v*3+2]];P.set(best.slice(0,3),v*3);const after=cross(...i);P.set(old,v*3);
       if(before[0]*after[0]+before[1]*after[1]+before[2]*after[2]<=.2*Math.hypot(...before)*Math.hypot(...after)){bad=true;break;}}if(bad)break;}
    if(bad)continue;
    P.set(best.slice(0,3),a*3);g.shade[a]+=(g.shade[b]-g.shade[a])*best[3];for(let k=0;k<3;k++)g.n[a*3+k]+=(g.n[b*3+k]-g.n[a*3+k])*best[3];for(let k=0;k<10;k++)Q[a*10+k]+=Q[b*10+k];
    for(const s of tris[b]){if(dead[s])continue;const i=s*3;if(T[i]===a||T[i+1]===a||T[i+2]===a){dead[s]=1;live--;}else{for(let k=0;k<3;k++)if(T[i+k]===b)T[i+k]=a;tris[a].push(s);}}
    tris[b]=[];stamp[a]=stamp[b]=pass;break;}}}
 const map=new Int32Array(nv).fill(-1),p=[],n=[],shade=[],i=[];
 for(let t=0;t<nt;t++){if(dead[t])continue;for(let k=0;k<3;k++){const v=T[t*3+k];if(map[v]<0){map[v]=p.length/3;const l=Math.hypot(g.n[v*3],g.n[v*3+1],g.n[v*3+2])||1;p.push(P[v*3],P[v*3+1],P[v*3+2]);n.push(g.n[v*3]/l,g.n[v*3+1]/l,g.n[v*3+2]/l);shade.push(g.shade[v]);}i.push(map[v]);}}
 return{p,n,i,shade};}

function flesh(shapes,o={}){const cell=o.cell||.022,k=o.k??.05,lump=o.lump??.012,lf=o.lumpF||14,ridge=o.ridge||0,rf=o.ridgeF||30;
 const S=shapes.map(s=>{const cut=!!(s[s.length-1]&&s[s.length-1].cut);
  if(s[0]==='c'){const[,a,b,ra,rb]=s,d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1e-6,m=Math.max(ra,rb);
   return{cut,lo:[0,1,2].map(i=>Math.min(a[i],b[i])-m),hi:[0,1,2].map(i=>Math.max(a[i],b[i])+m),
    f(x,y,z){let t=((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/l2;t=t<0?0:t>1?1:t;const px=x-a[0]-d[0]*t,py=y-a[1]-d[1]*t,pz=z-a[2]-d[2]*t;return Math.sqrt(px*px+py*py+pz*pz)-ra-(rb-ra)*t;}};}
  const[,c,r]=s;return{cut,lo:[0,1,2].map(i=>c[i]-r[i]),hi:[0,1,2].map(i=>c[i]+r[i]),
   f(x,y,z){const qx=x-c[0],qy=y-c[1],qz=z-c[2],k0=Math.hypot(qx/r[0],qy/r[1],qz/r[2]),k1=Math.hypot(qx/(r[0]*r[0]),qy/(r[1]*r[1]),qz/(r[2]*r[2]));return k1>1e-6?k0*(k0-1)/k1:-Math.min(...r);}};});
 const add=S.filter(s=>!s.cut),cut=S.filter(s=>s.cut),reach=k+lump+ridge+cell*2;
 function field(x,y,z){let d=1e3;
  for(const s of add){const bx=Math.max(s.lo[0]-x,x-s.hi[0],0),by=Math.max(s.lo[1]-y,y-s.hi[1],0),bz=Math.max(s.lo[2]-z,z-s.hi[2],0),far=Math.max(bx,by,bz);
   if(far>reach){if(far<d)d=far;continue;}d=smin(d,s.f(x,y,z),k);}
  if(d<reach){if(lump)d+=(noise(x*lf,y*lf,z*lf)+.5*noise(x*lf*2.3,y*lf*2.3,z*lf*2.3)-.75)*lump*2;
   if(ridge)d-=(1-Math.abs(noise(x*rf,y*rf*.45,z*rf)*2-1))**3*ridge;}
  for(const s of cut)d=-smin(-d,s.f(x,y,z),k*.5);return d;}
 const lo=[0,1,2].map(i=>Math.min(...add.map(s=>s.lo[i]))-reach),hi=[0,1,2].map(i=>Math.max(...add.map(s=>s.hi[i]))+reach);
 const[nx,ny,nz]=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+1),V=new Float32Array(nx*ny*nz),at=(i,j,l)=>i+nx*(j+ny*l);
 for(let l=0;l<nz;l++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[at(i,j,l)]=field(lo[0]+i*cell,lo[1]+j*cell,lo[2]+l*cell);
 const p=[],n=[],shade=[],idx=[],vert=new Int32Array(nx*ny*nz).fill(-1);
 const C=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],val=new Array(8);
 for(let l=0;l<nz-1;l++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;for(let c=0;c<8;c++){val[c]=V[at(i+C[c][0],j+C[c][1],l+C[c][2])];if(val[c]<0)m|=1<<c;}
  if(m===0||m===255)continue;let x=0,y=0,z=0,q=0;for(const[a,b]of E)if((val[a]<0)!==(val[b]<0)){const t=val[a]/(val[a]-val[b]);x+=C[a][0]+(C[b][0]-C[a][0])*t;y+=C[a][1]+(C[b][1]-C[a][1])*t;z+=C[a][2]+(C[b][2]-C[a][2])*t;q++;}
  x=lo[0]+(i+x/q)*cell;y=lo[1]+(j+y/q)*cell;z=lo[2]+(l+z/q)*cell;
  const e=cell*.6,g=[field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e)],gl=Math.hypot(...g)||1;g[0]/=gl;g[1]/=gl;g[2]/=gl;
  /* how much of the space in front of this point is filled: creases and sockets go dark */
  let occ=0;for(const h of[.025,.06,.12])occ+=Math.max(0,h-field(x+g[0]*h,y+g[1]*h,z+g[2]*h))/h;
  vert[at(i,j,l)]=p.length/3;p.push(x,y,z);n.push(...g);shade.push(Math.max(.22,1-occ*.42));}
 /* one quad for every grid edge the surface crosses */
 const S3=[1,nx,nx*ny];
 for(let l=1;l<nz-1;l++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o0=at(i,j,l),a=V[o0]<0;
  for(let ax=0;ax<3;ax++){if(a===(V[o0+S3[ax]]<0))continue;const u=S3[(ax+1)%3],w=S3[(ax+2)%3],q=[vert[o0-u-w],vert[o0-w],vert[o0],vert[o0-u]];
   if(q.some(v=>v<0))continue;idx.push(q[0],q[1],q[2],q[0],q[2],q[3]);}}
 return simplify({p,n,i:idx,shade},o.keep??.3);}

R.kit.flesh=flesh;R.kit.simplify=simplify;R.kit.noise=noise;

/* ---- the frightening details every creature shares ---- */
const K=R.kit;
/* two tones broken up by noise, darkened where the sculpt folds in */
L.skin=(a,b,f=11)=>(p,n,s)=>{const t=Math.min(1,Math.max(0,(noise(p[0]*f,p[1]*f,p[2]*f)-.42)*3+.5)),v=.55+.9*noise(p[0]*f*4,p[1]*f*4,p[2]*f*4),k=s*s*v;return[(a[0]+(b[0]-a[0])*t)*k,(a[1]+(b[1]-a[1])*t)*k,(a[2]+(b[2]-a[2])*t)*k];};
/* a burning pinprick set deep in a socket */
L.eye=(part,pos,r,color,halo=4)=>{part.add(K.sphere(r,8),{pos,scale:[1.35,.62,.8],color,emissive:1.5});part.glow([pos[0],pos[1],pos[2]+r],r*halo,color,.75);};
/* a row of crooked needle teeth along a curve a-b-c, pointing by dir */
L.fangs=(part,a,b,c,count,len,dir,seed=1,color='#cfc3a0')=>{const rnd=K.rng(seed);
 for(let i=0;i<count;i++){const t=(i+.5)/count,q=[0,1,2].map(k=>(1-t)*(1-t)*a[k]+2*(1-t)*t*b[k]+t*t*c[k]),l=len*(.45+rnd()*.75)*(i===1||i===count-2?1.5:1),j=()=>(rnd()-.5)*len*.4;
  part.add(K.tube([q,[q[0]+dir[0]*l*.6+j(),q[1]+dir[1]*l*.6,q[2]+dir[2]*l*.6+j()],[q[0]+dir[0]*l+j(),q[1]+dir[1]*l,q[2]+dir[2]*l+l*.18]],[len*.14,len*.085,.001],5),{color,rough:.25});}};
/* a hooked talon from a toward b */
L.talon=(part,a,b,r,hook,color='#1c1611')=>{const m=[0,1,2].map(k=>(a[k]+b[k])/2+hook[k]);
 part.add(K.tube([a,[(a[0]+m[0])/2,(a[1]+m[1])/2,(a[2]+m[2])/2],m,[(m[0]+b[0])/2,(m[1]+b[1])/2,(m[2]+b[2])/2],b],[r,r*.85,r*.6,r*.33,.001],7),{color,rough:.18,metal:.3});};
}
