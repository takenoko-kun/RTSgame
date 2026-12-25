"""Start Vite on 127.0.0.1:8091. CHROME may point to Chromium. Uses a fresh, local profile."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda dialog:dialog.dismiss() if dialog.type=='confirm' else dialog.accept('操作検証'))
    page.set_default_timeout(55000)
    def instrument(route):
        r=route.fetch()
        body=r.text()
        if os.getenv('FAST_UI'):
            # Keep simulation, DOM and inputs live. Limit GPU passes on CPU-only test workers.
            body=body.replace('renderer.render(scene, camera);','if(started && !window.firstFrame){ window.firstFrame=true; renderer.render(scene,camera); }')
        route.fulfill(response=r,body=body+"""
window.fixture={stop(){speed=0},economy,construction,production,facilities,orders,selected,combat,retreat,scouting,
 groundPoint(x,z){const p=new THREE.Vector3(x,0,z).project(camera);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];},
 get build(){return [buildKind,buildRotation]},get civ(){return civilization},
 save(){return autosave.step(30)},
 factory(kind,x,z){const s=construction.reserve(kind,{x,z});if(!s)throw Error('fixture site '+kind);s.complete=true;s.progress=1;facilities.sync();return s.id;}
};
""")
    page.route('**/src/main.ts*',instrument)
    ev=page.evaluate
    loc=page.locator
    def shot(name):
        if os.getenv('UI_SHOTS'):
            page.screenshot(path=os.path.join(os.environ['UI_SHOTS'],name+'.png'))
    def choose(group,key):
        loc(f'{group} [data-key="{key}"]').click()
    def tab(label):
        loc('.tabs').get_by_text(label,exact=True).click()
    def nav(label):
        loc('.nav').get_by_text(label,exact=True).click()
    def size(w,h):
        page.set_viewport_size({'width':w,'height':h})
    def bounds():
        return ev("""()=>[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&b.offsetHeight&&(!b.disabled)&&
            (b.offsetWidth<24||b.offsetHeight<24||b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2||b.getBoundingClientRect().right>innerWidth+1)).map(b=>[b.textContent,b.offsetWidth,b.offsetHeight,b.scrollWidth,b.clientWidth])""")
    def fully_visible(selector):
        return loc(selector).evaluate_all('''items=>items.filter(b=>{
            const a=b.getBoundingClientRect(),p=b.closest('.controls')?.getBoundingClientRect()
            return a.width>0&&a.height>0&&a.top>=(p?.top??0)&&a.bottom<=(p?.bottom??innerHeight)+1
        }).length''')
    page.goto('http://127.0.0.1:8091/')
    assert loc('select,[role=combobox]').count()==0
    assert loc('.choice-group').count()==23
    print('23 groups, no dropdowns')
    for civ in ['machine','organic','crystal']:
        choose('.civilizations',civ)
        page.get_by_text('はじめから',exact=True).click()
        loc('.title-screen').wait_for(state='detached')
        ev('fixture.stop()')
        assert ev('fixture.civ')==civ
        if page.get_by_text('スキップ',exact=True).is_visible():page.get_by_text('スキップ',exact=True).click()
        loc('.commands [data-command="作業機"]').wait_for()
        assert fully_visible('.commands .cmd small')==6
        assert fully_visible('.shortcuts button')==6
        assert loc('.commands button').first.bounding_box()['height']<=44
        assert loc('.readout dd').count()==4
        quick=loc('.shortcuts [data-build=generator]')
        assert quick.get_attribute('title')==('建築 ｜ '+loc('.build-choices [data-key=generator]').get_attribute('title'))
        quick.click()
        assert ev('fixture.build[0]')=='generator' and loc('.controls').is_hidden()
        page.keyboard.press('Escape')
        assert ev('fixture.build[0]') is None
        if civ=='machine':
            size(1920,1080)
            assert loc('.dock').bounding_box()['height']<=100 and not bounds(),bounds()
            size(1366,768)
            stock=ev('fixture.economy.stock.mineral')
            ev('fixture.economy.stock.mineral=25')
            turret=loc('.shortcuts [data-build=turret]')
            turret.get_by_text('あと20',exact=False).wait_for()
            assert '鉱物が20不足' in turret.get_attribute('aria-label')
            ev(f'fixture.economy.stock.mineral={stock}')
            turret.focus()
            page.keyboard.press('Enter')
            assert ev('fixture.build[0]')=='turret'
            page.mouse.click(*ev('fixture.groundPoint(-8,6)'))
            assert ev('fixture.build[0]') is None
            assert ev('[...fixture.construction.sites.values()].some(s=>s.kind==="turret"&&s.workers.size>0)')
            assert ev('fixture.economy.stock.mineral')==stock-45
            print('Direct construction, keyboard, shortfall and single debit OK')
        loc('.commands').get_by_text('作業機',exact=True).click()
        assert loc('.commands [data-command="採掘"] small').inner_text()=='資源を指定'
        loc('.commands').get_by_text('建築',exact=True).click()
        palette=loc('.build-choices')
        assert palette.locator('.choice').count()==15
        assert palette.locator('[data-key=generator] span').inner_text()=={'machine':'発電施設','organic':'生体発電器官','crystal':'エネルギー生成塔'}[civ]
        assert fully_visible('.build-choices [data-time] em')==13
        assert palette.locator('[data-key=generator] em').inner_text()=='電力 +20'
        assert palette.locator('[data-key=generator]').get_attribute('data-time')=='12秒'
        for w,h in [(1366,768),(1024,600),(844,390),(390,844),(320,568)]:
            size(w,h)
            assert not bounds(),(civ,w,bounds())
            assert loc('.controls').evaluate('el=>el.scrollHeight<=el.clientHeight+1'),(civ,w,h,'palette scroll')
            shot(f'palette-{civ}-{w}')
        size(1366,768)
        palette.locator('[data-key=generator]').focus()
        page.keyboard.press('ArrowRight')
        assert ev("document.activeElement.dataset.key")== 'supply'
        page.keyboard.press('Enter')
        assert ev('fixture.build[0]')=='supply'
        page.keyboard.press('r')
        assert ev('fixture.build[1]')==1
        page.mouse.click(570,380,button='right')
        assert ev('fixture.build[0]') is None
        if civ!='crystal':
            page.reload()
            loc('.civilizations').wait_for()
    print('3 civilizations, controls, rotation, right click OK')
    ev('fixture.economy.stock.mineral=500')
    ground=ev("fixture.factory('factory',-8,6)")
    air=ev("fixture.factory('airfactory',8,4)")
    nav('拠点')
    assert fully_visible('.priorities .choice')==12
    choose('.priorities .choice-group:first-child','1')
    assert ev('fixture.economy.priorities.mineral')==1
    tab('生産')
    choose('.sites',ground)
    assert loc('.products [data-key]').count()==6
    assert fully_visible('.products [data-time] em')==6
    choose('.products','worker')
    choose('.products','heavy')
    choose('.products','worker')
    assert ev('fixture.production.queues.get('+str(ground)+').length')==3
    choose('.queue','2')
    loc('[data-panel=生産]').get_by_text('↑ 前へ',exact=True).click()
    assert loc('.queue [aria-pressed=true]').get_attribute('data-key')=='2'
    assert ev('fixture.production.queues.get('+str(ground)+')[0].kind')=='heavy'
    loc('[data-panel=生産]').get_by_text('予約取消',exact=True).click()
    assert ev('fixture.production.queues.get('+str(ground)+').length')==2
    choose('.sites',air)
    assert loc('.products [data-key]').count()==2
    ev('fixture.economy.stock.mineral=0')
    choose('.products','aircraft')
    assert '資源待ち' in loc('.queue').inner_text()
    shot('air')
    tab('施設')
    assert loc('.sites [aria-pressed=true]').get_attribute('data-key')==str(air)
    choose('[aria-label=施設電力優先度]','3')
    assert ev('fixture.facilities.priorities.get('+str(air)+')')==3
    loc('[data-panel=施設] .danger').click()
    assert ev('fixture.construction.sites.has('+str(air)+')')
    tab('部隊')
    ev("""()=>{const id=[...fixture.selected][0];fixture.orders.append(id,{x:3,z:2});fixture.orders.append(id,{x:4,z:3})}""")
    assert not errors,errors
    orders=loc('[aria-label=行動予約一覧]')
    orders.locator('button').last.click()
    chosen=orders.locator('[aria-pressed=true]').get_attribute('data-key')
    loc('[data-panel=部隊]').get_by_text('↑ 前へ',exact=True).click()
    assert orders.locator('button').first.get_attribute('data-key')==chosen
    assert orders.locator('[aria-pressed=true]').get_attribute('data-key')==chosen
    print('factories, priorities, cancellation, queues and focus identity OK')
    tab('戦術')
    choose('.stances','passive')
    choose('[aria-label=偵察半径]','200')
    choose('[aria-label=自動撤退するHP]','40')
    assert ev('fixture.retreat.threshold===.4 && fixture.scouting.radius===200 && fixture.combat.stances.get([...fixture.selected][0])==="passive"')
    shot('tactics')
    tab('研究')
    assert fully_visible('.tech-choices [data-time] em')==4
    assert '修理速度' in loc('.tech-choices [data-key=support]').inner_text()
    choose('.tech-choices','support')
    choose('.gear-choices','light')
    shot('tech')
    tab('メニュー')
    assert fully_visible('[data-panel=メニュー] .choice')==11
    choose('[aria-label=難易度]','easy')
    choose('[aria-label=画質設定]','1')
    page.get_by_label('UIサイズ').fill('115')
    tab('建築')
    shot('zoom')
    assert not bounds(),bounds()
    page.keyboard.press('Escape')
    nav('メニュー')
    page.get_by_text('Wiki・図鑑',exact=True).click()
    choose('[aria-label=図鑑の分類]','研究')
    assert loc('.wiki-panel:visible article').count()==4
    page.get_by_text('ゲームに戻る',exact=True).click()
    assert ev("document.activeElement.textContent==='Wiki・図鑑'")
    page.get_by_text('文明統計',exact=True).click()
    choose('[aria-label=統計指標]','population')
    page.keyboard.press('Escape')
    assert loc('.statistics-panel').is_hidden()
    ev('fixture.save()')
    page.reload()
    loc('.saves .choice').first.wait_for()
    assert loc('.saves .choice').count()==3
    page.get_by_text('続きから',exact=True).click()
    loc('.title-screen').wait_for(state='detached')
    ev('fixture.stop()')
    nav('拠点')
    assert loc('.priorities [aria-pressed=true]').first.get_attribute('data-key')=='1'
    assert ev('fixture.civ')=='crystal'
    assert not errors, errors
    print('tactics, research, settings, wiki, statistics and IndexedDB OK')
    browser.close()
