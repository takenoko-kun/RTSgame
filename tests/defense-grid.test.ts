import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
import {Defense} from '../src/core/defense';
it('turret selects nearest enemy across cells and retains last inserted tie',()=>{
 const w=new World([],100),c=new Combat(w),e=new Economy(w,[],{x:0,z:0}),construction=new Construction(w,e),f=new Facilities(construction),d=new Defense(f,c);
 const site=construction.reserve('turret',{x:0,z:8})!;site.complete=true;
 const stats={maxHp:100,damage:1,range:10,cooldown:5,projectileSpeed:5,team:2};
 const a=w.spawn({x:5,z:8},0),b=w.spawn({x:-5,z:8},0),far=w.spawn({x:30,z:8},0);
 for(const id of [a,b,far])c.register(id,stats);
 d.step(1);expect([...c.shots.values()][0]?.target).toBe(b);
 d.step(.1);expect(c.shots.size).toBe(1);
});
it('covers the outer flank through 16 units and rejects targets past the boundary',()=>{
 const w=new World([],100),c=new Combat(w),b=new Construction(w,new Economy(w,[],{x:0,z:0}));
 const d=new Defense(new Facilities(b),c);
 b.reserve('turret',{x:0,z:8})!.complete=true;
 const stats={maxHp:100,damage:1,range:10,cooldown:5,projectileSpeed:5,team:2};
 c.register(w.spawn({x:16.1,z:8},0),stats);
 d.step(1);expect(c.shots.size).toBe(0);
 const id=w.spawn({x:-16,z:8},0);
 c.register(id,stats);d.step(.1);
 expect([...c.shots.values()][0]?.target).toBe(id);
});

it.each([
 ['heavy','cannon',32.5],['light','kinetic',30],['air','missile',37.5]
] as const)('turret projectile damages %s using its selected weapon',(armor,weapon,damage)=>{
 const w=new World([],100),c=new Combat(w),b=new Construction(w,new Economy(w,[],{x:0,z:0}));
 const d=new Defense(new Facilities(b),c);
 b.reserve('turret',{x:0,z:8})!.complete=true;
 const id=w.spawn({x:12,z:8},0,.5,armor==='air');
 c.register(id,{maxHp:240,damage:0,range:10,cooldown:5,projectileSpeed:5,team:2,armor});
 d.step(.1);
 expect([...c.shots.values()][0]?.weapon).toBe(weapon);
 c.step(.1);expect(c.fighters.get(id)?.hp).toBe(240);
 c.step(1);expect(c.fighters.get(id)?.hp).toBe(240-damage);
});
