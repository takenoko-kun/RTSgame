import {bench,describe} from './bench-harness';
import {World} from '../src/core/world';
for(const n of [100,1000,10000])describe('obstacle segment batch '+n,()=>{
 const w=new World(Array.from({length:n},(_,i)=>({x:i%100*16,z:Math.floor(i/100)*16,halfX:2,halfZ:2})),10000);
 const queries=Array.from({length:1000},(_,i)=>({a:{x:i%100*16+5,z:Math.floor(i/100)*16+5},b:{x:i%100*16+9,z:Math.floor(i/100)*16+9}}));
 bench('1000 segment checks',()=>{const run=()=>{for(const {a,b} of queries)w.segment(a,b,0);};const indexed=w as World & {withObstacleGrid?: (fn:()=>void)=>void};if(indexed.withObstacleGrid)indexed.withObstacleGrid(run);else run();},{time:500,iterations:10});
});
