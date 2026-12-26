'use strict';
/* Breadcrumbs: where the player has walked is proven walkable, so a monster with no straight way to the
   player heads for the newest crumb it can reach, and so comes round walls and through doorways. */
(()=>{
const STEP=.3,MAX=240;let crumbs=[];
window.__nav={
 get crumbs(){return crumbs;},
 reset(){crumbs=[];},
 record(x,z){const c=crumbs[crumbs.length-1];if(c&&Math.hypot(x-c[0],z-c[1])<STEP)return;crumbs.push([x,z]);if(crumbs.length>MAX)crumbs.shift();},
 /* free(ax,az,bx,bz,width): can something this wide walk that line? Returns a point [x,z] or null. */
 target(x,z,free){for(const w of[.18,0])for(let i=crumbs.length-1;i>=0;i--){const c=crumbs[i];if(!free(x,z,c[0],c[1],w))continue;
   return Math.hypot(c[0]-x,c[1]-z)<.35&&crumbs[i+1]?crumbs[i+1]:c;}return null;}
};
})();
