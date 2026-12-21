import {bench,describe} from './bench-harness';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
for(const count of [100,500,1000,3000,10000])describe('isolated '+count+' units',()=>{
 function setup(){const w=new World([],10000),c=new Combat(w),side=Math.ceil(Math.sqrt(count));for(let i=0;i<count;i++){const id=w.spawn({x:(i%side)*8,z:Math.floor(i/side)*8},4,.8);c.register(id,{team:i%2+1,maxHp:100000000,damage:1,range:10,cooldown:1.5,projectileSpeed:16});}return {w,c};}
 const movement=setup(),combat=setup();
 bench('movement only tick',()=>{const w=movement.w;for(const [id,p] of w.positions)if(!w.motions.get(id)?.target)w.move(id,{x:p.x+.1,z:p.z});w.step(1/30);},{time:500,iterations:10});
 bench('combat only tick',()=>{combat.c.step(1/30);},{time:500,iterations:10});
});
