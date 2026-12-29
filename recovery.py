"""Exercise navigation, resource reversals and recovery on the delivered HTML."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844),reduced_motion='reduce',has_touch=True)
 p.set_default_timeout(38000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.goto(Path('Parchhai.html').resolve().as_uri())
 p.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
 def tap(selector):p.locator(selector).tap()
 def ready():
  p.wait_for_selector('#dialog',state='hidden')
  p.wait_for_selector('#help:enabled:visible')
 def choose(act,index):
  tap('#chapters');tap(f'.acts button:nth-child({act})')
  p.locator('#choices>button').nth(index).tap();ready()
 def photo(name):
  if os.getenv('CAPTURE'):
   p.wait_for_timeout(340)
   p.screenshot(path=name+'.jpg',quality=94)
 choose(4,3);photo('final-night')
 tap('#help');tap('#cross');ready()
 assert 'MOON' in p.inner_text('#turn').upper()
 photo('final-moon')
 tap('#undoBtn');assert 'SUN' in p.inner_text('#turn').upper()
 tap('#homeBtn');p.wait_for_selector('#start:visible')
 choose(3,0);tap('#help')
 assert p.inner_text('#cross').upper()=='STRETCH'
 tap('#cross');ready()
 assert '0 / 1' in p.inner_text('#turn')
 tap('#undoBtn');assert '1 / 1' in p.inner_text('#turn')
 tap('#rules');tap('#dismiss');ready()
 assert '0 / 3' in p.inner_text('#count')
 print('Twin turns, long crossing refund and restart passed.',flush=True)
 tap('#homeBtn');p.wait_for_selector('#start:visible')
 choose(1,1);tap('#right');tap('#right');tap('#cross');ready();tap('#help')
 assert 'Undo 1' in p.inner_text('#tip')
 tap('#reclaim');assert '0 / 3' in p.inner_text('#count')
 for _ in range(4):
  tap('#help');tap('#cross');ready()
 p.wait_for_selector('#dialog:visible')
 assert 'Gold' not in p.inner_text('#overline')
 photo('route-recap')
 p.reload()
 assert p.evaluate("JSON.parse(localStorage.getItem('parchhai.v2')).cleared")==[1]
 assert not errors,errors
 print('Rewind, route recovery, assisted finish and out-of-order saves passed.')
