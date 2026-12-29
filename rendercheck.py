"""Count WebGL submissions for one reproducible east-facing view of First Dawn."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,json
baseline = len(sys.argv)>1
path=Path(sys.argv[1] if baseline else 'Parchhai.html').resolve().as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-accelerated-2d-canvas','--disable-gpu-compositing','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(90000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)[:170]))
    page.add_init_script("""window.stats={calls:0,instanced:0,triangles:0}
    for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
        const original=WebGL2RenderingContext.prototype[method]
        WebGL2RenderingContext.prototype[method]=function(...args) {
            if (this.canvas.id==='world') {
                stats.calls++
                const repeated=method.endsWith('Instanced')
                if(repeated)stats.instanced++
                if(args[0]===this.TRIANGLES)
                    stats.triangles+=args[method.includes('Arrays')?2:1]*(repeated?args.at(-1):1)/3
            }
            return original.apply(this,args)
        }
    }
    let queue=[],time=300
    window.requestAnimationFrame=fn=>queue.push(fn)
    window.advance=()=>{time+=120;const list=queue;queue=[];for (const cb of list)cb(time)}
    """)
    page.goto(path+'#chapter=16')
    page.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"][data-paint=ready]',state='attached')
    page.evaluate('document.fonts.ready')
    data=page.evaluate("""()=>{
        advance()
        stats.calls=stats.instanced=stats.triangles=0
        for(let k=0;k<4;k++)document.getElementById('right').click()
        advance()
        return stats
    }""")
    assert data['calls']>0 and data['triangles']>60000,(data,errors)
    print('First Dawn, east',json.dumps(data),flush=True)
    if os.getenv('PRINT_DIR'):
        page.screenshot(path=Path(os.environ['PRINT_DIR'])/('before.png' if baseline else 'after.png'))
    if not baseline:
        assert data['calls']<60 and data['instanced']>=4
    assert not errors,errors
