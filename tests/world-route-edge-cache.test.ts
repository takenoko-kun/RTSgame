import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('failed edges do not cache a clear endpoint as blocked',()=>{
 const w=new World([{x:0,z:0,halfX:.5,halfZ:3}],30);
 const a={x:-6,z:0},b={x:6,z:0},path=w.route(a,b,.25);
 expect(path).not.toBeNull();let from=a;
 for(const to of path!){expect(w.segment(from,to,.25)).toBe(true);from=to;}
 expect(from).toEqual(b);
});
