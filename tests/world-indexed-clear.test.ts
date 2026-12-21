import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('indexed point clearance preserves strict edge and radius checks',()=>{
 const w=new World([],1000);for(let i=0;i<20;i++)w.addObstacle({x:100+i*10,z:100,halfX:1,halfZ:1});
 w.addObstacle({x:0,z:0,halfX:2,halfZ:2});
 const cases=[{x:0,z:0},{x:2,z:0},{x:3,z:0},{x:1001,z:0}];
 const expected=cases.map(p=>w.clear(p,1));
 expect(expected).toEqual([false,false,true,false]);
 expect(w.withObstacleGrid(()=>cases.map(p=>w.clear(p,1)))).toEqual(expected);
});
