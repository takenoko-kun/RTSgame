import {Combat} from './combat';
import {Construction} from './construction';
export class Repair {
 reserve:()=>number=()=>0;
 private readonly automatic=new Set<number>();
 enabled=true;researchBonus=1;
 onRepair:(id:number,amount:number)=>void=()=>{};
 readonly jobs=new Map<number,number>();
 private elapsed=0;
 constructor(readonly construction:Construction,readonly combat:Combat){}
 release(id:number,resume=false){this.automatic.delete(id);if(this.jobs.delete(id)&&resume)this.construction.economy.resume(id);}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;this.elapsed+=dt;if(this.elapsed<.5)return;this.elapsed=0;
 const e=this.construction.economy,w=this.combat.world,reserve=this.reserve();
 const safe=(p:{x:number;z:number})=>!e.inDanger(p,3);
 // With reconstruction active, keep another two light vehicles' worth for nonurgent work.
 const affordable=(critical:boolean)=>e.stock.mineral>reserve+(reserve&&!critical?70:0);
 for(const [id,target] of this.jobs){const p=w.positions.get(id),site=target<0?this.construction.sites.get(-target):undefined,q=site?.position??w.positions.get(target),f=site??this.combat.fighters.get(target);const paused=this.automatic.has(id)&&reserve>0&&p&&q&&(
  !safe(p)||!safe(q)||Math.hypot(p.x-q.x,p.z-q.z)>12||
  !affordable(site?.kind==='turret'&&site.hp<site.maxHp/2));
 if(paused||!this.enabled||!p||!q||!f||f.hp>=f.maxHp||e.stock.mineral<1||[...this.construction.sites.values()].some(s=>s.workers.has(id))){this.release(id,!!p&&![...this.construction.sites.values()].some(s=>s.workers.has(id)));continue;}
 const range=(w.radii.get(id)??0)+(site?site.obstacle.halfX*Math.SQRT2:(w.radii.get(target)??0))+.8;
 if(Math.hypot(p.x-q.x,p.z-q.z)<=range&&(site? w.segment(p,{x:q.x+(p.x-q.x)*Math.min(1,(site.obstacle.halfX+.05)/Math.max(Math.abs(p.x-q.x),Math.abs(p.z-q.z))),z:q.z+(p.z-q.z)*Math.min(1,(site.obstacle.halfZ+.05)/Math.max(Math.abs(p.x-q.x),Math.abs(p.z-q.z)))},0):w.segment(p,q,0))){const m=w.motions.get(id)!;m.target=null;m.path=[];e.stock.mineral--;const amount=Math.min(5*this.researchBonus,f.maxHp-f.hp);f.hp+=amount;this.onRepair(id,amount);}
 else {const angle=Math.atan2(p.z-q.z,p.x-q.x);for(let i=0;i<8;i++){const a=angle+i*Math.PI/4;w.move(id,{x:q.x+Math.cos(a)*(range-.3),z:q.z+Math.sin(a)*(range-.3)});if(w.motions.get(id)?.target)break;}}
 }
 if(!this.enabled||!affordable(true))return;
 for(const [id,j] of e.jobs){
  if(reserve&&this.automatic.size)return;
  if(!j.auto||j.cargo||this.jobs.has(id))continue;
  const p=w.positions.get(id);
  if(!p||(reserve&&!safe(p)))continue;
  let best=12,target:number|undefined;
  if(affordable(false))for(const [other,f] of this.combat.fighters){
   if(other===id||f.team!==1||f.hp>=f.maxHp||[...this.jobs.values()].includes(other))continue;
   const q=w.positions.get(other);
   if(!q||(reserve&&!safe(q)))continue;
   const d=Math.hypot(p.x-q.x,p.z-q.z);
   if(d<best){best=d;target=other;}
  }
  for(const site of this.construction.sites.values()){
   if(!site.complete||site.hp>=site.maxHp||[...this.jobs.values()].includes(-site.id))continue;
   const critical=reserve>0&&site.kind==='turret'&&site.hp<site.maxHp/2;
   if(!affordable(critical)||(reserve&&!safe(site.position)))continue;
   const d=Math.hypot(p.x-site.position.x,p.z-site.position.z);
   const score=critical?d-12:d;
   if(d<12&&score<best){best=score;target=-site.id;}
  }
  if(target!==undefined){
   e.manual(id);
   const m=w.motions.get(id)!;
   m.target=null;m.path=[];
   this.jobs.set(id,target);this.automatic.add(id);
  }
 }
 }
}
