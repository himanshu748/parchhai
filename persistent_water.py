"""Browser regression: complete crossings in the live 3D view, then escape safely."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

baseline = os.getenv("BASELINE") == "1"
print_dir = os.getenv("PRINT_DIR")

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROME"),
        args=["--mute-audio", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    )
    for w, h, touch in [(960, 540, False), (390, 844, True)]:
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=touch)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(60000)
        page.add_init_script("""let queue=[],now=20
        Object.defineProperty(performance,'now',{value:()=>now})
        window.requestAnimationFrame=fn=>queue.push(fn)
        window.advance=(n)=>{
            while(n-->0){let q=queue;queue=[];now+=120;for(const cb of q)cb(now)}
        }""")
        page.goto(Path("docs/index.html").resolve().as_uri() + "#water")
        page.wait_for_selector(
            'html[data-artwork="keeper lantern prism sun tara"][data-paint=ready]', state="attached"
        )
        view = page.locator("#waterView")
        cross = page.locator("#cross")
        page.evaluate("advance(2)")
        assert view.get_attribute("aria-pressed") == "true"
        assert cross.is_enabled()
        if print_dir:
            page.screenshot(path=Path(print_dir) / f"{'before' if baseline else 'after'}-{w}-start.png")

        def activate(button):
            if touch:
                button.tap()
            else:
                button.click()

        activate(cross)
        page.evaluate("advance(17)")
        assert page.locator("#count").inner_text().startswith("1 / 1")
        assert view.get_attribute("aria-pressed") == ("false" if baseline else "true")
        assert view.is_enabled()
        if print_dir:
            page.screenshot(path=Path(print_dir) / f"{'before' if baseline else 'after'}-{w}-landing.png")
        if baseline:
            page.close()
            continue

        saved = page.evaluate("JSON.stringify(localStorage)")
        if touch:
            activate(view)
        else:
            page.keyboard.press("Escape")
        assert view.get_attribute("aria-pressed") == "false"
        assert saved == page.evaluate("JSON.stringify(localStorage)")
        activate(view)
        assert view.get_attribute("aria-pressed") == "true"
        assert cross.is_enabled()
        activate(cross)
        page.evaluate("advance(24)")
        assert page.is_visible("#postcard")
        assert "Gold" in page.text_content("#overline")
        assert view.get_attribute("aria-pressed") == "false"
        assert not errors, errors
        print(f"{w}x{h}: water-level landing, reversible view, unchanged save, gold win")
        page.close()

    if not baseline:
        fallback = pw.chromium.launch(
            executable_path=os.getenv("CHROME"), args=["--disable-webgl", "--mute-audio"]
        )
        page = fallback.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
        page.goto(Path("docs/index.html").resolve().as_uri() + "#water")
        page.wait_for_selector("#play:not([hidden])")
        assert page.locator("#waterView").is_hidden()
        assert page.locator("#cross").is_enabled()
        print("WebGL-disabled: illustrated fallback is playable, water toggle hidden")
        fallback.close()
    browser.close()
