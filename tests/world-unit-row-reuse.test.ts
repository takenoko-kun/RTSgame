import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('reused unit grid rows preserve collision after crossing cells and removal',()=>{
 const w=new World([],100),a=w.spawn({x:0,z:0},8,.5),b=w.spawn({x:12,z:0},0,.5);
 w.move(a,{x:20,z:0});for(let i=0;i<10;i++)w.step(.25);
 expect(w.positions.get(a)!.x).toBeLessThan(12);
 w.remove(b);for(let i=0;i<12;i++)w.step(.25);
 expect(w.positions.get(a)!.x).toBeCloseTo(20);expect(w.motions.get(a)!.target).toBeNull();
});
