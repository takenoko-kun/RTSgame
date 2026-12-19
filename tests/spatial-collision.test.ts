import {it,expect} from 'vitest';import {World} from '../src/core/world';
it('prevents collision across grid boundaries',()=>{const w=new World([],100);const a=w.spawn({x:5,z:0},10,1),b=w.spawn({x:9,z:0},0,1);w.move(a,{x:15,z:0});w.step(.5);const p=w.positions.get(a)!,q=w.positions.get(b)!;expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThanOrEqual(2-1e-8);});
it('allows air and ground to overlap',()=>{const w=new World([],100);const a=w.spawn({x:0,z:0},10,1,true);w.spawn({x:5,z:0},0,1);w.move(a,{x:10,z:0});w.step(1);expect(w.positions.get(a)?.x).toBe(10);});
