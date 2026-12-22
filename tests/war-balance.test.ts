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
