"""A monster follows the player's trail round an L wall and through a doorway. Run: node build.js && python3 tests/follow.py"""
import pathlib
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'index.html').as_uri()

# walls: list of [x0,z0,x1,z1]; path: the corners the player walks
SIM = r"""([walls,path,id])=>{const R_=__room,C=__core;C.begin();R_.clearRoom();C.foes=[];C.bolts=[];
 const put=()=>{for(const[a,b,c,d]of walls){const n=Math.ceil(Math.hypot(c-a,d-b)/.1);for(let i=0;i<=n;i++){const x=a+(c-a)*i/n,z=b+(d-b)*i/n,k=Math.round(x/.35)+','+Math.round(z/.35);
   R_.world.wall.add(k);R_.world.block.set(k,{x:Math.round(x/.35)*.35,z:Math.round(z/.35)*.35});}}};
 put();C.eye=[path[0][0],1.5,path[0][1]];const f=C.spawn(id,[path[0][0],0,path[0][1]-.9],true);C.foes=[f];f.p=[path[0][0],0,path[0][1]-.9];f.born=2;f.awake=true;f.ok=null;
 for(let s=1;s<path.length;s++){const[ax,az]=path[s-1],[bx,bz]=path[s],n=Math.ceil(Math.hypot(bx-ax,bz-az)/.05);
   for(let i=1;i<=n;i++){C.eye=[ax+(bx-ax)*i/n,1.5,az+(bz-az)*i/n];__nav.record(C.eye[0],C.eye[2]);}}
 let jump=0;for(let i=0;i<30*25;i++){C.S().hp=100;const[x,,z]=f.p;C.think(f,1/30);jump=Math.max(jump,Math.hypot(f.p[0]-x,f.p[2]-z));__nav.record(C.eye[0],C.eye[2]);}
 return{jump,d:Math.hypot(f.p[0]-C.eye[0],f.p[2]-C.eye[2]),see:R_.walkFree(f.p[0],f.p[2],C.eye[0],C.eye[2])};}"""

CASES = {
    'L wall': ([[1.4, -3, 1.4, 1.4], [-1, 1.4, 1.4, 1.4]], [[0, 0], [-2, 0], [-2, 3], [3, 3], [3, 0]]),
    'doorway': ([[-4, 1.4, -.6, 1.4], [.6, 1.4, 4, 1.4]], [[-2.5, 0], [0, .5], [0, 2.5], [-2.5, 3]]),
}

with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = br.new_context(viewport={'width': 390, 'height': 800}).new_page()
    errors, failed = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http*://**', lambda r: r.abort())
    page.goto(PAGE)
    page.evaluate('__core.begin()')
    page.wait_for_timeout(300)
    # stop the live game so only the simulation moves things
    page.evaluate("window.requestAnimationFrame=()=>0")
    page.wait_for_timeout(200)
    for name, (walls, path) in CASES.items():
        for mon in ['infernal_demon', 'bone_reaper']:
            r = page.evaluate(SIM, [walls, path, mon])
            ok = r['see'] and r['d'] < 4.5 and r['jump'] < .6
            print(('PASS ' if ok else 'FAIL ') + f'{mon} gets through {name} ({r["d"]:.1f} m away)')
            if not ok:
                failed.append(name)
    br.close()

if errors:
    print('page errors:', errors)
print('failed:', failed or 'none')
raise SystemExit(1 if failed or errors else 0)
