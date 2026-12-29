"""Gesture tests with synthetic hand landmarks. Run: node build.js && python3 tests/gestures.py"""
import pathlib
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'index.html').as_uri()

JS = r"""
window.mk=(o={})=>{const{ext=[0,0,0,0],thumb=false,scale=1,roll=0,tilt=0,cx=.5,cy=.6,noise=0}=o;
 const p=Array.from({length:21},()=>[0,0,0]);
 [[-.025,-.09],[0,-.095],[.022,-.088],[.042,-.078]].forEach(([x,y],i)=>{const m=5+i*4,l=Math.hypot(x,y),u=[x/l,y/l];p[m]=[x,y,0];
  const at=(a,b)=>[x+u[0]*a,y+u[1]*a,b];
  if(ext[i]){p[m+1]=at(.035,0);p[m+2]=at(.058,0);p[m+3]=at(.078,0);}else{p[m+1]=at(.028,-.02);p[m+2]=at(.012,-.035);p[m+3]=at(-.008,-.025);}});
 const t=thumb?[[-.03,-.02],[-.055,-.04],[-.075,-.058],[-.095,-.075]]:[[-.03,-.02],[-.042,-.045],[-.03,-.065],[-.012,-.07]];
 t.forEach(([x,y],i)=>p[1+i]=[x,y,i>1&&!thumb?-.02:0]);
 const cr=Math.cos(roll),sr=Math.sin(roll),ct=Math.cos(tilt),st=Math.sin(tilt);
 const world=p.map(([x,y,z])=>{[x,y]=[x*cr-y*sr,x*sr+y*cr];[y,z]=[y*ct-z*st,y*st+z*ct];return{x,y,z};});
 const j=()=>(Math.random()-.5)*noise;
 return{world,lm:world.map(q=>({x:cx+q.x*1.8*scale/.75+j(),y:cy+q.y*1.8*scale+j(),z:q.z*1.8*scale}))};};
window.clock=1e5;
/* feed a pose every 60 ms; o may be a function of progress 0..1 */
window.run=(ms,o,step=60)=>{const out=[];for(let t=0;t<=ms;t+=step){clock+=step;const a=mk(typeof o==='function'?o(t/ms):o);out.push(__powers._feed(a.lm,a.world,480,640,clock));}return out;};
window.fresh=()=>{__powers.reset();__powers.select(1);clock+=5000;};
"""

with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                                  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--allow-file-access-from-files'])
    page = br.new_context(permissions=['camera'], viewport={'width': 390, 'height': 800}).new_page()
    errors, failed = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http*://**', lambda r: r.abort())
    page.goto(PAGE)
    page.evaluate(JS)

    def check(name, js):
        ok = page.evaluate('()=>{' + js + '}')
        print(('PASS ' if ok else 'FAIL ') + name)
        if not ok:
            failed.append(name)

    page.evaluate('__core.begin()')
    page.wait_for_timeout(800)

    check('finger count 0-4 at any roll and tilt', """
      for(let n=0;n<5;n++)for(const roll of [-2.5,-1.2,0,1.2,3.1])for(const tilt of [-.9,0,.9]){
        const a=mk({ext:[0,1,2,3].map(i=>i<n),roll,tilt});__powers.reset();
        const h=__powers._analyse(a.lm,.75,a.world);if(h.fingers!==n){console.log(n,roll,tilt,h.fingers);return false;}}return true;""")
    check('holding 1-4 selects, with noise', """
      for(const n of [2,3,4,1]){clock+=1000;run(900,{ext:[0,1,2,3].map(i=>i<n),noise:.006});if(__powers.selected()!==n)return false;}return true;""")
    check('brief misreads do not switch power', """
      fresh();for(let i=0;i<10;i++){run(180,{ext:[1,0,0,0]});run(60,{ext:[1,1,0,0]});}return __powers.selected()===1;""")
    check('fist charges', "fresh();run(1600,{});return __powers.hand.fist&&__powers.hand.charge>.95;")
    check('quick push casts', "fresh();run(900,{});return run(300,u=>({scale:1-.4*u})).includes('push');")
    check('push still casts at 8 Hz', "fresh();run(900,{},120);return run(360,u=>({scale:1-.4*u}),120).includes('push');")
    check('slow drift does not cast', "fresh();run(900,{});return !run(4000,u=>({scale:1-.45*u,noise:.006})).includes('push');")
    check('tracking dropout does not cast', "fresh();run(900,{});clock+=400;return !run(600,{scale:.6}).includes('push');")
    check('one bad frame does not cast', "fresh();run(900,{});const r=[...run(0,{scale:.6}),...run(600,{})];return !r.includes('push');")
    check('tilting the wrist does not cast', "fresh();run(900,{});return !run(300,u=>({tilt:1.1*u})).includes('push');")
    check('no cast without a fist', "fresh();const o={ext:[1,0,0,0]};run(600,o);return !run(300,u=>({...o,scale:1-.4*u})).includes('push');")
    check('aim follows the hand', """
      fresh();const aim=cx=>{__powers.reset();clock+=2000;run(900,{cx});run(300,u=>({cx,scale:1-.4*u}));return __powers.hand.aim;};
      const l=aim(.35),r=aim(.65),eye=__game.eye(),f=__game.fwd(),side=d=>d[0]*-f[2]+d[2]*f[0];return side(r)-side(l)>.1;""")
    check('open palm raises shield, closing drops it', """
      fresh();const o={ext:[1,1,1,1],thumb:true};run(720,o);const up=__powers.shielded()&&__powers.selected()===1;
      run(600,{ext:[1,0,0,0]});return up&&!__powers.shielded();""")
    check('detection slows on slow frames and recovers', """
      for(let i=0;i<200;i++)__powers._pace(45);const slow=__powers.interval();for(let i=0;i<600;i++)__powers._pace(16);
      return slow===130&&__powers.interval()===45;""")

    check('rock sign steps through the great powers once per sign', """
      fresh();const rock={ext:[1,0,0,1]},rest={ext:[1,0,0,0]};run(1500,rock);if(__powers.selected()!==5)return false;
      run(600,rest);run(900,rock);return __powers.selected()===6;""")
    check('shield blocks in front only and drains', """
      fresh();run(600,{ext:[1,1,1,1],thumb:true});const C=__core,P=__powers,e=C.eye,f=C.fwd(),at=k=>[e[0]+f[0]*k,e[1],e[2]+f[2]*k];
      C.S().hp=100;const en=P.energy();C.hurt(10,at(2));const a=C.S().hp===100&&P.energy()<en;C.hurt(10,at(-2));return a&&C.S().hp===90;""")
    check('a hard enough hit breaks the shield', """
      fresh();run(600,{ext:[1,1,1,1],thumb:true});const C=__core,e=C.eye,f=C.fwd();C.S().hp=100;C.hurt(100,[e[0]+f[0]*2,e[1],e[2]+f[2]*2]);
      return !__powers.shielded()&&__powers.energy()===0;""")
    for i, name in [(5, 'lance'), (6, 'gravity well')]:
        check(name + ' damages an enemy ahead', f"""
          fresh();const C=__core,e=C.eye;C.foes=[];const f=C.spawn('ancient_golem',[e[0],0,e[2]-3],true);f.p=[e[0],0,e[2]-3];f.born=2;__rift.look(0);
          __powers.select({i});__powers.cast(0,R.V.norm(R.V.sub(C.corePos(f),e)));for(let n=0;n<120;n++)__powers.update(1/30);__powers.select(1);return f.hp<f.max;""")
    check('sanctuary heals', "fresh();__core.S().hp=40;__powers.select(7);__powers.cast(0);__powers.select(1);return __core.S().hp===80;")
    br.close()

if errors:
    print('page errors:', errors)
print('failed:', failed or 'none')
raise SystemExit(1 if failed or errors else 0)
