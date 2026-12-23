import {expect,it} from 'vitest';
import {Economy,type Deposit} from '../src/core/economy';
import {World} from '../src/core/world';

function field(){
 const w=new World();
 const deposits:Deposit[]=[
  {id:1,kind:'mineral',position:{x:-4,z:0},remaining:0,renewable:false},
  {id:2,kind:'energy',position:{x:1,z:0},remaining:0,renewable:true},
  {id:3,kind:'mineral',position:{x:22,z:0},remaining:25,renewable:false},
  {id:4,kind:'mineral',position:{x:15,z:0},remaining:15,renewable:false}
 ];
 const e=new Economy(w,deposits,{x:0,z:0});
 e.canMine=d=>d.id!==4;
 const id=w.spawn({x:0,z:0},5,.5);
 e.register(id);
 return {e,w,id,deposits,j:e.jobs.get(id)!};
}

it('redirects returning energy collectors and conserves a finite secondary deposit',()=>{
 const {e,w,id,deposits,j}=field();
 e.assign(id,2);j.cargo=10;j.kind='energy';j.phase='return';
 for(let i=0;i<900;i++){
  w.step(.05);e.step(.05);
  expect(e.stock.mineral-100+(e.jobs.get(id)!.kind==='mineral'?j.cargo:0)+deposits[2].remaining).toBe(25);
 }
 expect(e.stock.mineral).toBe(125);
 expect(e.stock.energy).toBeGreaterThanOrEqual(60);
 expect(deposits[3].remaining).toBe(15);
});

it('keeps priority, ownership and manual movement authoritative',()=>{
 const {e,w,id,j}=field();
 e.setPriority('energy',3);e.step(.05);expect(j.deposit).toBe(2);
 e.setPriority('mineral',0);e.step(.05);expect(j.deposit).toBe(2);
 e.manual(id);w.move(id,{x:8,z:3});e.step(1);
 expect(w.motions.get(id)?.target).toEqual({x:8,z:3});
});

it('limits equal-priority mineral dispatch to two in a crew of six',()=>{
 const {e,w}=field();
 for(let i=1;i<6;i++)e.register(w.spawn({x:0,z:i*1.2},4,.5));
 e.step(.05);
 expect([...e.jobs.values()].filter(j=>j.deposit===3)).toHaveLength(2);
});

it('replans a trapped worker when the old destination stays far away',()=>{
 const {e,w,id}=field();
 const enemy=w.spawn({x:6,z:0},0,.5);
 const second=w.spawn({x:8,z:0},0,.5);
 e.threats=new Map([enemy,second].map(k=>[k,{team:2,hp:100,damage:10,range:8}]));
 e.step(.25);
 const motion=w.motions.get(id)!;
 motion.target={x:-16,z:0};
 e.step(.25);
 expect(motion.target?.x).toBeCloseTo(-7);
});

it('finishes an explicit energy order before redirecting an automatic worker',()=>{
 const {e,w,id,j}=field();
 e.assign(id,2);
 e.step(.05);
 expect(j.deposit).toBe(2);
 expect(j.phase).toBe('gather');
 for(let i=0;i<50;i++){w.step(.05);e.step(.05);}
 expect(e.stock.energy).toBe(60);
 expect(j.deposit).toBe(3);
});

it('abandons a newly occupied claim without extracting any mineral',()=>{
 const {e,w,j,deposits}=field();
 e.step(.05);
 expect(j.deposit).toBe(3);
 e.canMine=d=>d.kind!=='mineral';
 for(let i=0;i<200;i++){w.step(.05);e.step(.05);}
 expect(j.deposit).toBe(2);
 expect(deposits[2].remaining).toBe(25);
 expect(e.stock.mineral).toBe(100);
});

it('checks the full sidestep when a distant mineral trip stalls beside a wall',()=>{
 const w=new World([{x:0,z:-2,halfX:2,halfZ:.4}]);
 const id=w.spawn({x:0,z:0},4,.5);
 const e=new Economy(w,[{id:1,kind:'mineral',position:{x:50,z:0},remaining:100,renewable:false}],{x:0,z:0});
 e.register(id);
 e.step(.1);
 // Keep the worker stationary for two seconds.
 e.step(2);
 const q=w.motions.get(id)!.target!;
 expect(Math.hypot(q.x,q.z)).toBeCloseTo(4);
 expect(w.segment({x:0,z:0},q,.5)).toBe(true);
});

it('avoids sending an energy crew away at sufficient stock and restarts when low',()=>{
 const {e,w,j}=field();
 e.stock.mineral=150;
 e.step(.05);expect(j.deposit).toBe(2);
 e.stock.mineral=149;
 for(let i=0;i<50;i++){w.step(.05);e.step(.05);}
 expect(j.deposit).toBe(3);
});

it('uses a side approach when a rock obstructs the near edge of a mineral field',()=>{
 const {e,w,j}=field();
 w.addObstacle({x:19.6,z:0,halfX:.3,halfZ:.3});
 e.step(.05);
 expect(j.deposit).toBe(3);
 for(let i=0;i<400;i++){w.step(.05);e.step(.05);}
 expect(e.stock.mineral).toBeGreaterThan(100);
});

it('discards a stale outbound route when another miner empties the field',()=>{
 const {e,w,j,id,deposits}=field();
 deposits[2].position.x=42;
 e.assign(id,3);e.step(.05);
 expect(w.motions.get(id)?.target).toBeTruthy();
 deposits[2].remaining=0;
 deposits[1].position={x:-10,z:0};
 e.step(.05);
 expect(j.deposit).toBe(2);
 expect(w.motions.get(id)!.target!.x).toBeLessThan(0);
 expect(j.phase).toBe("travel");
});

it('switches a stalled distant miner without deducting any ore before pickup',()=>{
 const {e,id,j,deposits}=field();
 deposits[2].position.x=45;
 deposits.push({id:5,kind:'mineral',position:{x:-42,z:0},remaining:50,renewable:false});
 e.assign(id,3);
 // No world.step: simulate a worker stuck in traffic.
 for(let i=0;i<29;i++)e.step(1);
 expect(j.deposit).toBe(3);
 for(let i=0;i<3;i++)e.step(1);
 expect(j.deposit).toBe(5);
 expect(deposits[2].remaining).toBe(25);
 expect(e.stock.mineral).toBe(100);
});

it('separates circling loaded miners and counts only actual deliveries',()=>{
 const w=new World([],100),e=new Economy(w,[],{x:0,z:0});
 const ids=[-1,1].map(z=>w.spawn({x:40,z},5,.5));
 for(const id of ids){
  e.register(id);
  Object.assign(e.jobs.get(id)!,{phase:'return',cargo:10,kind:'mineral'});
 }
 // Small lateral movements keep the short immobility timer from firing.
 for(let i=0;i<=30;i++){
  for(const id of ids)w.positions.get(id)!.x=40+i%2*1.1;
  e.step(1);
 }
 expect(w.motions.get(ids[0])!.target!.z).toBeLessThan(-5);
 expect(w.motions.get(ids[1])!.target!.z).toBeGreaterThan(5);
 expect(e.stock.mineral).toBe(100);
 for(const id of ids)expect(e.jobs.get(id)!.cargo).toBe(10);
 for(let i=0;i<400;i++){w.step(.05);e.step(.05);}
 expect(e.stock.mineral).toBe(120);
});
it('checks the whole sidestep for terrain and traffic',()=>{
 const w=new World([{x:0,z:-3,halfX:1,halfZ:1}]);
 const id=w.spawn({x:0,z:0},5,.5);
 w.spawn({x:0,z:3},5,.5);
 expect(w.canStepTo(id,{x:0,z:-6})).toBe(false);
 expect(w.canStepTo(id,{x:0,z:6})).toBe(false);
 expect(w.canStepTo(id,{x:6,z:0})).toBe(true);
});

it('dispatches a third miner only for long supply lines with a low stock and six automatic workers',()=>{
 for(const [stock,size,near,expected] of [[74,6,false,3],[75,6,false,2],[74,5,false,2],[74,6,true,2]] as const){
  const w=new World([],200);
  const e=new Economy(w,[
   {id:1,kind:'mineral',position:{x:4,z:0},remaining:0,renewable:false},
   {id:2,kind:'energy',position:{x:0,z:1},remaining:0,renewable:true},
   {id:3,kind:'mineral',position:{x:110,z:0},remaining:500,renewable:false}
  ],{x:0,z:0});
  if(near)e.extraDocks=[{x:100,z:0}];
  e.stock.mineral=stock;
  for(let i=0;i<size;i++)e.register(w.spawn({x:0,z:i*1.2},5,.5));
  e.step(.05);
  expect([...e.jobs.values()].filter(j=>j.deposit===3)).toHaveLength(expected);
  expect(e.stock.mineral).toBe(stock);
 }
});

it('routes a lone returning miner around a stationary escort after two stalled checks',()=>{
 const w=new World([],100),e=new Economy(w,[],{x:0,z:0});
 const id=w.spawn({x:40,z:0},5,.5);
 w.spawn({x:37,z:0},0,1);
 e.register(id);
 const j=e.jobs.get(id)!;
 Object.assign(j,{phase:'return',cargo:10,kind:'mineral'});
 for(let n=0;n<60;n++){
  w.positions.get(id)!.x=40+n%2*1.2;
  e.step(1);
 }
 expect(w.motions.get(id)!.target!.z).toBeCloseTo(0);
 w.positions.get(id)!.x=40;e.step(1);
 const target=w.motions.get(id)!.target!;
 expect(Math.abs(target.z)).toBeGreaterThan(3);
 expect(w.canStepTo(id,target)).toBe(true);
 expect(e.stock.mineral).toBe(100);expect(j.cargo).toBe(10);
 for(let n=0;n<400;n++){w.step(.05);e.step(.05);}
 expect(e.stock.mineral).toBe(110);expect(j.cargo).toBe(0);
});
