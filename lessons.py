"""Exercise the chapter primer, pointer and keyboard paths at phone and desktop sizes."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROME"),
        args=["--disable-webgl", "--disable-accelerated-2d-canvas"],
    )
    p = browser.new_page(
        viewport=dict(width=390, height=844), has_touch=True, reduced_motion="reduce"
    )
    p.set_default_timeout(30000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    for i, lesson in [
        (1, "A bridge of light"),
        (4, "Carved signs"),
        (9, "Long shadows"),
        (11, "The missing step"),
        (13, "Two sisters"),
        (16, "A shared light"),
    ]:
        p.goto(Path("Parchhai.html").resolve().as_uri() + f"?test={i}#chapter={i}")
        p.wait_for_selector("#play:visible")
        p.evaluate("document.fonts.ready")
        p.tap("#rules")
        assert p.text_content("#lesson") == lesson
        assert len(p.text_content("#copy")) <= 135
        p.tap("#nextRule")
        assert p.text_content("#lesson") == "Controls"
        p.keyboard.press("ArrowRight")
        assert p.text_content("#lesson") == "Keyboard"
        p.keyboard.press("ArrowLeft")
        p.tap("#priorRule")
        assert p.text_content("#lesson") == lesson
        if i == 16:
            for w, h in [(390, 844), (320, 568), (844, 390), (1280, 720), (568, 320)]:
                p.set_viewport_size({"width": w, "height": h})
                p.evaluate("document.fonts.ready")
                issue = p.evaluate("""()=>{
                  const fail=[]
                  let n=+document.querySelector('#folio').textContent.split('/')[1]
                  for(let j=0;j<n;j++){
                    for(const k of ['#priorRule','#nextRule','#next','#dismiss','#choices button']){
                      const el=document.querySelector(k),r=el.getBoundingClientRect()
                      if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))fail.push([k,j,r.top,r.bottom])
                    }
                    document.getElementById('nextRule').click()
                  }
                  return fail
                }""")
                print(w, h, issue[:3], flush=True)
                if os.getenv("PRINT_DIR"):
                    p.screenshot(path=Path(os.environ["PRINT_DIR"]) / f"lesson-{w}.jpg")
                assert not issue
        p.keyboard.press("Escape")
        assert p.is_hidden("#dialog")
        assert p.is_enabled("#rules")
    assert not errors, errors
    print("Six chapter lessons, keyboard, tap, pause and resume passed.")
    browser.close()
