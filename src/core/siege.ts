import {Combat} from './combat';
import {Construction} from './construction';
import type {Position} from './world';
export class Siege {
 readonly shots=new Map<number,{position:Position;end:Position;site:number;damage:number;speed:number}>();
 private next=1;
 readonly headquarters={id:0,position:{x:0,z:8},obstacle:{halfX:3.9},hp:1000,maxHp:1000};
 onHeadquartersDestroyed:()=>void=()=>{};
 constructor(readonly combat:Combat,readonly construction:Construction){}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;const w=this.combat.world;
 for(const [id,f] of this.combat.fighters){if(f.team!==2||f.damage<=0||f.remaining>0)continue;const p=w.positions.get(id);if(!p)continue;let best=f.range,chosen:number|undefined,end:Position|undefined;
 for(const s of [...this.construction.sites.values(),...(this.headquarters.hp>0?[this.headquarters]:[])]){const dx=p.x-s.position.x,dz=p.z-s.position.z,k=(s.obstacle.halfX+.02)/Math.max(Math.abs(dx),Math.abs(dz));if(k>=1)continue;const q={x:s.position.x+dx*k,z:s.position.z+dz*k},d=Math.hypot(p.x-q.x,p.z-q.z);if(d<=best&&w.segment(p,q,0)){best=d;chosen=s.id;end=q;}}
 if(chosen!==undefined&&end){this.shots.set(this.next++,{position:{...p},end,site:chosen,damage:f.damage,speed:f.projectileSpeed});f.remaining=f.cooldown;}
 }
 for(const [id,s] of this.shots){if(s.site===0?this.headquarters.hp<=0:!this.construction.sites.has(s.site)){this.shots.delete(id);continue;}const dx=s.end.x-s.position.x,dz=s.end.z-s.position.z,d=Math.hypot(dx,dz),t=Math.min(d,dt*s.speed),q=d?{x:s.position.x+dx*t/d,z:s.position.z+dz*t/d}:s.end;if(!w.segment(s.position,q,0)){this.shots.delete(id);continue;}s.position=q;if(t>=d){if(s.site===0){this.headquarters.hp=Math.max(0,this.headquarters.hp-s.damage);if(this.headquarters.hp===0)this.onHeadquartersDestroyed();}else this.construction.damage(s.site,s.damage);this.combat.onImpact(q);this.shots.delete(id);}}
 }
}
