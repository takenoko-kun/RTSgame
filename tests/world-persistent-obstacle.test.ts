import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('persistent index handles direct edits and explicit obstacle mutations',()=>{
 const w=new World([],1000);for(let i=0;i<20;i++)w.addObstacle({x:100+i*10,z:100,halfX:1,halfZ:1});
 const o={x:0,z:0,halfX:1,halfZ:1},check=()=>w.withObstacleGrid(()=>w.segment({x:-5,z:0},{x:5,z:0},0));
 expect(check()).toBe(true);w.addObstacle(o);expect(check()).toBe(false);o.x=50;expect(check()).toBe(true);o.x=0;expect(check()).toBe(false);w.removeObstacle(o);expect(check()).toBe(true);
 w.obstacles.push(o);expect(check()).toBe(false);w.obstacles.pop();expect(check()).toBe(true);
});
