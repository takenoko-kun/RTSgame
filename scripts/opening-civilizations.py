"""Start Vite on port 8091. Run with Python Playwright and optional CHROME."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1120,'height':630},device_scale_factor=.45)
    page.set_default_timeout(90000)
    page.on('dialog',lambda d:d.accept('機体確認'))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def fixture(route):
        r=route.fetch()
        body=r.text().replace('renderer.render(scene, camera);','if(window.draw){renderer.render(scene,camera);window.draw=false;}else scene.updateMatrixWorld();')
        route.fulfill(response=r,body=body+"""
window.testCiv={
    setup(){
     speed=1;quality.level=0;quality.auto=false;applyQuality();
     const gp=[...meshes.values()].filter(g=>g.userData.team===1);
     const get=k=>gp.find(g=>g.userData.kind===k);
     const heavy=get('heavy'),commander=get('commander'),worker=get('worker');
     for(const [g,x,z] of [[heavy,3.25,-8.1],[commander,6.5,-3.63],[worker,8,-10.1]]){
       const id=g.userData.entity;
       halt(id);Object.assign(world.positions.get(id),{x,z});
       g.position.set(x,0,z);g.updateMatrixWorld(true);
     }
     this.id=heavy.userData.entity;
     selected.clear();selected.add(this.id);refreshSelection();
     window.draw=true;
     return [civilization,...[heavy,commander].map(g=>[world.radii.get(g.userData.entity),g.getObjectByName('selection').geometry.parameters.outerRadius])];
    },
    at(x,z){const p=new THREE.Vector3(x,0,z).project(camera);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]},
    get position(){return world.positions.get(this.id)},
    get reached(){return !world.motions.get(this.id).target&&Math.hypot(this.position.x-7.85,this.position.z+7.6)<.01}
};
""")
    page.route('**/src/main.ts*',fixture)
    for civ in ['machine','organic','crystal']:
        page.goto('http://127.0.0.1:8091/')
        page.locator(f'.civilizations [data-key="{civ}"]').click()
        page.get_by_text('はじめから',exact=True).click()
        page.locator('.title-screen').wait_for(state='detached')
        skip=page.get_by_text('スキップ',exact=True)
        if skip.is_visible():skip.click()
        s=page.evaluate('testCiv.setup()')
        assert s==[civ,[1.52,1.52],[2.16,2.16]],s
        page.wait_for_function('!window.draw')
        page.mouse.click(*page.evaluate('testCiv.at(7.85,-7.6)'),button='right')
        page.wait_for_function('testCiv.reached')
        print(civ,s,page.evaluate('testCiv.position'))
        assert not errors,errors
    b.close()
