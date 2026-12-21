import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('diagonal movement retains speed and reaches destination',()=>{
 const w=new World([],100),id=w.spawn({x:0,z:0},5);
 w.move(id,{x:3,z:4});w.step(.5);
 expect(w.positions.get(id)!.x).toBeCloseTo(1.5);expect(w.positions.get(id)!.z).toBeCloseTo(2);
 w.step(.5);expect(w.positions.get(id)!.x).toBeCloseTo(3);expect(w.positions.get(id)!.z).toBeCloseTo(4);expect(w.motions.get(id)!.target).toBeNull();
});
