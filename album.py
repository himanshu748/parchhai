"""Complete the four acts in a phone viewport with sound on, then test two distinct prints."""
import os,struct, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw, tempfile.TemporaryDirectory() as temp:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROME"),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=browser.new_page(viewport=dict(width=360,height=740),device_scale_factor=.5,reduced_motion='reduce',has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(Path('Parchhai.html').resolve().as_uri())
    p.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
    def tap(s): p.locator(s).evaluate('e=>e.click()')
    p.locator('#sound').tap(timeout=50000)
    assert p.locator('#sound').get_attribute('aria-label')=='Mute'
    tap('#chapters')
    for act in range(1,5):
        tap(f'.acts button:nth-child({act})')
        assert p.locator('#choices>button svg').count()==4
        assert p.locator('#illustration').is_visible()
        assert p.evaluate("document.getElementById('dialog').scrollWidth<=innerWidth")
    tap('#dismiss')
    for chapter in [1,16]:
        if chapter==1: tap('#nightPost');tap('#riverSkip')
        else:
            p.reload()
            tap('#chapters')
            tap('.acts button:nth-child(4)')
            tap('#choices>button:last-of-type')
        p.wait_for_selector('#play:visible')
        assert p.is_hidden('#dialog')
        for _ in range(2 if chapter==1 else 13):
            tap('#help')
            assert p.is_enabled('#cross')
            tap('#cross')
            p.wait_for_selector('#help:enabled',timeout=50000)
        p.wait_for_selector('#postcard:visible')
        with p.expect_download() as event: tap('#postcard')
        file=event.value
        assert file.suggested_filename=='Parchhai-'+('I' if chapter==1 else 'XVI')+'.png'
        dst=Path(os.getenv('PRINT_DIR',temp))/file.suggested_filename
        file.save_as(dst)
        data=dst.read_bytes()
        assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(1200,1500)
        print('Verified',file.suggested_filename,flush=True)
    assert not errors,errors
