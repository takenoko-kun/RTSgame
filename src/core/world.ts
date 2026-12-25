import {MinHeap} from './min-heap';
export type Entity = number;
export interface Position { x:number; z:number }
export interface Obstacle { x:number; z:number; halfX:number; halfZ:number }
// Only temporary passing points carry metadata. Older saves contain plain coordinates.
interface Waypoint extends Position {
 lane?:true;
 wait?:{other:Entity;dx:number;dz:number;time:number};
}
export interface Motion { speed:number; target:Position|null; path:Waypoint[] }
const OBSTACLE_INDEX_MIN=16;
const neighbors:readonly (readonly [number,number])[]=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const dist=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z);
export class World {
 private nextId=1;
 private obstacleStorage=new Map<number,Map<number,Obstacle[]>>();
 private obstacleSnapshot=new Map<Obstacle,readonly [number,number,number,number]>();
 private obstacleValid=false;
 private obstacleSeen=new Set<Obstacle>();
 private obstacleOrder:Obstacle[]=[];
 private obstacleGrid:Map<number,Map<number,Obstacle[]>>|null=null;
 private bounds(o:Obstacle):readonly [number,number,number,number]{return [Math.floor((o.x-o.halfX)/16),Math.floor((o.x+o.halfX)/16),Math.floor((o.z-o.halfZ)/16),Math.floor((o.z+o.halfZ)/16)];}
 private changeCells(o:Obstacle,add:boolean,bounds=this.bounds(o)){
  const [x0,x1,z0,z1]=bounds;
  if(![x0,x1,z0,z1].every(Number.isSafeInteger)||x1<x0||z1<z0||(x1-x0+1)*(z1-z0+1)>4096)return false;
  for(let x=x0;x<=x1;x++){let row=this.obstacleStorage.get(x);if(!row){if(!add)continue;row=new Map();this.obstacleStorage.set(x,row);}for(let z=z0;z<=z1;z++){let bucket=row.get(z);if(add){if(!bucket){bucket=[];row.set(z,bucket);}bucket.push(o);}else if(bucket){const i=bucket.indexOf(o);if(i>=0)bucket.splice(i,1);if(!bucket.length)row.delete(z);}}if(!row.size)this.obstacleStorage.delete(x);}
  return true;
 }
 invalidateObstacleGrid(){this.obstacleGrid=null;this.obstacleValid=false;}
 addObstacle(o:Obstacle){this.obstacleGrid=null;this.obstacles.push(o);if(this.obstacleValid&&!this.obstacleSnapshot.has(o)){const key=this.bounds(o);this.obstacleValid=this.changeCells(o,true,key);if(this.obstacleValid)this.obstacleSnapshot.set(o,key);}}
 removeObstacle(o:Obstacle){const i=this.obstacles.indexOf(o);if(i<0)return false;this.obstacleGrid=null;this.obstacles.splice(i,1);if(this.obstacleValid&&!this.obstacles.includes(o)){const key=this.obstacleSnapshot.get(o);if(key!==undefined)this.changeCells(o,false,key);this.obstacleSnapshot.delete(o);}return true;}
 replanBlockedRoutes(){this.withObstacleGrid(()=>{for(const [id,m] of this.motions){if(!m.target||this.flying.has(id))continue;let from=this.positions.get(id);if(!from)continue;const r=this.radii.get(id)??0;for(const to of m.path){if(!this.segment(from,to,r)){this.move(id,m.target);break;}from=to;}}});}
 replanRoutes(){this.withObstacleGrid(()=>{for(const [id,m] of this.motions)if(m.target)this.move(id,m.target);});}
 // Validate public-array mutations at each outer batch; only changed cells are updated.
 withObstacleGrid<T>(run:()=>T):T {
  if(this.obstacleGrid||this.obstacles.length<OBSTACLE_INDEX_MIN)return run();
  if(!this.obstacleValid){this.obstacleStorage.clear();this.obstacleSnapshot.clear();this.obstacleOrder=[];}
  const current=this.obstacleSeen;current.clear();
  let sameOrder=this.obstacleValid&&this.obstacleOrder.length===this.obstacles.length;
  if(sameOrder)for(let i=0;i<this.obstacles.length;i++){const o=this.obstacles[i];if(this.obstacleOrder[i]!==o){sameOrder=false;break;}}
  if(!sameOrder){for(const o of this.obstacles)current.add(o);
  for(const [o,key] of this.obstacleSnapshot)if(!current.has(o)){this.changeCells(o,false,key);this.obstacleSnapshot.delete(o);}}
  for(const o of sameOrder?this.obstacles:current){const old=this.obstacleSnapshot.get(o);if(old&&old[0]===Math.floor((o.x-o.halfX)/16)&&old[1]===Math.floor((o.x+o.halfX)/16)&&old[2]===Math.floor((o.z-o.halfZ)/16)&&old[3]===Math.floor((o.z+o.halfZ)/16))continue;const key=this.bounds(o);if(old!==undefined)this.changeCells(o,false,old);if(!this.changeCells(o,true,key)){this.obstacleValid=false;current.clear();return run();}this.obstacleSnapshot.set(o,key);}
  if(!sameOrder){this.obstacleOrder.length=this.obstacles.length;for(let i=0;i<this.obstacles.length;i++)this.obstacleOrder[i]=this.obstacles[i];}current.clear();this.obstacleValid=true;this.obstacleGrid=this.obstacleStorage;try{return run();}finally{this.obstacleGrid=null;}
 }
 private *obstaclesNear(minX:number,maxX:number,minZ:number,maxZ:number):Iterable<Obstacle>{
  const grid=this.obstacleGrid,x0=Math.floor(minX/16),x1=Math.floor(maxX/16),z0=Math.floor(minZ/16),z1=Math.floor(maxZ/16);
  if(!grid||![x0,x1,z0,z1].every(Number.isSafeInteger)||(x1-x0+1)*(z1-z0+1)>this.obstacles.length){yield* this.obstacles;return;}
  if(x0===x1&&z0===z1){yield* grid.get(x0)?.get(z0)??[];return;}
  for(let x=x0;x<=x1;x++){const row=grid.get(x);if(!row)continue;for(let z=z0;z<=z1;z++)for(const o of row.get(z)??[]){const bounds=this.obstacleSnapshot.get(o)!;if(x===Math.max(x0,bounds[0])&&z===Math.max(z0,bounds[2]))yield o;}}
 }
 private buckets=new Map<number,Map<number,Set<Entity>>>();private airBuckets=new Map<number,Map<number,Set<Entity>>>();private cells=new Map<Entity,{x:number;z:number;air:boolean}>();private indexed=false;private maxRadius=0;private maxAirRadius=0;private cellSize=8;private bucketPool:Set<Entity>[]=[];private unitRowPool:Map<number,Set<Entity>>[]=[];
 private unindex(id:Entity){const old=this.cells.get(id);if(!old)return;const buckets=old.air?this.airBuckets:this.buckets;const row=buckets.get(old.x),b=row?.get(old.z);b?.delete(id);if(b&&!b.size){row!.delete(old.z);this.bucketPool.push(b);if(!row!.size){buckets.delete(old.x);this.unitRowPool.push(row!);}}this.cells.delete(id);}
 private index(id:Entity,p:Position){const x=Math.floor(p.x/this.cellSize),z=Math.floor(p.z/this.cellSize),old=this.cells.get(id),air=this.flying.has(id),buckets=air?this.airBuckets:this.buckets;if(old?.x===x&&old.z===z&&old.air===air)return;if(old)this.unindex(id);let row=buckets.get(x);if(!row){row=this.unitRowPool.pop()??new Map();buckets.set(x,row);}let b=row.get(z);if(!b){b=this.bucketPool.pop()??new Set<Entity>();row.set(z,b);}b.add(id);this.cells.set(id,{x,z,air});}
 private *near(a:Position,b:Position,r:number,air:boolean):Iterable<Entity>{if(!this.indexed){yield* this.positions.keys();return;}const buckets=air?this.airBuckets:this.buckets;const pad=r+(air?this.maxAirRadius:this.maxRadius),minX=Math.floor((Math.min(a.x,b.x)-pad)/this.cellSize),maxX=Math.floor((Math.max(a.x,b.x)+pad)/this.cellSize),minZ=Math.floor((Math.min(a.z,b.z)-pad)/this.cellSize),maxZ=Math.floor((Math.max(a.z,b.z)+pad)/this.cellSize);for(let x=minX;x<=maxX;x++){const row=buckets.get(x);if(!row)continue;for(let z=minZ;z<=maxZ;z++){const bucket=row.get(z);if(bucket)yield* bucket;}}}

 readonly positions=new Map<Entity,Position>();
 readonly motions=new Map<Entity,Motion>();
 readonly radii=new Map<Entity,number>();readonly flying=new Set<Entity>();
 constructor(readonly obstacles:Obstacle[]=[],readonly limit=50){}
 spawn(position:Position,speed:number,radius=0,flying=false):Entity {
  if(!Number.isFinite(position.x)||!Number.isFinite(position.z)||!Number.isFinite(speed)||speed<0||!Number.isFinite(radius)||radius<0||!(flying?Math.abs(position.x)<=this.limit-radius&&Math.abs(position.z)<=this.limit-radius:this.clear(position,radius)))throw new Error("Invalid unit");
  for(const [id,p] of this.positions){if(this.flying.has(id)!==flying)continue;const sum=radius+this.radii.get(id)!,dx=p.x-position.x,dz=p.z-position.z;if(Math.abs(dx)<sum&&Math.abs(dz)<sum&&dx*dx+dz*dz<sum*sum)throw new Error("Occupied spawn");}
  const id=this.nextId++;this.positions.set(id,{...position});this.motions.set(id,{speed,target:null,path:[]});this.radii.set(id,radius);if(flying)this.flying.add(id);return id;
 }
 restore(positions:Map<Entity,Position>,motions:Map<Entity,Motion>,radii:Map<Entity,number>,nextId?:number){const copy=structuredClone({positions,motions,radii});let max=0;for(const [id,p] of copy.positions){const m=copy.motions.get(id),r=copy.radii.get(id);if(!Number.isSafeInteger(id)||id<=0||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!m||!Number.isFinite(m.speed)||r===undefined||!Number.isFinite(r)||r<0)throw Error('Invalid saved entity');max=Math.max(max,id);}this.positions.clear();this.motions.clear();this.radii.clear();for(const [id,p] of copy.positions){this.positions.set(id,p);this.motions.set(id,copy.motions.get(id)!);this.radii.set(id,copy.radii.get(id)!);}this.nextId=Math.max(max+1,nextId??1);}
 get nextEntityId(){return this.nextId;}
 remove(id:Entity){this.unindex(id);this.positions.delete(id);this.motions.delete(id);this.radii.delete(id);this.flying.delete(id);}
 clear(p:Position,r:number):boolean {
  if(Math.abs(p.x)>this.limit-r||Math.abs(p.z)>this.limit-r)return false;for(const o of this.obstaclesNear(p.x-r,p.x+r,p.z-r,p.z+r))if(Math.abs(p.x-o.x)<o.halfX+r&&Math.abs(p.z-o.z)<o.halfZ+r)return false;return true;
 }
 segment(a:Position,b:Position,r:number):boolean {
  if(Math.abs(a.x)>this.limit-r||Math.abs(a.z)>this.limit-r||Math.abs(b.x)>this.limit-r||Math.abs(b.z)>this.limit-r)return false;
  const minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),minZ=Math.min(a.z,b.z),maxZ=Math.max(a.z,b.z),dx=b.x-a.x,dz=b.z-a.z;
  for(const o of this.obstacleGrid?this.obstaclesNear(minX-r,maxX+r,minZ-r,maxZ+r):this.obstacles){
   if(maxX<o.x-o.halfX-r||minX>o.x+o.halfX+r||maxZ<o.z-o.halfZ-r||minZ>o.z+o.halfZ+r)continue;
   let lo=0,hi=1;
   if(Math.abs(dx)<1e-10){if(a.x<o.x-o.halfX-r||a.x>o.x+o.halfX+r)continue;}else{const t1=(o.x-o.halfX-r-a.x)/dx,t2=(o.x+o.halfX+r-a.x)/dx;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)continue;}
   if(Math.abs(dz)<1e-10){if(a.z<o.z-o.halfZ-r||a.z>o.z+o.halfZ+r)continue;}else{const t1=(o.z-o.halfZ-r-a.z)/dz,t2=(o.z+o.halfZ+r-a.z)/dz;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));}
   if(lo<=hi)return false;
  }return true;
 }
 route(start:Position,goal:Position,r:number):Position[]|null {if(this.segment(start,goal,r))return [{...goal}];return this.withObstacleGrid(()=>{
   const path=this.routeIndexed(start,goal,r);
   if(path||!this.clear(start,r)||!this.clear(goal,r))return path;
   // The regular 2 m grid can miss a traversable lane between buildings.
   return this.routeIndexed(start,goal,r,.5)??this.routeIndexed(start,goal,r,-.5);
  });}
 private routeIndexed(start:Position,goal:Position,r:number,shift=0):Position[]|null {
  if(!this.clear(start,r)||!this.clear(goal,r))return null;
  const size=2,span=2*Math.ceil(this.limit/size)+5,offset=Math.ceil(this.limit/size)+2;
  const numeric=Number.isSafeInteger(span*span)&&span>0;
  const key=(p:Position):number|string=>numeric?(p.x/size+offset)*span+(p.z/size+offset):p.x+','+p.z;
  const origin={x:Math.round((start.x-shift)/size)*size+shift,z:Math.round((start.z-shift)/size)*size+shift};
  let sequence=0;const open=new MinHeap<{key:number|string,p:Position,g:number,f:number,seq:number}>((a,b)=>a.f-b.f||a.seq-b.seq);
  const records=new Map<number|string,{p:Position;g:number;parent?:number|string}>();
  const blocked=this.obstacleGrid?new Set<number|string>():null;
  const maxBlocked=4096;
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
   const p={x:origin.x+x*size,z:origin.z+z*size};if(!this.segment(start,p,r))continue;
   const k=key(p),g=dist(start,p);open.push({key:k,p,g,f:g+dist(p,goal),seq:sequence++});records.set(k,{p,g});
  }
  // Bound failed searches on large maps, allowing longer routes a larger budget.
  const budget=shift?2048:Math.max(8192,Math.ceil(dist(start,goal)/size)*16);
  while(open.size){
   if(records.size>budget)return null;
   const node=open.pop()!;const best=node.key;if(node.g!==records.get(best)?.g)continue;
   if(this.segment(node.p,goal,r)){const path=[{...goal}];let k:number|string|undefined=best;while(k!==undefined){const record:{p:Position;g:number;parent?:number|string}=records.get(k)!;path.push(record.p);k=record.parent;}return path.reverse();}
   for(const [dx,dz] of neighbors){
    const g=node.g+(dx&&dz?Math.SQRT2*size:size);
    const x=node.p.x+dx*size,z=node.p.z+dz*size;
    if(Math.abs(x)>this.limit-r||Math.abs(z)>this.limit-r)continue;
    const k=numeric?Number(best)+dx*span+dz:x+','+z;const record=records.get(k);if(g>=(record?.g??Infinity)||blocked?.has(k))continue;
    const p={x,z};if(!this.segment(node.p,p,r)){if(blocked&&blocked.size<maxBlocked&&!record&&!this.clear(p,r))blocked.add(k);continue;}
    records.set(k,{p,g,parent:best});open.push({key:k,p,g,f:g+dist(p,goal),seq:sequence++});
   }
  }return null;
 }
 planMove(id:Entity,target:Position,preferForward=false):Position[]|null{
  const p=this.positions.get(id),r=this.radii.get(id);
  if(!p||r===undefined||!Number.isFinite(target.x)||!Number.isFinite(target.z))return null;
  if(this.flying.has(id))return Math.abs(target.x)<=this.limit-r&&Math.abs(target.z)<=this.limit-r?[{...target}]:null;
  const path=this.route(p,target,r);
  if(!preferForward||!path||path.length<2)return path;
  // A 2 m grid waypoint can point away from a short click around a corner.
  // Try the actual padded corner only when the route would start backwards.
  const dx=target.x-p.x,dz=target.z-p.z;
  const first=path.find(q=>q.x!==p.x||q.z!==p.z);
  if(!first||!dx||!dz||((first.x-p.x)*dx>=0&&(first.z-p.z)*dz>=0))return path;
  const left=Math.min(p.x,target.x),right=Math.max(p.x,target.x);
  const top=Math.min(p.z,target.z),bottom=Math.max(p.z,target.z);
  for(const o of this.obstaclesNear(left-r,right+r,top-r,bottom+r)){
   for(const sign of [-1,1]){
    const x=o.x+sign*Math.sign(dx)*(o.halfX+r+.01);
    const z=o.z-sign*Math.sign(dz)*(o.halfZ+r+.01);
    if(x<left||x>right||z<top||z>bottom)continue;
    const corner={x,z};
    if(this.canStepTo(id,corner)&&this.segment(corner,target,r))return [corner,{...target}];
   }
  }
  return path;
 }
 move(id:Entity,target:Position):void {
  const m=this.motions.get(id);
  if(!m||!Number.isFinite(target.x)||!Number.isFinite(target.z))return;
  const path=this.planMove(id,target);
  m.path=path??[];m.target=path?{...target}:null;
 }
 // Called only on blocked steps, so normal movement keeps its fast path.
 expeditionOrder?:(id:Entity)=>boolean;
 private readonly traffic=new WeakMap<Motion,{target:Position;hits:number;retry:number;misses:number}>();
 private searches=0;
 private nodesLeft=0;
 // Only run after repeated contacts. Search a small patch of the current unit grid,
 // then rejoin the original path; all new segments still use swept collision checks.
 private bypass(id:Entity,m:Motion,start:Position){
  if(!m.target)return;
  let watch=this.traffic.get(m);
  if(!watch||watch.target!==m.target){
   watch={target:m.target,hits:0,retry:4,misses:0};
   this.traffic.set(m,watch);
  }
  if(++watch.hits<watch.retry||!this.searches||this.nodesLeft<220)return;
  watch.hits=0;watch.retry=20;
  let goal=m.target,range=dist(start,goal);
  let suffix:Position[]=[];
  if(range>48){
   // Rejoin a distant route locally. Avoid scanning all the cells up to the destination.
   const next=m.path[0],d=dist(start,next);
   if(d>20){
    goal={x:start.x+(next.x-start.x)*20/d,z:start.z+(next.z-start.z)*20/d};
    suffix=m.path;
   }else{
    goal=next;suffix=m.path.slice(1);
   }
   range=dist(start,goal);
  }
  this.blocker=undefined;
  if(!this.free(id,goal,goal)){
   // If both destinations are inside moving vehicles, no route can end
   // there yet. Let one vehicle clear the other's path before retrying.
   const blocker=this.blocker,other=blocker===undefined?undefined:this.motions.get(blocker);
   if(blocker===undefined||!other?.target||range>16)return;
   const q=this.positions.get(blocker)!,r=this.radii.get(id)!;
   const spacing=r+this.radii.get(blocker)!;
   const d=dist(q,start);
   if(d<1e-6||d>spacing+1||dist(other.target,start)>spacing*2)return;
   const dx=(start.x-q.x)/d,dz=(start.z-q.z)/d;
   const side=Math.min(6,spacing+.4);
   for(const sign of [1,-1]){
    const p={x:start.x+dx*.5+dz*side*sign,z:start.z+dz*.5-dx*side*sign};
    if(!this.free(id,start,p))continue;
    if(!this.flying.has(id)&&!this.segment(p,m.path[0],r))continue;
    m.path.unshift({...p,lane:true});return;
   }
   return;
  }
  this.searches--;
  type Node={p:Position;cost:number;score:number;parent?:Node};
  const open=new MinHeap<Node>((a,b)=>a.score-b.score);
  const seen=new Set<number>();
  open.push({p:start,cost:0,score:range});
  const scale=Math.min(1.5,Math.max(.75,this.radii.get(id)!));
  const key=(p:Position)=>Math.round((p.x-start.x)/scale)*512+Math.round((p.z-start.z)/scale);
  // Share a per-step budget. A unit cut off by parked vehicles sometimes
  // needs to go around the entire building, not just the last corner.
  // A longer move may need to go all the way around a line of parked
  // units. Expand only after the first two local searches have failed.
  const maxNodes=range>20&&watch.misses<2?220:640;
  while(open.size&&this.nodesLeft>0&&seen.size<maxNodes){
   const a=open.pop()!;
   if(seen.has(key(a.p)))continue;
   seen.add(key(a.p));this.nodesLeft--;
   if(this.free(id,a.p,goal)){
    const path=[{...goal}];
    let walk=a;
    while(walk.parent){
     if(!this.free(id,walk.parent.p,path[0]))path.unshift(walk.p);
     walk=walk.parent;
    }
    m.path=path.concat(suffix);watch.retry=5;watch.misses=0;
    return;
   }
   for(const [i,j] of neighbors){
    const p={x:a.p.x+i*scale,z:a.p.z+j*scale};
    if(seen.has(key(p))||!this.free(id,a.p,p))continue;
    const cost=a.cost+(i&&j?Math.SQRT2:1)*scale;
    open.push({p,cost,score:cost+dist(p,goal),parent:a});
   }
  }
  watch.misses++;
 }
 // Prepare the passing side before opposing columns make contact. The lane
 // exists only on the current path; it never changes the requested endpoint.
 private readonly checked=new WeakMap<Motion,Position>();
 // At a one-vehicle bottleneck the lower ID pulls into an open shoulder.
 // Waiting belongs to this one waypoint, so new orders cancel it immediately.
 private yieldAtMouth(id:Entity,m:Motion,p:Position,other:Entity,dx:number,dz:number,first:number){
  if(id>=other)return;
  const radius=this.radii.get(id)!,width=radius+this.radii.get(other)!+.3;
  const step=Math.max(.4,radius*.5);
  for(let t=Math.min(first,4*radius);t>=-2*radius;t-=step){
   const join={x:p.x+t*dx,z:p.z+t*dz};
   for(const sign of [1,-1]){
    const bay={x:join.x-sign*width*dz,z:join.z+sign*width*dx};
    if(!this.free(id,p,bay)||!this.segment(bay,join,radius)||!this.segment(join,m.target!,radius))continue;
    const time=Math.min(12,2+dist(p,this.positions.get(other)!)/this.motions.get(other)!.speed);
    m.path.unshift({...bay,lane:true},{...join,lane:true,wait:{other,dx,dz,time}});
    return;
   }
  }
 }
 private preparePass(id:Entity,m:Motion,p:Position){
  const goal=m.target!;
  this.checked.set(m,goal);
  if(m.path.length!==1||!m.speed)return;
  const r=this.radii.get(id)!,length=dist(p,goal);
  // Reserve broad lanes only for crossings with enough room to merge back.
  if(r<=0||length<12*r||length>64)return;
  const dx=(goal.x-p.x)/length,dz=(goal.z-p.z)/length;
  const air=this.flying.has(id);
  let first=Infinity,last=-Infinity,left=0,right=0;
  let oncoming:Entity|undefined,nearest=Infinity;
  const width=Math.min(24,20*r);
  let scanned=0;
  for(const other of this.near(p,goal,width,air)){
   if(++scanned>96)return;
   if(other===id)continue;
   const om=this.motions.get(other);
   if(!om?.target||!om.speed)continue;
   const q=this.positions.get(other)!;
   const x=q.x-p.x,z=q.z-p.z,along=x*dx+z*dz,across=z*dx-x*dz;
   if(along<=0||Math.abs(across)>width)continue;
   const ux=om.target.x-q.x,uz=om.target.z-q.z;
   const run=-(ux*dx+uz*dz);
   if(run<12*this.radii.get(other)!||Math.abs(uz*dx-ux*dz)>.12*run)continue;
   const meeting=along*m.speed/(m.speed+om.speed);
   const pad=Math.max(r,this.radii.get(other)!)+.12;
   if(meeting<pad||meeting+pad>=length||along-meeting+pad>=run)continue;
   if(Math.abs(across)<r+this.radii.get(other)!&&along<nearest){
    nearest=along;oncoming=other;
   }
   first=Math.min(first,meeting-pad);last=Math.max(last,meeting+pad);
   left=Math.min(left,across-pad);right=Math.max(right,across+pad);
  }
  if(oncoming===undefined)return;
  const offset=(right-left)*.5;
  const onLane=(t:number)=>({x:p.x+dx*t-dz*offset,z:p.z+dz*t+dx*offset});
  const a=onLane(first),b=onLane(last);
  if(!air&&(!this.segment(p,a,r)||!this.segment(a,b,r)||!this.segment(b,goal,r))){
   this.yieldAtMouth(id,m,p,oncoming,dx,dz,first);return;
  }
  if(air&&[a,b].some(q=>Math.max(Math.abs(q.x),Math.abs(q.z))>this.limit-r))return;
  m.path.unshift({...a,lane:true},{...b,lane:true});
 }
 private blocker?:Entity;
 private slide(id:Entity,p:Position,q:Position,goal:Position,dx:number,dz:number,step:number){
   const radius=this.radii.get(id)!;
   const side=Math.min(step,.2);
   if(this.expeditionOrder?.(id)){
    // Base assaults can reverse out of a packed squad even when the target is occupied.
    for(let i=0;i<3;i++){
     const forward=(1-i)*Math.SQRT1_2,across=i===1?1:Math.SQRT1_2;
     for(let sign=1;sign>=-1;sign-=2){
      q.x=p.x+(dx*forward-dz*across*sign)*side;
      q.z=p.z+(dz*forward+dx*across*sign)*side;
      if(!this.free(id,p,q)||(!this.flying.has(id)&&!this.segment(q,goal,radius)))continue;
      p.x=q.x;p.z=q.z;this.index(id,p);return;
     }
    }
    return;
   }
   const other=this.blocker!==undefined?this.positions.get(this.blocker):undefined;
   if(!other)return;
   // Follow the contact tangent that still advances along the route. For a head-on
   // meeting both units choose the same relative side, hence opposite world sides.
   const x=p.x-other.x,z=p.z-other.z,d=Math.hypot(x,z);
   if(!d)return;
   const sign=dx*z-dz*x<0?-1:1;
   q.x=p.x+sign*z/d*side;
   q.z=p.z-sign*x/d*side;
   if(!this.free(id,p,q)||(!this.flying.has(id)&&!this.segment(q,goal,radius)))return;
   p.x=q.x;p.z=q.z;this.index(id,p);
 }
 canStepTo(id:Entity,goal:Position){const p=this.positions.get(id);return !!p&&this.free(id,p,goal);}
 private free(id:Entity,a:Position,b:Position):boolean {
  const r=this.radii.get(id)!,flying=this.flying.has(id);if(flying?Math.abs(b.x)>this.limit-r||Math.abs(b.z)>this.limit-r:!this.segment(a,b,r))return false;
  const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz,invLen=len?1/len:0,minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),minZ=Math.min(a.z,b.z),maxZ=Math.max(a.z,b.z);
  for(const other of this.near(a,b,r,flying)){if(other===id||(!this.indexed&&this.flying.has(other)!==flying))continue;const limit=r+this.radii.get(other)!-1e-8;if(limit<=0)continue;const p=this.positions.get(other)!;if(p.x<=minX-limit||p.x>=maxX+limit||p.z<=minZ-limit||p.z>=maxZ+limit)continue;const dot=(p.x-a.x)*dx+(p.z-a.z)*dz;const t=dot<=0||!len?0:dot>=len?1:dot*invLen;
   const sx=a.x+dx*t-p.x,sz=a.z+dz*t-p.z;if(sx*sx+sz*sz<limit*limit){this.blocker=other;return false;}
  }return true;
 }
 step(dt:number):void {
  if(!Number.isFinite(dt)||dt<=0)return;
  this.searches=3;this.nodesLeft=640;
  let active=false,groundActive=false;for(const [id,m] of this.motions)if(m.target){active=true;if(!this.flying.has(id)){groundActive=true;break;}}if(!active)return;
  for(const id of this.cells.keys())if(!this.positions.has(id))this.unindex(id);this.maxRadius=0;this.maxAirRadius=0;for(const [id,p] of this.positions){this.index(id,p);const r=this.radii.get(id)??0;if(this.flying.has(id))this.maxAirRadius=Math.max(this.maxAirRadius,r);else this.maxRadius=Math.max(this.maxRadius,r);}this.indexed=true;
  try{const next:Position={x:0,z:0},q:Position={x:0,z:0};const advance=()=>{
   let budget=128;
   for(const [id,m] of this.motions){
    if(!m.target||this.checked.get(m)===m.target)continue;
    const p=this.positions.get(id);
    if(p)this.preparePass(id,m,p);
    if(!--budget)break;
   }
   for(const [id,m] of this.motions){if(!m.target)continue;const p=this.positions.get(id);if(!p)continue;let travel=m.speed*dt;
   while(m.path.length&&travel>0){const goal=m.path[0],d=dist(p,goal);if(d<1e-8){m.path.shift();continue;}
    const wait=goal.wait;
    if(wait){
     const other=this.positions.get(wait.other);
     wait.time-=dt;
     if(other&&wait.time>0&&this.motions.get(wait.other)?.target&&
        (other.x-goal.x)*wait.dx+(other.z-goal.z)*wait.dz>-(this.radii.get(id)!+this.radii.get(wait.other)!))break;
     delete goal.wait;
    }
    const step=Math.min(travel,d),inv=1/d,dx=(goal.x-p.x)*inv,dz=(goal.z-p.z)*inv;
    next.x=p.x+dx*step;next.z=p.z+dz*step;
    if(m.path.length>1&&!goal.lane&&d<2.5&&dist(p,m.path[1])<40&&this.free(id,p,m.path[1])){m.path.shift();continue;}
    this.blocker=undefined;
    if(this.free(id,p,next)){p.x=next.x;p.z=next.z;this.index(id,p);travel-=step;if(step>=d-1e-8)m.path.shift();}
    else {this.slide(id,p,q,goal,dx,dz,step);this.bypass(id,m,p);break;}
   }
   if(!m.path.length)m.target=null;
  }};if(groundActive)this.withObstacleGrid(advance);else advance();}finally{this.indexed=false;if(this.bucketPool.length>this.positions.size+128)this.bucketPool.length=this.positions.size+128;if(this.unitRowPool.length>128)this.unitRowPool.length=128;}
 }
}
