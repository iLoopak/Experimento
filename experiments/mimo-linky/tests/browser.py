"""Repeatable black-box playthrough of the exact offline build. Chromium + Playwright."""
import asyncio, json, os, re, sys, tempfile
from pathlib import Path
from playwright.async_api import async_playwright

ROOT=Path(__file__).resolve().parents[3]
ENTRY=ROOT/'Mimo-linky.html'
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']
DIR=Path(os.environ.get('QA_OUT',str(Path(tempfile.gettempdir())/'mimolinky-v2-browser')))
DIR.mkdir(parents=True,exist_ok=True)
URL=ENTRY.as_uri()+'?list=1024'
forged=re.compile(r'^(https?|wss?):')

async def screenshot(page,name):
 await page.screenshot(path=str(DIR/(name+'.png')),timeout=18000)

async def launch(browser,mobile=False,fallback=False):
 settings={'viewport':{'width':390,'height':844} if mobile else {'width':1280,'height':850}, 'offline':True,
           'is_mobile':mobile,'has_touch':mobile,'device_scale_factor':1,'reduced_motion':'reduce' if mobile else 'no-preference'}
 c=await browser.new_context(**settings)
 if os.environ.get('FAST_QA')=='1':
  # Keep the application and all interactions intact; only feed virtual frame times.
  await c.add_init_script('''(()=>{const raf=window.requestAnimationFrame.bind(window);
   let stamp=performance.now(),previous=-1;
   window.requestAnimationFrame=(cb)=>raf((real)=>{if(real!==previous){stamp+=86;previous=real;}cb(stamp);});})()''')
 if fallback:
  await c.add_init_script("(()=>{const base=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:base.call(this,t,...a);}})()")
 page=await c.new_page();problems=[]
 page.on('pageerror',lambda e:problems.append(str(e)))
 page.on('request',lambda r:problems.append(r.url) if forged.search(r.url) else None)
 await page.goto(URL)
 await page.locator('body[data-renderer="'+('canvas' if fallback else 'three')+'"]').wait_for()
 assert await page.evaluate('document.documentElement.scrollWidth===innerWidth')
 return c,page,problems

async def desktop(browser):
 c,p,problems=await launch(browser);await screenshot(p,'0-start')
 assert await p.locator('#go').text_content()=='Začít'
 await p.locator('#go').click()
 for v in [2,4,1]:
  await p.locator('[data-rate="'+str(v)+'"]').click()
  assert await p.locator('body').get_attribute('data-speed')==str(v)
  assert await p.locator('[data-rate="'+str(v)+'"]').get_attribute('aria-pressed')=='true'
 await p.keyboard.press('2')
 assert await p.locator('body').get_attribute('data-speed')=='2'
 await p.keyboard.press('4')
 assert await p.locator('body').get_attribute('data-speed')=='4'
 await p.wait_for_function('document.querySelector("#kills").textContent!=="0"',timeout=15000)
 await p.keyboard.press('p');await p.locator('#still').wait_for()
 stamp=await p.locator('#field-time').text_content()
 await p.wait_for_timeout(650)
 assert stamp==await p.locator('#field-time').text_content()
 await p.keyboard.press('p');await p.locator('#still').wait_for(state='hidden')
 await p.locator('body[data-phase="draft"]').wait_for(timeout=40000)
 await screenshot(p,'1-first-draft')
 order=['vidle','naboj','vejir','tlak','rez','kompas','savy','pist','spoj','folie','linka']
 stats={'wave':[], 'pickups':0,'pulses':0,'bossAppear':[],'bossTell':[],'arenas':[]}
 prior=1
 while True:
  phase=await p.locator('body').get_attribute('data-phase')
  k=int(await p.locator('body').get_attribute('data-wave'))
  if phase=='won' or phase=='lost':break
  if phase=='draft':
   assert k==prior,(k,prior)
   row=[k,await p.locator('#hp').text_content(),await p.locator('#kills').text_content()]
   print('CLEAR',row,flush=True)
   stats['wave'].append(row)
   choices=await p.locator('[data-card]').evaluate_all('(xs)=>xs.map(x=>x.dataset.card)')
   pick=next((x for x in order if x in choices),choices[0])
   if k==1:
    await p.keyboard.press(str(choices.index(pick)+1))
    assert 'Vidlice' in await p.locator('#hardware').text_content()
   else:
    await p.locator('[data-card="'+pick+'"]').click()
   await p.locator('body[data-phase="prep"]').wait_for()
   if k in [3,6]:
    expect_arena={3:'prusmyk',6:'zakruty'}[k]
    assert await p.locator('#field').get_attribute('data-arena')==expect_arena
    assert await p.locator('.arena-map[data-map="'+expect_arena+'"]').is_visible()
    assert await p.locator('#hardware').get_by_text('Vidlice').is_visible()
    assert await p.locator('body').get_attribute('data-speed')=='4'
    stats['arenas'].append(expect_arena)
    await screenshot(p,'arena-'+expect_arena)
   hp,m=map(int,(await p.locator('#hp').text_content()).split('/'))
   if hp<m*.62 and await p.locator('#mend').is_enabled():await p.locator('#mend').click()
   if await p.locator('#sharp').is_enabled():await p.locator('#sharp').click()
   hp,m=map(int,(await p.locator('#hp').text_content()).split('/'))
   if hp<m*.77 and await p.locator('#mend').is_enabled():await p.locator('#mend').click()
   await p.locator('#go').click()
   prior+=1
  if phase=='wave':
   visible=await p.evaluate('''() => {
    const b=document.querySelector('#bossfield'),take=document.querySelector('#pickup-ui'),
          pulse=document.querySelector('#pulse');
    return {name:b.hidden?'':document.querySelector('#bossname').textContent,
     tell:document.querySelector('#bosstell').textContent,
     pickup:!!take&&!take.hidden,ready:!!pulse&&!pulse.disabled,
     pulseLabel:pulse?.textContent||'',remaining:document.querySelector('#waveprogress')?.textContent||''};
   }''')
   name,turn=visible['name'],visible['tell']
   if name and name not in stats['bossAppear']:
    stats['bossAppear'].append(name)
   if name and turn in ['nabíjí úder','maže skvrny ve výseči'] and turn not in stats['bossTell']:
    stats['bossTell'].append(turn);await screenshot(p,'boss-tell-'+str(k))
   if visible['pickup']:
    await p.keyboard.press('c');stats['pickups']+=1
   if visible['ready']:
    n=re.search(r'\((\d+)\)',visible['pulseLabel'])
    if name and turn in ['nabíjí úder','maže skvrny ve výseči'] or n and int(n[1])>=2 or (k==2 and visible['remaining'] and stats['pulses']==0):
     await p.keyboard.press('e');stats['pulses']+=1
     if stats['pulses']==1:await screenshot(p,'first-pulse')
  await p.wait_for_timeout(55 if os.environ.get('FAST_QA')=='1' else 120)
 await screenshot(p,'9-result')
 assert phase=='won',(phase,k,stats)
 assert stats['bossAppear']==['Razítko','Guma'] and set(stats['bossTell'])=={'nabíjí úder','maže skvrny ve výseči'},stats
 assert stats['pulses']>4 and stats['pickups']>3 and stats['arenas']==['prusmyk','zakruty'],stats
 stats['final']=await p.locator('#sheet').inner_text()
 await p.get_by_role('button',name='Trvalá vylepšení').click()
 saved=await p.locator('#sheet .nodes-header').text_content()
 assert re.search(r'BODY: [4-7]',saved),saved
 await p.locator('[data-node="pevnost"]').click()
 assert 'Odemčeno' in await p.locator('[data-node="pevnost"]').text_content()
 await p.locator('#back-to-run').click()
 await p.locator('#go').click();await p.locator('body[data-phase="ready"]').wait_for()
 assert await p.locator('#hp').text_content()=='84/84'
 assert await p.locator('body').get_attribute('data-speed')=='1'
 # Persistence across reload in this same offline/standalone origin.
 await p.reload();assert await p.locator('#hp').text_content()=='84/84'
 await c.close()
 assert not problems,problems
 return stats

async def mobile(browser):
 c,p,problems=await launch(browser,mobile=True)
 assert await p.locator('#motion').get_attribute('aria-pressed')=='true'
 await screenshot(p,'mobile-start')
 await p.locator('#go').tap()
 for v in [4,1,2]:
  await p.locator('[data-rate="'+str(v)+'"]').tap()
  assert await p.locator('body').get_attribute('data-speed')==str(v)
 await p.locator('body[data-phase="draft"]').wait_for(timeout=41000)
 for card in ['vidle','pruraz','rozliv']:assert await p.locator('[data-card="'+card+'"]').is_visible()
 assert await p.evaluate('document.documentElement.scrollWidth===innerWidth')
 await screenshot(p,'mobile-draft')
 await p.locator('[data-card="rozliv"]').tap()
 await p.locator('body[data-phase="prep"]').wait_for()
 assert 'Rozliv' in await p.locator('#hardware').text_content()
 await p.locator('#go').tap()
 await p.locator('#pickup-ui button').wait_for(timeout=25000)
 await p.locator('#pickup-ui button').tap()
 await p.locator('#buff').wait_for(timeout=7000)
 await p.locator('#pulse:not(:disabled)').wait_for(timeout=7000)
 await p.locator('#pulse').tap()
 text=await p.locator('#field-callout').text_content();assert text.startswith(('Odpálené skvrny','Zásah kolem věže')),text
 await c.close();assert not problems,problems
 return 'reduced-motion touch, 1×/2×/4×, draft, pick-up and pulse OK'

async def fallback_smoke(browser):
 c,p,problems=await launch(browser,mobile=True,fallback=True)
 await p.locator('#go').tap()
 await p.wait_for_function('document.querySelector("#kills").textContent!=="0"',timeout=16000)
 await c.close();assert not problems,problems
 return 'software Canvas2D fallback startup and first real hit OK'

async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=FLAGS, headless=True)
  profile=sys.argv[1] if len(sys.argv)>1 else 'desktop'
  res=await {'desktop':desktop,'mobile':mobile,'fallback':fallback_smoke}[profile](b)
  await b.close()
  print(json.dumps({profile:res},ensure_ascii=False),flush=True)
asyncio.run(main())
