import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('aircraft collide with aircraft while ignoring ground units',()=>{
 const w=new World([],100),a=w.spawn({x:0,z:0},4,.5,true);
 w.spawn({x:2,z:0},0,.5);const b=w.spawn({x:6,z:0},0,.5,true);
 w.move(a,{x:10,z:0});for(let i=0;i<10;i++)w.step(.25);
 expect(w.positions.get(a)!.x).toBeGreaterThan(2);expect(w.positions.get(a)!.x).toBeLessThan(6);
 w.remove(b);for(let i=0;i<12;i++)w.step(.25);expect(w.positions.get(a)!.x).toBeCloseTo(10);
});
