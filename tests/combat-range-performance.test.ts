import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
it('selects nearest enemy at inclusive attack range',()=>{const w=new World(),c=new Combat(w);const a=w.spawn({x:0,z:0},0),b=w.spawn({x:3,z:4},0),d=w.spawn({x:6,z:0},0);for(const [id,team] of [[a,1],[b,2],[d,2]])c.register(id,{team,maxHp:100,damage:id===a?10:0,range:5,cooldown:1,projectileSpeed:100});c.step(.1);expect(c.fighters.get(b)!.hp).toBe(88);expect(c.fighters.get(d)!.hp).toBe(100);});
