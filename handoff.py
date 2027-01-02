"""Check the crossing, recovery, reload and handoff with real browser controls."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path('Parchhai.html').resolve().as_uri()
capture = os.getenv('PRINT_DIR')
with sync_playwright() as api:
    for ink in [True, False]:
        args = ['--disable-webgl'] if ink else [
            '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
            '--disable-accelerated-2d-canvas', '--disable-gpu-compositing']
        browser = api.chromium.launch(executable_path=os.getenv('CHROME'), args=args)
        p = browser.new_page(viewport=dict(width=390, height=844), has_touch=True,
                             reduced_motion='reduce')
        p.set_default_timeout(60000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        tag = 'ink' if ink else 'webgl'

        def shot(name):
            if capture:
                p.wait_for_timeout(500)
                p.screenshot(path=Path(capture)/f'{tag}-{name}.jpg', quality=95)

        def ready():
            p.wait_for_selector('#dialog', state='hidden')
            p.wait_for_selector('#help:enabled:visible')
            assert p.is_hidden('#waterView') == ink
            assert not errors, errors

        def reload_run():
            p.reload()
            p.tap('#start')
            ready()

        def turn(n):
            for _ in range(n):
                p.tap('#right')

        p.goto(url+'#chapter=2')
        ready()
        p.evaluate('document.fonts.ready')
        turn(2)
        assert p.is_hidden('#reclaim') and p.locator('#cross.risk').count() == 0
        p.keyboard.down('p')
        assert '2 possible exits' in p.text_content('#tip')
        p.keyboard.up('p')
        assert p.is_hidden('#reclaim')
        p.tap('#cross')
        ready()
        assert 'Chutki' in p.text_content('#voice')
        assert 'cut off' in p.text_content('#tip')
        assert p.is_visible('#reclaim')
        shot('echo')
        reload_run()
        assert p.is_visible('#reclaim') and 'cut off' in p.text_content('#tip')
        assert 'Chutki' in p.text_content('#voice')
        p.tap('#reclaim')
        assert p.is_hidden('#reclaim') and '0 / 3' in p.text_content('#count')
        assert 'Tara' in p.text_content('#voice')
        turn(2)
        assert p.is_hidden('#reclaim')
        for n in [0,5,2,1]:
            turn(n)
            p.tap('#cross')
            if n != 1:
                ready()
                assert p.is_hidden('#reclaim')
        p.wait_for_selector('#openLetter:visible')
        assert 'Gold' not in p.text_content('#overline')
        assert 'jasmine' in p.text_content('#copy')
        save = p.evaluate('JSON.stringify(localStorage)')
        p.tap('#openLetter')
        assert 'pet name' in p.text_content('#copy')
        p.tap('#dismiss')
        assert p.evaluate('JSON.stringify(localStorage)') == save
        p.tap('#next')
        ready()
        assert 'Jasmine Court' == p.text_content('#name')
        assert 'Chutki' in p.text_content('#voice')
        print(tag, 'Stepwell preview, landing, reload, rewind, optional letter and Jasmine passed', flush=True)

        p.goto(url+'?pair#chapter=13')
        ready()
        assert not p.locator('#options ellipse').count()
        turn(2)
        p.tap('#cross')
        ready()
        assert 'Tara' in p.text_content('#turn')
        assert p.locator('#options ellipse').count()==2
        shot('tara')
        reload_run()
        assert 'Tara' in p.text_content('#turn')
        assert p.locator('#options ellipse').count()==2
        p.tap('#cross')
        ready()
        assert 'Chutki' in p.text_content('#turn') and not p.locator('#options ellipse').count()
        p.tap('#undoBtn')
        assert p.locator('#options ellipse').count()==2
        p.tap('#undoBtn')
        assert not p.locator('#options ellipse').count()
        turn(1)
        p.tap('#cross')
        ready()
        assert p.locator('#options ellipse').count()==1
        print(tag, 'Both Two Flames handoffs, reload and undo passed', flush=True)
        p.goto(url+'?long#chapter=9')
        ready()
        turn(2)
        assert '−1' in p.text_content('#turn') and 'Stretch' == p.text_content('#cross')
        shot('stretch')
        p.tap('#cross')
        ready()
        assert '0 / 1' in p.text_content('#turn') and 'held' in p.text_content('#voice')
        p.tap('#undoBtn')
        assert '1 / 1' in p.text_content('#turn')
        assert not errors, errors
        print(tag, 'Long shadow cost and refund passed', flush=True)
        browser.close()
