import {it,expect,vi} from 'vitest';
import {World} from '../src/core/world';
it('air-only movement skips obstacle reconciliation, ground movement resumes it',()=>{
 const w=new World([],1000);for(let i=0;i<20;i++)w.addObstacle({x:100+i*10,z:100,halfX:1,halfZ:1});
 const air=w.spawn({x:0,z:0},4,.5,true),ground=w.spawn({x:0,z:5},4,.5);
 w.move(air,{x:8,z:0});const spy=vi.spyOn(w,'withObstacleGrid');w.step(.5);
 expect(spy).not.toHaveBeenCalled();expect(w.positions.get(air)!.x).toBeCloseTo(2);
 w.move(ground,{x:8,z:5});spy.mockClear();w.step(.5);expect(spy).toHaveBeenCalled();expect(w.positions.get(ground)!.x).toBeCloseTo(2);
});
