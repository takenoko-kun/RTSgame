import {bench,describe} from './bench-harness';
import {World,type Obstacle} from '../src/core/world';
for(const n of [100,1000,10000])describe('construction obstacle mutation '+n,()=>{
 const w=new World(Array.from({length:n},(_,i)=>({x:i%100*16+100,z:Math.floor(i/100)*16+100,halfX:2,halfZ:2})),10000);
 const o:Obstacle={x:0,z:0,halfX:1,halfZ:1};
 bench('add query remove query',()=>{w.addObstacle(o);w.withObstacleGrid(()=>w.segment({x:-5,z:0},{x:5,z:0},0));w.removeObstacle(o);w.withObstacleGrid(()=>w.segment({x:-5,z:0},{x:5,z:0},0));},{time:500,iterations:10});
});
