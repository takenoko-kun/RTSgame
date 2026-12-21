import {bench,describe} from './bench-harness';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
import {FixedClock} from '../src/core/clock';
for(const count of [100,500,1000,3000,10000])describe(count+' units',()=>{
 function setup(){const w=new World([],10000),c=new Combat(w),side=Math.ceil(Math.sqrt(count));for(let i=0;i<count;i++){const p={x:(i%side)*8,z:Math.floor(i/side)*8};const id=w.spawn(p,4,.8);c.register(id,{team:i%2+1,maxHp:100000000,damage:1,range:10,cooldown:1.5,projectileSpeed:16});}return {w,c};}
 for(const speed of [1,10]){const {w,c}=setup(),clock=new FixedClock();bench('movement + combat '+speed+'x frame',()=>{clock.advance(1/30,speed,dt=>{for(const [id,p] of w.positions)if(!w.motions.get(id)?.target)w.move(id,{x:p.x+.1,z:p.z});w.step(dt);c.step(dt);});},{time:500,iterations:10});}
});
