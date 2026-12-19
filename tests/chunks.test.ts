import {it,expect} from 'vitest';import {Chunks} from '../src/core/chunks';
it('generates identical chunks independent of visit order',()=>{const a=new Chunks(42),b=new Chunks(42);a.load(4,2);expect(a.load(-2,3)).toEqual(b.load(-2,3));expect(a.coords(-1,-65)).toEqual({x:-1,z:-2});expect(a.around(0,0)).toHaveLength(9);expect(a.load(0,0)).toBe(a.load(0,0));});
