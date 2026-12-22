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
