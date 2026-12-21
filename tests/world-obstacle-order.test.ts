import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('same-order fast path detects coordinate edits and same-length replacement',()=>{
 const w=new World([],1000);for(let i=0;i<20;i++)w.addObstacle({x:100+i*10,z:100,halfX:1,halfZ:1});
 const check=()=>w.withObstacleGrid(()=>w.segment({x:-5,z:0},{x:5,z:0},0));
 expect(check()).toBe(true);expect(check()).toBe(true);
 w.obstacles[0].x=0;w.obstacles[0].z=0;expect(check()).toBe(false);
 w.obstacles[0]={x:100,z:100,halfX:1,halfZ:1};expect(check()).toBe(true);
});
