import {it,expect} from 'vitest';import {EnemyCivilizations} from '../src/core/enemy-civilization';
it('nearby living armed enemy bases consume resources in conflict',()=>{const e=new EnemyCivilizations(()=>undefined,id=>id!==3);e.register('a',{x:0,z:0});e.register('b',{x:20,z:0});e.register('c',{x:30,z:0});const a=e.bases.get('a')!,b=e.bases.get('b')!,c=e.bases.get('c')!;a.units.add(1);b.units.add(2);c.units.add(3);e.stepWars(29);expect(a.mineral).toBe(60);e.stepWars(1);expect(a.mineral).toBe(55);expect(b.mineral).toBe(55);expect(c.mineral).toBe(60);});

it('orders living units to attack the nearest rival headquarters every 30 seconds',()=>{const attacks:number[][]=[];const e=new EnemyCivilizations(()=>undefined,id=>id!==99,(id,target)=>attacks.push([id,target]));e.register('a',{x:0,z:0});e.register('b',{x:20,z:0});e.register('c',{x:200,z:0});const a=e.bases.get('a')!,b=e.bases.get('b')!,c=e.bases.get('c')!;a.headquarters=10;b.headquarters=20;c.headquarters=30;a.units.add(1);a.units.add(99);b.units.add(2);c.units.add(3);expect(e.factionId('a')).not.toBe(e.factionId('b'));e.stepWars(29);expect(attacks).toEqual([]);e.stepWars(1);expect(attacks).toEqual([[1,20],[2,10]]);});

it('restores legacy units and HQs without changing player or raider teams',()=>{
  const e=new EnemyCivilizations(()=>undefined,()=>true);
  const fighters=new Map([1,2,3,4,5,6].map(id=>[id,{team:id===5?1:2}] as const));
  for(const [id,key] of ['z','a'].entries()){
    e.register(key,{x:id,z:0});
    const base=e.bases.get(key)!;
    base.headquarters=id+3;
    base.units=new Set([id+1,5,99]);
  }
  e.restoreFactions(fighters);
  e.restoreFactions(fighters);
  expect([...fighters.values()].map(f=>f.team)).toEqual([3,4,3,4,1,2]);
});

it('resumes the war clock and resets it for legacy or invalid saves',()=>{
  const before=new EnemyCivilizations(()=>undefined,()=>true);
  before.stepWars(29.5);
  const hits:number[]=[];
  const after=new EnemyCivilizations(()=>undefined,()=>true,(_,target)=>hits.push(target));
  after.register('a',{x:0,z:0});
  after.register('b',{x:80,z:0});
  after.bases.get('a')!.units.add(1);
  after.bases.get('b')!.headquarters=2;
  after.restoreWarSeconds(before.warSeconds);
  after.stepWars(.25);
  expect(hits).toEqual([]);
  after.stepWars(.25);
  expect(hits).toEqual([2]);
  for(const value of [undefined,-1,30,Infinity,NaN]){
    after.stepWars(29);
    after.restoreWarSeconds(value);
    expect(after.warSeconds).toBe(0);
  }
});

function front(){
  const orders:number[]=[];
  const e=new EnemyCivilizations(()=>undefined,()=>true,(_,target)=>orders.push(target));
  e.register('a',{x:160,z:160});
  e.register('b',{x:224,z:96});
  const a=e.bases.get('a')!,b=e.bases.get('b')!;
  a.headquarters=10;b.headquarters=20;a.units.add(1);
  return {a,b,e,orders};
}
it('attacks across diagonal chunks and preserves occupied land through saves',()=>{
  const {a,b,e,orders}=front();
  e.stepWars(30);
  expect(orders).toEqual([20]);
  expect(e.conquer(20,e.factionId('a'))).toBe(0);
  expect(a.mineral).toBe(120);
  expect(b.mineral).toBe(0);
  const restored=front().e;
  for(const [key,value] of structuredClone(e.bases))restored.bases.set(key,value);
  expect(restored.controls(restored.bases.get('b')!)).toBe(true);
  expect(restored.conquer(10,1)).toBe(120);
  expect(restored.controls(restored.bases.get('b')!)).toBe(false);
});
it('pays the intervening player once and leaves former enemy land claimable',()=>{
  const {a,b,e}=front();
  expect(e.conquer(20,1)).toBe(60);
  expect(e.conquer(20,1)).toBe(0);
  expect(a.mineral).toBe(60);
  expect(e.controls(b)).toBe(false);
});
it('keeps legacy ruins neutral and grants no loot to raiders',()=>{
  const {a,b,e}=front();
  b.destroyed=true;
  expect(e.controls(b)).toBe(false);
  expect(e.conquer(10,2)).toBe(0);
  expect(e.controls(a)).toBe(false);
});

it('bounds saved debris and hides unseen battlefields',()=>{
  const {e,a}=front();
  expect(e.battlefield(()=>true)).toEqual([]);
  for(let x=0;x<10;x++)e.recordDebris(3,{x,z:0});
  e.recordDebris(3,{x:Infinity,z:1});
  expect(a.debris?.length).toBe(8);
  const restored=front().e;
  for(const [key,value] of structuredClone(e.bases))restored.bases.set(key,value);
  expect(restored.battlefield(()=>false)).toEqual([]);
  expect(restored.battlefield(p=>p.x<3).map(s=>s.position.x)).toEqual([2]);
});
it('reports conquest once and converts occupied ruins to neutral after liberation',()=>{
  const {e}=front();
  const events:boolean[]=[];
  e.onFall=(_,occupied)=>events.push(occupied);
  e.conquer(20,3);
  e.conquer(20,3);
  expect(e.battlefield(()=>true).map(s=>s.occupied)).toEqual([true]);
  e.conquer(10,1);
  expect(events).toEqual([true,false]);
  expect(e.battlefield(()=>true).map(s=>s.occupied)).toEqual([false,false]);
});
it('rebuilds visible HQ rubble from legacy saves without debris',()=>{
  const {e,b}=front();
  b.destroyed=true;
  expect(e.battlefield(()=>true)).toEqual([{position:b.position,hq:true,occupied:false}]);
});
