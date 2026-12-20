import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Combat,crystalShield,restoreShield} from '../src/core/combat';
function setup(){const w=new World(),c=new Combat(w),id=w.spawn({x:0,z:0},1,.5);c.register(id,{team:1,maxHp:100,damage:0,range:0,cooldown:1,projectileSpeed:1,shield:crystalShield(100)});return {c,id,f:c.fighters.get(id)!};}
it('absorbs damage before HP and regenerates only after delay',()=>{const {c,id,f}=setup();c.damageUnit(-1,id,30);expect(f.hp).toBe(100);expect(f.shield!.value).toBe(20);c.step(5);expect(f.shield!.value).toBe(20);c.step(2);expect(f.shield!.value).toBe(30);c.damageUnit(-1,id,40);expect(f.hp).toBe(90);expect(f.shield!.value).toBe(0);c.step(4);expect(f.shield!.value).toBe(0);c.step(20);expect(f.shield!.value).toBe(50);});
it('keeps ordinary fighters unchanged and removes dead shielded fighters',()=>{const {c,id,f}=setup();delete f.shield;c.damageUnit(-1,id,10);expect(f.hp).toBe(90);f.shield=crystalShield(100);c.damageUnit(-1,id,140);expect(c.fighters.has(id)).toBe(false);});
it('migrates old saves and clamps invalid shield values',()=>{expect(restoreShield(100)).toEqual(crystalShield(100));expect(restoreShield(100,{capacity:50,value:12,delay:3})).toEqual({capacity:50,value:12,delay:3});expect(restoreShield(100,{capacity:99,value:100,delay:-1})).toEqual(crystalShield(100));});
