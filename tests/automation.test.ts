import {describe,it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
import {Production} from '../src/core/production';
import {Automation} from '../src/core/automation';
describe('automation',()=>{
 it('makes components only up to target',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c),p=new Production(f,()=>false),a=new Automation(f,p,()=>0);const site=c.reserve('electronics',{x:0,z:0})!;site.complete=true;a.componentTarget=1;a.step(4);a.step(4);expect(e.stock.components).toBe(1);expect(e.stock.mineral).toBe(40);expect(e.stock.energy).toBe(45);});
 it('counts queued units against targets',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c),p=new Production(f,()=>false),a=new Automation(f,p,()=>0);const site=c.reserve('factory',{x:0,z:0})!;site.complete=true;a.targets.worker=1;a.step(1);a.step(1);expect(p.queues.get(site.id)).toHaveLength(1);expect(e.stock.mineral).toBe(20);});
});
it('crystal synthesis consumes its own recipe and respects target',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c),p=new Production(f,()=>false),a=new Automation(f,p,()=>0);p.crystal=true;const site=c.reserve('electronics',{x:0,z:0})!;site.complete=true;a.componentTarget=1;const mineral=e.stock.mineral,energy=e.stock.energy;a.step(2);expect(a.progressFor(site.id)).toBeCloseTo(.5);a.step(2);a.step(4);expect(e.stock.components).toBe(1);expect(e.stock.mineral).toBe(mineral-6);expect(e.stock.energy).toBe(energy-9);expect(p.profile('worker').cost).toBe(22);p.crystal=false;expect(p.profile('worker').cost).toBe(20);expect(a.recipe().energy).toBe(5);a.resetProgress();expect(a.progressFor(site.id)).toBe(0);});

it('protects worker replacements from automatic combat orders but allows manual purchases',()=>{
 const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);
 const p=new Production(f,()=>false),a=new Automation(f,p,()=>0);
 const site=c.reserve('factory',{x:0,z:0})!;site.complete=true;
 a.targets.worker=2;a.targets.light=8;e.stock.mineral=65;
 a.step(1);
 expect(p.queues.get(site.id)?.map(o=>o.kind)).toEqual(['worker']);
 expect(e.stock.mineral).toBe(45);
 expect(p.enqueue(site.id,'light')).toBe(true);
 expect(e.stock.mineral).toBe(10);
});
it('reserves the civilization worker cost before automatic component conversion',()=>{
 const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);
 const p=new Production(f,()=>false),a=new Automation(f,p,()=>2);
 const site=c.reserve('electronics',{x:0,z:0})!;site.complete=true;
 p.crystal=true;a.componentTarget=1;a.targets.worker=2;
 e.stock.mineral=2*p.profile('worker').cost;
 a.step(10);expect(e.stock.components).toBe(0);
 a.targets.worker=0;a.step(10);expect(e.stock.components).toBe(1);
});
it('keeps automatic miners working after queue restore while manual workers rally',()=>{
 const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);
 const rallies:unknown[]=[];
 const p=new Production(f,(_k,_pos,o)=>{rallies.push(o?.rally);return true}),a=new Automation(f,p,()=>0);
 const site=c.reserve('factory',{x:0,z:0})!;site.complete=true;
 const point={x:8,z:6};p.setRally(site.id,point);
 a.targets.worker=1;a.step(1);p.enqueue(site.id,'worker');
 p.restoreQueues(structuredClone(p.queues));
 p.step(60);p.step(60);
 expect(rallies).toEqual([undefined,point]);
});

it('holds one extra worker cost for long-haul light vehicle expansion only',()=>{
 const w=new World([],200);
 const e=new Economy(w,[{id:1,kind:'mineral',position:{x:110,z:0},remaining:500,renewable:false}],{x:0,z:0});
 const b=new Construction(w,e),f=new Facilities(b),p=new Production(f,()=>false);
 const fac=b.reserve('factory',{x:0,z:0})!;fac.complete=true;
 let lights=4;
 const a=new Automation(f,p,k=>k==='light'?lights:k==='worker'?6:0);
 a.rebuild.enabled=true;a.targets.worker=6;a.targets.light=8;
 for(let z=0;z<3;z++){
  const id=w.spawn({x:45,z:z*2},5,.5);
  e.register(id);e.assign(id,1);
 }
 e.stock.mineral=200;
 for(const x of [-6,6]){
  const turret=b.reserve('turret',{x,z:0})!;turret.complete=true;b.damage(turret.id,225);
 }
 expect(a.expansionReserve).toBe(0);
 e.stock.mineral=94;a.step(1);expect(p.queues.size).toBe(0);
 e.stock.mineral=95;a.step(1);expect(e.stock.mineral).toBe(60);
 expect(a.expansionReserve).toBe(45); // The queued fifth vehicle counts on a long haul.
 expect(p.enqueue(fac.id,'light')).toBe(true);
 expect(e.stock.mineral).toBe(25);
 p.crystal=true;expect(a.longHaulReserve).toBe(22);
 lights=3;expect(a.longHaulReserve).toBe(0);
 lights=4;e.extraDocks=[{x:100,z:0}];expect(a.longHaulReserve).toBe(0);
 e.extraDocks=[];a.rebuild.enabled=false;expect(a.longHaulReserve).toBe(0);
});

it('keeps a turret budget when expanding an established light fleet without blocking manual orders',()=>{
 const w=new World(),e=new Economy(w,[],{x:0,z:0}),b=new Construction(w,e);
 const f=new Facilities(b),p=new Production(f,()=>true);
 let lights=5;
 const a=new Automation(f,p,k=>k==='light'?lights:k==='worker'?6:0);
 a.targets.worker=6;a.targets.light=8;a.rebuild.enabled=true;
 e.stock.mineral=300;
 const fac=b.reserve('factory',{x:0,z:0})!;fac.complete=true;
 expect(a.expansionReserve).toBe(0);
 const turret=b.reserve('turret',{x:6,z:0})!;turret.complete=true;
 expect(a.expansionReserve).toBe(45);
 e.stock.mineral=119;a.step(1);expect(p.queues.size).toBe(0);
 e.stock.mineral=120;a.step(1);expect(e.stock.mineral).toBe(85);
 expect(p.enqueue(fac.id,'light')).toBe(true);
 expect(e.stock.mineral).toBe(50);
 lights=4;expect(a.expansionReserve).toBe(0);
 lights=5;a.rebuild.enabled=false;expect(a.expansionReserve).toBe(0);
});

it('protects both turret costs through a simultaneous loss while enemies block rebuilding',()=>{
 const w=new World(),e=new Economy(w,[],{x:0,z:0}),b=new Construction(w,e);
 const f=new Facilities(b),p=new Production(f,()=>true);
 const a=new Automation(f,p,k=>k==='light'?4:k==='worker'?6:0);
 a.targets.worker=6;a.targets.light=8;a.rebuild.enabled=true;
 e.stock.mineral=300;
 const fac=b.reserve('factory',{x:0,z:0})!;fac.complete=true;
 const pair=[-6,6].map(x=>b.reserve('turret',{x,z:0})!);
 for(const t of pair){t.complete=true;b.damage(t.id,225);}
 expect(a.expansionReserve+a.workerReserve).toBe(90);
 e.stock.mineral=116;a.step(1);
 expect(p.queues.size).toBe(0);
 for(const t of pair)b.damage(t.id,75);
 const enemy=w.spawn({x:0,z:6},4,.5);
 e.threats=new Map([[enemy,{hp:100,range:10,damage:10,team:2}]]);
 e.register(w.spawn({x:3,z:0},4,.5));
 a.step(1);a.step(1);
 expect(a.rebuild.reserve).toBe(90);
 expect(e.stock.mineral).toBe(116);
 e.threats=undefined;a.step(1);
 expect(e.stock.mineral).toBe(71);
 expect(a.rebuild.reserve).toBe(45);
});
