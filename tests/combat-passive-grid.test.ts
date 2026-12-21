import {it,expect,vi} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
const stats={maxHp:100,damage:1,range:8,cooldown:1,projectileSpeed:1};
it('skips grid rebuild for passive fighters and still honors explicit orders',()=>{
 const w=new World(),c=new Combat(w),a=w.spawn({x:0,z:0},0),b=w.spawn({x:4,z:0},0);
 c.register(a,{...stats,team:1});c.register(b,{...stats,team:2,damage:0});
 c.setStance(a,'passive');const spy=vi.spyOn(c as unknown as {rebuildGrid:()=>void},'rebuildGrid');
 c.step(.1);expect(spy).not.toHaveBeenCalled();expect(c.shots.size).toBe(0);
 c.attack(a,b);c.step(.1);expect(spy).not.toHaveBeenCalled();expect([...c.shots.values()][0]?.target).toBe(b);
});
it('ignores nearer incompatible air targets when firing',()=>{
 const w=new World(),c=new Combat(w),a=w.spawn({x:0,z:0},0),b=w.spawn({x:2,z:0},0,0,true),d=w.spawn({x:4,z:0},0);
 c.register(a,{...stats,team:1});for(const id of [b,d])c.register(id,{...stats,team:2,damage:0});
 c.step(.1);expect([...c.shots.values()][0]?.target).toBe(d);
});
