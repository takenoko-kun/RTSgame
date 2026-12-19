import {it,expect} from 'vitest';import {Raids} from '../src/core/raids';
it('waits for interval and scales conservatively after losses',()=>{let n=0;const r=new Raids(()=>{n++;return true;},()=>3,()=>0);r.step(119);expect(r.wave).toBe(0);r.step(1);expect(r.pending).toHaveLength(1);r.step(.1);expect(n).toBe(1);expect(r.remaining).toBe(120);});
