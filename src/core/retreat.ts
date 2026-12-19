import {Combat,type Stance} from './combat';
import {Facilities} from './facilities';
import type {Position} from './world';
export class Retreat {
 threshold=.3;
 private repairTime=new Map<number,number>();
 readonly jobs=new Map<number,{home:Position;stance:Stance;target?:number;phase:'retreat'|'return'}>();
 constructor(readonly combat:Combat,readonly facilities:Facilities){}
 cancel(id:number){const j=this.jobs.get(id);if(j){this.jobs.delete(id);this.repairTime.delete(id);this.combat.setStance(id,j.stance);}}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;const w=this.combat.world;
 for(const [id,j] of this.jobs){const f=this.combat.fighters.get(id),p=w.positions.get(id);if(!f||!p){this.jobs.delete(id);this.repairTime.delete(id);continue;}if(j.phase==='return'){if(!w.motions.get(id)?.target){this.cancel(id);if(j.target!==undefined)this.combat.attack(id,j.target);}continue;}
 const sites=this.facilities.completed.filter(s=>s.kind==='recovery'&&this.facilities.efficiencyFor(s.id)>0).sort((a,b)=>Math.hypot(p.x-a.position.x,p.z-a.position.z)-Math.hypot(p.x-b.position.x,p.z-b.position.z));const site=sites[0];if(!site)continue;
 if(Math.hypot(p.x-site.position.x,p.z-site.position.z)<=site.obstacle.halfX*Math.SQRT2+(w.radii.get(id)??0)+1.5){const m=w.motions.get(id)!;m.target=null;m.path=[];const stock=this.facilities.construction.economy.stock;const elapsed=(this.repairTime.get(id)??0)+dt*this.facilities.efficiencyFor(site.id)*(1+.15*Math.log(site.level));this.repairTime.set(id,Math.min(1,elapsed));if(elapsed>=1&&stock.mineral>=1&&f.hp<f.maxHp){stock.mineral--;f.hp=Math.min(f.maxHp,f.hp+10);this.repairTime.set(id,0);}if(f.hp>=f.maxHp*.95){j.phase='return';w.move(id,j.home);continue;}}
 else if(!w.motions.get(id)?.target){const r=(w.radii.get(id)??0)+site.obstacle.halfX+.8;for(let i=0;i<8;i++){const a=i*Math.PI/4,k=r/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));w.move(id,{x:site.position.x+Math.cos(a)*k,z:site.position.z+Math.sin(a)*k});if(w.motions.get(id)?.target)break;}}
 }
 if(this.threshold<=0||!this.facilities.completed.some(s=>s.kind==='recovery'&&this.facilities.efficiencyFor(s.id)>0))return;
 for(const [id,f] of this.combat.fighters){const p=w.positions.get(id);if(!p||f.team!==1||f.damage<=0||f.hp/f.maxHp>this.threshold||this.jobs.has(id))continue;this.jobs.set(id,{home:{...p},stance:this.combat.stances.get(id)??'hold',target:this.combat.orders.get(id),phase:'retreat'});this.combat.setStance(id,'passive');const m=w.motions.get(id)!;m.target=null;m.path=[];}
 }
}
