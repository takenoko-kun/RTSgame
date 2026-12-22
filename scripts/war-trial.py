"""Run with Python Playwright against a local Vite dev server, port 8091."""
import os
import sys
import json
from playwright.sync_api import sync_playwright

seed, dx, dz = map(int, sys.argv[1:])
minutes = int(os.getenv("WAR_MINUTES","60"))
if minutes not in (60,120):
    raise ValueError("WAR_MINUTES must be 60 or 120")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1050,'height':1100})
    def instrument(route):
        response = route.fetch()
        body = response.text().replace('20261220', str(seed))
        route.fulfill(response=response,body=body+'''
window.trial={world,combat,economy,enemyCivilizations,discoverResources,syncEnemyBases,
 stop:()=>{speed=0;updateFog(1)}};
''')
    page.route('**/src/main.ts*',instrument)
    page.on('dialog',lambda d:d.accept('War'))
    page.goto('http://127.0.0.1:8091/')
    page.get_by_text('はじめから',exact=True).click(timeout=60000)
    page.wait_for_function('window.trial && !document.body.innerText.includes("はじめから")')
    page.evaluate('trial.stop()')
    result=page.evaluate("""([dx,dz,minutes])=>{
 const {world:w,combat:c,economy:m,enemyCivilizations:e,discoverResources,syncEnemyBases}=trial;
 const q=w.positions.get([...c.fighters].find(([id,f])=>f.team===1)[0]),home={...q};
 for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){
   q.x=(x+dx)*64+32;q.z=(z+dz)*64+32;discoverResources();
 }
 Object.assign(q,home);syncEnemyBases();
 m.setPriority('mineral',3);m.setPriority('energy',0);m.setPriority('rare',0);
 const bases=[...e.bases.values()],orders=new Map(),waves=new Set(),won=new Set(),falls=[],samples=[];
 let n=0,structures=0,terrain=0,units=0,attempts=0,slow=0;
 const stalls={},sorties=[];
 const attack=e.attack,fall=e.onFall,free=w.free,seen=new Map();
 e.attack=(id,target)=>{
   const team=c.fighters.get(id).team,a=bases[team-3].position,b=w.positions.get(target);
   if(Math.hypot(a.x-b.x,a.z-b.z)>91){
     const key=[n,team,target].join(':');if(!waves.has(key))sorties.push([n/30,bases[team-3].key,bases.find(x=>x.headquarters===target).key]);
     waves.add(key);orders.set(id,{key,target});
   }
   attack(id,target);
 };
 const damage=c.onDamage;
 c.onDamage=(src,id,amount,team)=>{
   const u=orders.get(src);
   if(u?.target===id&&c.fighters.get(id)?.hp===0&&!bases[team-3]?.destroyed)won.add(u.key);
   damage(src,id,amount,team);
 };
 e.onFall=(b,o,r)=>{falls.push([Math.floor(n/30),b.key,b.occupiedBy,r.map(v=>v.key)]);fall(b,o,r)};
 w.free=function(id,a,b){
   const ok=free.call(w,id,a,b);
   if(n>54000&&orders.has(id)&&c.orders.get(id)===orders.get(id).target&&seen.get(id)!==n){
     seen.set(id,n);attempts++;
     if(!ok){
       const r=w.radii.get(id);
       if(!w.segment(a,b,r))terrain++;
       else {
         // Match the first swept-circle blocker in the live spatial index.
         const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
         for(const other of w.near(a,b,r,false)){
           if(other===id)continue;
           const p=w.positions.get(other),limit=r+w.radii.get(other)-1e-8;
           const t=len?Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.z-a.z)*dz)/len)):0;
           if((a.x+t*dx-p.x)**2+(a.z+t*dz-p.z)**2>=limit*limit)continue;
           if(c.fighters.get(other)?.armor==='structure')structures++;else units++;
           break;
         }
       }
     }
   }
   return ok;
 };
 for(n=1;n<=minutes*1800;n++){
   w.step(1/30);m.step(1/30);e.step(1/30);c.step(1/30);
   if(n>54000&&n%90===0)for(const [id,u] of orders){
     const p=w.positions.get(id),t=w.positions.get(u.target);
     if(!p||!t||c.orders.get(id)!==u.target)continue;
     if(u.last&&Math.hypot(p.x-t.x,p.z-t.z)>10&&Math.hypot(p.x-u.last.x,p.z-u.last.z)<1){
       slow++;
       const key=[Math.floor(n/18000)*10,id,Math.round(p.x/10)*10,Math.round(p.z/10)*10,u.target].join(',');
       stalls[key]=(stalls[key]??0)+1;
     }
     u.last={...p};
   }
   if([54000,71640,73980,90000,108000,135000,162000,189000,216000].includes(n))samples.push({sec:n/30,forces:bases.filter(b=>!b.destroyed).map(b=>({
       key:b.key,hp:c.fighters.get(b.headquarters)?.hp,stock:b.mineral,quiet:b.isolatedCycles,
       army:[...b.units].filter(id=>c.fighters.has(id)).length,
       guards:[...b.units].filter(id=>{const p=w.positions.get(id);return p&&Math.hypot(p.x-b.position.x,p.z-b.position.z)<30}).length
     })),alive:bases.filter(b=>!b.destroyed).length,
     occupied:bases.filter(b=>b.destroyed&&e.controls(b)).length,waves:waves.size,won:won.size,terrain,units,structures,attempts,slow});
 }
 return {samples,falls,sorties,stalls};
}""",[dx,dz,minutes])
    print(json.dumps(result))
