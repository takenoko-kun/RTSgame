import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
it('defensive fighter returns home when no enemy is in its patrol range',()=>{
 const w=new World([],100),c=new Combat(w),id=w.spawn({x:0,z:0},10);
 c.register(id,{team:1,maxHp:100,damage:1,range:8,cooldown:1,projectileSpeed:1});
 c.setStance(id,'defensive');w.positions.get(id)!.x=5;c.chaseEnemies(.5);
 expect(w.motions.get(id)!.target).toEqual({x:0,z:0});
});
it('chase tolerates a fighter whose world entity has been removed',()=>{
 const w=new World(),c=new Combat(w),id=w.spawn({x:0,z:0},10);
 c.register(id,{team:2,maxHp:100,damage:1,range:8,cooldown:1,projectileSpeed:1});
 w.remove(id);expect(()=>c.chaseEnemies(.5)).not.toThrow();
});
