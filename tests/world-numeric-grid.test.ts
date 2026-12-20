import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('detects swept collision across negative and positive grid cells',()=>{const w=new World([],100),a=w.spawn({x:-12,z:-8},20,1),b=w.spawn({x:1,z:-8},0,1);w.move(a,{x:12,z:-8});w.step(1);expect(w.positions.get(a)!.x).toBeLessThan(1);w.remove(b);w.step(2);expect(w.positions.get(a)).toEqual({x:12,z:-8});});
