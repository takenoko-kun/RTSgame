import type {Deposit} from './economy';
import type {Obstacle,Position} from './world';
import type {Chunk} from './chunks';

// Keep the central build area and the east-west travel lane open.
export const landmarks=[
 {kind:'ridge',name:'苔むした岩壁',x:0,z:-22,halfX:4,halfZ:1.2},
 {kind:'mesa',name:'赤砂岩の崖',x:26,z:7,halfX:1.8,halfZ:3},
 {kind:'grove',name:'針葉樹の森',x:-26,z:5,halfX:1.8,halfZ:2.4}
] as const;
export type Landmark=typeof landmarks[number];
// One miner on each of two distinct sites per resource.
export const startingJobs=[4,1,7,2,9,3] as const;
export const startingStock={mineral:250,energy:120,rare:20,components:0};

export function startingDeposits():Deposit[]{
 // The starting workers and legacy save files refer to the first three IDs.
 return [
  {id:1,kind:'mineral',position:{x:-9,z:-9},remaining:1000,renewable:false},
  {id:2,kind:'energy',position:{x:10,z:10},remaining:0,renewable:true},
  {id:3,kind:'rare',position:{x:11,z:-14},remaining:400,renewable:false},
  {id:4,kind:'mineral',position:{x:-14,z:1},remaining:800,renewable:false},
  {id:5,kind:'mineral',position:{x:14,z:-6},remaining:800,renewable:false},
  {id:6,kind:'mineral',position:{x:-9,z:11},remaining:800,renewable:false},
  {id:7,kind:'energy',position:{x:-15,z:-10},remaining:0,renewable:true},
  {id:8,kind:'energy',position:{x:16,z:5},remaining:0,renewable:true},
  {id:9,kind:'rare',position:{x:-17,z:11},remaining:400,renewable:false}
 ];
}

export function outsideOpening(p:Position){
 return Math.max(Math.abs(p.x),Math.abs(p.z))>24&&
  !landmarks.some(o=>Math.abs(p.x-o.x)<o.halfX+2&&Math.abs(p.z-o.z)<o.halfZ+2);
}
export function chunkDeposit(id:number,d:Chunk['deposits'][number]):Deposit{
 return {id,kind:d.kind,position:{x:d.x,z:d.z},remaining:d.amount,renewable:d.kind==='energy'};
}

// New scenery must never land on a building, a vehicle or a saved route.
// Persist the subset so a missing obstacle won't reappear after a unit moves.
export function legacyLandmarks(sites:Obstacle[],deposits:Deposit[],positions:Map<number,Position>,
 radii:Map<number,number>,motions:Map<number,{target:Position|null;path:Position[]}>){
 return landmarks.filter(o=>{
  const overlaps=(p:Position,r:number)=>Math.abs(p.x-o.x)<o.halfX+r&&Math.abs(p.z-o.z)<o.halfZ+r;
  if(sites.some(b=>Math.abs(b.x-o.x)<b.halfX+o.halfX&&Math.abs(b.z-o.z)<b.halfZ+o.halfZ)
   ||deposits.some(d=>overlaps(d.position,2)))return false;
  for(const [id,p] of positions){
   const r=radii.get(id)!,m=motions.get(id);
   if(overlaps(p,r)||m?.target&&overlaps(m.target,r)||m?.path.some(q=>overlaps(q,r)))return false;
  }
  return true;
 });
}

// Add only missing locations, including already discovered chunks in the
// former 100 m exclusion square. Never overwrite mined quantities or IDs.
export function expandLegacyDeposits(deposits:Deposit[],sites:Obstacle[],chunks:Chunk[]){
 let id=deposits.reduce((max,d)=>Math.max(max,d.id),0);
 function add(d:Deposit){
  const p=d.position;
  if(sites.some(o=>Math.abs(o.x-p.x)<o.halfX+2&&Math.abs(o.z-p.z)<o.halfZ+2)
   ||deposits.some(other=>Math.hypot(other.position.x-p.x,other.position.z-p.z)<4))return;
  deposits.push({...d,id:++id});
 }
 for(const d of startingDeposits().slice(3))add(d);
 for(const c of chunks)for(const d of c.deposits){
  if(outsideOpening(d)&&Math.max(Math.abs(d.x),Math.abs(d.z))<=50)add(chunkDeposit(0,d));
 }
}
