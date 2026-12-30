"""Hand tracking end to end with a stand-in model: camera copy, background worker, gesture code."""
import pathlib
from playwright.sync_api import sync_playwright
PAGE=(pathlib.Path(__file__).resolve().parents[1]/'dist/index.html').as_uri()
FAKE="""module.exports={FilesetResolver:{forVisionTasks:async()=>({})},HandLandmarker:{createFromOptions:async()=>({detectForVideo:(img)=>{
 if(!(img.width>0&&img.data.length===img.width*img.height*4&&img.data[0]>200&&img.data[1]<60))return{landmarks:[]};
 const lm=Array.from({length:21},(_,i)=>({x:.4+(i%5)*.04,y:.7-Math.floor(i/5)*.08,z:0}));return{landmarks:[lm],worldLandmarks:[lm]};}})}};"""
fail=[]
def check(name,ok):
    print(('PASS ' if ok else 'FAIL ')+name)
    if not ok: fail.append(name)
with sync_playwright() as pw:
    br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=br.new_context();errs=[]
    ctx.route('http*://**',lambda r:r.fulfill(body=FAKE,content_type='text/javascript',headers={'access-control-allow-origin':'*'}) if r.request.url.endswith('vision_bundle.cjs') else r.abort())
    # a blob worker's downloads cannot be routed, so hand the stand-in to the worker itself
    ctx.add_init_script('''{const B=Blob,fake='''+repr(FAKE)+''';window.Blob=class extends B{constructor(p,o){
      if(String(p[0]).includes('vision_bundle.cjs'))p=['self.fetch=async()=>({text:async()=>'+JSON.stringify(fake)+'});',...p];super(p,o);}};}''')
    pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(PAGE);pg.wait_for_timeout(500)
    pg.evaluate("""()=>{__core.begin();const gl=R.gl,tex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,0,0,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.activeTexture(gl.TEXTURE0);
      const step=()=>{__powers.xrHands(gl,{getCameraImage:()=>tex},{camera:{width:640,height:480}});requestAnimationFrame(step);};step();}""")
    pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>({on:__powers.hand.on,where:__powers.looks().where,err:R.gl.getError(),two:!!R.gl.fenceSync})")
    print(r)
    check('WebGL 2 in use',r['two']);check('model runs in the background',r['where']=='background');check('camera picture reaches it and a hand is read',r['on']);check('no GL or page errors',r['err']==0 and not errs)
    br.close()
print('failed:',', '.join(fail) or 'none')
