import {expect,it} from 'vitest';
import {nearbyIncursion} from '../src/core/raids';
import {Economy} from '../src/core/economy';
import {World} from '../src/core/world';

it('requires visible mobile enemies and excludes guardians from simultaneous raids',()=>{
 const home={x:0,z:8};
 const units=new Map([1,2,3,4,5,6,7].map((team,id)=>[id,{
  team,hp:team===5?0:100,damage:team===6?0:10,armor:team===7?'structure':'light'
 }]));
 const positions=new Map([...units.keys()].map(id=>[id,{x:2,z:8}]));
 positions.set(1,{x:-10,z:8});
 positions.set(2,{x:29,z:8});
 positions.set(3,{x:12,z:8});
 const check=(guards:number[]=[],visible=(x:number)=>true)=>
  nearbyIncursion(units,positions,[{guardians:guards}],home,visible);
 expect(check([],x=>x<10)).toBeUndefined();
 expect(check([],x=>x>=0)?.raid).toBe(false);
 expect(check([1])).toEqual({raid:false,position:{x:12,z:8}});
 expect(check()).toEqual({raid:true,position:{x:12,z:8}});
});

it('escapes between two forces instead of running into the opposing line',()=>{
 const w=new World(),id=w.spawn({x:0,z:0},4,.5);
 const e=new Economy(w,[],{x:0,z:0});
 e.register(id);
 const left=w.spawn({x:-5,z:0},0,.5),right=w.spawn({x:6,z:0},0,.5);
 e.threats=new Map([[left,{team:2,hp:10,damage:10,range:8}],[right,{team:3,hp:10,damage:10,range:8}]]);
 e.step(.05);
 const goal=w.motions.get(id)!.target!;
 expect(Math.abs(goal.z)).toBeGreaterThan(6);
 expect(Math.hypot(goal.x+5,goal.z)).toBeGreaterThan(5);
 expect(Math.hypot(goal.x-6,goal.z)).toBeGreaterThan(6);
 expect(w.segment({x:0,z:0},goal,.5)).toBe(true);
});
