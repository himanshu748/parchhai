from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pp:
 b=pp.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
 p.set_default_timeout(80000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('Parchhai.html').resolve().as_uri())
 p.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
 def snap(name):p.screenshot(path=name+'.jpg',quality=95)
 snap('keeperTitle')
 p.locator('#galleryBtn').tap()
 p.wait_for_selector('#turntable:visible')
 for item in ['The Keeper','The Last Flame','The Sunstone','Tara','The First Study']:
  assert p.inner_text('#heading')==item
  p.locator('#turntable').focus()
  p.keyboard.press('ArrowRight')
  p.locator('#nextModel').tap()
 p.locator('#dismiss').tap()
 p.locator('#nightPost').tap();p.locator('#riverSkip').tap()
 p.wait_for_selector('#skipFilm:visible')
 p.locator('#skipFilm').evaluate('el=>el.click()')
 p.wait_for_selector('#play:visible')
 p.wait_for_timeout(580)
 p.touchscreen.tap(196,405)
 p.wait_for_selector('#cross:enabled')
 p.touchscreen.tap(196,405)
 p.wait_for_selector('#undoBtn:enabled')
 p.wait_for_timeout(540)
 snap("afterWalk")
 p.keyboard.press('Space')
 p.wait_for_selector('#dialog:visible')
 assert p.inner_text('#heading')=='First Light'
 p.locator('#next').tap()
 p.wait_for_selector('#dialog',state='hidden')
 p.keyboard.press('ArrowRight');p.keyboard.press('ArrowRight')
 p.keyboard.press('Space');p.wait_for_selector('#undoBtn:enabled')
 p.keyboard.press('h')
 print(p.inner_text('#tip'),flush=True)
 assert 'Undo 1' in p.inner_text('#tip')
 p.keyboard.press('z');p.wait_for_timeout(580);assert p.inner_text('#count')=='0 / 3 LAMPS'
 p.reload()
 p.wait_for_selector('#chapters:visible')
 p.locator('#chapters').tap()
 assert "1 / 16 COMPLETE" in p.inner_text("#overline").upper()
 assert not errors,errors
 print("Passed gallery, pointer crossings with motion, keyboard, chapter completion, hints, undo and saved unlock.")
