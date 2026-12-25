import {expect,it} from 'vitest';
import {distribute} from '../src/core/distribute';
import {World,type Position} from '../src/core/world';
import {stats} from '../src/render/machines';

const ridge={x:0,z:-13,halfX:7,halfZ:2};
const cliff={x:15,z:4,halfX:3,halfZ:5};
const tank=stats.heavy;

function advance(w:World,id:number,click:Position){
 const start={...w.positions.get(id)!};
 const goal=distribute(w,[id],click).get(id)!;
 expect(goal).toBeDefined();
 expect(w.canStepTo(id,goal)).toBe(true);
 w.move(id,goal);
 const p=w.positions.get(id)!;
 const dot=()=>(p.x-start.x)*(click.x-start.x)+(p.z-start.z)*(click.z-start.z);
 w.step(1/30);
 expect(dot()).toBeGreaterThan(0);
 for(let i=0;i<300&&w.motions.get(id)!.target;i++){
  const prev=dot();
  w.step(1/30);
  expect(dot()).toBeGreaterThanOrEqual(prev-1e-8);
 }
 expect(w.motions.get(id)!.target).toBeNull();
 expect(p.x).toBeCloseTo(goal.x,5);
 expect(p.z).toBeCloseTo(goal.z,5);
 return goal;
}

it('moves right on a short click beside a friendly vehicle, even during a previous move',()=>{
 const w=new World([ridge,cliff]),id=w.spawn({x:6.8,z:-5.4},tank.speed,tank.radius);
 w.spawn({x:11,z:-3},6,stats.light.radius);
 w.move(id,{x:-6,z:-5});
 const goal=advance(w,id,{x:9.9,z:-5.1});
 expect(goal.x).toBeGreaterThan(8);
 expect(goal.x).toBeLessThan(9.9);
 expect(Math.hypot(goal.x-11,goal.z+3)).toBeCloseTo(tank.radius+stats.light.radius,3);
});

it('approaches the near face of the ridge, then slides along it instead of backing away',()=>{
 const w=new World([ridge]),id=w.spawn({x:0,z:-6},tank.speed,tank.radius);
 const first=advance(w,id,{x:0,z:-10.5});
 expect(first.z).toBeCloseTo(-11+tank.radius+.01,3);
 expect(first.x).toBe(0);
 const second=advance(w,id,{x:4,z:-13});
 expect(second.x).toBeCloseTo(4,3);
 expect(second.z).toBeCloseTo(first.z,3);
});

it('keeps the direction of a downward click between a cliff and a vehicle',()=>{
 const w=new World([ridge,cliff]),id=w.spawn({x:9,z:-6},tank.speed,tank.radius);
 w.spawn({x:11,z:-3},6,stats.light.radius);
 const goal=advance(w,id,{x:10,z:-2});
 expect(goal.z).toBeGreaterThan(-6);
 expect(goal.x).toBeGreaterThanOrEqual(9);
});

it.each(['worker','heavy','commander','aircraft'] as const)('approaches occupied destinations from eight directions as %s',kind=>{
 const {speed,radius}=stats[kind],air=kind==='aircraft';
 for(let i=0;i<8;i++){
  const x=Math.cos(i*Math.PI/4),z=Math.sin(i*Math.PI/4);
  const w=new World(),id=w.spawn({x:x*(radius+1.5),z:z*(radius+1.5)},speed,radius,air);
  w.spawn({x:0,z:0},0,1,air);
  const goal=advance(w,id,{x:0,z:0});
  expect(Math.hypot(goal.x,goal.z)).toBeCloseTo(radius+1,3);
  expect(goal.x*x+goal.z*z).toBeGreaterThan(0);
 }
});

it('respects inbound reservations without assigning a point behind a stationary unit',()=>{
 const w=new World(),id=w.spawn({x:0,z:0},4,1),other=w.spawn({x:9,z:0},4,1);
 w.move(other,{x:3,z:0});
 expect(distribute(w,[id],{x:3,z:0}).get(id)?.x).toBeCloseTo(1,3);
 w.move(other,{x:2,z:0});
 const goal=distribute(w,[id],{x:2,z:0}).get(id);
 expect(!goal||goal.x===0&&goal.z===0).toBe(true);
});

it('leaves a valid point beyond a wall intact and routes around it',()=>{
 const w=new World([ridge]),id=w.spawn({x:0,z:-6},tank.speed,tank.radius);
 const click={x:0,z:-19},goal=distribute(w,[id],click).get(id)!;
 expect(goal).toEqual(click);
 expect(w.planMove(id,goal)!.length).toBeGreaterThan(1);
});

it('keeps legal clicks exact, including over terrain in the air and near map edges',()=>{
 const w=new World([ridge],20),air=w.spawn({x:0,z:0},5,1,true),ground=w.spawn({x:0,z:0},4,1);
 const point={x:-.02,z:.01};
 expect(distribute(w,[ground],point).get(ground)).toEqual(point);
 expect(distribute(w,[air],ridge).get(air)).toEqual({x:0,z:-13});
 expect(distribute(w,[ground],{x:100,z:1}).get(ground)?.x).toBeCloseTo(18.99);
});

it('turns around the southeast corner of the cliff without stepping away first',()=>{
 const x=cliff.x+cliff.halfX+tank.radius,z=cliff.z+cliff.halfZ+tank.radius;
 const w=new World([cliff]),id=w.spawn({x:x-.81,z:z+.27},tank.speed,tank.radius);
 const click={x:x+.64,z:z-3.03},path=w.planMove(id,click,true)!;
 expect(path).toHaveLength(2);
 expect(path[0].x).toBeCloseTo(x+.01);
 expect(path[0].z).toBeCloseTo(z+.01);
 Object.assign(w.motions.get(id)!,{target:click,path});
 const p=w.positions.get(id)!;
 for(let i=0;i<60;i++){
  const {x,z}=p;
  w.step(1/30);
  expect(p.x).toBeGreaterThanOrEqual(x-1e-8);
  expect(p.z).toBeLessThanOrEqual(z+1e-8);
  expect(w.clear(p,tank.radius)).toBe(true);
 }
 expect(p).toEqual(click);
});

it('keeps the destination and first step forward for 10,000 seeded short clicks around the base',()=>{
 let seed=20261225;
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 const obstacles=[ridge,cliff,{x:-16,z:5,halfX:3,halfZ:4},{x:0,z:8,halfX:3.9,halfZ:3.9}];
 for(const kind of ['worker','light','heavy','commander','aircraft'] as const){
  const {speed,radius}=stats[kind],air=kind==='aircraft';
  const w=new World(obstacles,10000);
  w.spawn({x:11,z:-3},0,stats.light.radius,air);
  const id=w.spawn({x:0,z:-5},speed,radius,air);
  const p=w.positions.get(id)!,motion=w.motions.get(id)!;
  const valid=(x:number,z:number)=>(air||w.clear({x,z},radius+.01))&&Math.hypot(x-11,z+3)>=radius+stats.light.radius;
  for(let n=0;n<2000;){
   const x=random()*40-20,z=random()*32-16;
   if(!valid(x,z))continue;
   n++;p.x=x;p.z=z;
   const angle=random()*2*Math.PI,d=random()*6+.02;
   const dx=Math.cos(angle)*d,dz=Math.sin(angle)*d;
   const click={x:x+dx,z:z+dz},goal=distribute(w,[id],click).get(id);
   const context=()=>JSON.stringify({kind,x,z,click,goal});
   if(!goal||(goal.x-x)*dx+(goal.z-z)*dz<=0)throw Error('Invalid destination '+context());
   if(valid(click.x,click.z)&&(goal.x!==click.x||goal.z!==click.z))throw Error('Shifted free click '+context());
   const path=w.planMove(id,goal,true);
   if(!path)throw Error('No path '+context());
   motion.target=goal;motion.path=path;
   w.step(1/30);
   if((p.x-x)*dx+(p.z-z)*dz< -1e-9)throw Error('Backwards first step '+context());
  }
 }
});
