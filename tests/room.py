"""Fake 3 x 4 m room: nothing spawns, blinks or orbits outside it. Run: node build.js && python3 tests/room.py"""
import pathlib
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'index.html').as_uri()

SETUP = r"""
window.quad=(a,b,c,d,flat,label)=>({pts:[a,b,c,d],flat,y:(a[1]+b[1]+c[1]+d[1])/4,low:Math.min(a[1],b[1],c[1],d[1]),area:flat?12:8,label:label||''});
window.makeRoom=()=>{const R_=__room;R_.clearRoom();const X=1.5,Z=2,H=2.4,v=(x,y,z)=>[x,y,z];
 R_.room.planes=[quad(v(-X,0,-Z),v(X,0,-Z),v(X,0,Z),v(-X,0,Z),true,'floor'),
  ...[[-X,-Z,X,-Z],[X,-Z,X,Z],[X,Z,-X,Z],[-X,Z,-X,-Z]].map(([a,b,c,d])=>quad(v(a,0,b),v(c,0,d),v(c,H,d),v(a,H,b),false,'wall'))];
 R_.mapRoom();};
window.out=f=>Math.abs(f.p[0])>1.6||Math.abs(f.p[2])>2.15;
/* run one monster for sec seconds; the player stays in the middle and cannot die */
window.sim=(id,sec,at)=>{__core.foes=[];__core.bolts=[];const f=__core.spawn(id,at,true);__core.foes=[f];
 const r={outStart:out(f),outFrames:0,far:0,moved:0,boltOut:0};const s=f.p.slice();
 for(let i=0;i<sec*30;i++){__core.S().hp=100;__core.think(f,1/30);
  if(i>30*5||!at){if(out(f))r.outFrames++;}
  r.moved=Math.max(r.moved,Math.hypot(f.p[0]-s[0],f.p[2]-s[2]));}
 r.f=f;return r;};
0;
"""

with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = br.new_context(viewport={'width': 390, 'height': 800}).new_page()
    errors, failed = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http*://**', lambda r: r.abort())
    page.goto(PAGE)
    page.evaluate(SETUP)
    page.evaluate('__core.begin()')
    page.wait_for_timeout(500)

    def check(name, js):
        ok = page.evaluate('()=>{makeRoom();' + js + '}')
        print(('PASS ' if ok else 'FAIL ') + name)
        if not ok:
            failed.append(name)

    check('room is mapped', "const w=__room.world;return w.known&&w.wall.size>20&&w.reach>1.5&&w.reach<3;")
    for i in ['void_spawn', 'bone_reaper', 'infernal_demon', 'ancient_golem', 'shadow_wraith', 'plague_beast',
              'arcane_mage', 'stone_sentinel', 'ember_wisp', 'rift_crawler', 'grave_priest', 'frost_herald', 'elder_dragon', 'void_titan']:
        check(i + ' stays inside', f"""for(let n=0;n<3;n++){{const r=sim('{i}',40);if(r.outStart||r.outFrames){{console.log(r.outFrames);return false;}}}}return true;""")
    check('spawn point outside the room is moved in', "return !sim('bone_reaper',1,[0,0,-7]).outStart;")
    check('dragon circles indoors', "return sim('elder_dragon',8).moved>.5;")
    check('a monster stranded behind a wall comes back', """
      const f=__core.spawn('arcane_mage',null,true);__core.foes=[f];f.born=2;f.p=[0,0,-6];f.ok=null;
      for(let i=0;i<150;i++){__core.S().hp=100;__core.think(f,1/30);}return !out(f);""")
    check('unseen monster wakes by timeout', "const r=sim('infernal_demon',9,[0,0,1.8]);return r.f.awake;")
    check('floor stays put after the rift opens', """
      const R_=__room,y=__core.floor();R_.room.planes.push(quad([0,-.6,0],[1,-.6,0],[1,-.6,1],[0,-.6,1],true,'floor'));
      for(let i=0;i<20;i++)R_.mapRoom();return Math.abs(__core.floor()-y)<.001;""")
    check('wisp explodes on reaching the player', """
      __core.foes=[];const f=__core.spawn('ember_wisp',[0,0,-1.2],true);__core.foes=[f];f.born=2;f.awake=true;__core.S().hp=100;
      for(let i=0;i<120&&!f.dead;i++)__core.think(f,1/30);return !!f.dead&&__core.S().hp<100&&__core.S().kills===0;""")
    check('priest heals a hurt ally', """
      __core.foes=[];const p=__core.spawn('grave_priest',[0,0,-1.8],true),a=__core.spawn('bone_reaper',[1,0,-1],true);__core.foes=[p,a];p.born=a.born=2;p.awake=true;p.cd=0;a.hp=20;
      for(let i=0;i<90;i++){__core.S().hp=100;__core.think(p,1/30);}return a.hp>20;""")
    check('herald armour soaks damage until it shatters', """
      __core.foes=[];const f=__core.spawn('frost_herald',[0,0,-1.8],true);__core.foes=[f];f.born=2;const at=[9,9,9];
      __core.damage(f,40,at);const soft=f.max-f.hp;__core.damage(f,200,at);const a=f.hp;__core.damage(f,40,at);return soft<20&&a-f.hp>30;""")
    br.close()

if errors:
    print('page errors:', errors)
print('failed:', failed or 'none')
raise SystemExit(1 if failed or errors else 0)
