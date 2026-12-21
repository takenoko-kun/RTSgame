import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
it('invalidates projectile obstacle index before impact callbacks mutate terrain',()=>{
 const w=new World([],100),c=new Combat(w);
 for(let i=0;i<16;i++)w.obstacles.push({x:30+i,z:30,halfX:.1,halfZ:.1});
 const a=w.spawn({x:5,z:0},0),b=w.spawn({x:5,z:10},0);
 for(const id of [a,b])c.register(id,{team:2,maxHp:100,damage:0,range:0,cooldown:1,projectileSpeed:1});
 c.fireFrom({x:0,z:0},a,10,10);c.fireFrom({x:0,z:10},b,10,10);
 c.onImpact=()=>{w.obstacles.push({x:2,z:10,halfX:1,halfZ:1});};
 c.step(.5);expect(c.fighters.get(a)!.hp).toBe(88);expect(c.fighters.get(b)!.hp).toBe(100);
});
