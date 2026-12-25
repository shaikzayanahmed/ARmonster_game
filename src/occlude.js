'use strict';
/* Hide virtual things behind real ones: write the room into the depth buffer before drawing monsters.
   Source 1: ARCore depth map (walls, furniture, people, your hand). Source 2: detected wall/table planes. */
(()=>{
const NX=48,NY=84;let st=null;
const O=window.__occlude={mode:'none',walls:[]};
function setup(gl){const prog=(vs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,'precision mediump float;void main(){gl_FragColor=vec4(0.);}']]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);gl.attachShader(p,sh);}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);return p;};
 const idx=[];for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const a=y*(NX+1)+x,c=a+NX+1;idx.push(a,c,a+1,a+1,c,c+1);}
 const ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
 const mesh=prog('attribute vec3 p;void main(){gl_Position=vec4(p,1.);}'),flat=prog('attribute vec3 p;uniform mat4 VP;void main(){gl_Position=VP*vec4(p,1.);}');
 return{gl,mesh,flat,vp:gl.getUniformLocation(flat,'VP'),vbo:gl.createBuffer(),ibo,count:idx.length,verts:new Float32Array((NX+1)*(NY+1)*3)};}
O.draw=(gl,frame,view,proj,viewMat,planes,floor)=>{
 if(!st||st.gl!==gl)st=setup(gl);
 O.walls=planes.filter(p=>p.flat?p.y>floor+.3&&p.y<floor+1.4:p.area>.25).map(p=>p.pts);
 let depth=null;try{depth=frame.getDepthInformation&&frame.getDepthInformation(view);}catch(e){}
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.colorMask(false,false,false,false);gl.bindBuffer(gl.ARRAY_BUFFER,st.vbo);gl.enableVertexAttribArray(0);
 let used=false;
 if(depth){const v=st.verts;let k=0,valid=0;
  for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const x=Math.min(.999,i/NX),y=Math.min(.999,j/NY);let d=0;try{d=depth.getDepthInMeters(x,y);}catch(e){}
   if(d>.15&&d<8)valid++;else d=0;
   v[k++]=i/NX*2-1;v[k++]=1-j/NY*2;v[k++]=d?Math.max(-1,Math.min(.99999,-proj[10]+proj[14]/(d+.12))):1;}
  if(valid>50){gl.useProgram(st.mesh);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STREAM_DRAW);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,st.ibo);gl.drawElements(gl.TRIANGLES,st.count,gl.UNSIGNED_SHORT,0);used=true;}}
 if(O.walls.length){const tri=[];for(const p of O.walls)for(let i=1;i<p.length-1;i++)tri.push(...p[0],...p[i],...p[i+1]);
  gl.useProgram(st.flat);gl.uniformMatrix4fv(st.vp,false,R.M.mul(proj,viewMat));gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(tri),gl.STREAM_DRAW);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,tri.length/3);}
 O.mode=used?'depth':O.walls.length?'planes':'none';
 gl.disableVertexAttribArray(0);gl.colorMask(true,true,true,true);};
/* does a detected wall or table surface lie between a and b? */
O.blocked=(a,b)=>{const V=R.V,d=V.sub(b,a);for(const p of O.walls){const n=V.norm(V.cross(V.sub(p[1],p[0]),V.sub(p[2],p[0]))),den=V.dot(n,d);if(Math.abs(den)<1e-5)continue;
  const t=V.dot(n,V.sub(p[0],a))/den;if(t<=0||t>=.97)continue;const q=V.add(a,V.mul(d,t));
  const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]),[u,w]=ax>ay&&ax>az?[1,2]:ay>az?[0,2]:[0,1];let inside=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][w]>q[w])!==(p[j][w]>q[w])&&q[u]<(p[j][u]-p[i][u])*(q[w]-p[i][w])/(p[j][w]-p[i][w])+p[i][u])inside=!inside;
  if(inside)return true;}return false;};
O.clear=()=>{O.walls=[];O.mode='none';};
})();
