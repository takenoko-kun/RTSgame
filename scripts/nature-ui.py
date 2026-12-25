"""Run with Vite at localhost:8091, Python Playwright, optional CHROME and UI_SHOTS."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1366,'height':768})
    page.set_default_timeout(90000)
    errors=[]
    page.on('pageerror',lambda e:(errors.append(str(e)),print(e)))
    page.on('dialog',lambda d:d.accept('地形確認'))
    def fixture(route):
        r=route.fetch()
        body=r.text()
        if os.getenv('FAST_UI'):
            body=body.replace('renderer.render(scene, camera);',
                              'if(window.capture){renderer.render(scene,camera);window.capture=false;}')
        route.fulfill(response=r,body=body+"""
window.qa={fog,environment,deposits,economy,selected,resourceMeshes,terrain,scene,
 stop(){speed=0;quality.auto=false;},
 center(x,z,k,angle=0){focus.set(x,0,z);camera.zoom=k;yaw=angle;updateCamera();camera.updateProjectionMatrix();},
 point(x,z){const v=new THREE.Vector3(x,0,z).project(camera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]},
 light(t,level){environment.elapsed=t;quality.level=level;applyQuality()},
 reveal(){fog.update([{position:{x:0,z:0},radius:55}])}
};
""")
    page.route('**/src/main.ts*',fixture)
    ev=page.evaluate
    def capture(label):
        if os.getenv('FAST_UI'):
            ev("window.capture=true")
            page.wait_for_function('!window.capture')
        if os.getenv('UI_SHOTS'):
            page.screenshot(path=os.path.join(os.environ['UI_SHOTS'],'scene-'+label+'.png'))
    page.goto('http://127.0.0.1:8091/')
    page.get_by_text('はじめから',exact=True).click()
    page.locator('.title-screen').wait_for(state='detached')
    ev('qa.stop()')
    skip=page.get_by_text('スキップ',exact=True)
    if skip.is_visible():skip.click()
    print('visible',ev('qa.deposits.slice(0,3).map(d=>qa.fog.state(d.position.x,d.position.z))'))
    capture('start')
    page.locator('.commands').get_by_text('作業機',exact=True).click()
    ev('qa.reveal();qa.center(0,-1,.62);qa.light(150,3)')
    tip=page.locator('.nature-tip')
    def hover(x,z,text):
        pt=ev(f'qa.point({x},{z})')
        page.mouse.move(*pt)
        page.wait_for_function("s=>{const el=document.querySelector('.nature-tip');return el.offsetWidth&&el.textContent.includes(s)}",arg=text,timeout=10000)
        print(tip.inner_text().replace('\n',' '))
        return pt
    for x,z,title in [(-16,5,'針葉樹の森'),(15,4,'赤砂岩の崖'),(0,-13,'苔むした岩壁')]:
        hover(x,z,title)
        assert '採掘不可' in tip.inner_text()
    capture('rocks')
    before=ev('[...qa.selected].map(id=>qa.economy.jobs.get(id)?.deposit)')
    page.locator('.commands').get_by_text('採掘',exact=True).click()
    page.mouse.click(*ev('qa.point(0,-13)'))
    page.locator('.hint').filter(has_text='苔むした岩壁は障害物です').wait_for()
    assert before==ev('[...qa.selected].map(id=>qa.economy.jobs.get(id)?.deposit)')
    for w,h in [(844,390),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        ev('qa.center(-16,5,.71)')
        hover(-16,5,'針葉樹の森')
        box=tip.bounding_box()
        assert box['x']>=0 and box['x']+box['width']<=w and box['y']>=0 and box['y']+box['height']<=h
    page.set_viewport_size({'width':1366,'height':768})
    ev('qa.center(0,-1,.62)')
    for x,z,title in [(11,-14,'希少鉱石'),(10,10,'エネルギー'),(-9,-9,'鉱物')]:
        pt=hover(x,z,title)
        assert '採掘可能' in tip.inner_text()
        page.mouse.click(*pt,button='right')
        assert ev(f'[...qa.selected].some(id=>qa.economy.jobs.get(id)?.deposit==={ {11:3,10:2,-9:1}[x] })')
    capture('ore')
    ev("qa.fog.visible.delete(qa.fog.key(-9,-9))")
    hover(-9,-9,'視界外')
    assert '残り' not in tip.inner_text()
    ev("qa.fog.explored.delete(qa.fog.key(-9,-9))")
    tip.wait_for(state='hidden')
    ev('qa.reveal();qa.deposits[0].remaining=0')
    page.wait_for_function('!qa.resourceMeshes.get(1).visible')
    assert tip.is_hidden()
    ev('qa.deposits[0].remaining=222;qa.center(0,0,.6,1.2)')
    hover(-9,-9,'222')
    page.keyboard.press('F8')
    tip.wait_for(state='hidden')
    ev('qa.center(0,0,.77);qa.light(170,3)')
    capture('day')
    ev('qa.center(0,-6,.81,.27);qa.light(840,0)')
    capture('night')
    ev('qa.center(-13,-.5,1.27);qa.light(140,3)')
    capture('detail')
    assert not errors,errors
    print('PASS terrain, resources, mining, fog, camera, F8 and quality')
    b.close()
