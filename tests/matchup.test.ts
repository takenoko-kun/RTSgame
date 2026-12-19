import {expect,it} from 'vitest';import {matchup} from '../src/core/combat';
it('restricts air targets and rewards specialized weapons',()=>{expect(matchup('shell','air')).toBe(0);expect(matchup('missile','air')).toBe(1.5);expect(matchup('cannon','heavy')).toBeGreaterThan(1);expect(matchup('shell','structure')).toBe(1.5);});
