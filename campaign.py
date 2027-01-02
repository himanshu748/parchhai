"""Replay all levels through the release UI. Uses software WebGL in headless Chromium."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pp:
 b=pp.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-accelerated-2d-canvas','--disable-gpu-compositing','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844),reduced_motion="reduce")
 # Limit raster workload on CPU-only browsers without changing layout.
 p.add_init_script("Object.defineProperty(window,'devicePixelRatio',{get:()=>0.5})")
 errors=[]
 p.on('pageerror',lambda err:errors.append(err) or print('Error',err,flush=True))
 p.on('console',lambda m:print(m.text[:180],flush=True))
 p.set_default_timeout(90000)
 p.goto(Path('Parchhai.html').resolve().as_uri())
 p.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
 result=p.evaluate("""async()=>{
 const el=id=>document.getElementById(id), click=id=>el(id).click(),wait=async f=>{let n=0;while(!f()){if(n++>260)throw Error(el('tip').innerText);await new Promise(r=>setTimeout(r,45))}}
 click('nightPost');click('riverSkip')
 let steps=0
 for(let i=0;i<16;i++){
  await wait(()=>el('dialog').hidden&&!el('play').hidden&&el('num').innerText.length>0)
  const moves=(i>=12?2:1)+parseInt(el('count').innerText.split('/')[1])
  console.log(el('name').innerText,moves)
  for(let j=0;j<moves;j++){
   click('help');if(el('cross').disabled)throw Error('Hint failed '+i+' move '+j+' '+el('tip').innerText)
   click('cross');await wait(()=>!el('help').disabled);steps++
  }
  await wait(()=>!el('dialog').hidden)
  if(el('trace').querySelectorAll('path').length!==moves)throw Error('Missing route')
  click('next')
 }
 await wait(()=>!el('home').hidden)
 return {steps,progress:JSON.parse(localStorage.getItem('parchhai.v2'))}
 }""")
 print(result)
 assert result==dict(steps=129,progress=dict(cleared=list(range(16)),gold=[]))
 assert not errors,errors
