import {describe,it,expect} from 'vitest';import {Raids,raidPopulation} from '../src/core/raids';
it('waits for interval and scales conservatively after losses',()=>{let n=0;const r=new Raids(()=>{n++;return true;},()=>3,()=>0);r.step(119);expect(r.wave).toBe(0);r.step(1);expect(r.pending).toHaveLength(1);r.step(.1);expect(n).toBe(1);expect(r.remaining).toBe(120);});

import {raidCount,readRaidState} from '../src/core/raids';

it('starts at 120 seconds at 30Hz even with independent armies and ruin guards',()=>{
 const fighters=new Map<number,{team:number}>();
 for(let id=1;id<=60;id++)fighters.set(id,{team:id<=20?2:id%3+3});
 const guards=[{guardians:Array.from({length:18},(_,i)=>i+1)}];
 const count=()=>raidCount(fighters,guards);
 expect(count()).toBe(2);
 const r=new Raids(()=>true,()=>12,count);
 for(let i=0;i<3599;i++)r.step(1/30);
 expect(r.wave).toBe(0);
 r.step(1/30);
 expect(r.pending).toEqual(['light','light']);
});

it('retains raid limits and only consumes successfully spawned units after restore',()=>{
 let enemies=12,space=false;
 const r=new Raids(()=>space,()=>12,()=>enemies);
 r.step(120);
 expect([r.wave,r.remaining]).toEqual([0,30]);
 enemies=11;r.step(30);
 const loaded=new Raids(()=>space,()=>12,()=>enemies);
 Object.assign(loaded,readRaidState(r));
 enemies=20;space=true;loaded.step(.1);
 expect(loaded.pending.length).toBe(2);
 enemies=19;space=false;loaded.step(.1);
 expect(loaded.pending.length).toBe(2);
 space=true;loaded.step(.1);
 expect(loaded.pending.length).toBe(1);
 expect(r.pending.length).toBe(2);
});

it('restores only raid data and keeps difficulty and callbacks local',()=>{
 expect(readRaidState({})).toEqual({wave:0,remaining:120,pending:[]});
 const state={wave:3,remaining:100,pending:['heavy']};
 expect(readRaidState({...state,frequency:9,spawn:null,step:0})).toEqual(state);
 for(const patch of [{wave:-1},{wave:1.5},{remaining:NaN},{remaining:-1},{pending:['boss']},{pending:Array(9).fill('light')}]){
   expect(readRaidState({...state,...patch})).toBeUndefined();
 }
});

describe('raid population',()=>{
 function roster(workers:number,armed:number,turrets=0){
  const fighters=new Map<number,{team:number;hp:number;damage:number}>();
  const jobs=new Map<number,unknown>();
  for(let i=0;i<workers+armed;i++){
   fighters.set(i,{team:1,hp:1,damage:i<workers?0:10});
   if(i<workers)jobs.set(i,{});
  }
  fighters.set(-1,{team:2,hp:1,damage:10});
  fighters.set(-2,{team:4,hp:1,damage:10});
  fighters.set(-3,{team:1,hp:0,damage:10});
  fighters.set(-4,{team:1,hp:1,damage:0});
  return raidPopulation(fighters,jobs,turrets);
 }
 it('limits economic and turret contributions, excluding dead, hostile and unarmed support units',()=>{
  expect(roster(0,0)).toBe(0);
  expect(roster(2,1)).toBe(1);
  expect(roster(3,1)).toBe(2);
  expect(roster(6,1)).toBe(3);
  expect(roster(60,1,20)).toBe(4);
  expect(roster(6,2,2)).toBe(roster(6,2,1));
  expect(roster(0,9)).toBe(9);
 });
 it('uses live strength only when scheduling and preserves saved pending units',()=>{
  let population=roster(6,2);
  const r=new Raids(()=>true,()=>population,()=>0);
  r.step(120);expect(r.pending).toEqual(['light']);
  r.step(.1);population=roster(6,3,1);
  r.step(120);expect(r.pending).toEqual(['light','light']);
  population=0;
  const loaded=new Raids(()=>true,()=>population,()=>0);
  Object.assign(loaded,readRaidState(r));
  loaded.step(.1);loaded.step(.1);
  loaded.step(120);expect(loaded.pending).toEqual(['light']);
 });
 it('retains late heavy units and the upper bound for large armies',()=>{
  const r=new Raids(()=>true,()=>roster(30,100),()=>0);
  r.wave=16;r.step(120);
  expect(r.pending).toHaveLength(8);
  expect(r.pending.filter(k=>k==='heavy')).toHaveLength(2);
 });
});

it('delays only the opening march and scales with the first-wave clock',()=>{
 const r=new Raids(()=>true,()=>4,()=>0);
 expect(r.openingPatrol(false)).toBe(true);
 for(let i=0;i<1349;i++)r.step(1/30);
 expect(r.openingPatrol(false)).toBe(true);
 r.step(1/30);
 expect(r.openingPatrol(false)).toBe(false);
 expect(r.wave).toBe(0);
 expect(r.openingPatrol(true)).toBe(true);
 r.step(15);
 expect(r.openingPatrol(true)).toBe(false);
 r.step(60);
 expect(r.wave).toBe(1);
 expect(r.openingPatrol(false)).toBe(false);
 const fast=new Raids(()=>true,()=>4,()=>0);
 fast.frequency=2;fast.step(22.5);
 expect(fast.openingPatrol(false)).toBe(false);
});

it('keeps a lone heavy back for the first 30 seconds after an early contact',()=>{
 let count=2;
 const r=new Raids(()=>true,()=>4,()=>count);
 r.step(29);
 count=1;
 expect(r.openingPatrol(true)).toBe(true);
 r.step(1);
 expect(r.openingPatrol(true)).toBe(false);
 expect(r.remaining).toBe(90);
});
