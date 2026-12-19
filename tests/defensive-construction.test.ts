import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
it('reserves adjacent walls and charges exactly once',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e);expect(c.reserveWallLine({x:0,z:0},{x:4,z:0})).toHaveLength(3);expect(e.stock.mineral).toBe(76);expect(c.reserveWallLine({x:0,z:0},{x:6,z:0})).toHaveLength(0);expect(e.stock.mineral).toBe(76);});
it('open gate retains building footprint and refuses to close on units',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e);const s=c.reserve('gate',{x:0,z:0})!;s.complete=true;expect(c.setGate(s.id,true)).toBe(true);expect(c.valid('wall',s.position)).toBe(false);const id=w.spawn({x:0,z:0},4,.5);expect(c.setGate(s.id,false)).toBe(false);w.remove(id);expect(c.setGate(s.id,false)).toBe(true);expect(w.obstacles).toContain(s.obstacle);});
