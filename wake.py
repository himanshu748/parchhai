"""Race an earlier voyage, pause, resize, retry and recover a saved wake."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright


def photo(p, name):
    if os.getenv("PRINT_DIR"):
        p.screenshot(path=Path(os.environ["PRINT_DIR"]) / (name + ".jpg"), quality=93)


def steer(p, i):
    x, y = [(0.31, 0.64), (0.67, 0.52), (0.46, 0.34)][i]
    w, h = p.viewport_size.values()
    p.touchscreen.tap(round(w * x), round(h * y - 8))
    p.wait_for_function("i=>document.querySelector('#postalCount').textContent.includes(i+' / ')", arg=i+1)


with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROME"),
        args=["--disable-webgl", "--disable-accelerated-2d-canvas"])
    for reduced in ["no-preference", "reduce"]:
        p = b.new_page(viewport=dict(width=390, height=844), has_touch=True,
                       reduced_motion=reduced)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.set_default_timeout(8700)
        p.goto(Path("docs/index.html").resolve().as_uri()+"#river")
        p.wait_for_selector("#riverCanvas")
        assert p.is_hidden("#paceToggle")
        for j in range(3):
            steer(p, j)
        p.wait_for_selector("#riverEnd")
        assert "Tailwind" in p.text_content("#sailing")
        assert p.evaluate("JSON.parse(localStorage.getItem('parchhai.wake.1.0')).splits.length") == 3
        photo(p, "map")
        p.tap("#retryPost")
        assert p.get_attribute("#paceToggle", "aria-pressed") == "true"
        p.tap("#paceToggle")
        assert p.is_hidden("#pace")
        p.tap("#paceToggle")
        assert p.is_visible("#pace")
        p.keyboard.press("r")
        p.wait_for_selector("#pace")
        p.touchscreen.tap(260, 580)
        p.wait_for_timeout(380)
        photo(p, "rival" + reduced)
        p.tap("#riverPause")
        assert p.text_content("#riverNote") == "Paused"
        p.tap("#riverRetry")
        assert p.text_content("#riverNote") == "Sail to the glowing lamp"
        steer(p, 0)
        assert any(t in p.text_content("#pace") for t in ("ahead","behind","Level"))
        p.set_viewport_size(dict(width=810, height=390))
        photo(p, "landscape")
        steer(p, 1)
        p.set_viewport_size(dict(width=390, height=844))
        steer(p, 2)
        p.wait_for_selector("#riverEnd")
        photo(p, "second")
        p.reload()
        p.tap("#nightPost")
        assert p.is_visible("#paceToggle")
        p.tap("#riverSkip")
        assert not errors, errors
        p.close()
        print("Race, splits, resize, retry and reload passed with motion setting", reduced)
    b.close()
