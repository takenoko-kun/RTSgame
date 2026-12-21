import {it,expect,vi} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
const stats={maxHp:100,damage:10,range:20,cooldown:10,projectileSpeed:10};
it('checks every remaining path segment before reusing a chase route',()=>{
 const w=new World([],100),c=new Combat(w),a=w.spawn({x:0,z:0},10),b=w.spawn({x:40,z:0},0);
 c.register(a,{...stats,team:1});c.register(b,{...stats,team:2,damage:0});c.attack(a,b);c.chaseEnemies(.5);
 const m=w.motions.get(a)!;expect(m.target).not.toBeNull();m.path=[{x:5,z:0},{...m.target!}];
 w.obstacles.push({x:15,z:0,halfX:1,halfZ:1});const spy=vi.spyOn(w,'move');c.chaseEnemies(.5);expect(spy).toHaveBeenCalled();
});
it('hits at exact travel boundary and respects a blocking obstacle',()=>{
 for(const blocked of [false,true]){
 const w=new World(),c=new Combat(w),b=w.spawn({x:5,z:0},0);
 c.register(b,{...stats,team:2,damage:0});c.fireFrom({x:0,z:0},b,10,10);
 if(blocked)w.obstacles.push({x:2,z:0,halfX:.5,halfZ:1});
 c.step(.5);expect(c.shots.size).toBe(0);expect(c.fighters.get(b)!.hp).toBe(blocked?100:88);
 }
});
