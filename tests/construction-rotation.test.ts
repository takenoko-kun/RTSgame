import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction,quarterTurn} from '../src/core/construction';
it('stores quarter turns and restores legacy square footprints',()=>{
 const w=new World([],100),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e);
 const s=c.reserve('generator',{x:8,z:8},5)!;expect(s.rotation).toBe(1);expect(s.obstacle.halfX).toBe(s.obstacle.halfZ);
 const copy=structuredClone(c.sites);c.restore(copy);expect(c.sites.get(s.id)!.rotation).toBe(1);
 delete copy.get(s.id)!.rotation;c.restore(copy);expect(c.sites.get(s.id)!.rotation).toBe(0);expect(quarterTurn(-1)).toBe(3);
});

it('applies selected rotation to continuous walls',()=>{const w=new World([],100),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e);const sites=c.reserveWallLine({x:8,z:8},{x:12,z:8},3);expect(sites.length).toBe(3);expect(sites.every(s=>s.rotation===3)).toBe(true);});
