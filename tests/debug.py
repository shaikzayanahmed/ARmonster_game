"""Debug overlay checks. Run: node build.js && python3 tests/debug.py"""
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = (pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'index.html').as_uri()
failed = []


def check(name, ok):
    print(('PASS ' if ok else 'FAIL ') + name)
    if not ok:
        failed.append(name)


with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                                  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--allow-file-access-from-files'])
    ctx = br.new_context(permissions=['camera', 'clipboard-read', 'clipboard-write'], viewport={'width': 390, 'height': 800})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http*://**', lambda r: r.abort())
    page.goto(PAGE)
    check('off by default', page.evaluate("!document.getElementById('debug')"))
    page.click('#dbgToggle')
    check('menu toggle shows overlay', page.is_visible('#debug'))
    page.reload()
    check('toggle is remembered', page.is_visible('#debug'))
    page.evaluate('__core.begin()')
    page.wait_for_timeout(5000)
    page.evaluate("setTimeout(()=>{throw new Error('boom-test')})")
    page.wait_for_timeout(600)
    page.click('#debug button')
    page.wait_for_timeout(300)
    text = page.evaluate("navigator.clipboard.readText().catch(()=>'')") or page.evaluate('__debug.report()')
    print(text)
    check('report has FPS and draw calls', 'FPS: no data' not in text and 'Draw calls per frame: ' in text and 'per frame: 0 ' not in text)
    check('report has errors and AR support', 'boom-test' in text and 'WebXR AR: ' in text)
    check('only the test error', [e for e in errors if 'boom-test' not in e] == [])
    page.goto(PAGE + '?debug')
    check('?debug shows overlay', page.is_visible('#debug'))
    br.close()
sys.exit(1 if failed else 0)
