import {bench,describe} from './bench-harness';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
import {Fog} from '../src/core/fog';
import {Scouting} from '../src/core/scouting';
for(const n of [100,1000,10000])describe('scouting '+n+' enemies',()=>{
 const w=new World([],10000),c=new Combat(w),fog=new Fog(),s=new Scouting(c,fog);
 const stats={maxHp:100,damage:1,range:10,cooldown:5,projectileSpeed:5};
 const id=w.spawn({x:0,z:0},10);c.register(id,{...stats,team:1});
 for(let i=0;i<n;i++){const x=200+i%100*4,z=200+Math.floor(i/100)*4;const e=w.spawn({x,z},0);c.register(e,{...stats,team:2});if(i%10===0)fog.visible.add(fog.key(x,z));}
 bench('scouting decision',()=>{w.motions.get(id)!.target=null;w.motions.get(id)!.path=[];s.enable(id);s.step(1);},{time:500,iterations:10});
});
