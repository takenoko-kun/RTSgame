import {World,type Entity,type Position} from './world';
export type Stance='escort'|'aggressive'|'defensive'|'hold'|'passive';
export type Armor='light'|'heavy'|'air'|'structure';
export type Weapon='kinetic'|'cannon'|'missile'|'shell';
const matchups={kinetic:{light:1.2,heavy:.7,air:0,structure:.8},cannon:{light:1,heavy:1.3,air:0,structure:1},missile:{light:1,heavy:.8,air:1.5,structure:.8},shell:{light:1.2,heavy:1,air:0,structure:1.5}};
export function matchup(w:Weapon='kinetic',a:Armor='light'){return matchups[w][a];}
export interface Shield {capacity:number;value:number;delay:number}
export function crystalShield(baseHp:number):Shield{return {capacity:baseHp*.5,value:baseHp*.5,delay:0};}
export function restoreShield(baseHp:number,s?:Shield):Shield{const fresh=crystalShield(baseHp);return s&&Number.isFinite(s.value)&&Number.isFinite(s.delay)?{...fresh,value:Math.max(0,Math.min(fresh.capacity,s.value)),delay:Math.max(0,Math.min(5,s.delay))}:fresh;}
interface Approach {order:Entity;via?:Position;last:Position;stuck:number}
export interface Fighter {approach?:Approach;shield?:Shield;team:number;hp:number;maxHp:number;damage:number;range:number;cooldown:number;remaining:number;projectileSpeed:number;artillery?:boolean;armor?:Armor;weapon?:Weapon}
export interface Shot {id:number;source:Entity;target:Entity;team:number;damage:number;speed:number;position:Position;arc?:{start:Position;end:Position;elapsed:number;duration:number};height?:number;weapon?:Weapon}
export class Combat {
 private armor(id:Entity):Armor{return this.world.flying.has(id)?'air':this.fighters.get(id)?.armor??'light';}
 private canHit(f:Fighter,id:Entity){return matchup(f.weapon,this.armor(id))>0;}
 readonly fighters=new Map<Entity,Fighter>();
 readonly shots=new Map<number,Shot>();
 private next=1;
 private grid=new Map<number,Map<number,Entity[]>>();private gridActive=false;private cellSize=16;private gridPool:Entity[][]=[];private rowPool:Map<number,Entity[]>[]=[];
 private rebuildGrid(){for(const row of this.grid.values()){for(const b of row.values()){b.length=0;this.gridPool.push(b);}row.clear();this.rowPool.push(row);}this.grid.clear();for(const id of this.fighters.keys()){const p=this.world.positions.get(id);if(!p)continue;const x=Math.floor(p.x/this.cellSize),z=Math.floor(p.z/this.cellSize);let row=this.grid.get(x);if(!row){row=this.rowPool.pop()??new Map();this.grid.set(x,row);}const b=row.get(z);if(b)b.push(id);else{const bucket=this.gridPool.pop()??[];bucket.push(id);row.set(z,bucket);}}if(this.gridPool.length>this.grid.size+128)this.gridPool.length=this.grid.size+128;if(this.rowPool.length>this.grid.size+128)this.rowPool.length=this.grid.size+128;}
 private *candidates(p:Position,r:number,order?:Entity):Iterable<[Entity,Fighter]>{if(order!==undefined){const f=this.fighters.get(order);if(f)yield [order,f];return;}if(!this.gridActive){yield* this.fighters;return;}const minX=Math.floor((p.x-r)/this.cellSize),maxX=Math.floor((p.x+r)/this.cellSize),minZ=Math.floor((p.z-r)/this.cellSize),maxZ=Math.floor((p.z+r)/this.cellSize);for(let x=minX;x<=maxX;x++){const row=this.grid.get(x);if(!row)continue;for(let z=minZ;z<=maxZ;z++){const bucket=row.get(z);if(!bucket)continue;for(const id of bucket){const f=this.fighters.get(id);if(f)yield [id,f];}}}}

 fireFrom(position:Position,target:Entity,damage:number,speed:number,weapon?:Weapon){const shot:Shot={id:this.next++,source:-1,weapon,target,team:1,damage,speed,position:{...position}};this.shots.set(shot.id,shot);}
 fireDefense(source:number,p:Position,range:number,damage:number):Entity|undefined{let target:Entity|undefined,best=range*range;if(range<0)return;for(const [id,f] of this.fighters){if(f.team===1)continue;const q=this.world.positions.get(id);if(!q)continue;const dx=q.x-p.x,dz=q.z-p.z;if(Math.abs(dx)>range||Math.abs(dz)>range)continue;const d=dx*dx+dz*dz;if(d<=2.25||d>best)continue;const k=1.45/Math.max(Math.abs(dx),Math.abs(dz));if(k>=1)continue;const start={x:p.x+dx*k,z:p.z+dz*k};if(!this.world.flying.has(id)&&!this.world.segment(start,q,0))continue;target=id;best=d;}if(target===undefined)return;const q=this.world.positions.get(target)!;const dx=q.x-p.x,dz=q.z-p.z,k=1.45/Math.max(Math.abs(dx),Math.abs(dz));const shot:Shot={id:this.next++,source,target,team:1,damage,weapon:'missile',speed:18,position:{x:p.x+dx*k,z:p.z+dz*k}};this.shots.set(shot.id,shot);return target;}
 onFire:(shot:Shot)=>void=()=>{};
 onImpact:(position:Position,shot?:Shot)=>void=()=>{};
 onDamage:(source:Entity,target:Entity,amount:number,team?:number)=>void=()=>{};
 readonly aim=new Map<Entity,Entity>();
 private aiTime=0;
 readonly stances=new Map<Entity,Stance>();
 readonly orders=new Map<Entity,Entity>();
 readonly homes=new Map<Entity,Position>();
 readonly manualMoves=new Set<Entity>();
 setStance(id:Entity,stance:Stance){const p=this.world.positions.get(id);if(!p)return;this.manualMoves.delete(id);this.stances.set(id,stance);this.homes.set(id,{...p});this.orders.delete(id);}
 canAttack(id:Entity,target:Entity){const a=this.fighters.get(id),b=this.fighters.get(target);return !!a&&!!b&&a.damage>0&&a.team!==b.team&&this.canHit(a,target);}
 attack(id:Entity,target:Entity){if(this.canAttack(id,target)){this.manualMoves.delete(id);this.orders.set(id,target);}}
 clearOrder(id:Entity){this.manualMoves.add(id);this.orders.delete(id);this.aim.delete(id);const p=this.world.positions.get(id);if(p)this.homes.set(id,{...p});}
 private reusablePath(id:Entity,p:Position,path:Position[]){if(this.world.flying.has(id))return true;const r=this.world.radii.get(id)??0;return this.world.withObstacleGrid(()=>{let from=p;for(const to of path){if(!this.world.segment(from,to,r))return false;from=to;}return true;});}
 private flank(id:Entity,f:Fighter,order:Entity,p:Position,target:Position){
   let route=f.approach;
   if(!route||route.order!==order){
     route={order,last:{...p},stuck:0};
     f.approach=route;
     const dx=p.x-target.x,dz=p.z-target.z,d=Math.hypot(dx,dz);
     // Split long approaches before opposing columns meet on the centre line.
     if(d>91){
       const side=id%2?18:-18;
       route.via={x:target.x+(dx*24-dz*side)/d,z:target.z+(dz*24+dx*side)/d};
     }
   }
   if(route.stuck>=4&&Math.hypot(p.x-target.x,p.z-target.z)>448){
     // A mobile-unit path can cross its own stationary HQ. Exit on the nearer side.
     for(const [base,hq] of this.fighters){
       if(hq.team!==f.team||hq.armor!=='structure')continue;
       const center=this.world.positions.get(base);
       if(!center)continue;
       const dx=target.x-center.x,dz=target.z-center.z,length=Math.hypot(dx,dz);
       const x=p.x-center.x,z=p.z-center.z;
       const clearance=(this.world.radii.get(base)??0)+(this.world.radii.get(id)??0);
       if(clearance<=0||length<=448||Math.hypot(x,z)>clearance+5||x*dx+z*dz>=0)continue;
       const side=(dx*z-dz*x>=0?1:-1)*(clearance+5);
       route.via={x:p.x+2*x/clearance-dz*side/length,z:p.z+2*z/clearance+dx*side/length};
       route.stuck=0;
       break;
     }
   }
   if(!route.via&&route.stuck>=4){
     const angle=Math.atan2(p.z-target.z,p.x-target.x)+(id%2?1:-1)*1.8;
     route.via={x:p.x+7*Math.cos(angle),z:p.z+7*Math.sin(angle)};
     route.stuck=0;
   }
   if(Math.hypot(route.last.x-p.x,route.last.z-p.z)<.5)route.stuck++;
   else {route.last={...p};route.stuck=0;}
   if(!route.via)return false;
   const via=route.via;
   if(route.stuck<5&&Math.hypot(p.x-via.x,p.z-via.z)>3){
     const m=this.world.motions.get(id)!;
     if(m.target?.x!==via.x||m.target.z!==via.z||!m.path.length||!this.reusablePath(id,p,m.path)){
       this.world.move(id,via);
     }
     if(m.target)return true;
   }
   // Keep the completed order ID so the next AI tick cannot restart the detour.
   route.via=undefined;
   route.stuck=0;
   return false;
 }
 raidGoal:(id:Entity)=>Position|undefined=()=>undefined;
 chaseEnemies(dt:number){this.aiTime+=dt;if(this.aiTime<.5)return;this.aiTime=0;for(const [id,f] of this.fighters){if(!f.damage)continue;if(this.manualMoves.has(id)){if(this.world.motions.get(id)?.target)continue;this.manualMoves.delete(id);const pos=this.world.positions.get(id);if(pos)this.homes.set(id,{...pos});}const stance=this.stances.get(id)??(f.team===2?'aggressive':'hold');const order=this.orders.get(id);if(order===undefined&&(stance==='hold'||stance==='escort'||stance==='passive'))continue;const p=this.world.positions.get(id);if(!p)continue;const home=this.homes.get(id);let best=order===undefined?576:Infinity,target:Position|undefined,targetAir=false;for(const [other,g] of this.candidates(p,24,order)){if(g.team===f.team||(order!==undefined&&other!==order))continue;const q=this.world.positions.get(other);if(!q)continue;if(order===undefined&&stance==='defensive'&&home&&(q.x-home.x)**2+(q.z-home.z)**2>324)continue;const dx=q.x-p.x,dz=q.z-p.z,d=dx*dx+dz*dz;if(d<best&&this.canHit(f,other)){best=d;target=q;targetAir=this.world.flying.has(other);}}if(!target){this.orders.delete(id);
 if(f.team===2&&stance==='aggressive'&&order===undefined&&!this.world.motions.get(id)?.target){
  const goal=this.raidGoal(id);
  if(goal&&Math.hypot(p.x-goal.x,p.z-goal.z)>f.range)this.world.move(id,goal);
 }
 if(stance==='defensive'&&home&&(p.x-home.x)**2+(p.z-home.z)**2>1)this.world.move(id,home);continue;}const m=this.world.motions.get(id)!;if(best<=f.range*f.range&&(f.artillery||targetAir||this.world.flying.has(id)||this.world.segment(p,target,0))){m.target=null;m.path=[];continue;}if(order!==undefined&&f.team>=3){
   const hq=this.fighters.get(order);
   if(hq&&hq.team>=3&&hq.armor==='structure'&&this.flank(id,f,order,p,target))continue;
 }
 // A raider behind a cliff can reach its preferred firing point without
 // ever seeing the target. Try the other angles before committing to a path.
 const directFire=f.team===2&&!f.artillery&&!targetAir&&!this.world.flying.has(id);
 const a=Math.atan2(p.z-target.z,p.x-target.x);
 for(let i=0;i<8;i++){
  const angle=a+i*Math.PI/4;
  const goal={x:target.x+Math.cos(angle)*f.range*.75,z:target.z+Math.sin(angle)*f.range*.75};
  if(directFire&&!this.world.segment(goal,target,0))continue;
  if(m.target&&m.path.length&&m.target.x===goal.x&&m.target.z===goal.z&&m.speed>0&&this.reusablePath(id,p,m.path))break;
  this.world.move(id,goal);
  if(m.target)break;
 }
 }}
 constructor(readonly world:World,readonly onDeath:(id:Entity)=>void=()=>{}){
   world.expeditionOrder=id=>{
     const order=this.orders.get(id);
     if(order===undefined)return false;
     const unit=this.fighters.get(id),hq=this.fighters.get(order);
     return !!unit&&unit.team>=3&&!!hq&&hq.team>=3&&hq.armor==='structure';
   };
 }
 register(id:Entity,stats:Omit<Fighter,'remaining'|'hp'>){if(!this.world.positions.has(id)||![stats.maxHp,stats.damage,stats.range,stats.cooldown,stats.projectileSpeed].every(Number.isFinite)||stats.maxHp<=0||stats.damage<0||stats.range<0||stats.cooldown<=0||stats.projectileSpeed<=0)throw Error('Invalid fighter');this.fighters.set(id,{...stats,hp:stats.maxHp,remaining:0});}
 private removeFighter(target:Entity){
  this.fighters.delete(target);this.aim.delete(target);this.manualMoves.delete(target);this.stances.delete(target);this.homes.delete(target);this.orders.delete(target);for(const [a,b] of this.orders)if(b===target)this.orders.delete(a);this.world.remove(target);
  for(const [a,b] of this.aim)if(b===target)this.aim.delete(a);
 }
 withdraw(id:Entity){
  if(!this.fighters.has(id))return;
  this.removeFighter(id);
  for(const [key,shot] of this.shots)if(shot.source===id||shot.target===id)this.shots.delete(key);
 }
 damageUnit(source:Entity,target:Entity,amount:number,team?:number){const f=this.fighters.get(target);if(!f||!Number.isFinite(amount)||amount<=0)return;let absorbed=0;if(f.shield){absorbed=Math.min(f.shield.value,amount);f.shield.value-=absorbed;f.shield.delay=5;}const damage=Math.min(f.hp,amount-absorbed);f.hp-=damage;this.onDamage(source,target,damage+absorbed,team??this.fighters.get(source)?.team);if(f.hp===0){this.removeFighter(target);this.onDeath(target);}}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;
 this.gridActive=false;try{let needsGrid=this.aiTime+dt>=.5;if(!needsGrid)for(const [id,f] of this.fighters)if(f.damage>0&&f.remaining<=dt&&!this.orders.has(id)&&this.stances.get(id)!=='passive'&&this.world.positions.has(id)){needsGrid=true;break;}if(!needsGrid)for(const s of this.shots.values())if(s.arc&&s.arc.elapsed+dt>=s.arc.duration){needsGrid=true;break;}if(needsGrid){this.rebuildGrid();this.gridActive=true;}this.chaseEnemies(dt);
 for(const [id,f] of this.fighters){const p=this.world.positions.get(id);if(!p){this.fighters.delete(id);continue;}if(f.shield){const s=f.shield,available=Math.max(0,dt-s.delay);s.delay=Math.max(0,s.delay-dt);s.value=Math.min(s.capacity,s.value+available*s.capacity*.1);}f.remaining=Math.max(0,f.remaining-dt);if(f.remaining>0||f.damage===0||(this.stances.get(id)==='passive'&&!this.orders.has(id)))continue;
 let target:Entity|undefined,best=f.range*f.range;
 let order=this.orders.get(id);
 const airborne=this.world.flying.has(id);
 // Shoot through the defending line without replacing the HQ march order.
 let defendingTeam:number|undefined;
 if(order!==undefined&&f.team>=3){
   const hq=this.fighters.get(order),q=this.world.positions.get(order);
   if(hq&&hq.team>=3&&hq.armor==='structure'&&q&&(q.x-p.x)**2+(q.z-p.z)**2>best){
     defendingTeam=hq.team;
     order=undefined;
   }
 }
 for(const [other,g] of this.candidates(p,f.range,order)){
   if(defendingTeam!==undefined&&(g.team!==defendingTeam||g.damage<=0))continue;
   if(g.team===f.team||g.hp<=0||(order!==undefined&&order!==other))continue;const q=this.world.positions.get(other);if(!q)continue;const dx=q.x-p.x,dz=q.z-p.z,d=dx*dx+dz*dz;if(d<=best&&this.canHit(f,other)&&(f.artillery||airborne||this.world.flying.has(other)||this.world.segment(p,q,0))){target=other;best=d;}}
 if(target!==undefined){this.aim.set(id,target);const shot:Shot={id:this.next++,source:id,target,team:f.team,damage:f.damage,speed:f.projectileSpeed,weapon:f.weapon,position:{...p}};if(f.artillery){const end={...this.world.positions.get(target)!};shot.arc={start:{...p},end,elapsed:0,duration:Math.max(.5,Math.hypot(end.x-p.x,end.z-p.z)/f.projectileSpeed)};}this.shots.set(shot.id,shot);this.onFire(shot);f.remaining=f.cooldown;}
 }
 const advanceShots=()=>{for(const [id,s] of this.shots){if(s.arc){const a=s.arc;a.elapsed+=dt;const t=Math.min(1,a.elapsed/a.duration);s.position.x=a.start.x+(a.end.x-a.start.x)*t;s.position.z=a.start.z+(a.end.z-a.start.z)*t;s.height=1+Math.sin(t*Math.PI)*8;if(t>=1){this.shots.delete(id);this.world.invalidateObstacleGrid();this.onImpact(a.end,s);for(const [n,g] of this.candidates(a.end,4)){const p=this.world.positions.get(n);if(g.team!==s.team&&p&&(p.x-a.end.x)**2+(p.z-a.end.z)**2<=16)this.damageUnit(s.source,n,s.damage*matchup(s.weapon??'shell',this.armor(n)),s.team);}}continue;}const q=this.world.positions.get(s.target),f=this.fighters.get(s.target);if(!q||!f||f.team===s.team){this.shots.delete(id);continue;}const dx=q.x-s.position.x,dz=q.z-s.position.z,d2=dx*dx+dz*dz,travel=s.speed*dt;const arrived=d2<=travel*travel;const scale=arrived?1:travel/Math.sqrt(d2);const next=arrived?{x:q.x,z:q.z}:{x:s.position.x+dx*scale,z:s.position.z+dz*scale};if(!this.world.flying.has(s.source)&&!this.world.flying.has(s.target)&&!this.world.segment(s.position,next,0)){this.shots.delete(id);continue;}s.position.x=next.x;s.position.z=next.z;if(arrived){this.world.invalidateObstacleGrid();this.onImpact({...q},s);this.shots.delete(id);this.damageUnit(s.source,s.target,s.damage*matchup(s.weapon,this.armor(s.target)),s.team);}}};
 if(this.shots.size){let ground=false;for(const s of this.shots.values())if(!s.arc&&!this.world.flying.has(s.source)&&!this.world.flying.has(s.target)){ground=true;break;}if(ground)this.world.withObstacleGrid(advanceShots);else advanceShots();}
 }finally{this.gridActive=false;}}
}
