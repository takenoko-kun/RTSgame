import {describe,it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy,type Deposit} from '../src/core/economy';
describe('economy',()=>{
 it('deposits only after transport and conserves finite resources',()=>{const w=new World(),id=w.spawn({x:0,z:0},4,.5);const d:Deposit={id:1,kind:'mineral',position:{x:8,z:0},remaining:15,renewable:false};const e=new Economy(w,[d],{x:0,z:0});e.register(id);for(let i=0;i<1200;i++){w.step(.05);e.step(.05);expect(e.stock.mineral-100+d.remaining+e.jobs.get(id)!.cargo).toBe(15);}expect(e.stock.mineral).toBe(115);});
 it('manual order disables automation',()=>{const w=new World(),id=w.spawn({x:0,z:0},4);const e=new Economy(w,[],{x:0,z:0});e.register(id);e.manual(id);w.move(id,{x:4,z:0});e.step(1);expect(w.motions.get(id)!.target).toEqual({x:4,z:0});});
 it('renewable energy is not depleted',()=>{const w=new World(),id=w.spawn({x:0,z:0},4);const d:Deposit={id:1,kind:'energy',position:{x:0,z:0},remaining:0,renewable:true};const e=new Economy(w,[d],{x:0,z:0});e.register(id);for(let i=0;i<200;i++)e.step(.05);expect(e.stock.energy).toBeGreaterThan(50);expect(d.remaining).toBe(0);});
});
describe('worker safety',()=>{
 function setup(){
  const w=new World(),id=w.spawn({x:10,z:0},4,.5),enemy=w.spawn({x:16,z:0},0,.5);
  const e=new Economy(w,[{id:1,kind:'mineral',position:{x:10,z:0},remaining:20,renewable:false}],{x:0,z:0});
  e.register(id);
  const threats=new Map([[enemy,{team:2,damage:10,range:6,hp:100}]]);
  e.threats=threats;
  return {w,id,e,enemy,threats,j:e.jobs.get(id)!};
 }
 it('keeps cargo during flight and delivers it once after danger passes',()=>{
  const {w,id,e,threats,j}=setup();
  j.cargo=10;j.phase='return';
  e.step(.1);
  expect(w.motions.get(id)!.target!.x).toBeLessThan(0);
  expect(j.cargo).toBe(10);
  threats.clear();
  for(let i=0;i<110;i++){w.step(.05);e.step(.05);}
  expect(e.stock.mineral).toBe(110);expect(j.cargo).toBe(0);
 });
 it('leaves manual movement alone after an interrupted harvest',()=>{
  const {w,id,e,j}=setup();
  j.phase='gather';j.timer=1.99;
  e.step(.1);
  expect(j.timer).toBe(0);expect(e.deposits[0].remaining).toBe(20);
  e.manual(id);w.move(id,{x:11,z:2});e.step(4);
  expect(w.motions.get(id)!.target).toEqual({x:11,z:2});
 });
 it('ignores friendlies, dead fighters and unarmed targets',()=>{
  for(const override of [{team:1},{hp:0},{damage:0}]){
   const {e,j,threats,enemy}=setup();
   Object.assign(threats.get(enemy)!,override);
   e.step(.1);expect(j.phase).toBe('gather');
  }
 });
});

it('does not flee farther away when a pursuer blocks the dock',()=>{
 const w=new World(),id=w.spawn({x:25,z:0},4,.5),enemy=w.spawn({x:20,z:0},0,.5);
 const e=new Economy(w,[],{x:0,z:0});
 e.register(id);
 e.threats=new Map([[enemy,{team:3,damage:10,range:8,hp:100}]]);
 e.step(.05);
 const goal=w.motions.get(id)!.target!;
 expect(Math.hypot(goal.x,goal.z)).toBeLessThanOrEqual(25);
 expect(Math.hypot(goal.x-20,goal.z)).toBeGreaterThan(5);
});

it.each([[99,20,10,0],[100,20,13,0],[120,7,7,0],[120,20,10,110]])(
 'loads finite minerals by nearest dock distance at x=%i with %i left',
 (x,remaining,load,extra)=>{
  const w=new World([],200),position={x,z:0},id=w.spawn({...position},5,.5);
  const d:Deposit={id:1,kind:'mineral',position,remaining,renewable:false};
  const e=new Economy(w,[d],{x:0,z:0});
  if(extra)e.extraDocks.push({x:extra,z:0});
  e.register(id);e.step(2);
  expect(e.jobs.get(id)?.cargo).toBe(load);
  expect(d.remaining).toBe(remaining-load);
  expect(e.stock.mineral).toBe(100);
 });

it.each([false,true])('checks the next retreat segment and retains cargo (boxed in: %s)',boxed=>{
 const w=new World(),id=w.spawn({x:0,z:0},4,.8),enemy=w.spawn({x:15,z:0},0,1.36);
 const e=new Economy(w,[],{x:0,z:2});e.register(id);
 e.threats=new Map([[enemy,{team:2,hp:100,damage:20,range:10}]]);
 const job=e.jobs.get(id)!;job.cargo=10;
 e.step(.03);
 const m=w.motions.get(id)!;
 expect(m.target!.x).toBeLessThan(0);
 // The final destination is safe, but a detour around an ally leads into range.
 m.path=[{x:8,z:0},{...m.target!}];
 if(boxed)for(const side of [-1,1])for(const axis of [0,1]){
  w.spawn({x:axis?0:side*1.61,z:axis?side*1.61:0},0,.8);
 }
 e.step(.26);
 if(boxed){expect(m.path).toHaveLength(0);expect(m.target).toBeNull();}
 else expect(m.path[0].x).toBeLessThan(0);
 expect(job.cargo).toBe(10);
 e.manual(id);w.move(id,{x:8,z:0});e.step(.26);
 expect(m.target).toEqual({x:8,z:0});
});
