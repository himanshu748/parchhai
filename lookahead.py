"""A short tap commits. Holding previews the other Keeper and costs nothing."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'), args=[
        '--disable-accelerated-2d-canvas','--disable-gpu-compositing','--no-sandbox',
        '--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport=dict(width=390,height=844),reduced_motion='reduce',has_touch=True)
    page.set_default_timeout(90000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    uri=Path('Parchhai.html').resolve().as_uri()
    def wait(sel):
        page.wait_for_selector(sel,state='visible')
    def action(ids):
        page.evaluate("ids=>ids.forEach(id=>document.getElementById(id).click())",ids.split())
    def held(moving=False):
        pos=page.locator('#cross').bounding_box()
        page.mouse.move(pos['x']+pos['width']/2,pos['y']+pos['height']/2)
        page.mouse.down()
        wait('#forecast')
        if moving:
            page.mouse.move(22,665)
    def snapshot():
        return page.evaluate("()=>[...['tip','turn','guide','count','cross'].map(id=>document.getElementById(id).textContent),JSON.stringify(localStorage)]")
    page.goto(uri+'#chapter=16')
    wait('#play')
    action('right right right right')
    initial=snapshot()
    held()
    assert 'Moon' in page.text_content('#tip')
    assert page.locator('#forecast ellipse').count()==4
    if os.getenv('CAPTURE'):
        page.screenshot(path='forecast.jpg',quality=96)
    page.mouse.up()
    page.wait_for_timeout(300)
    assert snapshot()==initial and page.is_hidden('#forecast')
    page.locator('#cross').tap()
    wait('#help:enabled')
    assert 'Moon' in page.text_content('#turn')
    action('left left')
    initial=snapshot()
    page.keyboard.down('p')
    wait('#forecast')
    assert 'Sun' in page.text_content('#tip')
    page.keyboard.press('ArrowLeft')
    page.keyboard.up('p')
    assert snapshot()==initial and page.is_hidden('#forecast')
    page.goto(uri+'?stretch#chapter=9')
    wait('#play')
    action('right right')
    assert page.text_content('#cross')=='Stretch'
    initial=snapshot()
    held(True)
    assert '0 long shadows' in page.text_content('#turn')
    page.mouse.up()
    assert snapshot()==initial
    print('Twin preview, keyboard lock and unused long shadow passed',flush=True)
    page.goto(uri+'?first#chapter=1')
    wait('#play')
    action('right')
    held()
    page.mouse.up()
    page.locator('#cross').tap()
    wait('#help:enabled')
    page.keyboard.down('p')
    wait('#forecast')
    assert 'finishes' in page.text_content('#tip')
    page.keyboard.up('p')
    action('cross')
    wait('#replay')
    assert 'Gold' in page.text_content('#overline')
    assert not errors,errors
    print('Unlocked gold after previewing both moves',flush=True)
