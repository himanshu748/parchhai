"""Touch-size replay, daily separation and completion across UTC midnight."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=[
        '--disable-accelerated-2d-canvas','--disable-gpu-compositing','--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport=dict(width=360, height=740),
                            has_touch=True, reduced_motion='reduce')
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""
      Object.defineProperty(window,'devicePixelRatio',{get:()=>0.5})
      window.today=Date.UTC(2027,0,2,23,59)
      Date.now=()=>today
    """)
    page.goto(Path('Parchhai.html').resolve().as_uri())
    page.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
    def click(name):
        page.evaluate('id=>document.getElementById(id).click()',name)
    def wait(selector):
        page.wait_for_selector(selector,state='visible')
    def bookmark():
        return page.evaluate("localStorage.getItem('parchhai.run')")
    page.evaluate("document.fonts.ready")
    click('chapters')
    with page.expect_download() as event:
        click('atlasPrint')
    assert event.value.suggested_filename == 'Parchhai-Atlas.png'
    if os.getenv('PRINT_DIR'):
        event.value.save_as(Path(os.environ['PRINT_DIR'])/'Parchhai-Atlas.png')
    click('dismiss')
    click('nightPost');click('riverSkip')
    wait('#play')
    click('right')
    click('cross')
    wait('#help:enabled')
    previous = bookmark()
    assert previous
    click('homeBtn')
    wait('#home')
    click('daily')
    wait('#play')
    assert 'Sun' in page.text_content('#turn')
    click('rules')
    click('dismiss')
    wait('#play:not([inert])')
    assert page.text_content('#name') == 'Daily Lake'
    page.evaluate('today+=120000')
    for i in range(10):
        click('help')
        assert page.is_enabled('#cross')
        click('cross')
        wait('#help:enabled')
    wait('#replay')
    assert '2027-01-02' in page.text_content('#overline')
    assert 'Gold' not in page.text_content('#overline')
    print('Two Keepers finished the same daily after midnight',flush=True)
    click('replay')
    click('freeze')
    assert page.text_content('#freeze')=='Resume'
    page.keyboard.press('Escape')
    wait('#replay')
    with page.expect_download() as event:
        click('postcard')
    assert event.value.suggested_filename == 'Parchhai-2027-01-02.png'
    with page.expect_download() as event:
        click('invitation')
    assert event.value.suggested_filename.startswith('Paper-Boat-')
    click('next')
    wait('#home')
    assert page.text_content('#daily').lower()=='daily'
    assert bookmark()==previous
    assert page.evaluate("localStorage.getItem('parchhai.v2')")==None
    click('start')
    wait('#play')
    click('cross')
    wait('#replay')
    assert 'Gold' in page.text_content('#overline')
    result = page.evaluate("localStorage.getItem('parchhai.v2')")
    click('replay')
    wait('#cinema')
    wait('#replay')
    assert result == page.evaluate("localStorage.getItem('parchhai.v2')")
    assert not errors, errors
    print('Preserved campaign bookmark, gold and replay state')
