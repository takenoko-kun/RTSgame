import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('multi-cell obstacle is checked in its first overlapping query cell',()=>{
 const w=new World([],1000);
 for(let i=0;i<20;i++)w.obstacles.push({x:100+i*16,z:100,halfX:1,halfZ:1});
 w.obstacles.push({x:-16,z:-16,halfX:20,halfZ:20});
 const queries=[{a:{x:-40,z:-16},b:{x:10,z:-16}},{a:{x:-8,z:-8},b:{x:8,z:8}},{a:{x:5,z:-40},b:{x:5,z:10}}];
 const expected=queries.map(({a,b})=>w.segment(a,b,0));
 expect(expected).toEqual([false,false,true]);
 expect(w.withObstacleGrid(()=>queries.map(({a,b})=>w.segment(a,b,0)))).toEqual(expected);
});
