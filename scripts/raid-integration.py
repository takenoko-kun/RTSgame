"""Run with Python Playwright against a local Vite dev server, port 8091."""
import os
import sys
import json
from playwright.sync_api import sync_playwright

seed, dx, dz = map(int, sys.argv[1:])
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1050,'height':1100})
    def instrument(route):
        response = route.fetch()
        body = response.text().replace('20261220', str(seed))
        route.fulfill(response=response,body=body+'''
window.trial={world,combat,economy,enemyCivilizations,raids,siege,spawnUnit,save:()=>autosave.step(30),discoverResources,syncEnemyBases,
 stop:()=>{speed=0;updateFog(1)}};
''')
    page.route('**/src/main.ts*',instrument)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('dialog',lambda d:d.accept('War'))
    page.goto('http://127.0.0.1:8091/')
    page.get_by_text('はじめから',exact=True).click(timeout=60000)
    page.wait_for_function('window.trial && !document.body.innerText.includes("はじめから")')
    page.evaluate('trial.stop()')
    page.evaluate("""([dx,dz])=>{
      const {world:w,combat:c,discoverResources,syncEnemyBases}=trial;
      const p=w.positions.get([...c.fighters].find(([id,f])=>f.team===1)[0]),home={...p};
      for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){
        p.x=(x+dx)*64+32;p.z=(z+dz)*64+32;discoverResources();
      }
      Object.assign(p,home);syncEnemyBases();
    }""",[dx,dz])
    tick="""(steps)=>{
      const {world:w,combat:c,economy:m,raids:r,siege:s,enemyCivilizations:e}=trial;
      const dt=1/30;
      for(let n=0;n<steps&&s.headquarters.hp>0;n++){
        w.step(dt);m.step(dt);r.step(dt);e.step(dt);c.step(dt);s.step(dt);
        if(r.pending.length&&r.wave===1)break;
      }
      return [r.wave,r.pending.length,r.remaining,s.headquarters.hp,e.bases.size,
        [...c.fighters.values()].filter(f=>f.team!==1).length,e.warSeconds,c.orders.size];
    }"""
    state="""()=>{const {raids:r,combat:c,economy:m,enemyCivilizations:e}=trial;
      return {wave:r.wave,pending:[...r.pending],remaining:r.remaining,orders:[...c.orders],
        factions:[...c.fighters].map(([id,f])=>[id,f.team]),war:e.warSeconds,
        stock:m.stock.mineral,land:[...e.bases.values()].map(b=>[b.key,b.destroyed,b.occupiedBy])}}"""
    before=page.evaluate(tick,3900)
    print('before',before,flush=True)
    assert before[0]==1 and before[1]>0
    first=page.evaluate(state)
    page.evaluate('trial.save()')
    page.reload()
    page.get_by_text('続きから',exact=True).click(timeout=60000)
    page.wait_for_function('window.trial && !document.body.innerText.includes("はじめから")')
    page.evaluate('trial.stop()')
    after=page.evaluate(tick,0)
    print('restore',after,flush=True)
    assert before==after and first==page.evaluate(state)
    result=page.evaluate("""()=>{
      const {world:w,combat:c,economy:m,raids:r,siege:s,enemyCivilizations:e,spawnUnit}=trial;
      const dt=1/30,initial=r.pending.length;
      const spawned=[],events=[],rewards=[];
      const spawn=r.spawn,fall=e.onFall,damage=c.onDamage;
      r.spawn=k=>{const ok=spawn(k);if(ok)spawned.push(k);return ok};
      e.onFall=(b,o,released)=>{events.push([b.key,o,released.map(x=>x.key)]);fall(b,o,released)};
      let victim,at,hit=false;
      c.onDamage=(src,id,amount,team)=>{
        const stock=m.stock.mineral;
        const expected=victim&&Math.floor(victim.mineral);
        damage(src,id,amount,team);
        if(team===1&&victim?.headquarters===id&&c.fighters.get(id)?.hp===0)
          rewards.push([expected,m.stock.mineral-stock]);
      };
      for(let n=0;n<30*480&&s.headquarters.hp>0;n++){
        w.step(dt);m.step(dt);r.step(dt);e.step(dt);c.step(dt);s.step(dt);
        if(!victim){
          const land=[...e.bases.values()].find(b=>b.destroyed&&e.controls(b));
          if(!land)continue;
          victim=e.bases.get(land.occupiedBy);at=n/30;
          for(let i=0;i<8;i++){
            const x=victim.position.x+Math.cos(i*Math.PI/4)*9,z=victim.position.z+Math.sin(i*Math.PI/4)*9;
            if(!w.clear({x,z},2.08)||[...w.positions].some(([id,p])=>Math.hypot(p.x-x,p.z-z)<2.08+w.radii.get(id)))continue;
            const id=spawnUnit({kind:'heavy',team:1,x,z});
            c.attack(id,victim.headquarters);
          }
        }
        if(victim?.destroyed)hit=true;
        if(hit&&r.wave>=2&&r.pending.length===0)break;
      }
      return {initial,spawned:spawned.length,wave:r.wave,hp:s.headquarters.hp,at,hit,rewards,
        liberated:events.filter(x=>x[0]===victim?.key),conquests:events.filter(x=>x[1]).length};
    }""")
    print(json.dumps(result))
    assert result['spawned']>=result['initial'] and result['wave']>=2
    assert result['hit'] and result['conquests'] and result['liberated'][0][2]
    assert len(result['rewards'])==1 and result['rewards'][0][0]==result['rewards'][0][1]

    assert result['hp']>0
    second=page.evaluate(state)
    page.evaluate('trial.save()')
    page.reload()
    page.get_by_text('続きから',exact=True).click(timeout=60000)
    page.wait_for_function('window.trial && !document.body.innerText.includes("はじめから")')
    page.evaluate('trial.stop()')
    assert second==page.evaluate(state)
    assert not errors, errors
    print('post-intervention restore OK')
