import {describe,it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
describe('facilities',()=>{
 it('counts only completed generators and removes demolished capacity',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);const s=c.reserve('generator',{x:0,z:8})!;expect(f.powerSupply).toBe(10);s.complete=true;expect(f.powerSupply).toBe(30);c.demolish(s.id);expect(f.powerSupply).toBe(10);});
 it('adds population capacity',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);const s=c.reserve('supply',{x:0,z:8})!;s.complete=true;expect(f.populationCap).toBe(20);});
 it('registers and removes storage dock',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);const s=c.reserve('storage',{x:10,z:8})!;s.complete=true;f.sync();expect(e.nearestDock({x:10,z:4})).toEqual({x:10,z:4.5});c.demolish(s.id);f.sync();expect(e.extraDocks).toHaveLength(0);});
});