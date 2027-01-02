"""Check the hosted game through browser requests, including a lost connection."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path("dist")
url = "https://game.test/"
with sync_playwright() as api:
    for webgl in (False, True):
        browser = api.chromium.launch(
            executable_path=os.getenv("CHROME"),
            args=[
                "--disable-accelerated-2d-canvas",
                "--disable-gpu-compositing",
                *(
                    ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]
                    if webgl
                    else ["--disable-webgl"]
                ),
            ],
        )
        for mode in (
            ["late", "normal"]
            if webgl
            else ["normal", "loss", "cancel", "fallback", "late"]
        ):
            seen = []
            faults = []
            held = []
            page = browser.new_page(
                viewport=dict(width=390, height=844),
                reduced_motion="reduce",
                has_touch=True,
            )
            page.set_default_timeout(16000)
            page.on("pageerror", lambda e: faults.append(str(e)))

            def asset(route):
                path = route.request.url.removeprefix(url).split("#")[0] or "index.html"
                seen.append(path)
                if mode == "loss" and path.startswith("assets/"):
                    return route.abort()
                if mode == "fallback" and path.endswith(".avif"):
                    return route.abort()
                if mode == "cancel" and path.endswith(".glb"):
                    return held.append(route)
                if mode == "late" and (
                    path.endswith(".glb") or "stepwell-" in path or "shores-" in path
                ):
                    return held.append(route)
                return route.fulfill(path=root / path)

            def release():
                for r in held:
                    r.fulfill(path=root / r.request.url.removeprefix(url))
                held.clear()

            page.route(url + "**", asset)
            page.goto(
                url + ("#chapter=1" if mode == "late" else ""),
                wait_until="domcontentloaded",
            )
            if mode != "late":
                page.wait_for_selector("html[data-paint=ready]", state="attached")
                assert not any(
                    p.endswith((".glb", ".mp3", ".mp4")) or "pages-" in p for p in seen
                ), seen
            if mode == "fallback":
                assert any("sisters-" in p for p in seen)
                assert any(".avif" in p for p in seen)
            elif mode == "cancel":
                page.tap("#galleryBtn")
                page.wait_for_selector("#dismiss")
                page.tap("#dismiss")
                release()
                page.wait_for_selector(
                    'html[data-artwork="keeper lantern prism sun tara"]',
                    state="attached",
                )
                assert page.is_hidden("#dialog")
            else:
                if mode != "late":
                    page.tap("#nightPost")
                    page.wait_for_selector("#riverCanvas")
                    page.touchscreen.tap(121, 540)
                    page.wait_for_function(
                        "document.getElementById('postalCount').textContent.includes('1 / 3')"
                    )
                    if mode == "normal":
                        assert not page.get_attribute("html", "data-artwork")
                        assert len([p for p in seen if p.endswith(".glb")]) == 4, seen
                    page.tap("#riverSkip")
                page.wait_for_selector("#play")
                page.tap("#right")
                if mode == "late":
                    assert not any("cover-web-" in p or "sisters-" in p for p in seen)
                    assert page.is_enabled("#cross") and held
                    release()
                if mode != "loss":
                    page.wait_for_selector(
                        'html[data-artwork="lantern prism sun tara"]', state="attached"
                    )
                    assert len([p for p in seen if p.endswith(".glb")]) == 4, seen
                page.tap("#cross")
                page.wait_for_selector("#cross:enabled")
                page.tap("#cross")
                page.wait_for_selector("#postcard")
                assert "gold" in page.inner_text("#overline").lower()
                if mode != "loss":
                    with page.expect_download() as download:
                        page.tap("#postcard")
                    assert download.value.suggested_filename == "Parchhai-I.png"
                assert not any("keeper-" in p or p.endswith(".mp3") for p in seen)
            assert not faults, faults
            print("WebGL" if webgl else "Ink", mode, "passed", flush=True)
            page.context.close()
        browser.close()
