'use strict';
/* Debug overlay and phone report (?debug or the menu button). Loaded first so it sees every error and draw call. */
(()=>{
const $=id=>document.getElementById(id),errors=[],times=[],draws=[],cpu=[],KEEP=1800;
const seen={camera:'not requested',gyro:'',hands:'',xr:'checking',events:0,mode:'none'};
let last=0,calls=0,on=false,panel=null;
const push=(a,x)=>{a.push(x);if(a.length>KEEP)a.shift();};
function error(m){m=String(m).slice(0,200);if(errors[errors.length-1]!==m){errors.push(m);if(errors.length>8)errors.shift();}}
addEventListener('error',e=>error(e.message?e.message+' @'+(e.lineno||'?'):'Failed to load '+((e.target&&(e.target.src||e.target.href))||'resource')),true);
addEventListener('unhandledrejection',e=>error('Promise: '+((e.reason&&e.reason.message)||e.reason)));
const ce=console.error;console.error=function(...a){error(a.map(x=>(x&&x.message)||x).join(' '));return ce.apply(this,a);};
addEventListener('deviceorientation',e=>{if(e.beta!=null)seen.events++;});
/* draw calls: count at the WebGL prototype, so the engine is untouched */
for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(C)for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
 const f=C.prototype[n];if(f)C.prototype[n]=function(...a){calls++;return f.apply(this,a);};}
/* frames: window frames normally, XR frames during walk-around AR */
function wrap(fn,isXR){return function(t,frame){const G=window.__game,c=calls,t0=performance.now();
 try{return fn.call(this,t,frame);}finally{
  if(G&&!!G.xr()===isXR){const playing=G.mode()==='play'&&!G.paused();
   if(playing&&last&&t-last<1000){seen.mode=isXR?'walk-around AR':$('cam').srcObject?'camera AR':'no camera';push(times,t-last);push(draws,calls-c);push(cpu,performance.now()-t0);}
   last=playing?t:0;}}};}
const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>raf(wrap(fn,false));
if(window.XRSession){const f=XRSession.prototype.requestAnimationFrame;XRSession.prototype.requestAnimationFrame=function(fn){return f.call(this,wrap(fn,true));};}
const md=navigator.mediaDevices;
if(md&&md.getUserMedia){const f=md.getUserMedia.bind(md);md.getUserMedia=c=>f(c).then(s=>{const t=s.getVideoTracks()[0],v=(t&&t.getSettings())||{};seen.camera='ok '+(v.width||'?')+'x'+(v.height||'?');return s;},e=>{seen.camera='failed: '+e.name;throw e;});}
if(navigator.xr&&navigator.xr.isSessionSupported)navigator.xr.isSessionSupported('immersive-ar').then(ok=>seen.xr=ok?'supported':'not supported',e=>seen.xr='check failed: '+e.name);
else seen.xr='no WebXR in this browser';

function stats(){const n=times.length;if(!n)return null;const s=[...times].sort((a,b)=>a-b),at=q=>s[Math.min(n-1,Math.floor(n*q))],avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const recent=times.slice(-60);
 return{n,now:1000/avg(recent),fps:1000/avg(times),p50:at(.5),p95:at(.95),p99:at(.99),draws:avg(draws),maxDraws:Math.max(...draws),cpu:avg(cpu)};}
function sample(){const s=$('sense'),h=$('handState');if(s&&s.textContent)seen.gyro=s.textContent;if(h&&h.textContent)seen.hands=h.textContent;}
function gpu(){try{const gl=R.gl,x=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER);}catch(e){return'unknown';}}
function report(){sample();const s=stats(),P=window.__powers,r=n=>n.toFixed(1),cv=$('gl');
 return['ELEMENTAL RIFT PHONE REPORT '+new Date().toISOString(),
 s?'FPS: '+r(s.fps)+' average, '+r(s.now)+' recent ('+s.n+' frames, '+seen.mode+')':'FPS: no data. Play for a minute first, then copy again.',
 s?'Frame ms p50/p95/p99: '+r(s.p50)+' / '+r(s.p95)+' / '+r(s.p99)+', game code '+r(s.cpu)+' ms':'',
 s?'Draw calls per frame: '+Math.round(s.draws)+' average, '+s.maxDraws+' max':'',
 'Device: '+navigator.userAgent,
 'Screen: '+innerWidth+'x'+innerHeight+' @'+devicePixelRatio+', canvas '+(cv?cv.width+'x'+cv.height:'?')+', cores '+(navigator.hardwareConcurrency||'?')+', memory '+(navigator.deviceMemory||'?')+' GB',
 'GPU: '+gpu(),
 'Secure page: '+isSecureContext+', in frame: '+(window!==top),
 'WebXR AR: '+seen.xr,
 'Camera: '+seen.camera,
 'Gyro: '+(seen.gyro||'not started')+' ('+seen.events+' orientation events)',
 'Hand tracking: '+(seen.hands||'not started')+(P?', check every '+Math.round(P.interval())+' ms':''),
 'Recent errors: '+(errors.length?'\n- '+errors.join('\n- '):'none')].filter(Boolean).join('\n');}
function copy(){const text=report(),box=panel.querySelector('textarea'),btn=panel.querySelector('button');
 const fallback=()=>{box.hidden=false;box.value=text;box.focus();box.select();let ok=false;try{ok=document.execCommand('copy');}catch(e){}btn.textContent=ok?'Copied':'Hold the text to copy it';if(ok)box.hidden=true;};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(()=>{box.hidden=true;btn.textContent='Copied';},fallback);else fallback();
 setTimeout(()=>btn.textContent='Copy report',4000);}
function build(){panel=document.createElement('div');panel.id='debug';
 panel.style.cssText='position:absolute;z-index:10;right:8px;top:calc(96px + env(safe-area-inset-top,0px));max-width:min(320px,calc(100% - 16px));display:flex;flex-direction:column;align-items:flex-end;gap:4px;pointer-events:none';
 panel.innerHTML='<div style="font:11px/1.35 monospace;white-space:pre;text-align:right;background:rgba(0,0,0,.6);border-radius:6px;padding:3px 7px"></div><button type="button" style="pointer-events:auto;min-height:32px;padding:4px 10px;font-size:12px">Copy report</button><textarea readonly hidden rows="10" aria-label="Phone report" style="pointer-events:auto;user-select:text;-webkit-user-select:text;width:300px;max-width:100%;font:11px monospace"></textarea>';
 $('app').appendChild(panel);panel.querySelector('button').addEventListener('click',copy);}
function show(){const s=stats();panel.firstChild.textContent=(s?'FPS '+Math.round(s.now)+'  p95 '+Math.round(s.p95)+' ms\ndraws '+draws[draws.length-1]:'FPS --  play to measure')+(errors.length?'\nerrors '+errors.length:'');}
function set(v){on=v;if(on&&!panel)build();if(panel){panel.hidden=!on;if(on)show();}const b=$('dbgToggle');if(b){b.textContent='Performance report: '+(on?'on':'off');b.setAttribute('aria-pressed',on);}}
setInterval(()=>{sample();if(on)show();},500);
const b=$('dbgToggle');if(b)b.addEventListener('click',()=>{set(!on);try{localStorage.setItem('er-debug',on?'1':'');}catch(e){}});
let saved='';try{saved=localStorage.getItem('er-debug');}catch(e){}
set(/[?&#]debug\b/.test(location.search+location.hash)||saved==='1');
window.__debug={report,set};
})();
