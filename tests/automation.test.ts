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