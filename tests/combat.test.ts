import {it,expect} from 'vitest';import {World} from '../src/core/world';import {Combat} from '../src/core/combat';
const stats={maxHp:100,damage:100,range:10,cooldown:5,projectileSpeed:5};
it('damages only after projectile arrival and removes defeated entity',()=>{const w=new World(),a=w.spawn({x:0,z:0},0),b=w.spawn({x:5,z:0},0),c=new Combat(w);c.register(a,{...stats,team:1});c.register(b,{...stats,team:2,damage:0});c.step(.1);expect(c.fighters.get(b)?.hp).toBe(100);c.step(1);expect(w.positions.has(b)).toBe(false);});
it('does not attack allies or through obstacles',()=>{const w=new World([{x:3,z:0,halfX:1,halfZ:1}]),a=w.spawn({x:0,z:0},0),b=w.spawn({x:1,z:0},0),d=w.spawn({x:6,z:0},0),c=new Combat(w);c.register(a,{...stats,team:1});c.register(b,{...stats,team:1});c.register(d,{...stats,team:2});c.step(1);expect(c.shots.size).toBe(0);});

it('passive stance fires only on explicit order',()=>{const w=new World(),a=w.spawn({x:0,z:0},0),b=w.spawn({x:5,z:0},0),c=new Combat(w);c.register(a,{...stats,team:1});c.register(b,{...stats,team:2,damage:0});c.setStance(a,'passive');c.step(.1);expect(c.shots.size).toBe(0);c.attack(a,b);c.step(.1);expect(c.shots.size).toBe(1);});

it('resumes an idle raid after losing contact without redirecting guardians or moving units',()=>{
 const w=new World(),c=new Combat(w);
 const raid=w.spawn({x:-5,z:-33},4),guardian=w.spawn({x:25,z:3},4);
 for(const id of [raid,guardian])c.register(id,{...stats,team:2});
 const goal={x:0,z:-4};
 c.raidGoal=id=>id===raid?goal:undefined;
 c.chaseEnemies(.5);
 expect(w.motions.get(raid)?.target).toEqual(goal);
 expect(w.motions.get(guardian)?.target).toBeFalsy();
 const pursuit={x:5,z:-15};
 w.move(raid,pursuit);c.chaseEnemies(.5);
 expect(w.motions.get(raid)?.target).toEqual(pursuit);
});
