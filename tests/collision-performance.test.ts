import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('preserves spawn overlap and exact tangent rules',()=>{const w=new World();w.spawn({x:0,z:0},1,1);expect(()=>w.spawn({x:1.99,z:0},1,1)).toThrow();expect(()=>w.spawn({x:2,z:0},1,1)).not.toThrow();expect(()=>w.spawn({x:0,z:0},1,1,true)).not.toThrow();});
it('keeps zero radius movement valid',()=>{const w=new World();const a=w.spawn({x:0,z:0},1),b=w.spawn({x:1,z:0},1);w.move(a,{x:2,z:0});w.step(2);expect(w.positions.get(a)).toEqual({x:2,z:0});expect(w.positions.get(b)).toEqual({x:1,z:0});});
