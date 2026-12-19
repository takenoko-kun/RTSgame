import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Combat} from '../src/core/combat';
import {Siege} from '../src/core/siege';
it('damages headquarters only on arrival and signals destruction once',()=>{const w=new World([{x:0,z:8,halfX:3.9,halfZ:3.9}]),e=new Economy(w,[],{x:0,z:2}),c=new Construction(w,e),combat=new Combat(w),siege=new Siege(combat,c);const id=w.spawn({x:0,z:0},0);combat.register(id,{team:2,maxHp:100,damage:1000,range:10,cooldown:2,projectileSpeed:5});let defeated=0;siege.onHeadquartersDestroyed=()=>defeated++;siege.step(.1);expect(siege.headquarters.hp).toBe(1000);siege.step(1);expect(siege.headquarters.hp).toBe(0);expect(defeated).toBe(1);siege.step(1);expect(defeated).toBe(1);});
