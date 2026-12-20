import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('reuses collision buckets without retaining removed or relocated units',()=>{const w=new World([],100),a=w.spawn({x:0,z:0},4,1),b=w.spawn({x:4,z:0},0,1);w.move(a,{x:8,z:0});w.step(2);expect(w.positions.get(a)!.x).toBeLessThan(4);w.remove(b);w.step(2);expect(w.positions.get(a)!.x).toBeGreaterThan(4);w.move(a,{x:20,z:0});w.step(4);expect(w.positions.get(a)).toEqual({x:20,z:0});});
