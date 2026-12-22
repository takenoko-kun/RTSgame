import {expect,it} from 'vitest';
import {Chunks} from '../src/core/chunks';
import {EnemyCivilizations,passiveIncome} from '../src/core/enemy-civilization';
import type {Deposit} from '../src/core/economy';

it('keeps a one-second economy and 30-second attacks at 30Hz',()=>{
 const sent:number[]=[];
 const e=new EnemyCivilizations(()=>undefined,id=>id!==99,id=>sent.push(id));
 e.register('a',{x:0,z:0});
 e.register('b',{x:64,z:-64});
 const a=e.bases.get('a')!;
 a.headquarters=10;
 a.units=new Set([99,1,2,3,4]);
 e.bases.get('b')!.headquarters=20;
 for(let i=0;i<30;i++)e.step(1/30);
 expect(a.mineral).toBe(1.5);
 for(let i=30;i<900;i++)e.step(1/30);
 expect(sent).toEqual([1,2]);
 expect(e.warSeconds).toBeCloseTo(0);
});

it('does not truncate captured or mined surplus and resumes passive income after spending',()=>{
 expect(passiveIncome(239,6,1)).toBe(1);
 expect(passiveIncome(250,6,1)).toBe(0);
 expect(passiveIncome(180,6,1)).toBe(3);
 const e=new EnemyCivilizations(()=>undefined,()=>true,()=>{});
 e.register('a',{x:0,z:0});
 const a=e.bases.get('a')!;
 Object.assign(a,{headquarters:10,mineral:300,research:10,workers:6,factories:1});
 e.deposits=[{id:1,position:a.position,kind:'mineral',renewable:false,remaining:25}];
 e.step(60);
 expect(a.mineral).toBe(320);
 expect(e.deposits[0].remaining).toBe(5);
});

it.each([20261220,77,20261222])('conserves every mineral over 30 minutes across generated chunks, seed %i',seed=>{
 const chunks=new Chunks(seed),deposits:Deposit[]=[];
 const e=new EnemyCivilizations(()=>undefined,()=>true,()=>{});
 for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){
   const c=chunks.generate(x,z),p={x:64*x+32,z:64*z+32};
   if(Math.hypot(p.x,p.z)>100&&Math.abs(x*31+z*17)%7===0){
     const key=x+','+z;
     e.register(key,p);
     e.bases.get(key)!.headquarters=e.bases.size;
   }
   for(const d of c.deposits)if(d.kind==='mineral'){
     deposits.push({id:deposits.length+1,kind:d.kind,position:{x:d.x,z:d.z},remaining:d.amount,renewable:false});
   }
 }
 e.deposits=deposits;
 const bases=[...e.bases.values()];
 expect(bases).toHaveLength(18);
 const balance=()=>bases.reduce((s,b)=>s+b.mineral,0)+deposits.reduce((s,d)=>s+d.remaining,0);
 const initial=balance();
 for(let t=1;t<=60;t++){
   if(t===5)e.conquer(bases[1].headquarters!,e.factionId(bases[0].key));
   e.stepWars(30);
   expect(balance()).toBe(initial);
 }
 expect(deposits.filter(d=>d.remaining===0)).toHaveLength(18);
 expect(deposits.every(d=>d.remaining>=0)).toBe(true);
});

import {Economy} from '../src/core/economy';
import {World} from '../src/core/world';

it.each([[192,6],[193,12],[288,12],[384,18]])('reaches %im after %i quiet cycles and restarts the cooldown',(x,cycles)=>{
 const sent:number[]=[];
 const make=()=>new EnemyCivilizations(()=>undefined,id=>id!==99,(id,target)=>{
   expect(target).toBe(20);
   sent.push(id);
 });
 const e=make();
 e.register('a',{x:0,z:0});
 e.register('b',{x,z:0});
 const a=e.bases.get('a')!;
 a.headquarters=10;
 a.units=new Set([99,1,2,3,4]);
 e.bases.get('b')!.headquarters=20;
 for(let i=1;i<cycles;i++)e.stepWars(30);
 expect(sent).toEqual([]);
 const restored=make();
 for(const [k,v] of structuredClone(e.bases))restored.bases.set(k,v);
 restored.stepWars(30);
 restored.stepWars(30);
 expect(sent).toEqual([1,2]);
});

it('requires four living troops, respects the distance cap and prefers nearby targets',()=>{
 const targets:number[]=[];
 const e=new EnemyCivilizations(()=>undefined,id=>id!==99,(_,t)=>targets.push(t));
 e.register('a',{x:0,z:0});
 e.register('b',{x:385,z:0});
 const a=e.bases.get('a')!,b=e.bases.get('b')!;
 a.headquarters=10;b.headquarters=20;
 a.units=new Set([1,2,3,4]);
 e.stepWars(600);
 expect(targets).toEqual([]);
 b.position.x=181;
 a.units=new Set([1,2,3,99]);
 e.stepWars(30);
 expect(targets).toEqual([]);
 e.register('c',{x:90,z:0});
 e.bases.get('c')!.headquarters=30;
 e.stepWars(30);
 expect(targets).toEqual([30,30]);
 expect(a.isolatedCycles).toBe(0);
});

it('reroutes a blocked loaded worker without dropping or duplicating cargo',()=>{
 const w=new World();
 const id=w.spawn({x:0,z:0},4,.8);
 w.spawn({x:3,z:0},0,1);
 const eco=new Economy(w,[],{x:10,z:0});
 eco.register(id);
 const job=eco.jobs.get(id)!;
 Object.assign(job,{cargo:10,kind:'mineral',phase:'return'});
 for(let n=0;n<600;n++){
   w.step(1/30);eco.step(1/30);
   expect(eco.stock.mineral+job.cargo).toBe(110);
 }
 expect(job.cargo).toBe(0);
});

it.each([[4,2],[5,3],[6,4]])('keeps two of %i living units out of the expedition', (strength,count)=>{
 const sent:number[]=[];
 const e=new EnemyCivilizations(()=>undefined,id=>id!==99,(id)=>sent.push(id));
 e.register('a',{x:0,z:0});e.register('b',{x:181,z:0});
 const a=e.bases.get('a')!;
 a.headquarters=10;e.bases.get('b')!.headquarters=20;
 a.units=new Set([99,...Array.from({length:strength},(_,i)=>i+1)]);
 e.stepWars(180);
 expect(sent).toEqual(Array.from({length:count},(_,i)=>i+1));
});

import {Combat} from '../src/core/combat';

it('fires at armed defenders en route, keeps the objective and prioritizes it in range',()=>{
 const w=new World(),c=new Combat(w);
 function unit(team:number,x:number,damage:number,hq=false){
   const id=w.spawn({x,z:0},0);
   c.register(id,{team,maxHp:500,damage,range:10,cooldown:1,projectileSpeed:30,armor:hq?'structure':'light'});
   return id;
 }
 const attacker=unit(3,0,20),hq=unit(4,20,0,true),guard=unit(4,8,10);
 unit(1,1,10);unit(5,2,10);unit(4,3,0);
 c.attack(attacker,hq);
 const aim=()=>[...c.shots.values()].find(s=>s.source===attacker)?.target;
 c.step(.01);
 expect(aim()).toBe(guard);
 expect(c.orders.get(attacker)).toBe(hq);
 w.positions.get(attacker)!.x=11;
 c.shots.clear();c.fighters.get(attacker)!.remaining=0;
 c.step(.01);
 expect(aim()).toBe(hq);
});

it('never redirects explicit player orders toward defenders',()=>{
 const w=new World(),c=new Combat(w);
 const ids=[0,6,20].map((x,i)=>{
   const id=w.spawn({x,z:0},0);
   c.register(id,{team:i?3:1,maxHp:100,damage:i===2?0:10,range:10,cooldown:1,projectileSpeed:20,armor:i===2?'structure':'light'});
   return id;
 });
 c.attack(ids[0],ids[2]);c.step(.01);
 expect([...c.shots.values()].some(s=>s.source===ids[0])).toBe(false);
 expect(c.orders.get(ids[0])).toBe(ids[2]);
});

function column(distance=180,team=3){
 const w=new World([],500),c=new Combat(w);
 const ids=[0,0,distance].map((x,i)=>{
   const id=w.spawn({x,z:i===1?2:0},4,.8);
   c.register(id,{team:i===2?4:team,maxHp:1000,damage:i===2?0:20,range:10,
     cooldown:1,projectileSpeed:20,armor:i===2?'structure':'heavy'});
   return id;
 });
 const [a,b,hq]=ids;
 c.attack(a,hq);c.attack(b,hq);c.chaseEnemies(.5);
 return {w,c,a,b,hq};
}

it('splits long HQ marches, then closes on the HQ without restarting the flank',()=>{
 const {w,c,a,b,hq}=column();
 const via=w.motions.get(a)!.target!;
 expect(via.z*w.motions.get(b)!.target!.z).toBeLessThan(0);
 expect(via.x).toBeCloseTo(156);
 w.positions.set(a,{...via});
 c.chaseEnemies(.5);
 expect(c.fighters.get(a)!.approach?.via).toBeUndefined();
 expect(c.orders.get(a)).toBe(hq);
 const goal=w.motions.get(a)!.target!;
 expect(Math.hypot(180-goal.x,goal.z)).toBeCloseTo(7.5);
});

it('abandons an obstructed flank and preserves the HQ order across a snapshot',()=>{
 const {w,c,a,hq}=column();
 const saved=structuredClone(c.fighters.get(a)!);
 c.fighters.set(a,saved);
 for(let i=0;i<4;i++)c.chaseEnemies(.5);
 expect(saved.approach?.via).toBeUndefined();
 expect(w.motions.get(a)!.target!.x).toBeCloseTo(172.5);
 c.chaseEnemies(.5);
 expect(w.motions.get(a)!.target!.x).toBeCloseTo(172.5);
 expect(c.orders.get(a)).toBe(hq);
});

it('falls back to a direct march when a waypoint is outside the world',()=>{
 const {w,c,a,hq}=column();
 w.positions.set(a,{x:0,z:-499});
 w.positions.set(hq,{x:180,z:-499});
 const f=c.fighters.get(a)!;
 delete f.approach;
 c.chaseEnemies(.5);
 expect(c.fighters.get(a)!.approach?.via).toBeUndefined();
 expect(w.motions.get(a)!.target!.z).toBe(-499);
});

it('keeps player and local marches direct',()=>{
 for(const [distance,team] of [[91,3],[180,1]]){
   const {w,a}=column(distance,team);
   expect(w.motions.get(a)!.target).toEqual({x:distance-7.5,z:expect.closeTo(0)});
 }
});

it('records a conquest and simultaneous liberation even when occupied count stays flat',()=>{
 const e=new EnemyCivilizations(()=>undefined,()=>true);
 for(const [i,key] of ['old','holder','invader'].entries()){
   e.register(key,{x:100*i,z:0});
   e.bases.get(key)!.headquarters=10+i;
 }
 e.conquer(10,e.factionId('holder'));
 const events:string[]=[];
 e.onFall=(b,occupied,released)=>{
   events.push(b.key,String(occupied),...released.map(land=>land.key));
 };
 e.conquer(11,e.factionId('invader'));
 expect(events).toEqual(['holder','true','old']);
 expect(e.controls(e.bases.get('old')!)).toBe(false);
 expect(e.bases.get('holder')!.occupiedBy).toBe('invader');
 e.conquer(12,e.factionId('holder'));
 expect(e.controls(e.bases.get('invader')!)).toBe(false);
 expect(e.controls(e.bases.get('holder')!)).toBe(false);
});

it('extends the search only after twelve quiet minutes and keeps a hard cap',()=>{
 const sent:number[]=[];
 const e=new EnemyCivilizations(()=>undefined,()=>true,(_,target)=>sent.push(target));
 e.register('a',{x:0,z:0});e.register('b',{x:449,z:0});
 const a=e.bases.get('a')!,b=e.bases.get('b')!;
 a.headquarters=10;b.headquarters=20;a.units=new Set([1,2,3,4]);
 e.stepWars(720);
 expect(sent).toEqual([]);
 b.position.x=448;
 a.isolatedCycles=0;
 for(let i=0;i<23;i++)e.stepWars(30);
 expect(sent).toEqual([]);
 const saved=structuredClone(a);
 e.bases.set('a',saved);
 e.stepWars(30);
 expect(sent).toEqual([20,20]);
 expect(saved.isolatedCycles).toBe(0);
});

it('lets a marching unit pass a stationary blocker without crossing its collision radius',()=>{
 const w=new World([],300),c=new Combat(w);
 const id=w.spawn({x:0,z:0},4,1),block=w.spawn({x:5,z:0},0,1),hq=w.spawn({x:40,z:0},0,2);
 const stats={team:3,maxHp:100,damage:10,range:10,cooldown:1,projectileSpeed:15};
 c.register(id,stats);
 c.register(hq,{...stats,team:4,armor:'structure',damage:0});
 c.attack(id,hq);
 for(let i=0;i<330;i++){
   c.chaseEnemies(1/30);w.step(1/30);
   const p=w.positions.get(id)!,q=w.positions.get(block)!;
   expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThanOrEqual(2-1e-7);
 }
 expect(w.positions.get(id)!.x).toBeGreaterThan(28);
 expect(c.orders.get(id)).toBe(hq);
 c.clearOrder(id);
 expect(w.expeditionOrder?.(id)).toBe(false);
});

it('preserves terrain collision and avoids steering when a player is marching',()=>{
 const w=new World([{x:6,z:0,halfX:1,halfZ:4}],100);
 const c=new Combat(w);
 const id=w.spawn({x:0,z:0},4,1),hq=w.spawn({x:20,z:0},0,1);
 const stats={team:1,maxHp:100,damage:10,range:5,cooldown:1,projectileSpeed:15};
 c.register(id,stats);c.register(hq,{...stats,team:3,armor:'structure',damage:0});
 c.attack(id,hq);
 expect(w.expeditionOrder?.(id)).toBe(false);
 c.fighters.get(id)!.team=4;
 expect(w.expeditionOrder?.(id)).toBe(true);
 for(let i=0;i<210;i++){
   const before={...w.positions.get(id)!};
   c.chaseEnemies(1/30);w.step(1/30);
   expect(w.segment(before,w.positions.get(id)!,1)).toBe(true);
 }
});

it('uses a temporary bypass after repeated low progress and resumes the original assault',()=>{
 const {w,c,a,hq}=column(60);
 const f=c.fighters.get(a)!;
 for(let i=0;i<3;i++)c.chaseEnemies(.5);
 expect(f.approach?.via).toBeUndefined();
 c.chaseEnemies(.5);
 const via=f.approach!.via!;
 expect(Math.hypot(via.x,via.z)).toBeCloseTo(7);
 expect(w.motions.get(a)!.target).toEqual(via);
 w.positions.set(a,{...via});
 c.chaseEnemies(.5);
 expect(f.approach?.via).toBeUndefined();
 expect(c.orders.get(a)).toBe(hq);
 expect(w.motions.get(a)!.target!.x).toBeGreaterThan(50);
});

function frontier(distance=704,edge=448){
 const sent:number[][]=[];
 const e=new EnemyCivilizations(()=>undefined,id=>id!==99,(id,target)=>sent.push([id,target]));
 for(const [key,x,hq] of [['west',0,10],['east',distance,20],['border',edge,30]] as const){
   e.register(key,{x,z:0});
   e.bases.get(key)!.headquarters=hq;
 }
 const west=e.bases.get('west')!,east=e.bases.get('east')!;
 west.units=new Set([1,2,3,4]);
 east.units=new Set([5,6,7,8]);
 e.conquer(30,e.factionId('east'));
 return {e,west,east,sent};
}

it('finds an isolated opponent across an occupied border after the full waiting period',()=>{
 const {e,sent}=frontier();
 for(let i=0;i<23;i++)e.stepWars(30);
 expect(sent).toEqual([]);
 const saved=structuredClone(e.bases);
 for(const [k,v] of saved)e.bases.set(k,v);
 e.stepWars(30);
 expect(sent).toEqual([[1,20],[2,20],[5,10],[6,10]]);
 e.stepWars(30);
 expect(sent).toHaveLength(4);
});

it('rejects excessive distances, neutral ruins and dead frontier owners',()=>{
 for(const [distance,edge] of [[705,448],[704,449]]){
   const {e,sent}=frontier(distance,edge);
   e.stepWars(900);
   expect(sent).toEqual([]);
 }
 const {e,east,sent}=frontier();
 delete e.bases.get('border')!.occupiedBy;
 e.stepWars(900);
 expect(sent).toEqual([]);
 e.bases.get('border')!.occupiedBy=east.key;
 east.headquarters=99;
 e.stepWars(30);
 expect(sent).toEqual([]);
});

it('keeps nearby targets ahead of remote border contacts',()=>{
 const {e,west,sent}=frontier();
 e.register('near',{x:80,z:0});
 e.bases.get('near')!.headquarters=40;
 west.isolatedCycles=24;
 e.stepWars(30);
 expect(sent).toEqual([[1,40],[2,40]]);
});

it('uses the closer occupied frontier after isolation and keeps a home reserve',()=>{
 const {e,west,sent}=frontier(668,320);
 e.register('third',{x:-448,z:0});
 e.bases.get('third')!.headquarters=40;
 west.units=new Set([1,2,3,4,9,11,99]);
 west.isolatedCycles=23;
 e.stepWars(30);
 expect(sent).toEqual([[1,20],[2,20],[3,20],[4,20],[9,20]]);
 expect(west.isolatedCycles).toBe(0);
});

it('does not extend contact through liberated territory',()=>{
 const {e,west,sent}=frontier(668,320);
 e.conquer(20,1);
 e.register('fresh',{x:600,z:0});
 e.bases.get('fresh')!.headquarters=42;
 west.isolatedCycles=23;
 e.stepWars(30);
 expect(sent).toEqual([]);
});

it('keeps two reserves for normal expeditions even after twelve minutes',()=>{
 const {e,west,sent}=frontier(448,300);
 west.units=new Set([1,2,3,4,9,11]);
 west.isolatedCycles=23;
 e.stepWars(30);
 expect(sent).toEqual([[1,20],[2,20],[3,20],[4,20]]);
});

it('opens the frontier only when three or fewer living HQs remain',()=>{
 const {e,sent}=frontier(668,320);
 e.register('north',{x:0,z:900});
 e.register('south',{x:0,z:-900});
 e.bases.get('north')!.headquarters=40;
 e.bases.get('south')!.headquarters=50;
 e.stepWars(720);
 expect(sent).toEqual([]);
 e.conquer(40,1);
 e.stepWars(30);
 expect(sent).toEqual([[1,20],[2,20],[5,10],[6,10]]);
});

it('steers a blocked long-range column around its own HQ without penetrating it',()=>{
 const w=new World([],1000),c=new Combat(w);
 const home=w.spawn({x:0,z:0},0,3.9);
 const soldier=w.spawn({x:6.1,z:0},3,2.08);
 const target=w.spawn({x:-660,z:0},0,3.9);
 const stats={team:3,maxHp:1000,damage:0,range:10,cooldown:1,projectileSpeed:12};
 c.register(home,{...stats,armor:'structure'});
 c.register(target,{...stats,team:4,armor:'structure'});
 c.register(soldier,{...stats,damage:35});
 c.attack(soldier,target);
 for(let i=0;i<5;i++)c.chaseEnemies(.5);
 const via=c.fighters.get(soldier)!.approach!.via!;
 expect(via.x).toBeGreaterThan(6.1);
 expect(Math.abs(via.z)).toBeGreaterThan(6);
 let closest=Infinity;
 for(let i=0;i<600;i++){
   w.step(1/30);c.chaseEnemies(1/30);
   const p=w.positions.get(soldier)!;
   closest=Math.min(closest,Math.hypot(p.x,p.z));
 }
 expect(closest).toBeGreaterThanOrEqual(5.98-1e-7);
 expect(w.positions.get(soldier)!.x).toBeLessThan(-10);
 expect(c.orders.get(soldier)).toBe(target);
});

it('allows a mature final pair to engage after losing the connecting territory',()=>{
 const {e,west,east,sent}=frontier(668,320);
 delete e.bases.get('border')!.occupiedBy;
 west.research=10;east.research=9;
 west.units=new Set([1,2,3,4,9,11]);
 e.stepWars(720);
 expect(sent).toEqual([]);
 east.research=10;
 e.stepWars(30);
 expect(sent).toEqual([[1,20],[2,20],[3,20],[4,20],[9,20],[5,10],[6,10]]);
 e.stepWars(30);
 expect(sent).toHaveLength(7);
});

it('still requires a frontier for three factions outside normal range',()=>{
 const {e,west,east,sent}=frontier(668,320);
 delete e.bases.get('border')!.occupiedBy;
 e.register('third',{x:0,z:1000});
 const third=e.bases.get('third')!;
 third.headquarters=40;
 third.research=west.research=east.research=10;
 e.stepWars(720);
 expect(sent).toEqual([]);
});

it('commits five only after the full wait in a mature 448m duel and keeps one in reserve',()=>{
 const {e,west,sent}=frontier(448,300);
 west.research=10;
 west.units=new Set([1,2,3,4,9,11]);
 e.stepWars(23*30);
 expect(sent).toEqual([]);
 e.stepWars(30);
 expect(sent.map(([id])=>id)).toEqual([1,2,3,4,9,5,6]);
 expect(west.isolatedCycles).toBe(0);
});

it('requires two neighboring occupied territories beyond the normal duel cap',()=>{
 const {e,west,east,sent}=frontier(705,320);
 west.research=east.research=10;
 e.stepWars(720);
 expect(sent).toEqual([]);
});

it('does not detour around a friendly HQ that is behind the marching unit',()=>{
 const w=new World([],1000),c=new Combat(w);
 const home=w.spawn({x:0,z:0},0,3.9),soldier=w.spawn({x:8,z:0},3,2),target=w.spawn({x:660,z:0},0,3.9);
 const stats={team:3,maxHp:1000,damage:0,range:10,cooldown:1,projectileSpeed:12};
 c.register(home,{...stats,armor:'structure'});
 c.register(target,{...stats,team:4,armor:'structure'});
 c.register(soldier,{...stats,damage:35});
 c.attack(soldier,target);
 for(let i=0;i<5;i++)c.chaseEnemies(.5);
 expect(c.fighters.get(soldier)!.approach?.via).toBeUndefined();
 expect(w.motions.get(soldier)!.target!.x).toBeGreaterThan(640);
});

it.each([[896,448,4],[897,448,0],[896,449,0]])('checks both HQ distance %i and territory gap %i for final contact',(distance,gap,count)=>{
 const {e,west,east,sent}=frontier(distance,220+gap);
 west.research=east.research=10;
 e.register('westBorder',{x:220,z:0});
 e.bases.get('westBorder')!.headquarters=41;
 e.conquer(41,e.factionId('west'));
 e.stepWars(23*30);
 expect(sent).toEqual([]);
 e.stepWars(30);
 expect(sent).toHaveLength(count);
 sent.length=0;
 delete e.bases.get('westBorder')!.occupiedBy;
 e.stepWars(720);
 expect(sent).toEqual([]);
});
