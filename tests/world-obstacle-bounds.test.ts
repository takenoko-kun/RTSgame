import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('numeric obstacle bounds preserve collision after resizing within and across cells',()=>{
 const w=new World([],1000);for(let i=0;i<20;i++)w.addObstacle({x:100+i*10,z:100,halfX:1,halfZ:1});
 const o={x:8,z:8,halfX:1,halfZ:1};w.addObstacle(o);
 const check=()=>w.withObstacleGrid(()=>w.segment({x:0,z:4},{x:15,z:4},0));
 expect(check()).toBe(true);o.halfZ=5;expect(check()).toBe(false);o.halfZ=1;expect(check()).toBe(true);
 o.z=-8;o.halfZ=13;expect(check()).toBe(false);w.removeObstacle(o);expect(check()).toBe(true);
});
