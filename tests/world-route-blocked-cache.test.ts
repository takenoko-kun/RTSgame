import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('blocked-node cache does not reject valid detours or persist across terrain changes',()=>{
 const w=new World([],30),o={x:0,z:0,halfX:2,halfZ:6};
 w.addObstacle(o);const a={x:-10,z:0},b={x:10,z:0};
 const path=w.route(a,b,.5);expect(path).not.toBeNull();let from=a;
 for(const to of path!){expect(w.segment(from,to,.5)).toBe(true);from=to;}
 w.removeObstacle(o);expect(w.route(a,b,.5)).toEqual([b]);
});
