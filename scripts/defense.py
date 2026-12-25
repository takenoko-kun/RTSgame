"""Run with Python Playwright against a local Vite dev server, port 8091."""
import os
import sys
from playwright.sync_api import sync_playwright

seed, dx, dz = map(int, sys.argv[1:])
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1050,'height':1100})
    def instrument(route):
        response = route.fetch()
        body = response.text().replace('20261220', str(seed))
        if os.getenv('FAST_UI') and os.getenv('MODE') in ('hud-ui','escort-ui'):
            body=body.replace('renderer.render(scene, camera);','if(started && !window.firstFrame){window.firstFrame=true;renderer.render(scene,camera);}')
        route.fulfill(response=response,body=body+'''
window.trial={repair,raiderIds,ruins,selected,targetFields,automation,escort,meshes,spawnUnit,notifications,updateFog,warnIncursion,world,combat,economy,enemyCivilizations,raids,siege,construction,production,defense,facilities,save:()=>autosave.step(30),discoverResources,syncEnemyBases,
 stop:()=>{speed=0;updateFog(1)}};
''')
    page.route('**/src/main.ts*',instrument)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('dialog',lambda d:d.accept('War'))
    page.set_default_timeout(90000)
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
    if os.getenv('MODE')=='hud-ui':
        def command(name):
            page.locator('.cmd').get_by_text(name,exact=True).click()
        def tab(name):
            page.locator('.tabs').get_by_text(name,exact=True).click()
        if page.get_by_text('スキップ',exact=True).is_visible():
            page.get_by_text('スキップ',exact=True).click()
        command('作業機')
        assert page.evaluate('trial.selected.size===1')
        command('移動')
        page.mouse.click(430,520)
        assert page.evaluate('trial.world.motions.get([...trial.selected][0]).target!==null')
        command('停止')
        assert page.evaluate('!trial.world.motions.get([...trial.selected][0]).target')
        command('自動作業')
        assert page.evaluate('trial.economy.jobs.get([...trial.selected][0]).auto')
        command('建築')
        assert page.locator('select,[role=combobox]').count()==0
        palette=page.get_by_role('group',name='建築の種類')
        assert palette.locator('button[data-key]').count()==13
        palette.locator('[data-key=turret]').click()
        page.keyboard.press('Escape')
        assert page.locator('.controls').is_hidden()
        # Provide a completed factory while paused, then exercise the real production UI.
        factory=page.evaluate("""()=>{
          const s=trial.construction.reserve('factory',{x:-8,z:6});
          s.complete=true;trial.facilities.sync();return s.id;
        }""")
        command('拠点')
        tab('生産')
        page.locator(f'.sites [data-key="{factory}"]').click()
        assert page.locator('.products [data-key=aircraft]').count()==0
        page.locator('.products [data-key=worker]').click()
        assert page.evaluate('id=>trial.production.queues.get(id)?.length===1',factory)
        page.get_by_text('先頭生産取消',exact=True).click()
        assert page.evaluate('id=>!trial.production.queues.get(id)?.length',factory)
        tab('施設')
        assert page.locator('.sites [aria-pressed=true]').get_attribute('data-key')==str(factory)
        page.keyboard.press('Escape')
        command('メニュー')
        page.get_by_label('不透明度').fill('75')
        assert page.locator('.dock').evaluate("e=>getComputedStyle(e).opacity==='0.75'")
        page.get_by_label('UIサイズ').fill('85')
        page.get_by_text('鑑賞モード（F8）',exact=True).click()
        assert page.locator('.dock').is_hidden()
        page.keyboard.press('Escape')
        assert page.locator('.dock').is_visible()
        assert not errors,errors
        print('HUD selection, movement, stop, auto work, placement cancel and production OK')
        browser.close()
        sys.exit(0)
    if os.getenv('MODE')=='escort-ui':
        guard=page.evaluate("""()=>{
          const id=[...trial.combat.fighters].find(([,f])=>f.team===1&&f.damage>0)[0];
          trial.selected.clear();trial.selected.add(id);return id;
        }""")
        page.locator('.nav').get_by_text('部隊',exact=True).click()
        page.locator('.tabs').get_by_text('戦術',exact=True).click()
        page.locator('.stances [data-key=escort]').click()
        page.evaluate("""()=>{
          const input=trial.targetFields.get('worker');
          input.value='6';input.dispatchEvent(new Event('change'));
        }""")
        assert page.evaluate("id=>trial.combat.stances.get(id)==='escort'&&trial.automation.targets.worker===6",guard)
        page.locator('.tabs').get_by_text('自動生産',exact=True).click()
        page.get_by_label('破壊された砲台を自動再建',exact=False).evaluate('(b)=>b.click()')
        page.evaluate('''()=>{
          const b=trial.construction;
          const site=b.reserve('turret',{x:6,z:2});
          site.complete=true;
          b.damage(site.id,site.hp);
          trial.economy.stock.mineral=35;
        }''')
        page.evaluate('trial.save()')
        page.reload()
        page.wait_for_function('[...document.querySelectorAll("button")].some(b=>b.textContent==="続きから" && !b.disabled)')
        page.get_by_text("続きから",exact=True).evaluate('(button)=>button.click()')
        page.wait_for_function('window.trial && !document.body.innerText.includes("はじめから")')
        page.evaluate('trial.stop()')
        assert page.evaluate("""id=>trial.combat.stances.get(id)==='escort'&&trial.targetFields.get('worker').value==='6'&&trial.automation.workerReserve===40&&trial.automation.rebuild.enabled""",guard)
        assert not errors,errors
        page.locator('.nav').get_by_text('部隊',exact=True).click()
        page.locator('.tabs').get_by_text('自動生産',exact=True).click()
        page.get_by_text('砲台再建待ち　鉱物 35 / 45（再建優先）',exact=True).wait_for(state='visible')
        assert not errors,errors
        print('UI and IndexedDB escort and pending turret restore OK')
        browser.close()
        sys.exit(0)
    if os.getenv("MODE")=="contact":
        # Controlled encounter, independent of the natural wave balance runs.
        print(page.evaluate("""()=>{
          const {spawnUnit,notifications:n,updateFog,warnIncursion,combat:c,world:w}=trial;
          const team=[...c.fighters.values()].find(f=>f.team>=3).team;
          const add=(team,side)=>{
            for(let z=0;z>=-7;z--)for(let i=6;i<=12;i++){
              const x=side*i;
              if(w.clear({x,z},1.5)&&[...w.positions.values()].every(q=>Math.hypot(x-q.x,z-q.z)>3))
                return spawnUnit({kind:'light',x,z,team});
            }
            throw Error('no test spawn space');
          };
          add(team,-1);add(2,1);
          updateFog(1);warnIncursion();warnIncursion();
          const alerts=n.history.filter(a=>a.key==='raid-crossfire');
          if(alerts.length!==1||alerts[0].severity!=='critical')throw Error('overlap alert');
          return alerts;
        }"""))
        page.get_by_text("通常襲撃と独立勢力が同時に接近！",exact=True).first.wait_for(state="visible")
        assert not errors,errors
        browser.close()
        sys.exit(0)
    tick="""([mode,seconds,guardLimit,rebuild,replay,solo,maintenance,traceFrom])=>{
      const {world:w,combat:c,economy:m,raids:r,siege:s,enemyCivilizations:e,construction:b,production:p,defense:d,facilities:f}=trial;
      // Keep the old simulation until the start of the seed 77 delivery stall.
      const detour=m.clearReturnLane,soloRoute=m.detourSolo;
      if(solo)m.detourSolo=()=>{};
      if(replay)m.clearReturnLane=()=>{};
      if(replay)m.detourSolo=()=>{};
      if(mode==="escape"){m.resupply=()=>undefined;mode="late"}
      if(mode.endsWith("-population")){r.friendlyCount=()=>f.population;mode=mode.slice(0,-11)}
      if(mode.endsWith("-old")){r.friendlyCount=()=>f.population;m.threats=undefined;mode=mode.slice(0,-4)}
      const dt=1/30,plan=[['turret',...(mode==='mine'?[6,-6]:[6,2])],['factory',-8,6],['generator',-8,14]];
      const guarded=mode==="guarded",managed=guarded||mode==="managed";
      const {automation,escort,meshes}=trial;
      // Historical jam fixtures must use their original purchasing policy.
      if(replay||solo){
        c.raidGoal=()=>undefined;
        d.range=14;d.adaptiveAmmo=false;
        m.longHaulCapacity=10;
      }
      if(replay||solo)Object.defineProperty(automation,"expansionReserve",{value:0,configurable:true});
      if(managed)mode="late";
      automation.rebuild.enabled=guarded&&rebuild;
      let guardSeconds=0;const patrol=[];
      const late=mode==="late",mixed=mode==="mixed"||late;
      const heavyWaves=[],spawn=r.spawn;
      r.spawn=kind=>{
        const ok=spawn(kind);
        if(ok&&kind==="heavy")heavyWaves.push(r.wave);
        return ok;
      };
      if(mixed)mode="pair";
      if(mode==="pair"){plan.push(["turret",-6,-4]);mode="build"}
      if(mixed)plan.push(["supply",-15,12]);
      let site,queued=false,shots=false,peak=f.population;
      const sources=new Map(),trace=[],initial=m.stock.mineral,delivery=m.onDelivery;
      let external=0,mined=0,spent=0,exhausted=null,after=0;
      m.onDelivery=(id,amount)=>{
        if(m.jobs.get(id).kind==='mineral'){mined+=amount;if(sources.get(id)!==1)external+=amount;sources.delete(id);if(exhausted!==null)after+=amount}
        delivery(id,amount);
      };
      const waits=[],reconstruction=automation.rebuild,rebuildStep=reconstruction.step.bind(reconstruction);
      reconstruction.step=()=>{
        rebuildStep();
        for(const q of reconstruction.pending){
          const reason=m.stock.mineral<45?'funds':m.inDanger(q,6)?'danger':!b.valid('turret',q)?'blocked':'crew';
          const last=waits.at(-1);
          if(last&&last[1]===q.x&&last[2]===q.z&&last[3]===reason&&last[0]+last[4]===time)last[4]++;
          else waits.push([time,q.x,q.z,reason,1,m.stock.mineral]);
        }
      };
      const purchases=[],enqueue=p.enqueue.bind(p);
      p.enqueue=(factory,kind,...args)=>{
        const before=m.stock.mineral,ok=enqueue(factory,kind,...args);
        if(ok)purchases.push([time,kind,before-m.stock.mineral]);
        return ok;
      };
      const rebuilt=[],reserveSite=b.reserve.bind(b);
      b.reserve=(kind,...args)=>{const site=reserveSite(kind,...args);if(site&&kind==="turret")rebuilt.push([time,site.id,site.position]);return site};
      const destroyed=[],damageSite=b.damage.bind(b);
      b.damage=(id,amount)=>{const site=b.sites.get(id),ok=damageSite(id,amount);if(ok&&!b.sites.has(id))destroyed.push([time,site.kind,site.position,m.stock.mineral]);return ok};
      let repairCost=0;const nextTurrets=[0,0,0],vehicleLosses=[],impacts=[],finalTurrets=[0,0,0],contacts=[],health=[],lastTurrets=[0,0,0],hqHits=[],lateTurrets=[0,0,0],turretSeconds=[0,0,0],ledger=[],waves=[],log=[],losses=[],damage=c.onDamage;
      let time=0,frame=0;
      const early=[],sample=p=>p?[+p.x.toFixed(2),+p.z.toFixed(2)]:null;
      c.onDamage=(a,id,h,t)=>{
        if(traceFrom>=0&&frame>=traceFrom&&frame<traceFrom+600&&m.jobs.has(id))
          early.push(['damage',frame,a,id,h,c.fighters.get(id)?.hp,sample(w.positions.get(a)),sample(w.positions.get(id))]);
        if(c.fighters.get(id)?.hp===0&&c.fighters.get(id).team===1&&meshes.get(id)?.userData.kind==='light'){
          const pos=w.positions.get(id);
          vehicleLosses.push([time,r.wave,id,c.stances.get(id),Math.round(pos.x),Math.round(pos.z),m.stock.mineral]);
        }
        if(m.jobs.has(id)&&c.fighters.get(id)?.hp===0){
          const pos=w.positions.get(id);
          losses.push([time,id,a,t,Math.round(pos.x),Math.round(pos.z),m.jobs.get(id).phase]);
        }
        damage(a,id,h,t);
      };
      for(let n=0;n<seconds*30;n++){
        if(solo&&n===4260*30)m.detourSolo=soloRoute;
        if(replay&&n===3060*30)m.clearReturnLane=detour;
        const before=m.stock.mineral;
        if((mode==='build'||mode==='mine')&&n%30===0){
          if(site&&!b.sites.has(site.id))site=null;
          if(site?.complete){m.resume(site.builder);site=null;plan.shift()}
          if(site&&!m.jobs.has(site.builder)&&m.jobs.size){
            site.builder=m.jobs.keys().next().value;b.assign(site,site.builder);
          }
          if(!site&&plan.length){
            const [k,x,z]=plan[0],id=[...m.jobs.keys()][0];
            if(id&& (site=b.reserve(k,{x,z}))){
              site.builder=id;b.assign(site,id);
            }
          }
          const fac=f.completed.find(a=>a.kind==='factory');
          if(managed&&fac)p.setRally(fac.id,{x:0,z:-5});
          if(mixed&&fac&&(!late||n>=930*30)){
            p.setRally(fac.id,{x:0,z:-5});
            if(managed){
              automation.targets.worker=6;automation.targets.light=8;
              if(guarded){
                const lights=[...c.fighters.keys()].filter(id=>c.fighters.get(id).team===1&&meshes.get(id)?.userData.kind==='light');
                const assigned=lights.filter(id=>c.stances.get(id)==='escort');
                for(const id of lights){
                  if(assigned.length>=guardLimit)break;
                  if(!assigned.includes(id)){
                    c.setStance(id,'escort');assigned.push(id);
                  }
                }
                if(n%900===0)patrol.push([n/30,lights.length,assigned.map(id=>[id,...[w.positions.get(id).x,w.positions.get(id).z].map(Math.round),!!w.motions.get(id).target,escort.busy(id)])]);
                if(assigned.some(id=>Math.hypot(w.positions.get(id).x,w.positions.get(id).z)>30))guardSeconds++;
              }
            }else if(f.population<f.populationCap&&!p.queues.get(fac.id)?.length&&m.stock.mineral>=35)
              queued=p.enqueue(fac.id,'light')||queued;
          }else if(fac&&!queued)queued=p.enqueue(fac.id,'light');
        }
        spent+=before-m.stock.mineral;
        if(mode==='loss'&&r.wave===3&&r.pending.length===0&&f.population){
          const source=[...c.fighters].find(([,u])=>u.team===2)[0];
          for(const [id,u] of c.fighters)if(u.team===1)c.damageUnit(source,id,1e6);
        }
        frame=n;time=Math.floor(n/30);w.step(dt);m.step(dt);
        if(traceFrom>=0&&n>=traceFrom&&n<traceFrom+600&&n%15===0){
          for(const [id,job] of m.jobs){
            const motion=w.motions.get(id);
            early.push(['worker',n,id,sample(w.positions.get(id)),job.phase,job.auto,
              sample(motion?.target),sample(motion?.path[0]),c.fighters.get(id)?.hp]);
          }
          for(const [id,unit] of c.fighters)if(unit.team!==1&&unit.damage){
            const p=w.positions.get(id);
            if(p&&Math.hypot(p.x,p.z)<32)early.push(['enemy',n,id,sample(p),unit.range,unit.damage,c.aim.get(id)]);
          }
        }
        for(const [id,j] of m.jobs)if(j.cargo&&j.kind==='mineral'&&!sources.has(id))sources.set(id,j.deposit);
        const prev=r.wave;r.step(dt);
        if(prev!==r.wave){
          const armed=[...c.fighters.values()].filter(u=>u.team===1&&u.hp>0&&u.damage>0).length;
          waves.push([r.wave,m.jobs.size,armed,f.population,r.pending.length,s.headquarters.hp,r.pending.filter(k=>k==="heavy").length]);
        }
        e.step(dt);b.step(dt);f.sync();const stock=m.stock.mineral;p.step(dt);if(managed){automation.step(dt);escort.step(dt)}spent+=stock-m.stock.mineral;
        if(exhausted===null&&m.deposits[0].remaining===0)exhausted=n/30;
        if((n%60===0&&time>=1204&&time<=1216)||(n%900===0&&time>=1260)){
          trace.push([time,...[...m.jobs].map(([id,j])=>{
            const pos=w.positions.get(id),q=w.motions.get(id).target;
            return [id,j.deposit,Math.round(pos.x),Math.round(pos.z),q&&Math.round(q.x),q&&Math.round(q.z),j.cargo,j.phase];
          })]);
        }
        d.step(dt);c.step(dt);const hp=s.headquarters.hp;s.step(dt);
        if(maintenance){
          const balance=m.stock.mineral;
          trial.repair.step(dt);
          repairCost+=balance-m.stock.mineral;
          spent+=balance-m.stock.mineral;
        }
        if(n%1800===1799)health.push([repairCost,...f.completed.filter(v=>v.kind==='turret').map(v=>v.hp)]);
        if(n%300===299&&time>=3479&&time<=3779)contacts.push([time+1,...[...trial.raiderIds(c.fighters,trial.ruins.sites.values())].map(id=>{
          const p=w.positions.get(id),q=w.motions.get(id)?.target;
          return [id,Math.round(p.x),Math.round(p.z),c.fighters.get(id).hp,q&&Math.round(q.x),q&&Math.round(q.z)];
        })]);
        if(s.headquarters.hp<hp){
          const armed=[...c.fighters].filter(([id,u])=>u.team===1&&u.damage>0&&w.positions.has(id));
          impacts.push([time,...[...trial.raiderIds(c.fighters,trial.ruins.sites.values())].map(id=>{
            const p=w.positions.get(id),u=c.fighters.get(id);
            return [id,Math.round(p.x),Math.round(p.z),u.hp,u.range,...f.completed.filter(v=>v.kind==='turret').map(v=>Math.round(Math.hypot(v.position.x-p.x,v.position.z-p.z)))];
          })]);
          hqHits.push([time,r.wave,hp-s.headquarters.hp,f.completed.filter(v=>v.kind==='turret').length,
            armed.filter(([id])=>Math.hypot(w.positions.get(id).x,w.positions.get(id).z-8)<=16).length,armed.length]);
        }
        shots ||= d.angles.size>0;
        peak=Math.max(peak,f.population);
        if(n>=4860*30&&n%30===29)(n>=7260*30?nextTurrets:n>=6660*30?finalTurrets:n>=6060*30?lastTurrets:n>=5460*30?lateTurrets:turretSeconds)[Math.min(2,f.completed.filter(v=>v.kind==="turret"&&f.efficiencyFor(v.id)>0).length)]++;
        if(n%1800===1799||!s.headquarters.hp)ledger.push([(n+1)/30,mined,spent,m.stock.mineral,m.jobs.size,losses.length]);
        if(n%1800===1799||!s.headquarters.hp)log.push([(n+1)/30,r.wave,s.headquarters.hp,f.population,m.stock.mineral,r.enemyCount()]);
        if(!s.headquarters.hp)break;
      }
      const mines=m.deposits.filter(v=>v.kind==='mineral'&&v.remaining&&m.canMine(v)).map(v=>[v.id,Math.round(v.position.x),Math.round(v.position.z),v.remaining]).sort((a,b)=>Math.hypot(a[1],a[2])-Math.hypot(b[1],b[2])).slice(0,3);
      return {early,nextTurrets,vehicleLosses,impacts,finalTurrets,repairCost,contacts,health,lastTurrets,hqHits,lateTurrets,turretSeconds,purchases,waits,rebuilt,destroyed,ledger,guardSeconds,patrol,turretHealth:f.completed.filter(a=>a.kind==="turret").map(a=>a.hp),initial,external,mined,spent,exhausted,after,balance:m.stock.mineral,mines,trace,heavyWaves,waves,losses,workers:m.jobs.size,log,peak,shots,queued,sites:f.completed.map(a=>a.kind),q:[...p.queues.values()].flat().length};
    }"""
    mode=os.getenv('MODE','build')
    assert mode in ("build","bare","loss","mine","build-old","mine-old","pair","mixed","late","escape","managed","guarded","bare-population","build-population","pair-population")
    seconds=int(os.getenv('SECONDS_GAME','1500' if mode in ("escape","managed","guarded") else '1260' if mode in ('mixed','late') else '1020')) if mode!='loss' else 475
    rebuild=os.getenv("REBUILD","1")=="1"
    guardLimit=int(os.getenv("GUARD_LIMIT","2"))
    assert guardLimit in (1,2)
    replay=os.getenv("REPLAY_JAM")=="1"
    if replay: assert mode=="guarded" and seed==77 and guardLimit==1 and rebuild and seconds>=3660
    solo=os.getenv("REPLAY_SOLO")=="1"
    if solo: assert not replay and mode=="guarded" and seed==77 and guardLimit==2 and rebuild and seconds>=5460
    maintenance=os.getenv("MAINTENANCE","1" if seconds>=6660 else "0")=="1"
    trace_from=int(os.getenv("TRACE_FROM","0" if os.getenv("TRACE_OPENING")=="1" else "-1"))
    result=page.evaluate(tick,[mode,seconds,guardLimit,rebuild,replay,solo,maintenance,trace_from*30])
    if result['early']:
        print('Worker trace (frames at 30 Hz)',result['early'],flush=True)
    del result['early']
    if os.getenv("CHECK_OPENING")=="1":
        assert seconds>=20 and not any(t<20 for t,*_ in result["losses"]),result["losses"]
        if mode=="guarded" and seconds==720:
            end=result["log"][-1]
            assert end[:3]==[720,5,1000] and end[5]==0,end
            assert result["workers"]>=5 and result["mined"]>=500,result["ledger"]
    print(seed,mode,result,flush=True)
    assert result["initial"]+result["mined"]-result["spent"]==result["balance"]
    for _,income,cost,stock,_,_ in result["ledger"]:
        assert result["initial"]+income-cost==stock and stock>=0
    if solo:
        assert result["ledger"][70][1:4]==[1112, 1155, 57]
        assert result["ledger"][80][1]-result["ledger"][70][1]>30
        assert result["ledger"][90][1]>result["ledger"][80][1]
    if mode=="guarded" and seconds in (7260,7860) and maintenance and rebuild and not solo and not replay and (seed,dx,dz) in [(77,2,1),(20261220,0,0),(20261222,-2,1)]:
        end=result["log"][-1]
        assert end[:2]==[seconds,(seconds-60)//120] and end[2]>0 and end[5]==0
        assert sum(result["finalTurrets"])==600 and result["workers"]>0
        assert len(result["health"])==len(result["ledger"])==seconds//60
        if seconds==7860:
            assert sum(result["nextTurrets"])==600
        for i in range(110,len(result["ledger"]),10):
            a,b=result["ledger"][i-10],result["ledger"][i]
            repair=result["health"][i][0]-result["health"][i-10][0]
            production=sum(cost for t,_,cost in result["purchases"] if a[0]<=t<b[0])
            turrets=sum(45 for t,_,_ in result["rebuilt"] if a[0]<=t<b[0])
            assert b[2]-a[2]==production+repair+turrets
            assert b[1]>a[1]
    if mode=="guarded" and seconds==6660 and rebuild and not solo and not replay and (seed,dx,dz) in [(77,2,1),(20261220,0,0),(20261222,-2,1)]:
        end=result["log"][-1]
        assert end[:2]==[6660,55] and end[2]>0 and end[5]==0
        assert len(result["ledger"])==111 and result["workers"]>0
        assert sum(result["lastTurrets"])==600
        if seed==20261222 and guardLimit==1:
            assert result["log"][60][5]==0
        if maintenance:
            assert result["repairCost"]>0 and result["health"][-1][0]==result["repairCost"]
    if mode=="guarded" and seconds==6060 and rebuild and not solo and not replay and (seed,dx,dz) in [(77,2,1),(20261220,0,0),(20261222,-2,1)]:
        end=result["log"][-1]
        assert end[:2]==[6060,50] and end[2]>0 and end[5]==0
        assert sum(result["lateTurrets"])==600 and result["workers"]>0
        if seed==77 and guardLimit==1:
            assert end[2]>695
        if seed==20261220 and guardLimit==2:
            start,mid,finish=(result["ledger"][i] for i in (80,90,100))
            assert mid[3]>=start[3] and finish[3]>=mid[3]
    if mode=="guarded" and seconds==5460 and rebuild and not solo and (seed,dx,dz) in [(77,2,1),(20261220,0,0),(20261222,-2,1)]:
        end=result["log"][-1]
        assert end[:2]==[5460,45] and end[2]>0 and end[5]==0
        assert sum(result["turretSeconds"])==600 and result["workers"]>0
        if seed==77 and guardLimit==2:
            assert result["ledger"][80][1]-result["ledger"][70][1]>30
            assert result["ledger"][90][1]>result["ledger"][80][1]
    if replay:
        assert result["ledger"][50][1:4]==[1139,1190,49]
        assert result["ledger"][60][1]-result["ledger"][50][1]>20
    if mode=="guarded" and seconds==4860 and rebuild and (seed,dx,dz) in [(77,2,1),(20261220,0,0),(20261222,-2,1)]:
        end=result["log"][-1]
        assert end[:2]==[4860,40] and end[2]>0 and end[5]==0
        assert len(result["ledger"])==81 and result["workers"]>0
        if seed==20261220 and guardLimit==2:
            start,mid,finish=(result["ledger"][i] for i in (60,70,80))
            assert mid[3]>=start[3] and finish[3]>=mid[3]
            assert len(result["turretHealth"])==2
    if mode=="guarded" and seconds==4260 and rebuild and (seed,dx,dz) in [(77,2,1),(20261220,0,0),(20261222,-2,1)]:
        end=result["log"][-1]
        assert end[:2]==[4260,35] and end[2]>0 and end[5]==0
        assert result["workers"]>0 and len(result["ledger"])==71
    if mode=="guarded" and seconds==3660 and rebuild and (seed,dx,dz) in [(77,2,1),(20261220,0,0),(20261222,-2,1)]:
        end=result["log"][-1]
        assert end[:2]==[3660,30] and end[2]>0 and end[5]==0
        assert result["workers"]>0 and len(result["ledger"])==61
        if seed==20261222 and guardLimit==2:
            loss=next(t for t,k,pos,_ in result["destroyed"] if k=="turret" and pos=={"x":6,"z":2})
            start=next(t for t,_,pos in result["rebuilt"] if t>loss and pos=={"x":6,"z":2})
            assert start-loss<=60, (loss,start,result["waits"])
    if mode in ("late","guarded","managed") and seconds==1500:
        assert result["external"]>0 and result["exhausted"] is not None
        if mode=="guarded": assert result["guardSeconds"]>0
        if mode=="late": assert all(wave in result["heavyWaves"] for wave in (11,12))
        assert result["log"][-1][1]==12 and result["log"][-1][2]>0 and result["log"][-1][5]==0
    if mode in ("mixed","late") and seconds==1260:
        assert result["log"][-1][1]==10 and result["log"][-1][2]>0 and result["log"][-1][5]==0
        assert result["heavyWaves"] and (mode!="late" or 9 in result["heavyWaves"])
    if mode=="bare" and seconds>=480:
        assert any(row[0]==480 and row[2]>0 and row[5]==0 for row in result["log"]),result
    if mode in ("build","pair") and seconds==1020:
        assert result["log"][-1][1:3]==[8,1000] and result["log"][-1][5]==0
        assert all(row[5]==0 for row in result["log"] if row[0] in (780,900,1020))
        assert result["workers"]>=4 and result["shots"] and result["queued"] and not result["q"]
        assert result["sites"].count("turret")== (2 if mode=="pair" else 1)
    if mode=="build" and seconds==660:
        assert page.evaluate("trial.raids.wave===5 && trial.siege.headquarters.hp===1000 && trial.raids.enemyCount()===0")
        assert result['workers']>=4
        assert result['queued'] and result['q']==0 and result['shots'] and result['log'][-1][1]==5
        assert set(result["sites"])=={"turret","factory","generator"}
    elif mode=="loss" or (mode=="bare" and result["log"][-1][2]==0):
        assert page.evaluate('trial.siege.headquarters.hp===0 && trial.facilities.population===0')
        page.get_by_text('文明を緊急再建',exact=True).evaluate('(button)=>button.click()')
        page.wait_for_function('trial.siege.headquarters.hp===1000')
        page.evaluate('trial.save()')
        page.reload()
        page.wait_for_function('[...document.querySelectorAll("button")].some(b=>b.textContent==="続きから" && !b.disabled)')
        page.get_by_text("続きから",exact=True).evaluate('(button)=>button.click()')
        page.wait_for_function('window.trial && !document.body.innerText.includes("はじめから")')
        page.evaluate('trial.stop()')
        print('restored',page.evaluate('[trial.siege.headquarters.hp,trial.facilities.population,trial.raids.remaining,trial.raids.enemyCount()]'),flush=True)
        assert page.evaluate('trial.facilities.population===1 && trial.siege.headquarters.hp===1000 && trial.raids.wave==='+str(result["log"][-1][1])+' && trial.raids.enemyCount()===0')
        print(page.evaluate(tick,['resume',119]),page.evaluate('trial.facilities.population'),flush=True)
        assert page.evaluate('trial.facilities.population===1 && trial.siege.headquarters.hp===1000 && trial.raids.wave==='+str(result["log"][-1][1])+'')
    assert not errors,errors
    browser.close()
