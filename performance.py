"""Cold start and real canvas draws on a local build. CHROME can select a Chromium binary."""

import argparse
import gzip
import json
import os
import statistics
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

cli = argparse.ArgumentParser()
cli.add_argument("root", type=Path)
cli.add_argument("--samples", type=int, default=3)
cli.add_argument("--mbps", type=float, default=10)
cli.add_argument("--latency", type=int, default=60)
args = cli.parse_args()
root = args.root.resolve()
data = gzip.compress((root / "index.html").read_bytes(), compresslevel=6)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(root), **kw)

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path != "/":
            return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def bench(browser):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    cdp = page.context.new_cdp_session(page)
    cdp.send("Network.enable")
    cdp.send(
        "Network.emulateNetworkConditions",
        dict(
            offline=False,
            latency=args.latency,
            downloadThroughput=int(args.mbps * 125000),
            uploadThroughput=500000,
        ),
    )
    page.add_init_script("""let clickAt=0
        const times={longTasks:[],draws:[]}
        window.timing=times
        new PerformanceObserver(list=>{for(const e of list.getEntries())times.longTasks.push(Math.round(e.duration))}).observe({type:'longtask'})
        document.addEventListener('pointerdown',()=>clickAt=performance.now(),{once:true})
        const clear=CanvasRenderingContext2D.prototype.clearRect
        CanvasRenderingContext2D.prototype.clearRect=function(...args){
         if (this.canvas.id==='riverCanvas' && clickAt){
          const now=performance.now()
          if(!times.first)times.first=Math.round(now-clickAt)
          times.draws.push(now)
         }
         return clear.apply(this,args)
        }
        const watch=new MutationObserver(()=>{
         if(!times.ready && document.documentElement.dataset.paint==='ready'){
           times.ready=Math.round(performance.now())
           watch.disconnect()
         }
        })
        watch.observe(document,{subtree:true,attributes:true,attributeFilter:['data-paint']})
    """)
    page.goto(url, wait_until="commit")
    page.wait_for_function("window.timing?.ready", timeout=60000)
    page.tap("#nightPost")
    page.wait_for_selector("#riverCanvas")
    page.touchscreen.tap(121, 540)
    page.wait_for_function(
        "timing.draws.length>=2 && timing.draws.at(-1)-timing.draws[0]>2250",
        timeout=20000,
    )
    t = page.evaluate("timing")
    draws = t.pop("draws")
    t["frames_per_second"] = round(1000 * (len(draws) - 1) / (draws[-1] - draws[0]), 1)
    t["longest_ms"] = max(t.pop("longTasks"), default=0)
    page.context.close()
    assert not errors, errors
    print(json.dumps(t), flush=True)
    return t


with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server, sync_playwright() as api:
    url = f"http://127.0.0.1:{server.server_port}/"
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = api.chromium.launch(
        executable_path=os.getenv("CHROME"),
        args=[
            "--disable-webgl",
            "--disable-accelerated-2d-canvas",
            "--disable-gpu-compositing",
        ],
    )
    print("gzip index bytes", len(data), flush=True)
    rows = [bench(browser) for _ in range(args.samples)]
    print("medians", {k: statistics.median(r[k] for r in rows) for k in rows[0]})
    browser.close()
    server.shutdown()
