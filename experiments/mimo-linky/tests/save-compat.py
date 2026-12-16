"""Prove v1 permanent upgrades survive the exact v2 at the same local origin/path."""
import asyncio, json, os, shutil, tempfile
from pathlib import Path
from playwright.async_api import async_playwright

root=Path(__file__).resolve().parents[3]
legacy=os.environ.get('MIMO_V1_HTML')
if not legacy:
 raise SystemExit('MIMO_V1_HTML must point to a previously downloaded v1 standalone HTML.')
old=Path(legacy).expanduser().resolve()
new=root/'Mimo-linky.html'
if not old.is_file() or old==new:
 raise SystemExit('MIMO_V1_HTML must be a separate existing v1 file.')
key='experimento-mimo-linky-v1:archive'
async def verify():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  c=await b.new_context(offline=True,viewport={'width':1024,'height':750})
  with tempfile.TemporaryDirectory() as d:
   path=Path(d)/'Mimo-linky.html'
   separate=path.with_name('Mimo-linky-v2.html')
   shutil.copyfile(old,path);shutil.copyfile(new,separate)
   u=path.as_uri()+'?list=1024'
   p=await c.new_page();await p.goto(u);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   await p.evaluate('(key)=>localStorage.setItem(key,JSON.stringify({notes:3,nodes:[],milestones:["w2","w4","w6"],best:6,wins:0,runs:1}))',key)
   await p.reload();await p.get_by_role('button',name='Rejstřík').click()
   await p.locator('[data-node="pevnost"]').click()
   v1=await p.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',key)
   assert v1['notes']==2 and v1['nodes']==['pevnost']
   await p.goto(separate.as_uri()+'?list=1024')
   # This may differ by browser due to file:// storage isolation.
   separate_sees_v1=await p.locator('#hp').text_content()=='84/84'
   shutil.copyfile(new,path)
   await p.goto(u)
   assert await p.locator('#go').text_content()=='Začít'
   assert await p.locator('#hp').text_content()=='84/84'
   await p.get_by_role('button',name='Trvalá vylepšení').click()
   assert 'BODY: 2' in await p.locator('.nodes-header').text_content()
   assert 'Odemčeno' in await p.locator('[data-node="pevnost"]').text_content()
   await p.locator('[data-node="start"]').click()
   await p.locator('#back-to-run').click()
   assert await p.locator('#ink').text_content()=='10'
   assert await p.locator('#hp').text_content()=='84/84'
   assert not errors,errors
   print(json.dumps({'v1_save_migrates_same_path':True,'new_path_shared_in_this_chromium':separate_sees_v1,'v2_existing_node_and_points_retained':True,'v2_purchase_adds_initial_ink':True}))
  await b.close()
asyncio.run(verify())
