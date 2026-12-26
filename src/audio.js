'use strict';
/* Directional sound. The WebAudio listener is left at its default (facing -z) and every source is placed
   relative to the camera, so sounds swing round as the player turns. Sources behind are also muffled. */
(()=>{
/* world point -> [right, up, back] as seen from the camera matrix */
const rel=(p,eye,cam)=>{const x=p[0]-eye[0],y=p[1]-eye[1],z=p[2]-eye[2];return[0,4,8].map(i=>x*cam[i]+y*cam[i+1]+z*cam[i+2]);};
const behind=r=>r[2]>Math.hypot(r[0],r[2])*.3;
/* the node a one-shot sound should play into so that it comes from p */
function at(ac,p,eye,cam){if(!ac)return null;const r=rel(p,eye,cam),f=ac.createBiquadFilter(),n=ac.createPanner();
 f.type='lowpass';f.frequency.value=behind(r)?1400:12000;
 n.panningModel='HRTF';n.distanceModel='inverse';n.refDistance=1.5;n.rolloffFactor=.7;
 if(n.positionX){n.positionX.value=r[0];n.positionY.value=r[1];n.positionZ.value=r[2];}else n.setPosition(r[0],r[1],r[2]);
 f.connect(n).connect(ac.destination);return f;}
window.__audio={rel,behind,at};
})();
