import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('sparse and dense obstacle searches preserve valid detours',()=>{
 const w=new World([{x:0,z:0,halfX:2,halfZ:5}],100);
 const a={x:-10,z:0},b={x:10,z:0},sparse=w.route(a,b,.5);
 for(let i=0;i<20;i++)w.addObstacle({x:40+i*2,z:40,halfX:.5,halfZ:.5});
 const dense=w.route(a,b,.5);expect(sparse).not.toBeNull();expect(dense).toEqual(sparse);
 let from=a;for(const to of dense!){expect(w.segment(from,to,.5)).toBe(true);from=to;}
});
