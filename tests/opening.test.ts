import {expect,it} from 'vitest';
import {Chunks} from '../src/core/chunks';
import {distribute} from '../src/core/distribute';
import {Economy} from '../src/core/economy';
import {Fog} from '../src/core/fog';
import {landmarks,startingDeposits,expandLegacyDeposits,legacyLandmarks,startingJobs,startingStock} from '../src/core/opening';
import {World} from '../src/core/world';
import {stats,type Kind} from '../src/render/machines';

const hq={x:0,z:8,halfX:3.9,halfZ:3.9};
const base=()=>new World([...landmarks,hq],10000);
function spawn(w:World,k:Kind,x:number,z:number){
 const {speed,radius}=stats[k];
 return w.spawn({x,z},speed,radius);
}

it('keeps all nine deposits visible and reachable at the start and delivers each kind',()=>{
 const fog=new Fog(),deposits=startingDeposits();
 fog.update([{position:hq,radius:20},...[-8,-6,0,7].map(x=>({position:{x,z:-5},radius:14}))]);
 expect(deposits.map(d=>d.id)).toEqual([1,2,3,4,5,6,7,8,9]);
 expect(deposits.filter(d=>d.renewable)).toHaveLength(3);
 expect(deposits.filter(d=>d.kind==='mineral').reduce((sum,d)=>sum+d.remaining,0)).toBe(3400);
 expect(deposits.filter(d=>d.kind==='rare').reduce((sum,d)=>sum+d.remaining,0)).toBe(800);
 for(const d of deposits){
  const w=base(),economy=new Economy(w,[d],{x:0,z:2});
  Object.assign(economy.stock,startingStock);
  expect(fog.state(d.position.x,d.position.z)).toBe(2);
  expect(w.clear(d.position,2)).toBe(true);
  const id=spawn(w,'worker',0,1);
  economy.register(id);economy.assign(id,d.id);
  for(let i=0;i<900&&economy.stock[d.kind]===startingStock[d.kind];i++){
   w.step(1/30);economy.step(1/30);
  }
  expect(economy.stock[d.kind]).toBe(startingStock[d.kind]+10);
 }
});

it('leaves both sides of HQ and the former northern barrier open to large vehicles',()=>{
 const w=base();
 for(const x of [-16,15])expect(w.segment({x,z:-14},{x,z:18},stats.commander.radius)).toBe(true);
 expect(w.segment({x:-19,z:-13},{x:19,z:-13},stats.commander.radius)).toBe(true);
});

it('upgrades existing games without re-filling depleted ore, replacing remote IDs or covering a building',()=>{
 const sites=[{x:-14,z:1,halfX:2,halfZ:2}];
 const remote={id:4,kind:'mineral' as const,remaining:115,renewable:false,position:{x:55,z:6}};
 const ds=startingDeposits().slice(0,3);
 ds[0].remaining=0;ds[2].remaining=83;ds.push(remote);
 const chunks=new Chunks(20261220);
 const known=[chunks.generate(-1,-1),chunks.generate(0,0)];
 expandLegacyDeposits(ds,sites,known);
 expect(ds[0].remaining).toBe(0);expect(ds[2].remaining).toBe(83);
 expect(ds.find(d=>d.id===4)).toBe(remote);
 expect(ds.some(d=>d.position.x===-14&&d.position.z===1)).toBe(false);
 expect(ds.some(d=>d.position.x===-35&&d.position.z===-23)).toBe(true);
 expect(new Set(ds.map(d=>d.id)).size).toBe(ds.length);
 const count=ds.length;
 expandLegacyDeposits(ds,sites,known);
 expect(ds.length).toBe(count);
});

it('omits relocated scenery over a saved structure, unit or destination',()=>{
 const w=new World();
 const id=spawn(w,'commander',-26,5);
 w.move(id,{x:0,z:-22});
 expect(legacyLandmarks([{x:26,z:7,halfX:1,halfZ:1}],[],w.positions,w.radii,w.motions)).toHaveLength(0);
});

it.each([[-1,-7.6],[1,-7.6],[-1,-6.3],[1,-6.3]])('fits beside the commander without touching either unit (%i, %f)',(sign,z)=>{
 const w=base(),id=spawn(w,'heavy',sign*3.25,-8.1);
 spawn(w,'worker',sign*8,-10.1);spawn(w,'commander',sign*6.5,-3.63);
 const click={x:sign*7.85,z},goal=distribute(w,[id],click).get(id)!;
 if(z===-7.6)expect(goal).toEqual(click);
 else expect(Math.hypot(click.x-goal.x,click.z-goal.z)).toBeLessThan(.7);
 const m=w.motions.get(id)!,p=w.positions.get(id)!;
 m.target=goal;m.path=w.planMove(id,goal,true)!;
 let gap=Infinity;
 for(let i=0;i<150&&m.target;i++){
  w.step(1/30);
  for(const [other,q] of w.positions)if(other!==id)
   gap=Math.min(gap,Math.hypot(p.x-q.x,p.z-q.z)-w.radii.get(other)!-w.radii.get(id)!);
 }
 expect(gap).toBeGreaterThanOrEqual(-1e-7);
 expect(m.target).toBeNull();
 expect(sign*p.x).toBeGreaterThan(7.6);
});

it.each([[-2.1,-2.2],[0,-3.2]])('can follow a flank from contact towards (%f,%f)',(x,z)=>{
 const w=base(),spacing=stats.heavy.radius+stats.commander.radius;
 const id=spawn(w,'heavy',-spacing,0);
 spawn(w,'commander',0,0);
 const click={x,z},goal=distribute(w,[id],click).get(id)!;
 expect(goal).toBeDefined();
 w.move(id,goal);
 for(let i=0;i<120;i++)w.step(1/30);
 expect(w.motions.get(id)!.target).toBeNull();
 expect(w.positions.get(id)!.z).toBeLessThan(-2);
});

it('keeps the six starting workers delivering to HQ across all three resource types',()=>{
 const w=base(),deposits=startingDeposits();
 const economy=new Economy(w,deposits,{x:0,z:2});
 Object.assign(economy.stock,startingStock);
 const delivered=new Set<number>();
 economy.onDelivery=id=>{delivered.add(id);};
 for(const [i,d] of startingJobs.entries()){
  const id=spawn(w,'worker',-8+i*2.1,1);
  economy.register(id);
  economy.assign(id,d);
 }
 spawn(w,'light',-6,-5);spawn(w,'heavy',0,-5);spawn(w,'commander',7,-5);
 for(let i=0;i<1800;i++){w.step(1/30);economy.step(1/30);}
 expect(delivered.size).toBe(6);
 for(const kind of ['mineral','energy','rare'] as const)
  expect(economy.stock[kind]).toBeGreaterThan(startingStock[kind]);
});

it.each([[7,12],[6,11],[-12,-8],[20,-8],[-5,-15],[27,24],[-5,-27],[0,-22],[26,7],[-26,5]])(
 'moves the complete starting squad to (%i,%i) without leaving a vehicle stuck',(x,z)=>{
 const w=base();
 for(let i=0;i<6;i++)spawn(w,'worker',-8+i*2.1,1);
 spawn(w,'light',-6,-5);spawn(w,'heavy',0,-5);spawn(w,'commander',7,-5);
 const goals=distribute(w,[...w.positions.keys()],{x,z});
 expect(goals.size).toBe(9);
 for(const [id,p] of goals)w.move(id,p);
 for(let i=0;i<1350&&[...w.motions.values()].some(m=>m.target);i++)w.step(1/30);
 for(const [id,goal] of goals){
  const p=w.positions.get(id)!;
  expect(Math.hypot(goal.x-p.x,goal.z-p.z)).toBeLessThan(.001);
 }
});
