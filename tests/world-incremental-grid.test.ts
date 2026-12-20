import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('reconciles external position changes and removed entities between ticks',()=>{const w=new World([],100),a=w.spawn({x:0,z:0},4,1),b=w.spawn({x:20,z:0},0,1);w.step(.1);w.positions.set(b,{x:4,z:0});w.move(a,{x:8,z:0});w.step(2);expect(w.positions.get(a)!.x).toBeLessThan(4);w.remove(b);w.step(3);expect(w.positions.get(a)).toEqual({x:8,z:0});});
it('reconciles restored positions with reused entity ids',()=>{const w=new World([],100),a=w.spawn({x:0,z:0},4,1),b=w.spawn({x:20,z:0},0,1);w.step(.1);const positions=new Map([[a,{x:0,z:0}],[b,{x:4,z:0}]]);w.restore(positions,w.motions,w.radii);w.move(a,{x:8,z:0});w.step(2);expect(w.positions.get(a)!.x).toBeLessThan(4);});
