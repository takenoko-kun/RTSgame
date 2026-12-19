import {Facilities} from './facilities';
import {Combat} from './combat';
export class Defense {
 readonly angles=new Map<number,number>();
 private cooldowns=new Map<number,number>();
 constructor(readonly facilities:Facilities,readonly combat:Combat){}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;const sites=this.facilities.completed.filter(s=>s.kind==='turret');for(const id of this.cooldowns.keys())if(!sites.some(s=>s.id===id)){this.cooldowns.delete(id);this.angles.delete(id);}
 for(const s of sites){const power=this.facilities.efficiencyFor(s.id);if(power<=0)continue;const remaining=Math.max(0,(this.cooldowns.get(s.id)??0)-dt*power);this.cooldowns.set(s.id,remaining);let best=14;let target:number|undefined;let origin=s.position;
 for(const [id,f] of this.combat.fighters){if(f.team===1)continue;const p=this.combat.world.positions.get(id);if(!p)continue;const dx=p.x-s.position.x,dz=p.z-s.position.z,d=Math.hypot(dx,dz);if(d<=1.5||d>best)continue;const k=1.05/Math.max(Math.abs(dx),Math.abs(dz));const start={x:s.position.x+dx*k,z:s.position.z+dz*k};if(!this.combat.world.segment(start,p,0))continue;best=d;target=id;origin=start;this.angles.set(s.id,Math.atan2(-dx,-dz));}
 if(target!==undefined&&remaining===0){this.combat.fireFrom(origin,target,25*(1+.15*Math.log(s.level)),18);this.cooldowns.set(s.id,1.2);}
 }}
}
