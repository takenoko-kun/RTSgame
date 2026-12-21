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
