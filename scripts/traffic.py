"""Run against npm run dev -- --port 8091 with Python Playwright and Chromium."""
import os
import re
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1120,'height':630},device_scale_factor=float(os.getenv('DPR','1')))
    page.set_default_timeout(180000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept('Playtest'))
    def observe(route):
        r=route.fetch()
        route.fulfill(response=r,body=r.text()+"""
        window.traffic={
          xy(x,z){const p=new THREE.Vector3(x,0,z).project(camera);
            return [Math.round((p.x+1)*innerWidth/2),Math.round((1-p.y)*innerHeight/2)];},
          get seconds(){return environment.elapsed},
          get units(){return [...selected].map(id=>{
            const m=world.motions.get(id),p=world.positions.get(id);
            return {id,x:p.x,z:p.z,target:m.target,queue:orders.queues.get(id)?.length||0}
          })},
          get stock(){return economy.stock}, get wave(){return raids.wave}
        };
        """)
    page.route('**/src/main.ts*',observe)
    page.goto(os.getenv('URL','http://127.0.0.1:8091/'))
    page.get_by_text('はじめから',exact=True).click()
    page.locator('.title-screen').wait_for(state='detached')
    if page.get_by_text('スキップ',exact=True).is_visible():
        page.get_by_text('スキップ',exact=True).click()
    def xy(x,z):
        return page.evaluate('p=>traffic.xy(...p)',[x,z])
    def cmd(label):
        page.locator('.commands').get_by_text(label,exact=True).click()
    def units():
        return page.evaluate('traffic.units')
    def record(at):
        page.wait_for_function('s=>traffic.seconds>=s',arg=at,timeout=300000)
        print(page.evaluate("""()=>({elapsed:traffic.seconds,alive:traffic.units.length,
            moving:traffic.units.filter(u=>u.target).map(u=>u.id),
            wave:traffic.wave,stock:traffic.stock,hud:document.querySelector('.identity em').textContent})"""))
    page.mouse.move(*xy(-9.5,-7.5))
    page.mouse.down()
    page.mouse.move(*xy(10,2.4),steps=3)
    page.mouse.up()
    assert len(units())==9
    page.locator('.commands.mixed').wait_for()
    assert page.locator('.commands .cmd').count()==10
    assert page.locator('.commands').evaluate('e=>[...e.children].every(b=>b.scrollWidth<=b.clientWidth+1)')
    assert re.fullmatch(r'HP [0-9]+ / [0-9]+',page.locator('.identity small').inner_text())
    cmd('移動')
    page.mouse.click(*xy(-22,-6))
    first=units()
    print('assigned',[(u['id'],u['target']) for u in first])
    assert all(u['target'] for u in first)
    page.mouse.click(*xy(-22,-6),button='right')
    assert first==units()
    page.keyboard.down('Shift')
    page.mouse.click(*xy(-6,-4),button='right')
    page.keyboard.up('Shift')
    assert all(u['queue']==1 for u in units())
    cmd('停止')
    assert not any(u['queue'] or u['target'] for u in units())
    cmd('巡回')
    page.mouse.click(*xy(-22,-6),button='right')
    assert all(u['queue']==2 for u in units())
    cmd('移動')
    page.mouse.click(*xy(-22,-6))
    assert first==units()
    page.locator('.speeds button').last.click()
    record(18)
    record(28)
    destinations={u['id']:u['target'] for u in first}
    arrived=units()
    assert len(arrived)==9
    for u in arrived:
        assert not u['target'] and all(abs(u[k]-destinations[u['id']][k])<.001 for k in ['x','z']),u
    page.mouse.click(*xy(-6,-4),button='right')
    record(52)
    page.locator('.speeds button').first.click()
    cmd('自動作業')
    page.locator('.speeds button').last.click()
    record(75)
    record(135)
    assert page.evaluate("traffic.wave>=1")
    assert not errors,errors
    browser.close()
