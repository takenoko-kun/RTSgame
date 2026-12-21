import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('route search respects map edges and remains valid after obstacle changes',()=>{
 const w=new World([],12),o={x:0,z:0,halfX:1,halfZ:10};
 w.addObstacle(o);const a={x:-8,z:0},b={x:8,z:0};
 expect(w.route(a,b,2)).toBeNull();
 w.removeObstacle(o);expect(w.route(a,b,2)).toEqual([b]);
});
