"""Drive all four patterns from the title with touch, drag and keyboard."""

from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    b = api.chromium.launch(
        executable_path=os.getenv("CHROME"),
        args=["--disable-webgl", "--disable-accelerated-2d-canvas"],
    )
    p = b.new_page(
        viewport=dict(width=390, height=844), has_touch=True, reduced_motion="reduce"
    )
    p.set_default_timeout(15000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(Path("docs/index.html").resolve().as_uri())
    assert p.evaluate(
        "new Set([...document.querySelectorAll('[id]')].map(e=>e.id)).size===document.querySelectorAll('[id]').length"
    )
    p.locator("#silk").tap()
    p.locator("#choices button").first.tap()
    p.wait_for_selector("#eyes g", state="attached")
    assert p.is_hidden("#waterView")
    p.click("#rules")
    assert p.text_content("#lesson") == "Two Tugs"
    p.click("#next")

    def drag(x, y, X, Y):
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(X, Y, steps=3)
        assert p.locator("#reach ellipse").count() > 0
        p.mouse.up()
        assert not p.locator("#reach ellipse").count()
        p.wait_for_selector("#help:enabled")

    drag(54, 476, 54, 245)
    assert p.text_content("#count").startswith("0 /")
    drag(54, 476, 147, 476)
    assert p.text_content("#count").startswith("1 /")
    drag(336, 476, 242, 476)
    drag(147, 476, 242, 409)
    assert p.get_attribute("#eyes g", "data-stitches") == "1"
    drag(242, 476, 147, 409)
    assert p.get_attribute("#eyes g", "data-stitches") == "3"
    if os.getenv("PRINT_DIR"):
        p.screenshot(path=Path(os.environ["PRINT_DIR"]) / "knot.jpg")
    p.keyboard.press("z")
    assert p.get_attribute("#eyes g", "data-stitches") == "1"
    p.click("#rules")
    p.click("#dismiss")
    p.wait_for_function(
        "document.getElementById('count').textContent.startsWith('0 /')"
    )
    for index, route in enumerate(
        ["261717626", "003517716016", "07013016767", "173517716"]
    ):
        p.wait_for_selector("#dialog", state="hidden")
        d = 6
        for want in route:
            while d != int(want):
                p.keyboard.press("ArrowRight")
                d = (d + 1) % 8
            assert p.is_enabled("#cross"), (index, d, p.text_content("#tip"))
            p.keyboard.press("Space")
            p.wait_for_selector("#help:enabled")
        p.wait_for_selector("#postcard")
        assert "Gold" in p.text_content("#overline")
        assert p.locator("#eyes g[data-stitches='3']").count() == [1, 2, 2, 3][index]
        p.locator("#next").tap()
    p.wait_for_selector("#home")
    assert p.evaluate("localStorage.getItem('parchhai.tugs')") == "[2,2,2,2]"
    assert p.evaluate("localStorage.getItem('parchhai.v2')") == None
    assert not errors, errors
    print(
        "Drag cancellation, first knot, undo, restart and gold on all four patterns passed."
    )
