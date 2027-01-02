"""Start the hosted game at water level, verify the audio bus and earn gold."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = "https://game.test/"
with sync_playwright() as api:
    for webgl in (True, False):
        flags = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-compositing", "--disable-accelerated-2d-canvas"] if webgl else ["--disable-webgl"]
        b = api.chromium.launch(executable_path=os.getenv("CHROME"), args=flags)
        p = b.new_page(viewport=dict(width=390, height=844), has_touch=True)
        errors, seen = [], []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("console", lambda m: errors.append(m.text[:160]) if m.type == "error" else None)
        p.set_default_timeout(20000)

        def local(route):
            name = route.request.url.removeprefix(url).split("#")[0] or "index.html"
            seen.append(name)
            route.fulfill(path=Path("dist") / name)

        def photo(name):
            if os.getenv("PRINT_DIR"):
                p.screenshot(path=Path(os.environ["PRINT_DIR"])/(name+str(webgl)+".jpg"),quality=93)

        p.route(url+"**",local)
        # Monitor the real output bus without changing the destination or playing a test tone.
        p.add_init_script("""let peak=0, meter
          const connect=AudioNode.prototype.connect
          AudioNode.prototype.connect=function(to,...args){
            if(to===this.context.destination && !meter){
              meter=this.context.createAnalyser()
              connect.call(this,meter)
              const samples=new Float32Array(meter.fftSize)
              setInterval(()=>{
                meter.getFloatTimeDomainData(samples)
                for(const x of samples)peak=Math.max(peak,Math.abs(x))
              },20)
            }
            return connect.call(this,to,...args)
          }
          window.soundPeak=()=>peak
          window.resetPeak=()=>{peak=0}
        """)
        p.goto(url+"#water")
        p.wait_for_selector("html[data-paint=ready]",state="attached")
        p.wait_for_selector('html[data-artwork="lantern prism sun tara"]', state="attached")
        p.wait_for_selector("#cross:enabled")
        assert p.is_visible("#waterView") == webgl
        if webgl:
            assert p.get_attribute("#waterView","aria-pressed")=="true"
        assert not any("cover-web" in f or f.endswith((".mp4",".mp3")) for f in seen)
        p.wait_for_timeout(550)
        photo("open")
        p.tap("#sound")
        p.tap("#cross")
        p.wait_for_selector("#help:enabled")
        assert p.text_content("#count").startswith("1 / 1")
        assert p.get_attribute("#waterView","aria-pressed")==str(webgl).lower()
        p.wait_for_timeout(400)
        photo("arrive")
        peak=p.evaluate("soundPeak()")
        assert 0.001 < peak < 1.0, peak
        p.tap("#sound")
        p.wait_for_timeout(500)
        p.evaluate("resetPeak()")
        p.wait_for_timeout(120)
        assert p.evaluate("soundPeak()") < 0.001
        p.tap("#cross")
        p.wait_for_selector("#postcard")
        assert "Gold" in p.text_content("#overline")
        assert not errors,errors
        print("WebGL",webgl,"peak",round(peak,3),"muted, gold",flush=True)
        b.close()
