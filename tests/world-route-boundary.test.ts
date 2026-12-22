import {it,expect} from 'vitest';import {World} from '../src/core/world';
it('does not route outside the map around a full-height wall',()=>{const w=new World([{x:0,z:0,halfX:1,halfZ:10}],10);expect(w.route({x:-6,z:0},{x:6,z:0},.5)).toBeNull();});
it('routes near the map edge when a gap exists',()=>{const w=new World([{x:0,z:0,halfX:1,halfZ:5}],10);let p={x:-6,z:0};const goal={x:6,z:0},path=w.route(p,goal,.5);expect(path).not.toBeNull();for(const q of path!){expect(w.segment(p,q,.5)).toBe(true);p=q;}expect(p).toEqual(goal);});
it('terminates a search for an enclosed clear point on a large map',()=>{
 const w=new World([
  {x:-3,z:0,halfX:1,halfZ:4},{x:3,z:0,halfX:1,halfZ:4},
  {x:0,z:-3,halfX:4,halfZ:1},{x:0,z:3,halfX:4,halfZ:1}
 ],10000);
 expect(w.clear({x:0,z:0},.5)).toBe(true);
 expect(w.route({x:20,z:0},{x:0,z:0},.5)).toBeNull();
});
