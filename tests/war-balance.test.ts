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
