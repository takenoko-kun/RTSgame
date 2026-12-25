import {it,expect} from 'vitest';
import {validSnapshot,restoredFlight} from '../src/core/save-validation';
import {selectValid,Autosave,SaveStore} from '../src/core/save';
import {encodeSave,decodeSave} from '../src/core/save-transfer';
import type {Civilization} from '../src/core/civilizations';
function fixture(c:Civilization){const p={civilization:c,seed:1,elapsed:0,stock:{mineral:1,energy:1,rare:0,components:0},deposits:[],unitKinds:[[1,'aircraft']],positions:new Map([[1,{x:0,z:0}]]),fighters:new Map([[1,{team:1,hp:10,maxHp:10}]]),motions:new Map([[1,{speed:1,path:[]}]]),radii:new Map([[1,1]]),sites:new Map(),explored:new Set(),generatedChunks:new Set(),priorities:{},headquarters:{},raids:{},camera:{x:0,z:0,yaw:0,zoom:1},research:{levels:{military:0,economy:0,building:0,support:0}}};return Object.assign(p,Object.fromEntries(['stances','attackOrders','workers','powerPriorities','production','individuals','loadouts','squads','orders','ruins','enemyBases','baseNames','remains','retreat','scouts','bosses'].map(k=>[k,new Map()])));}
it('round trips all civilizations and reconstructs flight for legacy saves',()=>{for(const c of ['machine','organic','crystal'] as Civilization[]){const p=fixture(c);expect(validSnapshot(p)).toBe(true);expect(decodeSave(encodeSave(p),validSnapshot)).toEqual(p);expect(restoredFlight(c,[[1,'aircraft']],p.fighters)).toEqual(new Set([1]));}});
it('rejects corrupt fighter and missing restore maps and selects valid backup',()=>{const good=fixture('crystal'),bad=fixture('crystal');bad.fighters.get(1)!.hp=NaN;expect(validSnapshot(bad)).toBe(false);expect(validSnapshot({...good,orders:null})).toBe(false);expect(selectValid({slot:'a',version:1,savedAt:2,payload:bad},[{slot:'a',version:1,savedAt:1,payload:good}],validSnapshot)?.recovered).toBe(true);});
it('retries failed autosave after five seconds',async()=>{let calls=0;const store={write:async()=>{if(++calls===1)throw Error('temporary');}} as unknown as SaveStore<number>;const a=new Autosave(store,'a',()=>1);await a.step(30);await a.step(4);expect(calls).toBe(1);await a.step(1);expect(calls).toBe(2);});

import {canRebuild,emergencyStock} from '../src/core/rebuild';
import {Progression} from '../src/core/progression';
it('round trips rebuilt civilization growth and research for all three factions',async()=>{
 for(const c of ['machine','organic','crystal'] as Civilization[]){
  const p=fixture(c),growth=new Progression();growth.register(2,'worker','lost');growth.gain(2,500);growth.death(2);
  expect(canRebuild(0,[])).toBe(true);growth.register(3,'worker','rebuilt');emergencyStock(p.stock);
  p.research.levels.military=4;
  const payload={...p,headquarters:{hp:1000,maxHp:1000},sharedGrowth:growth.shared,individuals:growth.individuals,fallen:false};
  let saved:unknown;const store={write:async(_slot:string,value:unknown)=>{saved=structuredClone(value);}} as unknown as SaveStore<typeof payload>;
  await new Autosave(store,'rebuilt',()=>payload).step(30);
  expect(validSnapshot(saved)).toBe(true);expect(decodeSave(encodeSave(saved),validSnapshot)).toEqual(payload);
  expect(growth.individuals.get(3)!.level).toBe(1);expect(growth.shared.get('worker')!.level).toBeGreaterThan(1);
 }
});
it('rejects corrupt headquarters and growth records and recovers valid backup',()=>{
 const good={...fixture('crystal'),headquarters:{hp:0,maxHp:1000},sharedGrowth:new Map([['worker',{level:3,xp:10}]])};
 expect(validSnapshot(good)).toBe(true);
 for(const bad of [{...good,headquarters:{hp:NaN,maxHp:1000}},{...good,sharedGrowth:new Map([['worker',{level:0,xp:10}]])},{...good,individuals:new Map([[2,{kind:'worker',alive:false,level:31,xp:0}]])}]){
  expect(validSnapshot(bad)).toBe(false);expect(selectValid({slot:'a',version:1,savedAt:2,payload:bad},[{slot:'a',version:1,savedAt:1,payload:good}],validSnapshot)?.recovered).toBe(true);
 }
 expect(canRebuild(NaN,[])).toBe(false);
});

it('round trips war state and rejects corrupt faction records',()=>{
  const base={key:'a',position:{x:0,z:0},units:new Set([3]),destroyed:false,
    mineral:60,workers:3,factories:0,research:0,production:0};
  const p={...fixture('machine'),warSeconds:29,enemyBases:new Map<string,unknown>([['a',base],
    ['b',{...base,key:'b',destroyed:true,units:new Set<number>(),occupiedBy:'a',debris:[{x:2,z:1}]}]])};
  expect(decodeSave(encodeSave(p),validSnapshot)).toEqual(p);
  for(const patch of [{isolatedCycles:-1},{isolatedCycles:25},{isolatedCycles:1.5},{civilization:'invalid'},{units:[]},{units:new Set([1])},{mineral:-1},{occupiedBy:'a'},
    {debris:[null]},{debris:Array(9).fill({x:0,z:0})},{headquarters:3}]){
    expect(validSnapshot({...p,enemyBases:new Map([['a',{...base,...patch}]])})).toBe(false);
  }
});

it('preserves finite ore and rejects duplicate deposits and corrupted quantities',()=>{
  const ore={id:8,kind:'mineral',position:{x:55,z:30},remaining:7,renewable:false};
  const p={...fixture('organic'),deposits:[ore]};
  expect(decodeSave(encodeSave(p),validSnapshot)).toEqual(p);
  for(const deposits of [[ore,ore],[{...ore,remaining:-1}],[{...ore,remaining:NaN}]]){
    expect(validSnapshot({...p,deposits})).toBe(false);
  }
});

it('round trips an expedition waypoint and rejects broken navigation state',()=>{
 const p=fixture('machine');
 const approach={order:2,via:{x:42,z:-18},last:{x:1,z:0},stuck:2};
 Object.assign(p.fighters.get(1)!,{approach});
 expect(decodeSave(encodeSave(p),validSnapshot)).toEqual(p);
 for(const patch of [{order:-1},{via:null},{last:{x:NaN,z:0}},{stuck:6}]){
   Object.assign(p.fighters.get(1)!,{approach:{...approach,...patch}});
   expect(validSnapshot(p)).toBe(false);
 }
});

it('rejects broken pending raids before loading the war snapshot',()=>{
 const p=fixture('machine');
 const raids={wave:1,remaining:120,pending:['light']};
 expect(validSnapshot({...p,raids})).toBe(true);
 for(const patch of [{wave:Infinity},{remaining:-1},{pending:[null]},{pending:'light'}]){
   expect(validSnapshot({...p,raids:{...raids,...patch}})).toBe(false);
 }
});

it('checks ruin guard identifiers used by the raid limit',()=>{
 const p=fixture('machine');
 for(const guardians of [null,{},[NaN],[0],[-1]]){
   expect(validSnapshot({...p,ruins:new Map([['x',{guardians}]])})).toBe(false);
 }
});

it('round trips a temporary passing point and rejects corrupt waits',()=>{
 const save=fixture('machine'),wait={other:2,dx:1,dz:0,time:4};
 Object.assign(save.motions.get(1)!,{path:[{x:2,z:3,lane:true,wait}]});
 expect(decodeSave(encodeSave(save),validSnapshot)).toEqual(save);
 wait.time=Infinity;
 expect(validSnapshot(save)).toBe(false);
});
