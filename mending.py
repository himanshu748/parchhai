"""Play the return to the lake and test the late-turn window in Chromium."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

routes = ["071722", "2717621", "17113557712", "271170560"]
url = Path("docs/index.html").resolve().as_uri()
errors = []


def photo(name):
    if os.getenv("PRINT_DIR"):
        p.screenshot(path=Path(os.environ["PRINT_DIR"]) / (name + ".jpg"), quality=93)


def press(k):
    p.keyboard.press(k)


def turn(d, want):
    for _ in range((int(want) - d) % 8):
        press("ArrowRight")
    return int(want)


def cross():
    assert p.is_enabled("#cross"), p.text_content("#tip")
    press("Space")
    p.wait_for_selector("#help:enabled")


with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=os.getenv("CHROME"),
        args=["--disable-webgl", "--disable-accelerated-2d-canvas"])
    p = browser.new_page(viewport=dict(width=390, height=844),
                         has_touch=True, reduced_motion="reduce")
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(9500)
    p.goto(url)
    p.tap("#silk")
    p.tap("#swapTugs")
    photo("loom")
    p.locator("#choices > button").first.tap()
    p.wait_for_selector("#eyes g", state="attached")
    photo("initial")
    p.tap("#rules")
    assert p.text_content("#lesson") == "The Mending"
    p.tap("#next")
    turn(6, 1)
    assert p.is_visible("#cross.risk")
    photo("warn")
    cross()
    p.wait_for_selector("#reclaim")
    photo("noexit")
    p.tap("#reclaim")
    assert p.text_content("#count").startswith("0 /")
    cross()
    p.wait_for_selector("#fresh")
    press("r")
    p.wait_for_function("document.getElementById('count').textContent.startsWith('0 /')")
    assert p.is_hidden("#fresh")
    for i in range(4):
        press("h")
        cross()
    assert "Long 1 / 1" in p.text_content("#turn")
    photo("earned")
    press("z")
    assert "Long 0 / 1" in p.text_content("#turn")
    p.tap("#rules")
    p.tap("#dismiss")
    p.wait_for_function("document.getElementById('count').textContent.startsWith('0 /')")
    for i, path in enumerate(routes):
        p.wait_for_selector("#dialog", state="hidden")
        d = 6
        for want in path:
            d = turn(d, want)
            assert not p.is_visible("#cross.risk")
            cross()
        p.wait_for_selector("#postcard")
        assert "Gold" in p.text_content("#overline")
        assert p.locator("#trace polygon").count() == (2 if i == 3 else 0)
        if i == 3:
            photo("birds")
        p.tap("#next")
    p.wait_for_selector("#home")
    assert p.evaluate("localStorage.getItem('parchhai.mending')") == "[2,2,2,2]"
    assert p.evaluate("localStorage.getItem('parchhai.tugs')") is None
    assert p.evaluate("localStorage.getItem('parchhai.v2')") is None
    p.close()
    p = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(9500)
    p.goto(url + "#mend=1")
    p.wait_for_selector("#eyes g", state="attached")
    turn(6, 0)
    # Moon can only go northwest. A late left turn must aim there.
    p.evaluate("""() => {
      const key = key => window.dispatchEvent(new KeyboardEvent("keydown", {key}))
      key(' ')
      key('ArrowRight')
      setTimeout(() => {key('ArrowLeft'); key(' ')}, 450)
    }""")
    p.wait_for_function("document.getElementById('count').textContent.startsWith('1 /')")
    p.wait_for_timeout(160)
    assert p.is_enabled("#cross") and p.is_enabled("#help")
    # The buffered turn must aim only. Send a separate crossing, then turn early.
    press("Space")
    p.tap("#left")
    p.wait_for_selector("#help:enabled")
    assert p.text_content("#count").startswith("2 /")
    assert p.is_disabled("#cross")
    press("ArrowRight")
    press("ArrowRight")
    assert p.is_enabled("#cross")
    assert not errors, errors
    print("Warning, rewind, knot, undo, restart, four gold finishes and turn buffering passed.")
    browser.close()
