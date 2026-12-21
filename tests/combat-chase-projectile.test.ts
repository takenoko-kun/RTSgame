import {it,expect,vi} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
const stats={maxHp:100,damage:1,range:8,cooldown:1,projectileSpeed:2};
it('reuses an unchanged reachable chase destination',()=>{
 const w=new World([],100),c=new Combat(w),a=w.spawn({x:0,z:0},10),b=w.spawn({x:16,z:0},0);
 c.register(a,{...stats,team:1});c.register(b,{...stats,team:2,damage:0});c.attack(a,b);
 c.chaseEnemies(.5);expect(w.motions.get(a)!.target).not.toBeNull();
 const spy=vi.spyOn(w,'move');c.chaseEnemies(.5);expect(spy).not.toHaveBeenCalled();
 w.positions.get(b)!.x=20;c.chaseEnemies(.5);expect(spy).toHaveBeenCalled();
});
it('updates projectile coordinates in place without changing travel distance',()=>{
 const w=new World(),c=new Combat(w),a=w.spawn({x:0,z:0},0),b=w.spawn({x:6,z:0},0);
 c.register(a,{...stats,team:1});c.register(b,{...stats,team:2,damage:0});
 c.step(.1);const shot=[...c.shots.values()][0],p=shot.position;c.step(.1);
 expect(shot.position).toBe(p);expect(p.x).toBeCloseTo(.4);expect(c.fighters.get(b)!.hp).toBe(100);
});
