import {Facilities} from './facilities';
import type {Position} from './world';
import {Combat} from './combat';
export class Defense {
 readonly range=16;
 readonly adaptiveAmmo=true;
 readonly angles=new Map<number,number>();
 private cooldowns=new Map<number,number>();
 private enemyRows=new Map<number,Map<number,{id:number;p:Position;order:number}[]>>();private rows:Map<number,{id:number;p:Position;order:number}[]>[]=[];private buckets:{id:number;p:Position;order:number}[][]=[];
 constructor(readonly facilities:Facilities,readonly combat:Combat){}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;const turretRange=this.range,completed=this.facilities.completed;const sites=completed.filter(s=>s.kind==='turret');const powers=sites.length?this.facilities.efficiencySnapshot(completed):new Map<number,number>();const ids=new Set(sites.map(s=>s.id));for(const id of this.cooldowns.keys())if(!ids.has(id)){this.cooldowns.delete(id);this.angles.delete(id);}
 let enemies:Map<number,Map<number,{id:number;p:Position;order:number}[]>>|undefined;
 for(const s of sites){const power=powers.get(s.id)??0;if(power<=0)continue;const remaining=Math.max(0,(this.cooldowns.get(s.id)??0)-dt*power);this.cooldowns.set(s.id,remaining);if(!enemies){enemies=this.enemyRows;for(const row of enemies.values()){for(const bucket of row.values()){bucket.length=0;this.buckets.push(bucket);}row.clear();this.rows.push(row);}enemies.clear();let order=0;for(const [id,f] of this.combat.fighters){if(f.team===1)continue;const p=this.combat.world.positions.get(id);if(!p)continue;const x=Math.floor(p.x/16),z=Math.floor(p.z/16);let row=enemies.get(x);if(!row){row=this.rows.pop()??new Map();enemies.set(x,row);}let bucket=row.get(z);if(!bucket){bucket=this.buckets.pop()??[];row.set(z,bucket);}bucket.push({id,p,order:order++});}if(this.rows.length>128)this.rows.length=128;if(this.buckets.length>512)this.buckets.length=512;}let best=turretRange**2,bestOrder=-1;let target:number|undefined;let origin=s.position;
 for(let x=Math.floor((s.position.x-turretRange)/16);x<=Math.floor((s.position.x+turretRange)/16);x++)for(let z=Math.floor((s.position.z-turretRange)/16);z<=Math.floor((s.position.z+turretRange)/16);z++)for(const {id,p,order} of enemies.get(x)?.get(z)??[]){const dx=p.x-s.position.x,dz=p.z-s.position.z,d=dx*dx+dz*dz;if(d<=2.25||d>best||(d===best&&order<bestOrder))continue;const k=1.05/Math.max(Math.abs(dx),Math.abs(dz));const start={x:s.position.x+dx*k,z:s.position.z+dz*k};if(!this.combat.world.flying.has(id)&&!this.combat.world.segment(start,p,0))continue;best=d;bestOrder=order;target=id;origin=start;this.angles.set(s.id,Math.atan2(-dx,-dz));}
 if(target!==undefined&&remaining===0){
  const air=this.combat.world.flying.has(target);
  const heavy=this.combat.fighters.get(target)?.armor==='heavy';
  const weapon=this.adaptiveAmmo?(air?'missile':heavy?'cannon':'kinetic'):'kinetic';
  this.combat.fireFrom(origin,target,25*(1+.15*Math.log(s.level)),18,weapon);
  this.cooldowns.set(s.id,1.2);
 }
 }}
}
