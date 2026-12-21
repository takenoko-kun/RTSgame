import {bench,describe} from './bench-harness';
import {World} from '../src/core/world';
for(const n of [100,1000,10000])describe('mixed air ground '+n,()=>{
 const w=new World([],10000),side=Math.ceil(Math.sqrt(n/2));
 for(let i=0;i<n;i++){const j=Math.floor(i/2);w.spawn({x:j%side*3,z:Math.floor(j/side)*3},4,.5,i%2===1);}
 let tick=0;
 bench('mixed movement tick',()=>{const sign=Math.floor(tick++/30)%2?1:-1;for(const [id,p] of w.positions)if(!w.motions.get(id)?.target)w.move(id,{x:p.x+sign*.1,z:p.z});w.step(1/30);},{time:500,iterations:10});
});
