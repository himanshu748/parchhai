"""Create a unique challenge, post an invitation locally and play it from its code."""
import os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'), args=[
        '--disable-accelerated-2d-canvas','--disable-gpu-compositing','--no-sandbox',
        '--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport=dict(width=1280,height=780),reduced_motion='reduce',has_touch=True)
    page.set_default_timeout(90000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    uri=Path('Parchhai.html').resolve().as_uri()
    def snap(name):
        if os.getenv('CAPTURE'):
            page.screenshot(path=name+'.jpg',type='jpeg',quality=96)
    def click(sel):
        page.locator(sel).tap()
    def wait(sel):
        page.wait_for_selector(sel,state='visible')
    page.goto(uri)
    page.evaluate('document.fonts.ready')
    snap('boat-title')
    click('#boats')
    assert page.text_content('#oneWay')=='5 ways home'
    snap('boat-before')
    click('#carve')
    assert page.text_content('#oneWay')=='One way home'
    snap('boat-after')
    click('#boatUndo')
    assert page.text_content('#oneWay')=='5 ways home'
    click('#erase')
    assert page.is_disabled('#sail') and page.is_disabled('#fold')
    click('#pond button:nth-child(10)')
    click('#pond button:nth-child(7)')
    assert page.text_content('#oneWay')=='One way home'
    click('#sample')
    click('#keepers button:nth-child(2)')
    click('#carve')
    for w,h in [(320,568),(390,844),(760,420),(820,1024)]:
        page.set_viewport_size(dict(width=w,height=h))
        dims=page.evaluate("()=>{let el=document.querySelector('#paper');return [el.scrollWidth,el.scrollHeight]}")
        print(w,h,dims,flush=True)
        assert dims[0]<=w
        snap('boat-'+str(w))
    page.set_viewport_size(dict(width=390,height=844))
    click('#fold')
    code=page.input_value('#boatCode')
    print('Invitation',code,flush=True)
    with page.expect_download() as event:
        click('#saveBoat')
    invitation=event.value
    assert invitation.suggested_filename=='Paper-Boat-'+code+'.png'
    invitation.save_as(Path(os.getenv('PRINT_DIR',tmp))/invitation.suggested_filename)
    click('#mailBack')
    click('#readBoat')
    page.fill('#boatCode','invalid')
    click('#receive')
    assert 'Check' in page.text_content('#boatStatus')
    page.fill('#boatCode',code)
    click('#receive')
    wait('#play')
    assert code in page.text_content('#num') and 'Sun' in page.text_content('#turn')
    snap('boat-play')
    for _ in range(10):
        page.evaluate("()=>{document.querySelector('#help').click();document.querySelector('#cross').click()}")
        wait('#help:enabled')
    wait('#replay')
    assert code in page.text_content('#overline')
    assert not page.evaluate("localStorage.getItem('parchhai.v2')||localStorage.getItem('parchhai.day')")
    click('#next')
    wait('#paper')
    assert page.text_content('#oneWay')=='One way home'
    click('#paperExit')
    page.goto(uri+'?friend#boat='+code)
    wait('#play')
    assert code in page.text_content('#num')
    click('#rules')
    click('#choices button')
    wait('#paper')
    assert not errors,errors
    print('Invitation, twin play, return to editing and URL launch passed')
