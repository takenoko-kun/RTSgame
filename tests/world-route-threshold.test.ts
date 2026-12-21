import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('routes remain valid across index threshold after addition and removal',()=>{
 const w=new World([{x:0,z:0,halfX:2,halfZ:5}],100);
 for(let i=0;i<14;i++)w.addObstacle({x:40+i*2,z:40,halfX:.5,halfZ:.5});
 const a={x:-10,z:0},b={x:10,z:0},before=w.route(a,b,.5);
 const o={x:80,z:80,halfX:1,halfZ:1};w.addObstacle(o);
 expect(w.route(a,b,.5)).toEqual(before);w.removeObstacle(o);expect(w.route(a,b,.5)).toEqual(before);expect(before).not.toBeNull();
});
