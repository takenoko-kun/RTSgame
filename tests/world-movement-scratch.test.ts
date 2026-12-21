import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('movement scratch positions do not alias unit positions or destinations',()=>{
 const w=new World([],100),a=w.spawn({x:0,z:0},4,.5),b=w.spawn({x:0,z:8},4,.5);
 w.move(a,{x:8,z:0});w.move(b,{x:0,z:16});w.step(.5);
 expect(w.positions.get(a)).toEqual({x:2,z:0});expect(w.positions.get(b)).toEqual({x:0,z:10});
 expect(w.motions.get(a)!.target).toEqual({x:8,z:0});expect(w.motions.get(b)!.target).toEqual({x:0,z:16});
 w.step(.5);expect(w.positions.get(a)).toEqual({x:4,z:0});expect(w.positions.get(b)).toEqual({x:0,z:12});
});
