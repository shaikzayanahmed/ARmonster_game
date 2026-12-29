"""Fake depth image: a surface 2 m ahead blocks bolts, melee, shots and powers. Run: node build.js && python3 tests/cover.py"""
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
    page.wait_for_timeout(500)
    # camera at eye height looking down -z, with everything seen at depth d
    page.evaluate("""window.depth=d=>{const C=__core;C.foes=[];C.bolts=[];C.S().hp=100;const e=C.eye;
      __occlude.sample({getDepthInMeters:()=>d},R.M.persp(1.2,.5,.05,100),R.M.rigidInv([1,0,0,0,0,1,0,0,0,0,1,0,e[0],e[1],e[2],1]));return e;}""")

    def check(name, js):
        ok = page.evaluate('()=>{' + js + '}')
        print(('PASS ' if ok else 'FAIL ') + name)
        if not ok:
            failed.append(name)

    check('point behind the surface is hidden, in front is not', """const e=depth(2),B=__game.blocked;
      return B(e,[e[0],e[1],e[2]-3])&&!B(e,[e[0],e[1],e[2]-1.5]);""")
    check('a hand close to the lens is not cover', "const e=depth(.4);return !__game.blocked(e,[e[0],e[1],e[2]-3]);")
    for label, d, expect in [('behind cover', 2, False), ('in the open', 6, True)]:
        check('lightning ' + label, f"""const e=depth({d}),f=__core.spawn('ancient_golem',[e[0],0,e[2]-3.5],true);__core.foes=[f];f.born=2;f.p=[e[0],0,e[2]-3.5];
          __powers.reset();__powers.select(3);__powers.cast(0);__powers.select(1);return (f.hp<f.max)==={str(expect).lower()};""")
    page.evaluate("depth(2);const e=__core.eye;__core.bolts=[{p:[e[0],e[1],e[2]-3],v:[0,0,4],sp:4,c:'#ffffff',dmg:10,s:.14,hp:1,h:0,t:0}]")
    page.wait_for_timeout(1500)
    check('enemy bolt stops on cover', "return __core.S().hp===100&&!__core.bolts.length;")
    br.close()

if errors:
    print('page errors:', errors)
print('failed:', failed or 'none')
raise SystemExit(1 if failed or errors else 0)
