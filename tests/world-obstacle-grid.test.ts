import {it,expect} from 'vitest';
import {World} from '../src/core/world';
it('indexed segments match linear collision checks including boundaries',()=>{
 const w=new World([],1000);
 for(let i=0;i<40;i++)w.obstacles.push({x:(i%8)*16-48,z:Math.floor(i/8)*16-32,halfX:3,halfZ:5});
 const cases=Array.from({length:100},(_,i)=>({a:{x:i-50,z:i%17-20},b:{x:i-38,z:i%13-8},r:i%3}));
 const expected=cases.map(({a,b,r})=>w.segment(a,b,r));
 expect(w.withObstacleGrid(()=>cases.map(({a,b,r})=>w.segment(a,b,r)))).toEqual(expected);
});
it('rebuilds after obstacle additions and removals between batches',()=>{
 const w=new World([],1000);for(let i=0;i<20;i++)w.obstacles.push({x:100+i*10,z:100,halfX:1,halfZ:1});
 const check=()=>w.withObstacleGrid(()=>w.segment({x:-5,z:0},{x:5,z:0},0));
 expect(check()).toBe(true);w.obstacles.push({x:0,z:0,halfX:1,halfZ:1});expect(check()).toBe(false);w.obstacles.pop();expect(check()).toBe(true);
});
