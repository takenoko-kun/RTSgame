import {describe,it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
describe('construction',()=>{
 it('reserves once and refunds before work',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e);const s=c.reserve('generator',{x:0,z:0})!;expect(e.stock.mineral).toBe(60);expect(c.reserve('generator',{x:0,z:0})).toBeNull();expect(c.cancel(s.id)).toBe(true);expect(e.stock.mineral).toBe(100);expect(w.obstacles).toHaveLength(0);});
 it('builds with nearby worker',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e);const id=w.spawn({x:3.5,z:0},4,.8);e.register(id);const s=c.reserve('generator',{x:0,z:0})!;c.assign(s,id);c.step(12);expect(s.complete).toBe(true);expect(e.jobs.get(id)?.auto).toBe(true);expect(w.obstacles).toHaveLength(1);});
 it('does not refund after work starts',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e);const id=w.spawn({x:3.5,z:0},4,.8);e.register(id);const s=c.reserve('generator',{x:0,z:0})!;c.assign(s,id);c.step(1);c.cancel(s.id);expect(e.stock.mineral).toBe(60);});
});
it('demolishes completed facilities without refund',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e);const id=w.spawn({x:3.5,z:0},4,.8);e.register(id);const s=c.reserve('generator',{x:0,z:0})!;expect(c.demolish(s.id)).toBe(false);c.assign(s,id);c.step(12);expect(c.demolish(s.id)).toBe(true);expect(e.stock.mineral).toBe(60);expect(w.obstacles).toHaveLength(0);expect(c.sites.size).toBe(0);});
