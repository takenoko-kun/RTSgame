"""Run with Vite on port 8091, Python Playwright and optional CHROME."""
import math
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1257,'height':613},device_scale_factor=float(os.getenv('DPR','1')))
    page.set_default_timeout(60000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept('移動テスト'))
    def fixture(route):
        r=route.fetch()
        body=r.text()
        if os.getenv('FAST_UI'):
            body=body.replace('renderer.render(scene, camera);','scene.updateMatrixWorld();')
        route.fulfill(response=r,body=body+"""
        window.qa={
          unit(kind){return [...meshes].find(([id,g])=>g.userData.kind===kind&&g.userData.team===1)[0]},
          get id(){return this.unit('heavy')},
          get position(){return world.positions.get(this.id)},
          get target(){return world.motions.get(this.id).target},
          nearCommander(){
            this.place(3.25,-8.1);
            for(const [kind,x,z] of [['commander',6.5,-3.63],['worker',8,-10.1]]){
              const id=this.unit(kind);halt(id);Object.assign(world.positions.get(id),{x,z});
              const g=meshes.get(id);g.position.set(x,0,z);g.updateMatrixWorld(true);
            }
          },
          get queued(){return orders.queues.get(this.id)?.length||0},
          place(x,z,angle=0,k=.65){
            speed=0;quality.auto=false;quality.level=0;applyQuality();
            const set=(kind,x,z)=>{
              const id=this.unit(kind);
              halt(id);Object.assign(world.positions.get(id),{x,z});
              const g=meshes.get(id);g.position.set(x,0,z);g.updateMatrixWorld(true);
            };
            set('commander',-13,-5);set('light',11,-3);set('heavy',x,z);
            focus.set(x,0,z);yaw=angle;camera.zoom=k;updateCamera();camera.updateProjectionMatrix();
          },
          xy(x,z){const p=new THREE.Vector3(x,0,z).project(camera);
            return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]},
          selected(){return selected.size===1&&selected.has(this.id)},
          tick(n){for(let i=0;i<n;i++)world.step(1/30)}
        };
        """)
    page.route('**/src/main.ts*',fixture)
    page.goto('http://127.0.0.1:8091/')
    page.get_by_text('はじめから',exact=True).click()
    page.locator('.title-screen').wait_for(state='detached')
    ev=page.evaluate
    ev('qa.place(6.8,-5.4)')
    skip=page.get_by_text('スキップ',exact=True)
    if skip.is_visible():skip.click()
    def click(x,z,button='right'):
        page.mouse.click(*ev('p=>qa.xy(...p)',[x,z]),button=button)
    click(6.8,-5.4,'left')
    assert ev('qa.selected()')
    move=page.locator('.commands').get_by_text('移動',exact=True)
    move.wait_for()
    for i in range(4):
        ev('p=>qa.place(6.8,-5.4,...p)',[math.pi*i/2,.6+.14*i])
        click(0,-5.4)
        assert ev('qa.target.x<1')
        page.keyboard.down('Shift')
        click(3,-5)
        page.keyboard.up('Shift')
        assert ev('qa.queued===1')
        if i%2:move.click()
        click(9.9,-5.1,'left' if i%2 else 'right')
        assert ev('qa.queued===0&&qa.target?.x>8&&qa.target.x<9.9'),ev('qa.target')
        page.locator('.hint').filter(has_text='手前まで移動').wait_for()
        ev('qa.tick(10)')
        assert ev('qa.position.x>7.7')
        ev('qa.tick(30)')
        assert ev('!qa.target&&qa.position.x>8')
        print('yaw',90*i,'near ally',ev('qa.position'))
    # Anchor the right click between a worker and a commander, as in the report.
    ev('qa.nearCommander()')
    click(7.85,-7.6)
    ev('qa.tick(80)')
    assert ev('!qa.target&&Math.hypot(qa.position.x-7.85,qa.position.z+7.6)<.01'),ev('qa.position')
    print('between worker and commander',ev('qa.position'))
    ev('qa.nearCommander()')
    click(7.85,-6.3)
    ev('qa.tick(100)')
    assert ev('!qa.target&&qa.position.x>7.6&&Math.hypot(qa.position.x-6.5,qa.position.z+3.63)>=3.68-1e-6')
    print('commander flank',ev('qa.position'))
    ev('qa.place(0,-16.5)')
    click(0,-21.2)
    goal=ev('qa.target')
    assert goal and abs(goal['z']+19.27)<.001,goal
    ev('qa.tick(45)')
    assert ev('!qa.target&&qa.position.z<-19.26')
    # Supersede a southbound order when already flush with the north wall.
    click(0,-16)
    assert ev('qa.target.z>-17')
    click(0,-21.2)
    ev('qa.tick(10)')
    assert ev('!qa.target&&qa.position.z<-19.26'),ev('qa.position')
    page.locator('.hint').filter(has_text='停止しました').wait_for()
    click(3.2,-22)
    ev('qa.tick(50)')
    assert ev('!qa.target&&qa.position.x>3.1&&qa.position.z<-19.26')
    print('ridge and re-click',ev('qa.position'))
    ev('qa.place(9,-6)')
    click(10,-2)
    ev('qa.tick(10)')
    assert ev('qa.position.z>-6')
    print('cliff and ally',ev('qa.position'))
    ev('qa.place(28.51,11.79)')
    click(29.96,8.49)
    ev('qa.tick(1)')
    assert ev('qa.position.x>28.51&&qa.position.z<11.79'),ev('qa.position')
    ev('qa.tick(60)')
    assert ev('!qa.target&&Math.abs(qa.position.z-8.49)<.01')
    print('around corner',ev('qa.position'))
    # Repeat with the real game loop running, including automatic combat.
    ev('qa.place(6.8,-5.4)')
    click(9.9,-5.1)
    assert ev('qa.target?.x>8')
    page.locator('.speeds button').nth(1).click()
    page.wait_for_function('!qa.target&&qa.position.x>8')
    print('1x arrival',ev('qa.position'))
    assert not errors,errors
    browser.close()
