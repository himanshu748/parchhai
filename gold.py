"""Finish the game through the controls without using the help button."""
import json,os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
paths=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {levels,board,start,solve} from './src/levels.mjs'; console.log(JSON.stringify(levels.map((_,i)=>{let b=board(i);return solve(b,start(b))})))"""]))
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=browser.new_page(viewport=dict(width=810,height=620),reduced_motion="reduce")
 p.add_init_script("Object.defineProperty(window,'devicePixelRatio',{get:()=>0.4})")
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else print(m.text[:130],flush=True))
 p.goto(Path('Parchhai.html').resolve().as_uri())
 p.wait_for_selector('html[data-artwork="keeper lantern prism"]',state='attached')
 data=p.evaluate("""async routes=>{
 const $=id=>document.getElementById(id),wait=async f=>{let i=0;while(!f()){if(i++>230)throw Error($('tip').innerText);await new Promise(r=>setTimeout(r,40))}}
 $('start').click()
 let steps=0
 for (let i=0;i<routes.length;i++){
  await wait(()=>$('dialog').hidden&&!$('play').hidden)
  let dir=i?6:0
  console.log('Chapter '+(i+1)+' '+$('name').textContent)
  for (const want of routes[i]){
    while(want!==dir){$('right').click();dir=(dir+1)%8}
    if($('cross').disabled)throw Error('No crossing '+i+' '+steps)
    $('cross').click()
    await wait(()=>!$('help').disabled)
    steps++
  }
  await wait(()=>!$('dialog').hidden)
  if(!$('overline').textContent.includes('Gold'))throw Error('No gold at '+i)
  $('next').click()
 }
 await wait(()=>!$('home').hidden)
 return {steps,progress:JSON.parse(localStorage.getItem('parchhai.v2'))}
 }""",paths)
 print(data)
 assert data['steps']==129 and data['progress']['gold']==list(range(16))
 assert not errors,errors
