import {World,type Entity,type Position} from './world';
export type Stance='aggressive'|'defensive'|'hold'|'passive';
export type Armor='light'|'heavy'|'air'|'structure';
export type Weapon='kinetic'|'cannon'|'missile'|'shell';
export function matchup(w:Weapon='kinetic',a:Armor='light'){return ({kinetic:{light:1.2,heavy:.7,air:0,structure:.8},cannon:{light:1,heavy:1.3,air:0,structure:1},missile:{light:1,heavy:.8,air:1.5,structure:.8},shell:{light:1.2,heavy:1,air:0,structure:1.5}})[w][a];}
export interface Fighter {team:number;hp:number;maxHp:number;damage:number;range:number;cooldown:number;remaining:number;projectileSpeed:number;artillery?:boolean;armor?:Armor;weapon?:Weapon}
export interface Shot {id:number;source:Entity;target:Entity;team:number;damage:number;speed:number;position:Position;arc?:{start:Position;end:Position;elapsed:number;duration:number};height?:number;weapon?:Weapon}
export class Combat {
 private armor(id:Entity):Armor{return this.world.flying.has(id)?'air':this.fighters.get(id)?.armor??'light';}
 private canHit(f:Fighter,id:Entity){return matchup(f.weapon,this.armor(id))>0;}
 readonly fighters=new Map<Entity,Fighter>();
 readonly shots=new Map<number,Shot>();
 private next=1;
 private grid=new Map<string,Entity[]>();private gridActive=false;private cellSize=16;
 private rebuildGrid(){this.grid.clear();for(const id of this.fighters.keys()){const p=this.world.positions.get(id);if(!p)continue;const k=Math.floor(p.x/this.cellSize)+','+Math.floor(p.z/this.cellSize);const b=this.grid.get(k);if(b)b.push(id);else this.grid.set(k,[id]);}}
 private *candidates(p:Position,r:number,order?:Entity):Iterable<[Entity,Fighter]>{if(order!==undefined){const f=this.fighters.get(order);if(f)yield [order,f];return;}if(!this.gridActive){yield* this.fighters;return;}for(let x=Math.floor((p.x-r)/this.cellSize);x<=Math.floor((p.x+r)/this.cellSize);x++)for(let z=Math.floor((p.z-r)/this.cellSize);z<=Math.floor((p.z+r)/this.cellSize);z++)for(const id of this.grid.get(x+','+z)??[]){const f=this.fighters.get(id);if(f)yield [id,f];}}

 fireFrom(position:Position,target:Entity,damage:number,speed:number){const shot:Shot={id:this.next++,source:-1,target,team:1,damage,speed,position:{...position}};this.shots.set(shot.id,shot);}
 fireDefense(source:number,p:Position,range:number,damage:number):Entity|undefined{let target:Entity|undefined,best=range;for(const [id,f] of this.fighters){if(f.team===1)continue;const q=this.world.positions.get(id);if(!q)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<=1.5||d>best)continue;const k=1.45/Math.max(Math.abs(dx),Math.abs(dz));if(k>=1)continue;const start={x:p.x+dx*k,z:p.z+dz*k};if(!this.world.flying.has(id)&&!this.world.segment(start,q,0))continue;target=id;best=d;}if(target===undefined)return;const q=this.world.positions.get(target)!;const dx=q.x-p.x,dz=q.z-p.z,k=1.45/Math.max(Math.abs(dx),Math.abs(dz));const shot:Shot={id:this.next++,source,target,team:1,damage,weapon:'missile',speed:18,position:{x:p.x+dx*k,z:p.z+dz*k}};this.shots.set(shot.id,shot);return target;}
 onFire:(shot:Shot)=>void=()=>{};
 onImpact:(position:Position,shot?:Shot)=>void=()=>{};
 onDamage:(source:Entity,target:Entity,amount:number)=>void=()=>{};
 readonly aim=new Map<Entity,Entity>();
 private aiTime=0;
 readonly stances=new Map<Entity,Stance>();
 readonly orders=new Map<Entity,Entity>();
 readonly homes=new Map<Entity,Position>();
 readonly manualMoves=new Set<Entity>();
 setStance(id:Entity,stance:Stance){const p=this.world.positions.get(id);if(!p)return;this.manualMoves.delete(id);this.stances.set(id,stance);this.homes.set(id,{...p});this.orders.delete(id);}
 attack(id:Entity,target:Entity){const a=this.fighters.get(id),b=this.fighters.get(target);if(a&&b&&a.damage>0&&a.team!==b.team&&this.canHit(a,target)){this.manualMoves.delete(id);this.orders.set(id,target);}}
 clearOrder(id:Entity){this.manualMoves.add(id);this.orders.delete(id);this.aim.delete(id);const p=this.world.positions.get(id);if(p)this.homes.set(id,{...p});}
 chaseEnemies(dt:number){this.aiTime+=dt;if(this.aiTime<.5)return;this.aiTime=0;for(const [id,f] of this.fighters){if(!f.damage)continue;if(this.manualMoves.has(id)){if(this.world.motions.get(id)?.target)continue;this.manualMoves.delete(id);const pos=this.world.positions.get(id);if(pos)this.homes.set(id,{...pos});}const stance=this.stances.get(id)??(f.team===2?'aggressive':'hold');const order=this.orders.get(id);if(order===undefined&&(stance==='hold'||stance==='passive'))continue;const p=this.world.positions.get(id)!;let best=order===undefined?24:Infinity,target:Position|undefined;for(const [other,g] of this.candidates(p,24,order)){if(g.team===f.team||!this.canHit(f,other)||(order!==undefined&&other!==order))continue;const q=this.world.positions.get(other);if(!q)continue;const home=this.homes.get(id);if(order===undefined&&stance==='defensive'&&home&&Math.hypot(q.x-home.x,q.z-home.z)>18)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;target=q;}}if(!target){this.orders.delete(id);const home=this.homes.get(id);if(stance==='defensive'&&home&&Math.hypot(p.x-home.x,p.z-home.z)>1)this.world.move(id,home);continue;}const m=this.world.motions.get(id)!;if(best<=f.range&&(f.artillery||this.world.flying.has(id)||this.world.segment(p,target,0))){m.target=null;m.path=[];continue;}const a=Math.atan2(p.z-target.z,p.x-target.x);for(let i=0;i<8;i++){const angle=a+i*Math.PI/4;this.world.move(id,{x:target.x+Math.cos(angle)*f.range*.75,z:target.z+Math.sin(angle)*f.range*.75});if(m.target)break;}}}
 constructor(readonly world:World,readonly onDeath:(id:Entity)=>void=()=>{}){}
 register(id:Entity,stats:Omit<Fighter,'remaining'|'hp'>){if(!this.world.positions.has(id)||![stats.maxHp,stats.damage,stats.range,stats.cooldown,stats.projectileSpeed].every(Number.isFinite)||stats.maxHp<=0||stats.damage<0||stats.range<0||stats.cooldown<=0||stats.projectileSpeed<=0)throw Error('Invalid fighter');this.fighters.set(id,{...stats,hp:stats.maxHp,remaining:0});}
 damageUnit(source:Entity,target:Entity,amount:number){const f=this.fighters.get(target);if(!f||!Number.isFinite(amount)||amount<=0)return;const damage=Math.min(f.hp,amount);f.hp-=damage;this.onDamage(source,target,damage);if(f.hp===0){this.fighters.delete(target);this.aim.delete(target);this.manualMoves.delete(target);this.stances.delete(target);this.homes.delete(target);this.orders.delete(target);for(const [a,b] of this.orders)if(b===target)this.orders.delete(a);this.world.remove(target);this.onDeath(target);}}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;
 this.rebuildGrid();this.gridActive=true;try{this.chaseEnemies(dt);
 for(const [id,f] of this.fighters){const p=this.world.positions.get(id);if(!p){this.fighters.delete(id);continue;}f.remaining=Math.max(0,f.remaining-dt);if(f.remaining>0||f.damage===0||(this.stances.get(id)==='passive'&&!this.orders.has(id)))continue;
 let target:Entity|undefined,best=f.range;
 for(const [other,g] of this.candidates(p,f.range,this.orders.get(id))){if(g.team===f.team||!this.canHit(f,other)||g.hp<=0||(this.orders.has(id)&&this.orders.get(id)!==other))continue;const q=this.world.positions.get(other);if(!q)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<=best&&(f.artillery||this.world.flying.has(id)||this.world.flying.has(other)||this.world.segment(p,q,0))){target=other;best=d;}}
 if(target!==undefined){this.aim.set(id,target);const shot:Shot={id:this.next++,source:id,target,team:f.team,damage:f.damage,speed:f.projectileSpeed,weapon:f.weapon,position:{...p}};if(f.artillery){const end={...this.world.positions.get(target)!};shot.arc={start:{...p},end,elapsed:0,duration:Math.max(.5,Math.hypot(end.x-p.x,end.z-p.z)/f.projectileSpeed)};}this.shots.set(shot.id,shot);this.onFire(shot);f.remaining=f.cooldown;}
 }
 for(const [id,s] of this.shots){if(s.arc){const a=s.arc;a.elapsed+=dt;const t=Math.min(1,a.elapsed/a.duration);s.position={x:a.start.x+(a.end.x-a.start.x)*t,z:a.start.z+(a.end.z-a.start.z)*t};s.height=1+Math.sin(t*Math.PI)*8;if(t>=1){this.shots.delete(id);this.onImpact(a.end,s);for(const [n,g] of this.candidates(a.end,4)){const p=this.world.positions.get(n);if(g.team!==s.team&&p&&Math.hypot(p.x-a.end.x,p.z-a.end.z)<=4)this.damageUnit(s.source,n,s.damage*matchup(s.weapon??'shell',this.armor(n)));}}continue;}const q=this.world.positions.get(s.target),f=this.fighters.get(s.target);if(!q||!f||f.team===s.team){this.shots.delete(id);continue;}const dx=q.x-s.position.x,dz=q.z-s.position.z,d=Math.hypot(dx,dz),travel=Math.min(d,s.speed*dt);const next=d>0?{x:s.position.x+dx/d*travel,z:s.position.z+dz/d*travel}:{...q};if(!this.world.flying.has(s.source)&&!this.world.flying.has(s.target)&&!this.world.segment(s.position,next,0)){this.shots.delete(id);continue;}s.position=next;if(travel>=d){this.onImpact({...q},s);this.shots.delete(id);this.damageUnit(s.source,s.target,s.damage*matchup(s.weapon,this.armor(s.target)));}}
 }finally{this.gridActive=false;}}
}
