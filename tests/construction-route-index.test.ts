import {it,expect,vi} from 'vitest';
import {World} from '../src/core/world';
it('only replans routes blocked by newly added construction',()=>{
 const w=new World([],100),a=w.spawn({x:-10,z:0},4),b=w.spawn({x:-10,z:10},4);
 w.move(a,{x:10,z:0});w.move(b,{x:10,z:10});
 const path=w.motions.get(b)!.path;const spy=vi.spyOn(w,'move');
 w.addObstacle({x:0,z:0,halfX:2,halfZ:2});w.replanBlockedRoutes();
 expect(spy.mock.calls.map(([id])=>id)).toEqual([a]);expect(w.motions.get(b)!.path).toBe(path);
});
it('explicit obstacle changes invalidate an active index',()=>{
 const w=new World([],1000);for(let i=0;i<16;i++)w.addObstacle({x:100+i*10,z:100,halfX:1,halfZ:1});
 const o={x:0,z:0,halfX:1,halfZ:1},a={x:-5,z:0},b={x:5,z:0};
 w.withObstacleGrid(()=>{expect(w.segment(a,b,0)).toBe(true);w.addObstacle(o);expect(w.segment(a,b,0)).toBe(false);w.removeObstacle(o);expect(w.segment(a,b,0)).toBe(true);});
});
