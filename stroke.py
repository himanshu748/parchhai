"""Check the two-stone gesture with touch and mouse on both lake renderers."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    for webgl in (False, True):
        flags = ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] if webgl else ['--disable-webgl']
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=flags)
        p = browser.new_page(viewport=dict(width=390, height=844), has_touch=True,
                             reduced_motion='reduce' if not webgl else 'no-preference')
        p.set_default_timeout(18000)
        errors = []
        p.on('pageerror', lambda err: errors.append(str(err)))
        url = Path('Parchhai.html').resolve().as_uri()
        p.goto(url + '#chapter=1')
        p.wait_for_selector('#help:enabled')
        p.wait_for_selector('html[data-paint=ready]',state='attached')
        p.evaluate('document.fonts.ready')
        p.wait_for_timeout(450)
        assert p.locator('#waterView').is_visible() == webgl
        centre = (195, 401 if webgl else 408)
        home = (64, 485) if webgl else (71, 502)
        gate = (326, 308) if webgl else (319, 315)
        session = p.context.new_cdp_session(p)

        def touch(kind, pt=None):
            session.send('Input.dispatchTouchEvent', {
                'type': 'touch' + kind,
                'touchPoints': [] if pt is None else [dict(x=pt[0], y=pt[1])],
            })

        def trace():
            touch('Start',home)
            touch('Move',centre)
            p.wait_for_selector('#reach [data-step="1"]')
            touch('Move',gate)
            p.wait_for_selector('#reach [data-step="2"]')
            assert p.inner_text('#count').startswith('0 /')
            if os.getenv('PRINT_DIR'):
                p.screenshot(path=Path(os.environ['PRINT_DIR']) / ('stroke'+str(webgl)+'.jpg'),quality=95)

        trace()
        touch('Move',(54,313))
        touch('End')
        p.wait_for_selector('#reach g',state='detached')
        assert p.locator('#undoBtn').is_disabled()
        assert p.inner_text('#count').startswith('0 /')
        trace()
        touch('Move',centre)
        p.wait_for_selector('#reach [data-step="2"]',state='detached')
        touch('End')
        p.wait_for_selector('#undoBtn:enabled')
        assert p.inner_text('#count').startswith('1 /')
        p.click('#undoBtn')
        assert p.inner_text('#count').startswith('0 /')
        p.mouse.move(*home)
        p.mouse.down()
        p.mouse.move(*centre,steps=4)
        p.mouse.move(*gate,steps=4)
        assert p.locator('#reach g').count()==2
        p.mouse.up()
        p.wait_for_selector('#dialog:visible')
        assert 'First Light' in p.inner_text('#heading')
        p.click('#next')
        p.wait_for_selector('#dialog',state='hidden')
        p.wait_for_selector('#help:enabled')
        p.wait_for_timeout(420)
        # Chapter II. Turn a corner and verify the independent landing records.
        touch('Start',home)
        touch('Move',(195,home[1]))
        p.wait_for_selector('#reach [data-step="1"]')
        touch('Move',(home[0],centre[1]))
        p.wait_for_selector('#reach [data-step="2"]')
        touch('End')
        p.wait_for_function("document.querySelector('#count').innerText.startsWith('2 /')")
        p.wait_for_selector('#undoBtn:enabled')
        def bookmark():
            return p.evaluate("JSON.parse(localStorage.getItem('parchhai.run'))")
        assert bookmark()['moves']==[2,7]
        assert bookmark()['hints']==bookmark()['undos']==0
        p.click('#undoBtn')
        assert bookmark()['moves']==[2]
        assert not errors,errors
        print('WebGL',webgl,'water cancel, shorten, gate, bend, save and one-step undo passed',flush=True)
        browser.close()
