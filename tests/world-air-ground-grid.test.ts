import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('ground and air overlap without blocking but same-layer units collide',()=>{
 const w=new World([],100),a=w.spawn({x:0,z:0},4,.5),b=w.spawn({x:4,z:0},0,.5,true);
 w.move(a,{x:8,z:0});w.step(2);expect(w.positions.get(a)!.x).toBeCloseTo(8);
 w.flying.delete(b);w.move(a,{x:0,z:0});for(let i=0;i<8;i++)w.step(.25);
 expect(w.positions.get(a)!.x).toBeGreaterThan(4);
});
