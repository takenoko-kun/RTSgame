import {bench,describe} from './bench-harness';
import {World,type Obstacle} from '../src/core/world';
for(const count of [100,1000,10000])describe('obstacle movement '+count,()=>{
 const obstacles:Obstacle[]=Array.from({length:100},(_,i)=>({x:(i%10)*16+4,z:Math.floor(i/10)*16+4,halfX:1,halfZ:1}));
 const w=new World(obstacles,10000),side=Math.ceil(Math.sqrt(count));
 for(let i=0;i<count;i++)w.spawn({x:i%side*8,z:Math.floor(i/side)*8},4,.5);
 let tick=0;
 bench('obstacle movement tick',()=>{const sign=Math.floor(tick++/30)%2?1:-1;for(const [id,p] of w.positions)if(!w.motions.get(id)?.target)w.move(id,{x:p.x+sign*.1,z:p.z});w.step(1/30);},{time:500,iterations:10});
});
