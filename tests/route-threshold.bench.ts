import {bench,describe} from './bench-harness';
import {World} from '../src/core/world';
for(const n of [2,8,15,16,32,100,1000])describe('route obstacle threshold '+n,()=>{
 const w=new World([{x:0,z:0,halfX:4,halfZ:12},{x:12,z:8,halfX:3,halfZ:6}],10000);
 for(let i=2;i<n;i++)w.obstacles.push({x:100+i*4,z:100,halfX:1,halfZ:1});
 bench('100 threshold detours',()=>{for(let i=0;i<100;i++)w.route({x:-15,z:i%9-4},{x:20,z:i%7-3},.8);},{time:300,iterations:10});
});
