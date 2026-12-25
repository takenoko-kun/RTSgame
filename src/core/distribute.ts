import type {Entity,Position,World} from './world';

type Disc=Position & {r:number};
const cellSize=8;
// A worker (diameter 1.6) can pass between parked units.
const gap=1.7;

// One-shot parking spaces for a command, not a formation maintained during travel.
export function distribute(world:World,ids:readonly Entity[],center:Position){
 const result=new Map<Entity,Position>();
 if(!ids.length||!Number.isFinite(center.x)||!Number.isFinite(center.z))return result;
 const selected=new Set(ids);
 for(const air of [false,true]){
  const groups=new Map<number,Entity[]>();
  for(const id of selected){
   if(world.flying.has(id)!==air||!world.positions.has(id))continue;
   const r=world.radii.get(id)!;
   if(!groups.has(r))groups.set(r,[]);
   groups.get(r)!.push(id);
  }
  if(!groups.size)continue;
  const cells=new Map<number,Map<number,Disc[]>>();
  function visit(p:Position,r:number,add:boolean){
   const x0=Math.floor((p.x-r)/cellSize),x1=Math.floor((p.x+r)/cellSize);
   const z0=Math.floor((p.z-r)/cellSize),z1=Math.floor((p.z+r)/cellSize);
   for(let x=x0;x<=x1;x++){
    if(add&&!cells.has(x))cells.set(x,new Map());
    const row=cells.get(x);if(!row)continue;
    for(let z=z0;z<=z1;z++){
     if(add){
      if(!row.has(z))row.set(z,[]);
      row.get(z)!.push({x:p.x,z:p.z,r});
     }else for(const q of row.get(z)??[]){
      if((p.x-q.x)**2+(p.z-q.z)**2<(r+q.r)**2-1e-8)return false;
     }
    }
   }
   return true;
  }
  for(const [id,p] of world.positions){
   if(selected.has(id)||world.flying.has(id)!==air)continue;
   visit(world.motions.get(id)?.target??p,world.radii.get(id)!,true);
  }
  world.withObstacleGrid(()=>{
   for(const [r,units] of [...groups].sort(([a],[b])=>a-b)){
    // A coarse grid can put the only large vehicle on the far side of the
    // group. Sample more finely and prefer the same side of walls as the click.
    const solo=units.length===1&&groups.size>1&&r>=2&&selected.size<=48;
    const onObstacle=solo&&!air&&!world.clear(center,.01);
    const slots:Position[]=[],spacing=solo?1:2*r+gap;
    let best:Position|undefined,score=Infinity;
    const vx=center.x-world.positions.get(units[0])!.x,vz=center.z-world.positions.get(units[0])!.z;
    const limit=world.limit-r-(air?0:.01);
    const cx=Math.max(-limit,Math.min(limit,center.x)),cz=Math.max(-limit,Math.min(limit,center.z));
    function offer(x:number,z:number){
     if(slots.length===units.length)return;
     const p={x:cx+x*spacing,z:cz+z*spacing};
     if(Math.abs(p.x)>limit||Math.abs(p.z)>limit||(!air&&!world.clear(p,r+.01))||!visit(p,r,false))return;
     if(solo){
      const start=world.positions.get(units[0])!;
      // Inside an obstacle, prefer an approach from the vehicle's side.
      const blocked=!air&&(onObstacle?!world.segment(start,p,r):!world.segment(center,p,0));
      const cost=Math.hypot(x,z)+(onObstacle ? .6 : .15)*Math.hypot(start.x-p.x,start.z-p.z)
       +(blocked?(onObstacle?12:4):0);
      if(cost<score){score=cost;best=p;}
     }else{slots.push(p);visit(p,r+gap,true);}
    }
    offer(0,0);
    // Cardinal positions before corners. Bound the search on impassable terrain.
    const rings=solo?Math.ceil(Math.sqrt(selected.size)*3)+6:Math.ceil(Math.sqrt(selected.size))*2+6;
    for(let n=1;n<=rings&&slots.length<units.length;n++){
     for(let k=0;k<2*n;k++){
      const i=k%2?-(k+1)/2:k/2;
      for(const v of [{x:i,z:-n},{x:-i,z:n},{x:-n,z:-i},{x:n,z:i}].sort((a,b)=>((a.x-b.x)*vx+(a.z-b.z)*vz)))offer(v.x,v.z);
     }
    }
    if(best){slots.push(best);visit(best,r+gap,true);}
    const pos=(id:Entity)=>world.positions.get(id)!;
    units.sort((a,b)=>pos(a).z-pos(b).z||pos(a).x-pos(b).x||a-b);
    slots.sort((a,b)=>a.z-b.z||a.x-b.x);
    for(let start=0;start<slots.length;){
     let end=start+1;
     while(end<slots.length&&slots[end].z===slots[start].z)end++;
     units.slice(start,end).sort((a,b)=>pos(a).x-pos(b).x).forEach((id,i)=>result.set(id,slots[start+i]));
     start=end;
    }
   }
  });
 }
 return result;
}
