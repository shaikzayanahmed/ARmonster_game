"""Sounds are placed relative to where the player looks, and attacks from behind warn. Run: node build.js && python3 tests/audio.py"""
import pathlib
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'index.html').as_uri()

with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = br.new_context(viewport={'width': 390, 'height': 800}).new_page()
    errors, failed = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http*://**', lambda r: r.abort())
    page.goto(PAGE)
    page.evaluate('__core.begin()')
    page.wait_for_timeout(300)

    def check(name, js):
        ok = page.evaluate('()=>{' + js + '}')
        print(('PASS ' if ok else 'FAIL ') + name)
        if not ok:
            failed.append(name)

    check('turning the head swings the sound', """const A=__audio,e=[0,1.5,0],p=[2,1.5,0],ahead=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],turned=[-1,0,0,0,0,1,0,0,0,0,-1,0,0,0,0,1];
      return A.rel(p,e,ahead)[0]>1.9&&A.rel(p,e,turned)[0]<-1.9&&A.behind(A.rel([0,1.5,2],e,ahead))&&!A.behind(A.rel([0,1.5,-2],e,ahead));""")
    for label, z, expect in [('in front is quiet', -1.2, 0), ('behind warns', 1.2, 1)]:
        page.evaluate(f"""__core.foes=[];__audio.warnings=0;const f=__core.spawn('bone_reaper',[0,0,{z}],true);f.p=[0,0,{z}];f.born=2;f.awake=true;f.cd=0;__core.foes=[f];""")
        page.wait_for_timeout(1500)
        check('attack ' + label, f"return (__audio.warnings>0)==={'true' if expect else 'false'};")
    check('a sound node can be built', "const c=new AudioContext();return !!__audio.at(c,[1,0,1],[0,1.5,0],[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);")
    br.close()

if errors:
    print('page errors:', errors)
print('failed:', failed or 'none')
raise SystemExit(1 if failed or errors else 0)
