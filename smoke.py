"""Browser acceptance test. Set CHROME to the path of a Chromium binary."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
 p.set_default_timeout(35000)
 errors=[]
 p.on("pageerror",lambda err:errors.append(err) or print(err,flush=True))
 p.goto(Path('Parchhai.html').resolve().as_uri())
 def touch(control):p.locator("#"+control).tap(timeout=15000)
 def ready():p.wait_for_selector('#dialog',state='hidden');p.wait_for_selector('#help:enabled:visible')
 p.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
 touch('galleryBtn')
 for item in ['The Keeper','The Last Flame','The Sunstone','Tara','The First Study']:
  p.wait_for_selector('#turntable:visible')
  assert p.inner_text('#heading')==item
  touch('nextModel')
 touch('dismiss')
 touch('sound');touch('nightPost');touch('riverSkip');ready()
 touch('right');touch('cross');ready();touch('undoBtn');ready()
 assert p.inner_text('#count')=='0 / 1 LAMP'
 for level in range(16):
  ready()
  if level in (3,7):p.screenshot(path='board'+str(level)+'.jpg',quality=92)
  if level==5:p.set_viewport_size(dict(width=820,height=580))
  moves=(2 if level>=12 else 1)+int(p.inner_text('#count').split('/')[1].split()[0])
  print('Playing chapter',level+1,'in',moves,'moves',flush=True)
  for step in range(moves):
   ready();touch('help')
   assert not p.locator('#cross').is_disabled(),(level,step,p.inner_text('#tip'))
   touch('cross')
  p.wait_for_selector('#dialog:visible')
  print(level+1,moves,p.inner_text('#heading'),flush=True)
  touch('next')
 p.wait_for_selector('#start:visible')
 p.reload();touch('chapters');assert '16 / 16 COMPLETE' in p.inner_text('#overline').upper()
 assert not errors,errors
 print('All chapters passed. No page errors. Progress persisted.')
