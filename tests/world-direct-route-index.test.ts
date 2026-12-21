import {it,expect,vi} from 'vitest';
import {World} from '../src/core/world';
it('direct routes skip index reconciliation but blocked routes still detour',()=>{
 const w=new World([],1000);for(let i=0;i<20;i++)w.addObstacle({x:100+i*10,z:100,halfX:1,halfZ:1});
 const a={x:-8,z:0},b={x:8,z:0},spy=vi.spyOn(w,'withObstacleGrid');
 expect(w.route(a,b,.5)).toEqual([b]);expect(spy).not.toHaveBeenCalled();
 w.addObstacle({x:0,z:0,halfX:2,halfZ:2});const path=w.route(a,b,.5);
 expect(spy).toHaveBeenCalled();expect(path).not.toBeNull();let from=a;
 for(const to of path!){expect(w.segment(from,to,.5)).toBe(true);from=to;}
 expect(from).toEqual(b);
});
