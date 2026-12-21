import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
it('rebuilds reused combat rows without stale targets',()=>{
 const w=new World([],100),c=new Combat(w);
 const a=w.spawn({x:0,z:0},0),b=w.spawn({x:4,z:0},0);
 const stats={maxHp:100,damage:1,range:8,cooldown:1,projectileSpeed:1};
 c.register(a,{...stats,team:1});c.register(b,{...stats,team:2,damage:0});
 c.step(.1);expect(c.shots.size).toBe(1);c.shots.clear();
 w.positions.get(b)!.x=40;c.fighters.get(a)!.remaining=0;c.step(.1);expect(c.shots.size).toBe(0);
 w.positions.get(b)!.x=-4;c.step(.1);expect([...c.shots.values()][0]?.target).toBe(b);
});
it('defense rejects distant targets and accepts range boundary',()=>{
 const w=new World([],100),c=new Combat(w);
 const a=w.spawn({x:14,z:0},0),b=w.spawn({x:15,z:0},0);
 for(const id of [a,b])c.register(id,{team:2,maxHp:100,damage:0,range:0,cooldown:1,projectileSpeed:1});
 expect(c.fireDefense(-1,{x:0,z:0},14,10)).toBe(a);
});
