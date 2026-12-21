import {describe,it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
import {Production} from '../src/core/production';
function setup(){const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);const s=c.reserve('factory',{x:0,z:0})!;s.complete=true;let count=0;const p=new Production(f,()=>{count++;return true;});return {w,e,c,f,s,p,count:()=>count};}
describe('production',()=>{it('reserves and refunds before start',()=>{const {e,s,p}=setup();expect(p.enqueue(s.id,'worker')).toBe(true);expect(e.stock.mineral).toBe(20);p.cancel(s.id,p.queues.get(s.id)![0].id);expect(e.stock.mineral).toBe(40);});it('produces once',()=>{const {s,p,count}=setup();p.enqueue(s.id,'worker');p.step(6);p.step(6);expect(count()).toBe(1);});it('waits for resources',()=>{const {e,s,p,count}=setup();e.stock.mineral=0;p.enqueue(s.id,'worker');p.step(20);expect(count()).toBe(0);e.stock.mineral=20;p.step(6);expect(count()).toBe(1);});});

it('reorders pending production without changing reserved resources or active progress',()=>{const {e,s,p}=setup();e.stock.mineral=100;p.enqueue(s.id,'worker');p.enqueue(s.id,'light');p.enqueue(s.id,'worker');const q=p.queues.get(s.id)!,stock=e.stock.mineral,ids=q.map(o=>o.id);q[0].progress=.5;expect(p.reorder(s.id,ids[1],-1)).toBe(false);expect(p.reorder(s.id,ids[2],-1)).toBe(true);expect(q.map(o=>o.id)).toEqual([ids[0],ids[2],ids[1]]);expect(e.stock.mineral).toBe(stock);});
