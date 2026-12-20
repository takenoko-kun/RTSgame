import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Combat,matchup} from '../src/core/combat';
it('fires after cooldown even when previous ticks did not need a grid',()=>{const w=new World(),c=new Combat(w),a=w.spawn({x:0,z:0},0,.5),b=w.spawn({x:4,z:0},0,.5);for(const [id,team] of [[a,1],[b,2]])c.register(id,{team,maxHp:100,damage:10,range:8,cooldown:1,projectileSpeed:100});c.fighters.get(a)!.remaining=.2;c.fighters.get(b)!.remaining=.2;c.step(.1);expect(c.shots.size).toBe(0);c.step(.11);expect(c.fighters.get(a)!.hp).toBe(88);expect(c.fighters.get(b)!.hp).toBe(88);});
it('retains weapon matchup values',()=>{expect(matchup('kinetic','air')).toBe(0);expect(matchup('shell','structure')).toBe(1.5);expect(matchup()).toBe(1.2);});
