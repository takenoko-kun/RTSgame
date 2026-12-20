import {it,expect} from 'vitest';
import {Abilities} from '../src/core/abilities';
import {CommanderSkills} from '../src/core/commander';
import {crystalShield,type Fighter} from '../src/core/combat';
const fighter=():Fighter=>({team:1,hp:80,maxHp:100,damage:1,range:1,cooldown:1,remaining:0,projectileSpeed:1,shield:{...crystalShield(100),value:0,delay:3}});
it('crystal recharge restores shield and HP without resetting hit delay',()=>{const a=new Abilities();a.crystal=true;const f=fighter();expect(a.needsRepair(f)).toBe(true);expect(a.activate('repair',()=>a.restoreAlly(f))).toBe(true);expect(f.hp).toBe(90);expect(f.shield!.value).toBe(20);expect(f.shield!.delay).toBe(3);expect(a.activate('repair',()=>true)).toBe(false);a.step(55);expect(a.remaining.repair).toBe(0);f.team=2;expect(a.restoreAlly(f)).toBe(false);});
it('keeps other civilizations separate and applies crystal skill bonuses',()=>{const a=new Abilities(),s=new CommanderSkills();expect(a.attackMultiplier).toBe(1.2);a.organic=true;expect(a.attackMultiplier).toBe(1.25);a.organic=false;a.crystal=true;expect(a.activate('overdrive',()=>true)).toBe(true);expect(a.overdrive).toBe(12);expect(a.attackMultiplier).toBe(1.3);s.crystal=true;expect(s.spend('combat',2)).toBe(true);expect(s.bonus('combat')).toBeCloseTo(1.04);s.crystal=false;expect(s.bonus('combat')).toBeCloseTo(1.03);});
