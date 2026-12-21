import {it,expect,vi} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
import {Fog} from '../src/core/fog';
import {Scouting} from '../src/core/scouting';
const stats={maxHp:100,damage:1,range:10,cooldown:5,projectileSpeed:5};
it('avoids visible enemies and checks enemy visibility once per scouting tick',()=>{
 const w=new World([],100),c=new Combat(w),fog=new Fog(),s=new Scouting(c,fog);
 const a=w.spawn({x:0,z:0},10),e=w.spawn({x:8,z:0},0);
 c.register(a,{...stats,team:1});c.register(e,{...stats,team:2});
 fog.visible.add(fog.key(8,0));const spy=vi.spyOn(fog,'state');
 expect(s.enable(a)).toBe(true);s.step(1);
 const q=s.scouts.get(a)?.target;expect(q).toBeDefined();
 expect(Math.hypot(q!.x-8,q!.z)).toBeGreaterThanOrEqual(20);
 expect(spy.mock.calls.filter(([x,z])=>x===8&&z===0)).toHaveLength(1);
});
it('reserves distinct destinations and returns injured scouts',()=>{
 const w=new World([],100),c=new Combat(w),s=new Scouting(c,new Fog());
 const a=w.spawn({x:0,z:0},10),b=w.spawn({x:0,z:0},10);
 for(const id of [a,b]){c.register(id,{...stats,team:1});s.enable(id);}
 s.step(1);const p=s.scouts.get(a)!.target!,q=s.scouts.get(b)!.target!;
 expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThanOrEqual(20);
 c.fighters.get(a)!.hp=49;s.step(1);expect(s.scouts.has(a)).toBe(false);
 expect(c.stances.get(a)).toBe('hold');
});
