"""Play the three Night Post routes and enter Chapter I via real input."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=os.getenv("CHROME"),
        args=["--disable-webgl", "--disable-accelerated-2d-canvas"])
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion="reduce")
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(Path("docs/index.html").resolve().as_uri())
    p.set_default_timeout(15000)
    def shot(name):
        if os.environ.get("PRINT_DIR"):
            p.screenshot(path=Path(os.environ["PRINT_DIR"])/(name+".jpg"),quality=95)
    def progress(i):
        p.wait_for_function("i=>document.getElementById('postalCount').textContent.includes(i+' / ')",arg=i)
    p.tap("#nightPost")
    p.wait_for_selector("#riverCanvas")
    p.keyboard.down("ArrowUp")
    p.keyboard.down("ArrowLeft")
    progress(1)
    p.keyboard.up("ArrowLeft")
    p.keyboard.up("ArrowUp")
    p.keyboard.press("Escape")
    assert p.inner_text("#riverNote")=="Paused"
    p.tap("#riverPause")
    for i, route in enumerate([[(.67,.52),(.46,.34)],[(.66,.66),(.32,.56),(.70,.42),(.42,.31)],[(.29,.7),(.38,.42),(.71,.64),(.65,.37),(.46,.305)]]):
        if i:
            p.tap("#morePost")
        for j,(x,y) in enumerate(route):
            p.touchscreen.tap(round(390*x),round(844*y))
            progress(j+(2 if not i else 1))
        p.wait_for_selector("#riverEnd")
        print(p.inner_text("#riverScore"),flush=True)
        shot("letter"+str(i))
    p.tap("#retryPost")
    p.tap("#riverSkip")
    p.wait_for_selector("#play")
    p.tap("#homeBtn")
    p.wait_for_selector("#home")
    p.goto(Path("docs/index.html").resolve().as_uri()+"?race#river")
    p.wait_for_selector("#riverCanvas")
    p.set_viewport_size(dict(width=1280,height=720))
    p.wait_for_timeout(400)
    shot("night")
    p.mouse.move(640,570)
    p.mouse.down()
    p.mouse.move(397,461,steps=6)
    p.mouse.up()
    progress(1)
    p.click("#riverSkip")
    p.wait_for_selector("#home")
    assert not errors,errors
    browser.close()
