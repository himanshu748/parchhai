"""Resume a late game across reload, check gold integrity and inspect models."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844),reduced_motion='reduce',has_touch=True,device_scale_factor=0.7)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 uri=Path('Parchhai.html').resolve().as_uri()
 p.goto(uri+'#chapter=16')
 def wait(): p.wait_for_selector('#help:enabled:visible',timeout=50000)
 def act(key):p.locator('#'+key).evaluate('b=>b.click()')
 wait()
 assert p.inner_text('#name')=='First Dawn'
 for n in range(3):
  act('help');act('cross');wait()
 state=[p.inner_text(x) for x in ['#turn','#count']]
 assert 'MOON' in state[0].upper()
 p.reload()
 p.wait_for_selector('#start:visible')
 assert 'RESUME' in p.inner_text('#start').upper()
 act('start');wait()
 assert state==[p.inner_text(x) for x in ['#turn','#count']]
 act('undoBtn'); assert 'SUN' in p.inner_text('#turn').upper()
 for n in range(11):
  act('help');act('cross');wait()
 p.wait_for_selector('#dialog:visible')
 assert p.inner_text('#heading')=='Daybreak' and 'GOLD' not in p.inner_text('#overline').upper()
 assert not p.evaluate("localStorage.getItem('parchhai.run')")
 p.goto(uri+'?art#collection')
 p.wait_for_selector('#turntable:visible')
 for t in ['14,806','2,600','10,000','13,714','12,500']:
  for n in (2,3,1):
   act(f'study button:nth-child({n})')
   if n>1: assert t in p.inner_text('#rotateLabel')
  act('nextModel')
 p.evaluate("localStorage.setItem('parchhai.run',JSON.stringify({i:15,moves:[5,97],dir:4,hints:0,undos:0}))")
 p.reload()
 p.wait_for_selector('#start:visible')
 assert 'RESUME' not in p.inner_text('#start').upper()
 assert not errors,errors
 print('Chapter links, saved turns, undo, assisted win, all gallery views and invalid saves passed.')
