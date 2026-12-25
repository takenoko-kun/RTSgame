import {expect,it} from 'vitest';
import {World,type Position} from '../src/core/world';
import {Combat} from '../src/core/combat';
import {Economy} from '../src/core/economy';
import {distribute} from '../src/core/distribute';
import {stats,type Kind} from '../src/render/machines';

function initialSquad(){
 const world=new World([
  {x:0,z:-13,halfX:7,halfZ:2},{x:15,z:4,halfX:3,halfZ:5},
  {x:-16,z:5,halfX:3,halfZ:4},{x:0,z:8,halfX:3.9,halfZ:3.9}
 ],10000);
 function add(k:Kind,x:number,z:number){
  world.spawn({x,z},stats[k].speed,stats[k].radius);
 }
 for(let i=0;i<6;i++)add('worker',-8+i*2.1,1);
 add('light',-6,-5);add('heavy',0,-5);add('commander',7,-5);
 return world;
}

// Measure actual arrivals, not just cleared or rejected commands.
function travel(w:World,goals:Map<number,Position>,seconds=30){
 for(const [id,p] of goals){w.move(id,p);expect(w.motions.get(id)?.target).toEqual(p);}
 const last=new Map<number,Position>(),direction=new Map<number,Position>();
 let turns=0,wait=0,ticks=0,minGap=Infinity,excess=0;
 for(const [id,p] of w.positions)last.set(id,{...p});
 while(ticks<seconds*30&&[...goals.keys()].some(i=>w.motions.get(i)?.target)){
  w.step(1/30);ticks++;
  for(const [i,p] of w.positions){
   const prev=last.get(i);
   if(prev)excess=Math.max(excess,Math.hypot(p.x-prev.x,p.z-prev.z)-w.motions.get(i)!.speed/30);
   if(ticks>1&&prev&&w.motions.get(i)?.target){
    const x=p.x-prev.x,z=p.z-prev.z,dir=direction.get(i);
    if(Math.hypot(x,z)<.001)wait++;
    if(dir&&x*dir.x+z*dir.z<-.0001)turns++;
    direction.set(i,{x,z});
   }
   last.set(i,{...p});
   for(const [j,q] of w.positions)if(i<j&&w.flying.has(i)===w.flying.has(j)){
    minGap=Math.min(minGap,Math.hypot(p.x-q.x,p.z-q.z)-w.radii.get(i)!-w.radii.get(j)!);
   }
  }
 }
 expect(excess).toBeLessThan(1e-6);
 expect(minGap).toBeGreaterThanOrEqual(-1e-6);
 for(const [i,p] of goals){
  expect(w.motions.get(i)?.target).toBeNull();
  expect(w.positions.get(i)?.x).toBeCloseTo(p.x,5);
  expect(w.positions.get(i)?.z).toBeCloseTo(p.z,5);
 }
 return {ticks,turns,wait};
}

it.each([[-22,-6],[0,-23],[0,18],[19,10],[0,8],[-10,-4],[8,-4],[-20,0]])(
 'parks a mixed squad around (%i, %i) without collisions',(x,z)=>{
  const w=initialSquad(),ids=[...w.positions.keys()];
  const goals=distribute(w,ids,{x,z});
  expect(goals.size).toBe(9);
  travel(w,goals);
 });
it.each([
 [6,11],[8,-16],[-6,-4],[12,18],[20,-8],[0,0],[5,-8],[-5,5],[13,6],[-25,10],
 [3,4],[-12,-8],[-20,8],[15,3],[-4,-5],[2,2],[7,12],[10,0]
])('reaches a secondary group destination (%i, %i) in 45 seconds',(x,z)=>{
 const w=initialSquad(),goals=distribute(w,[...w.positions.keys()],{x,z});
 expect(goals.size).toBe(9);
 travel(w,goals,45);
});
it.each([1,3,5,9])('separates %i oncoming pairs without endless side switching',count=>{
 const w=new World(),goals=new Map<number,Position>();
 for(let i=0;i<count;i++)for(const side of [-1,1]){
  const z=i*2.2,id=w.spawn({x:side*10,z},4,1);
  goals.set(id,{x:-side*10,z});
 }
 const result=travel(w,goals);
 expect(result.ticks).toBeLessThan(260);
 expect(result.turns).toBeLessThan(count);
 expect(result.wait).toBeLessThan(count);

});
it.each([0,.5,1.5,-1.5])('passes a stationary vehicle at offset %f without oscillation',z=>{
 const w=new World(),id=w.spawn({x:-10,z},4,1);
 w.spawn({x:0,z:0},0,1.8);
 const result=travel(w,new Map([[id,{x:10,z}]]));
 expect(result.turns).toBe(0);
 expect(result.ticks).toBeLessThan(190);
});
it('retains the distant destination when routing around a local obstacle',()=>{
 const w=new World([],150),id=w.spawn({x:-10,z:0},4,1);
 w.spawn({x:0,z:0},0,2);
 travel(w,new Map([[id,{x:90,z:0}]]));
});
it('keeps layers separate and respects reserved destinations and map bounds',()=>{
 const w=new World([],20),ground=w.spawn({x:0,z:0},4,1),air=w.spawn({x:0,z:0},4,1,true);
 const other=w.spawn({x:4,z:0},4,1);
 w.move(other,{x:19,z:0});
 const goals=distribute(w,[air,ground,ground],{x:25,z:0});
 expect(goals.size).toBe(2);
 expect(goals.get(air)).toEqual({x:19,z:0});
 expect(goals.get(ground)).not.toEqual(goals.get(air));
 expect(distribute(w,[air],{x:NaN,z:0}).size).toBe(0);
 travel(w,goals);
});
it('delivers mineral with all six workers using the same deposit and dock',()=>{
 const w=initialSquad();
 const mine={id:1,kind:'mineral' as const,remaining:500,position:{x:-9,z:-9},renewable:false};
 const e=new Economy(w,[mine],{x:0,z:2});
 const delivered=new Set<number>();
 e.onDelivery=id=>{delivered.add(id);};
 for(let id=1;id<=6;id++)e.register(id);
 for(let n=0;n<1800;n++){w.step(1/30);e.step(1/30);}
 expect(delivered.size).toBe(6);
 expect(e.stock.mineral-100).toBeGreaterThanOrEqual(320);
 const cargo=[...e.jobs.values()].reduce((n,j)=>n+j.cargo,0);
 expect(e.stock.mineral-100+cargo+mine.remaining).toBe(500);
});
it('filters unsupported attack orders before interrupting work',()=>{
 const w=new World(),combat=new Combat(w);
 const unit=(x:number,team:number,damage:number,air=false)=>{
  const id=w.spawn({x,z:0},2,1,air);
  combat.register(id,{team,damage,maxHp:50,range:5,cooldown:1,projectileSpeed:10});
  return id;
 };
 const worker=unit(-2,1,0),gun=unit(0,1,10),enemy=unit(5,2,10),jet=unit(5,2,10,true);
 expect(combat.canAttack(worker,enemy)).toBe(false);
 expect(combat.canAttack(gun,worker)).toBe(false);
 expect(combat.canAttack(gun,jet)).toBe(false);
 expect(combat.canAttack(gun,enemy)).toBe(true);
});

// Independent scatter around the starting base. The seed selects click locations,
// not the terrain. Keep these separate from the hand-picked choke points above.
function sampledPoints(){
 let seed=20261225;
 const coord=()=>{
  seed=(1664525*seed+1013904223)>>>0;
  return Math.floor(seed/4294967296*61)-30;
 };
 return Array.from({length:32},()=>[coord(),coord()]);
}
it.each(sampledPoints())('finishes a scattered destination (%i, %i) within 45 seconds',(x,z)=>{
 const w=initialSquad(),goals=distribute(w,[...w.positions.keys()],{x,z});
 expect(goals.size).toBe(9);
 travel(w,goals,45);
});

it('returns from the west of the starting rocks past the parked heavy tank',()=>{
 const w=initialSquad(),ids=[...w.positions.keys()];
 // Projected mouse coordinates from the 1120 x 630 browser test.
 for(const center of [{x:-22.01680672268907,z:-6.017200825632489},{x:-5.99439775910364,z:-4.01146721708832}]){
  const goals=distribute(w,ids,center);
  expect(goals.size).toBe(9);
  travel(w,goals,35);
 }
});

it('clears a mutual destination block south of headquarters',()=>{
 const w=initialSquad(),goals=distribute(w,[...w.positions.keys()],{x:5,z:20});
 expect(goals.size).toBe(9);
 const result=travel(w,goals);
 expect(result.ticks).toBeLessThan(750);
 expect(result.turns).toBeLessThan(30);
 expect(result.wait).toBeLessThan(50);
});

function passage(width:number,pairs:number){
 const limit=10+pairs*2.2;
 const w=new World([-1,1].map(sign=>({x:0,z:sign*(width/2+limit/2),halfX:5,halfZ:limit/2})),limit);
 const goals=new Map<number,Position>();
 for(let i=0;i<pairs;i++)for(const side of [-1,1]){
  const x=side*(9+i*2.2),id=w.spawn({x,z:0},4,1);
  goals.set(id,{x:-x,z:0});
 }
 return {w,goals};
}
it('passes three opposing pairs through a 4.4 m gap without stopping',()=>{
 const {w,goals}=passage(4.4,3);
 const result=travel(w,goals);
 expect(result.ticks).toBeLessThan(270);
 expect(result.wait).toBeLessThan(10);
 expect(result.turns).toBeLessThan(6);
});
it('takes turns at a 2.4 m opening with no way around the walls',()=>{
 const {w,goals}=passage(2.4,1);
 const result=travel(w,goals);
 expect(result.ticks).toBeLessThan(310);
 expect(result.turns).toBeLessThan(4);
});
it('a new order cancels waiting at the entrance',()=>{
 const {w,goals}=passage(2.4,1);
 for(const [id,goal] of goals)w.move(id,goal);
 for(let i=0;i<40;i++)w.step(1/30);
 const p=w.positions.get(1)!;
 expect(Math.abs(p.z)).toBeGreaterThan(2);
 w.move(1,{x:-10,z:p.z});
 const x=p.x;w.step(1/30);
 expect(p.x).toBeLessThan(x);
});

it('flanks the starting rock instead of aiming forever from the blind side',()=>{
 const w=new World([{x:0,z:-13,halfX:7,halfZ:2}]),combat=new Combat(w);
 const light=w.spawn({x:0,z:-17},4,1.36),defender=w.spawn({x:0,z:-5},0,1);
 combat.register(light,{team:2,maxHp:100,damage:20,range:16,cooldown:1,projectileSpeed:20});
 combat.register(defender,{team:1,maxHp:200,damage:0,range:0,cooldown:1,projectileSpeed:20});
 expect(w.segment(w.positions.get(light)!,w.positions.get(defender)!,0)).toBe(false);
 for(let i=0;i<450&&combat.fighters.get(defender)!.hp===200;i++){
  w.step(1/30);combat.step(1/30);
 }
 expect(combat.fighters.get(defender)!.hp).toBeLessThan(200);
});

it('restores an ongoing yield without queueing another order',()=>{
 const {w,goals}=passage(2.4,1);
 for(const [id,goal] of goals)w.move(id,goal);
 for(let i=0;i<40;i++)w.step(1/30);
 const restored=passage(2.4,1).w;
 restored.restore(w.positions,w.motions,w.radii);
 expect(restored.motions.get(1)!.path[0].wait?.other).toBe(2);
 for(let i=0;i<260;i++){
  restored.step(1/30);
  const a=restored.positions.get(1)!,b=restored.positions.get(2)!;
  expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeGreaterThanOrEqual(2-1e-6);
 }
 for(const [id,p] of goals)expect(restored.positions.get(id)).toEqual(p);
});
