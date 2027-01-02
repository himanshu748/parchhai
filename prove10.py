from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-webgl','--disable-accelerated-2d-canvas'])
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.route('https://lake.test/**',lambda route:route.fulfill(path='docs/'+(route.request.url.split('/')[-1] or 'index.html')))
 pg.goto('https://lake.test/')
 pg.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
 pg.wait_for_selector('html[data-paint=ready]',state='attached')
 pg.evaluate('document.fonts.ready')
 for w,h in [(390,844),(320,568),(844,390),(1280,720)]:
  pg.set_viewport_size(dict(width=w,height=h))
  pg.evaluate('document.fonts.ready')
  assert pg.evaluate("""['start','watch3d','galleryBtn','daily','chapters','boats','nightPost','silk','sound'].every(id=>{const b=document.getElementById(id),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})"""),w
 pg.click('#watch3d')
 assert pg.is_visible('#previewClip')
 pg.keyboard.press('Escape')
 assert not pg.is_visible('#trailer')
 pg.click('#galleryBtn')
 pg.wait_for_selector('#turntable:visible')
 for i in range(5):
  layers=[]
  for f in ('Paint','Clay','Wire'):
   pg.get_by_role('button',name=f,exact=True).click()
   layers.append(pg.evaluate('document.getElementById("turntable").toDataURL().length'))
  assert len(set(layers))==3 and min(layers)>4000,layers
  print('Surface renders',layers)
  pg.click('#nextModel')
 pg.click('#dismiss')
 pg.click('#nightPost');pg.click('#riverSkip')
 pg.wait_for_selector('#play')
 pg.click('#right');pg.click('#cross');pg.wait_for_selector('#cross:enabled');pg.click('#cross');pg.wait_for_selector('#postcard')
 assert not errors,errors
 print('Menu, five software-rendered meshes, trailer dialog and gold verified.')
