import {expect,it} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
import {Production} from '../src/core/production';
import {Automation} from '../src/core/automation';

function setup(){
 const w=new World(),e=new Economy(w,[],{x:0,z:0}),b=new Construction(w,e);
 const f=new Facilities(b),p=new Production(f,()=>true),a=new Automation(f,p,()=>0);
 const id=w.spawn({x:2,z:0},5,.5);e.register(id);
 const enemy=w.spawn({x:10,z:0},1,.5);
 const threats=new Map([[enemy,{team:2,range:8,damage:10,hp:100}]]);
 const site=b.reserve('turret',{x:0,z:0})!;site.complete=true;
 a.rebuild.enabled=true;
 return {w,e,b,p,a,id,site,threats};
}
it('rebuilds a destroyed turret with normal costs and work after danger passes and save restores',()=>{
 const {e,b,a,id,site,threats}=setup();
 b.damage(site.id,300);e.threats=threats;
 const state=structuredClone(a.snapshotProgress());
 a.resetProgress();a.restoreProgress(state);a.step(1);
 expect(b.sites.size).toBe(0);expect(e.stock.mineral).toBe(55);
 e.threats=undefined;a.step(1);
 const s=[...b.sites.values()][0];expect(s.workers.has(id)).toBe(true);
 expect(e.stock.mineral).toBe(10);b.step(6);expect(s.progress).toBe(.5);
 e.threats=threats;a.step(1);expect(s.workers.size).toBe(0);expect(e.jobs.get(id)?.auto).toBe(true);
 e.threats=undefined;a.step(1);b.step(6);expect(s.complete).toBe(true);
 expect(e.stock.mineral).toBe(10);
});
it('ignores demolition, disabled rebuilding and manual workers',()=>{
 for(const mode of ['demolish','disabled','manual']){
  const {b,e,id,site,a}=setup();
  if(mode==='manual')e.manual(id);
  if(mode==='disabled')a.rebuild.enabled=false;
  if(mode==='demolish')b.demolish(site.id);else b.damage(site.id,300);
  a.step(1);expect(b.sites.size).toBe(0);expect(e.stock.mineral).toBe(55);
 }
});
it('holds automatic workers inside a threatened factory without charging again',()=>{
 const {b,e,a,p,threats}=setup();e.stock.mineral=100;
 const factory=b.reserve('factory',{x:8,z:6})!;factory.complete=true;
 a.targets.worker=1;e.threats=threats;a.step(1);
 expect(p.queues.size).toBe(0);
 e.threats=undefined;a.step(1);e.threats=threats;p.step(30);
 expect(p.queues.get(factory.id)).toHaveLength(1);
 e.threats=undefined;p.step(1);expect(p.queues.get(factory.id)).toHaveLength(0);
 expect(e.stock.mineral).toBe(20);
});

it('protects one rebuild from worker orders while three automatic miners remain',()=>{
 const {w,b,e,a,p,site}=setup();
 e.stock.mineral=95;
 const factory=b.reserve('factory',{x:8,z:6})!;factory.complete=true;
 const extra=[5,7].map(x=>w.spawn({x,z:-3},5,.5));
 for(const key of extra)e.register(key);
 a.targets.worker=6;
 b.damage(site.id,300);a.step(1);
 expect(e.stock.mineral).toBe(35);
 expect(p.queues.size).toBe(0);
 e.stock.mineral+=10;a.step(1);
 expect([...b.sites.values()].filter(s=>s.kind==='turret')).toHaveLength(1);
 expect(e.stock.mineral).toBe(0);
});
it('does not starve a short-handed crew while reconstruction waits',()=>{
 const {w,b,e,a,p,site}=setup();
 e.stock.mineral=95;
 const factory=b.reserve('factory',{x:8,z:6})!;factory.complete=true;
 const manual=w.spawn({x:7,z:-3},5,.5);
 e.register(manual);e.manual(manual);
 e.register(w.spawn({x:6,z:-3},5,.5));
 a.targets.worker=6;b.damage(site.id,300);a.step(1);
 expect(p.queues.get(factory.id)?.[0].kind).toBe('worker');
 expect(e.stock.mineral).toBe(15);
});
it('allows surplus ore to fund workers even while the old footprint is occupied',()=>{
 const {w,b,e,a,p,site}=setup();
 e.stock.mineral=125;
 const factory=b.reserve('factory',{x:8,z:6})!;factory.complete=true;
 b.damage(site.id,300);
 e.register(w.spawn({x:0,z:0},5,.5));e.register(w.spawn({x:-5,z:0},5,.5));
 a.targets.worker=6;a.step(1);
 expect(p.queues.get(factory.id)).toHaveLength(1);
 expect(e.stock.mineral).toBe(45);
 expect(a.rebuild.workerFloor).toBe(45);
 a.rebuild.enabled=false;a.step(1);
 expect(a.rebuild.workerFloor).toBe(0);
 expect(e.stock.mineral).toBe(25);
});

import {Combat} from '../src/core/combat';
import {Repair} from '../src/core/repair';
it('stops emergency repairs before spending the replacement budget',()=>{
 const {w,b,e,id,site}=setup(),repair=new Repair(b,new Combat(w));
 repair.reserve=()=>85;
 site.hp=30;e.stock.mineral=86;
 repair.step(.5);expect(repair.jobs.get(id)).toBe(-site.id);
 repair.step(.5);repair.step(.5);
 expect(site.hp).toBe(35);expect(e.stock.mineral).toBe(85);
 expect(e.jobs.get(id)?.auto).toBe(true);
});
it('releases an automatic repairer under fire and respects manual work',()=>{
 const {w,b,e,id,site,threats}=setup(),repair=new Repair(b,new Combat(w));
 repair.reserve=()=>85;site.hp=30;
 repair.step(.5);e.threats=threats;repair.step(.5);
 expect(repair.jobs.has(id)).toBe(false);expect(site.hp).toBe(30);
 e.manual(id);repair.jobs.set(id,-site.id);e.stock.mineral=1;
 repair.step(.5);expect(site.hp).toBe(35);
});
