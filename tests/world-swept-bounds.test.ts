import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('keeps swept collision at diagonal paths and permits distant neighbors',()=>{const w=new World([],100),a=w.spawn({x:0,z:0},20,1),b=w.spawn({x:5,z:5},0,1);w.spawn({x:0,z:7},0,1);w.move(a,{x:10,z:10});w.step(1);expect(w.positions.get(a)!.x).toBeLessThan(5);w.remove(b);w.step(2);expect(w.positions.get(a)!.x).toBeCloseTo(10);expect(w.positions.get(a)!.z).toBeCloseTo(10);});
