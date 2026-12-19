import {describe,it,expect} from 'vitest';import {World} from '../src/core/world';import {FixedClock} from '../src/core/clock';
describe('world',()=>{it('moves and stops at target',()=>{const w=new World(),id=w.spawn({x:0,z:0},2);w.move(id,{x:3,z:4});w.step(1);expect(w.positions.get(id)?.x).toBeCloseTo(1.2);w.step(10);expect(w.positions.get(id)).toEqual({x:3,z:4});expect(w.motions.get(id)?.target).toBeNull();});it('removes components',()=>{const w=new World(),id=w.spawn({x:0,z:0},1);w.remove(id);expect(w.positions.has(id)).toBe(false);expect(w.motions.has(id)).toBe(false);});it('ignores invalid targets',()=>{const w=new World(),id=w.spawn({x:0,z:0},1);w.move(id,{x:NaN,z:0});expect(w.motions.get(id)?.target).toBeNull();});});
describe('clock',()=>{it('pauses and ticks at fixed intervals',()=>{const c=new FixedClock(.05);let n=0;c.advance(.1,0,()=>n++);expect(n).toBe(0);c.advance(.1,1,()=>n++);expect(n).toBe(2);});});

describe('navigation',()=>{
 it('routes around a wall',()=>{const w=new World([{x:0,z:0,halfX:2,halfZ:4}]),id=w.spawn({x:-8,z:0},4,1);w.move(id,{x:8,z:0});expect(w.motions.get(id)!.path.length).toBeGreaterThan(1);for(let i=0;i<400;i++){w.step(.05);expect(w.clear(w.positions.get(id)!,1)).toBe(true);}expect(w.positions.get(id)).toEqual({x:8,z:0});});
 it('rejects blocked destination',()=>{const w=new World([{x:0,z:0,halfX:2,halfZ:2}]),id=w.spawn({x:-8,z:0},4,1);w.move(id,{x:0,z:0});expect(w.motions.get(id)!.target).toBeNull();});
 it('does not tunnel through another unit',()=>{const w=new World(),a=w.spawn({x:-5,z:0},10,1),b=w.spawn({x:0,z:0},0,1);w.move(a,{x:5,z:0});w.step(1);expect(w.positions.get(a)!.x).toBeLessThan(0);expect(Math.hypot(w.positions.get(a)!.x,w.positions.get(a)!.z)).toBeGreaterThanOrEqual(2);});
});
