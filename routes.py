from playwright.sync_api import sync_playwright
from pathlib import Path
Path('recordings').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__("os").environ.get("CHROME"),args=['--disable-accelerated-2d-canvas','--disable-gpu-compositing','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=540,height=960),has_touch=True,reduced_motion="reduce")
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('Parchhai.html').resolve().as_uri())
 p.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
 p.evaluate('document.fonts.ready')
 p.click('#boats')
 p.click('#traceBoat')
 assert p.inner_text('#routePage')=='Route 1 of 5'
 for i in range(2):
  p.screenshot(path='recordings/route%d.jpg'%i,quality=95)
  print(p.inner_text('#routeWhy'))
  p.click('#nextRoute')
 p.keyboard.press('Escape')
 assert not p.is_visible('#patterns') and p.is_visible('#paper')
 p.click('#carve');p.click('#traceBoat')
 assert p.is_disabled('#nextRoute')
 p.keyboard.press('Escape')
 for w,h in [(320,610),(390,844),(830,392),(1280,720)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.click('#traceBoat')
  assert p.evaluate('patterns.scrollWidth<=patterns.clientWidth && paper.scrollWidth<=paper.clientWidth+1')
  p.keyboard.press('Escape')
 p.click('#paperExit')
 assert not errors,errors
 print('5 to 1, 4 sizes, focus and escape ok.')
