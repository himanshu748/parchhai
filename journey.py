"""Play with two chapter bookmarks and recover the live renderer after a GL reset."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=[
        '--disable-accelerated-2d-canvas', '--disable-gpu-compositing', '--no-sandbox',
        '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    p = browser.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion='reduce')
    p.set_default_timeout(90000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)[:190]))
    uri=Path('Parchhai.html').resolve().as_uri()
    def show(selector):
        p.wait_for_selector(selector,state='visible')
    def press(*ids):
        p.evaluate("ids=>ids.forEach(id=>document.getElementById(id).click())",ids)
    def saved():
        return p.evaluate("JSON.parse(localStorage.getItem('parchhai.run'))")
    def grab(name):
        if os.getenv('PRINT_DIR'):
            p.screenshot(path=Path(os.environ['PRINT_DIR'])/(name+'.png'))
    p.goto(uri+'#chapter=16')
    p.wait_for_selector('html[data-paint=ready][data-artwork="keeper lantern prism sun tara"]',state='attached')
    p.evaluate('document.fonts.ready')
    show('#play')
    for _ in range(5):
        press('help','cross')
        show('#help:enabled')
    original=saved()
    assert original['i']==15 and len(original['moves'])==5
    p.keyboard.press('t')
    assert p.locator('#thread g').count()==5
    assert p.locator('#status').get_attribute('aria-pressed')=='true'
    grab('Thread')
    p.set_viewport_size(dict(width=844,height=390))
    assert p.locator('#thread g').count()==5
    grab('Wide')
    p.set_viewport_size(dict(width=390,height=844))
    p.locator('#status').tap()
    assert p.locator('#status').get_attribute('aria-pressed')=='false'
    assert original==saved()
    print('Both threads follow the actual route and preserve the save.',flush=True)
    press('help')
    original=saved()
    # Use the browser's standard context-loss simulation, never an application test API.
    p.evaluate("""()=>{
      window.reset=pixelContext()
      function pixelContext() {
        return document.getElementById('world').getContext('webgl2').getExtension('WEBGL_lose_context')
      }
      document.getElementById('cross').click()
      if (!document.getElementById('help').disabled) throw Error('No crossing in progress')
      reset.loseContext()
    }""")
    show('#graphics')
    p.keyboard.press('z')
    assert saved()==original
    p.evaluate("reset.restoreContext()")
    p.wait_for_selector('#graphics',state='hidden')
    show('#help:enabled')
    assert len(saved()['moves'])==6
    p.keyboard.press('z')
    assert saved()['moves']==original['moves']
    p.keyboard.press('z')
    assert len(saved()['moves'])==4
    print('WebGL reset preserved the pending route. Undo still works.',flush=True)
    latest=saved()
    press('homeBtn')
    show('#home')
    press('chapters')
    p.locator('.acts button').first.evaluate('e=>e.click()')
    p.locator('#choices>button').first.evaluate('e=>e.click()')
    show('#play:not([inert])')
    press('right')
    bounds=p.locator('#cross').bounding_box()
    p.mouse.move(bounds['x']+bounds['width']/2,bounds['y']+bounds['height']/2)
    p.mouse.down()
    p.keyboard.press('ArrowLeft')
    p.keyboard.press('ArrowRight')
    p.mouse.up()
    assert p.text_content('#count').startswith('0')
    press('cross')
    show('#help:enabled')
    assert saved()['i']==0
    p.reload()
    show('#start')
    press('start')
    show('#play:not([inert])')
    assert p.text_content('#count').startswith('1')
    press('cross')
    show('#postcard')
    assert saved()==latest and p.is_visible('#leaveLake')
    press('leaveLake')
    show('#start')
    press('start')
    show('#play:not([inert])')
    assert p.text_content('#name')=='First Dawn' and saved()==latest
    assert not errors,errors
    print('Mixed input cancelled. First Light won. First Dawn recovered after reload.')

    # Observe browser animation requests so slow test hosts cannot miss a short stitch.
    p.add_init_script("""{
      const animate = Element.prototype.animate
      window.stitches = []
      Element.prototype.animate = function(frames, options) {
        const effect = animate.call(this, frames, options)
        if (this.localName === 'path' && frames[0]?.d)
          stitches.push([effect.effect.getTiming().iterations, effect.effect.getKeyframes()[1].d])
        return effect
      }
    }""")
    # Use a fresh chapter per setting. Returning to the same lake resumes its trail.
    for chapter, mode in [(13, 'reduce'), (14, 'no-preference')]:
        p.emulate_media(reduced_motion=mode)
        p.goto(uri+'?motion='+mode+'#chapter='+str(chapter))
        show('#play:not([inert])')
        press('help','cross')
        show('#help:enabled')
        stitches=p.evaluate('window.stitches')
        assert p.locator('#thread g').count()==1
        if mode=='reduce':
            assert not stitches
        else:
            assert len(stitches)==3 and all(count==2 and path for count,path in stitches)
    assert not errors,errors
    print('Two tugs rendered on all three stitch strokes. Reduced motion stayed still.')
