"""Regression test for gestures, held keys, story unlocks and read-only navigation."""
import os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, tempfile.TemporaryDirectory() as scratch:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'),args=[
        '--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox',
        '--disable-accelerated-2d-canvas','--disable-gpu-compositing'])
    p = browser.new_page(viewport={'width':540,'height':960},has_touch=True,
                         reduced_motion='reduce',device_scale_factor=.75)
    p.set_default_timeout(90000)
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e)[:250]))
    def tap(name):
        p.locator('#'+name).tap()
    def wait(selector):
        p.wait_for_selector(selector,state='visible')
    def shot(name):
        p.screenshot(path=Path(os.getenv('PRINT_DIR',scratch))/(name+'.jpg'),quality=95)
    def drag(x,y,X,Y):
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(X,Y,steps=4)
        p.mouse.up()
    def state():
        return p.evaluate('JSON.stringify(localStorage)')
    p.goto(Path('Parchhai.html').resolve().as_uri())
    p.wait_for_selector('html[data-paint=ready]',state='attached')
    p.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
    p.evaluate('document.fonts.ready')
    tap('chapters')
    assert p.is_disabled('#readStory')
    tap('dismiss')
    tap('nightPost');tap('riverSkip')
    wait('#help:enabled')
    # Aim, drag vertically, right click and turn away. None should move.
    p.touchscreen.tap(270,450)
    assert p.is_enabled('#cross')
    drag(270,450,274,554)
    p.mouse.click(270,450,button='right')
    drag(260,698,132,694)
    assert p.is_disabled('#cross') and p.text_content('#count').startswith('0')
    p.touchscreen.tap(270,450)
    p.touchscreen.tap(270,450)
    wait('#help:enabled')
    assert p.text_content('#count').startswith('1')
    # Undo and replay using a held key. The OS repeat must not auto-cross the gate.
    tap('undoBtn')
    assert p.is_enabled('#cross')
    p.keyboard.down('Space')
    wait('#help:enabled')
    p.keyboard.down('Space')
    p.keyboard.up('Space')
    p.wait_for_timeout(530)
    assert p.is_hidden('#dialog') and p.text_content('#count').startswith('1')
    p.touchscreen.tap(452,295)
    wait('#postcard')
    assert 'Gold' not in p.text_content('#overline')
    assert p.is_hidden('#readStory')
    print('Touch aim, direct crossing, drag rejection, undo and key repeat passed.')
    tap('next')
    wait('#help:enabled')
    tap('help')
    tap('cross')
    wait('#help:enabled')
    tap('rules')
    p.locator('#choices button').tap()
    before=state()
    tap('readStory')
    assert p.is_disabled('#pageBack') and p.is_disabled('#pageForward')
    p.keyboard.press('ArrowRight')
    assert 'monsoons' in p.text_content('#copy')
    p.keyboard.press('Escape')
    tap('dismiss')
    assert p.is_visible('#play') and before==state()
    for _ in range(3):
        tap('help')
        tap('cross')
        wait('#help:enabled')
    wait('#postcard')
    before=state()
    tap('readStory')
    assert not p.is_disabled('#pageForward')
    art=p.locator('#illustration').bounding_box()
    x=art['x']+art['width']*.75
    y=art['y']+art['height']*.5
    drag(x,y,x-128,y)
    assert 'Tara' in p.text_content('#copy') and p.is_disabled('#pageForward')
    shot('The-Stepwell')
    for w,h in [(320,568),(390,844),(844,390),(1366,768)]:
        p.set_viewport_size({'width':w,'height':h})
        assert p.evaluate("document.getElementById('dialog').scrollWidth <= innerWidth")
        shot('page'+str(w))
    p.keyboard.press('Escape')
    wait('#postcard')
    assert p.text_content('#heading')=='The Stepwell' and before==state()
    assert p.is_visible('#next') and p.is_visible('#replay')
    shot('letter-wide')
    assert not errors,errors
    print('Locks, chapter save, story swipe, four widths and return to victory passed.')
