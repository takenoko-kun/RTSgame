import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
import {Defense} from '../src/core/defense';
it('reused turret grid drops moved and removed enemies',()=>{
 const w=new World([],100),c=new Combat(w),e=new Economy(w,[],{x:0,z:0}),construction=new Construction(w,e),d=new Defense(new Facilities(construction),c);
 const site=construction.reserve('turret',{x:0,z:8})!;site.complete=true;
 const id=w.spawn({x:5,z:8},0);c.register(id,{team:2,maxHp:100,damage:0,range:0,cooldown:1,projectileSpeed:1});
 d.step(2);expect(c.shots.size).toBe(1);c.shots.clear();
 w.positions.get(id)!.x=40;d.step(2);expect(c.shots.size).toBe(0);
 w.positions.get(id)!.x=-5;d.step(2);expect(c.shots.size).toBe(1);c.shots.clear();
 c.damageUnit(-1,id,100);d.step(2);expect(c.shots.size).toBe(0);
});
