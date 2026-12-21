import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
it('allocates scarce power by priority and shares equal tiers',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);e.stock.mineral=500;const a=c.reserve('factory',{x:0,z:0})!,b=c.reserve('electronics',{x:6,z:0})!;a.complete=b.complete=true;expect(f.efficiencyFor(a.id)).toBe(.5);f.setPriority(a.id,3);expect(f.efficiencyFor(a.id)).toBe(1);expect(f.efficiencyFor(b.id)).toBe(0);const g=c.reserve('generator',{x:12,z:0})!;g.complete=true;expect(f.efficiencyFor(b.id)).toBe(1);});

it('batch power snapshot matches individual allocation after changes',()=>{const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c);e.stock.mineral=1000;const a=c.reserve('factory',{x:0,z:0})!,b=c.reserve('electronics',{x:6,z:0})!,g=c.reserve('generator',{x:12,z:0})!;a.complete=b.complete=true;f.setPriority(a.id,3);for(const complete of [false,true]){g.complete=complete;const snapshot=f.efficiencySnapshot();for(const s of [a,b,g])expect(snapshot.get(s.id)??0).toBe(f.efficiencyFor(s.id));}c.demolish(g.id);expect(f.efficiencySnapshot().get(b.id)).toBe(0);});
