import {it,expect} from 'vitest';import {Raids} from '../src/core/raids';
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
