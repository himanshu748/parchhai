"""Finish the game through the controls without using the help button."""
import json,os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
paths=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {levels,board,start,solve} from './src/levels.mjs'; console.log(JSON.stringify(levels.map((_,i)=>{let b=board(i);return solve(b,start(b))})))"""]))
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-webgl'])
 p=browser.new_page(viewport=dict(width=390,height=844),reduced_motion="reduce")
 p.add_init_script("Object.defineProperty(window,'devicePixelRatio',{get:()=>0.4})")
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else print(m.text[:130],flush=True))
 p.goto(Path('Parchhai.html').resolve().as_uri())
 p.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"]',state='attached')
 p.locator('#start').click();p.locator('#riverSkip').click()
 p.wait_for_selector('html[data-stage=ink]',state='attached');p.wait_for_timeout(150)
 p.screenshot(path='ink-board.jpg',quality=94)
 p.reload()
 data=p.evaluate("""async routes=>{
 const $=id=>document.getElementById(id),wait=async f=>{let i=0;while(!f()){if(i++>230)throw Error($('tip').innerText);await new Promise(r=>setTimeout(r,40))}}
 $('start').click();$('riverSkip').click()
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
 # Every cleared chapter must own one distinct illustrated page, in story order.
 p.locator('#chapters').evaluate('e=>e.click()')
 p.locator('#readStory').evaluate('e=>e.click()')
 pages=set()
 for i in range(16):
  assert p.locator('#view').get_attribute('data-page')==str(i)+'true'
  assert p.locator('#pageBack').is_disabled()==(i==0)
  assert p.locator('#pageForward').is_disabled()==(i==15)
  assert p.locator('#copy').text_content()
  pages.add(p.evaluate("document.querySelector('#view').toDataURL('image/jpeg',.3)"))
  p.keyboard.press('ArrowRight')
 assert len(pages)==16 and 'tea for two' in p.locator('#copy').text_content()
 p.keyboard.press('ArrowLeft')
 assert p.locator('#view').get_attribute('data-page')=='14true'
 p.keyboard.press('Escape')
 assert p.is_visible('#atlasPrint') and not errors,errors
 print('All 16 pages distinct. Reading order, endpoints and keyboard return passed.')
