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
