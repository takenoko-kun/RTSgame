import {it,expect} from 'vitest';
import {difficultyPresets,restoreDifficulty,rescaleEnemy,validDifficulty} from '../src/core/difficulty';
import {Raids} from '../src/core/raids';
it('preserves damage ratio and restores normal without compounding',()=>{const f={hp:50,maxHp:100,damage:10};rescaleEnemy(f,difficultyPresets.normal,difficultyPresets.hard);expect(f).toEqual({hp:75,maxHp:150,damage:15});rescaleEnemy(f,difficultyPresets.hard,difficultyPresets.normal);expect(f).toEqual({hp:50,maxHp:100,damage:10});expect(restoreDifficulty(undefined)).toEqual(difficultyPresets.normal);expect(validDifficulty({...difficultyPresets.normal,hp:NaN})).toBe(false);});
it('changes raid frequency',()=>{const r=new Raids(()=>true,()=>9,()=>0);r.frequency=2;r.step(60);expect(r.wave).toBe(1);});
