import {Combat} from './combat';
export class SupportDrones {
 readonly units=new Set<number>();onHeal:(source:number,target:number,amount:number)=>void=()=>{};private elapsed=0;
 constructor(readonly combat:Combat,readonly stock:{mineral:number}){}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;this.elapsed+=dt;if(this.elapsed<1)return;this.elapsed=0;const w=this.combat.world;for(const id of this.units){const p=w.positions.get(id),f=this.combat.fighters.get(id);if(!p||!f){this.units.delete(id);continue;}let best=18,target:number|undefined;for(const [n,g] of this.combat.fighters){const q=w.positions.get(n);if(n===id||!q||g.team!==f.team||g.hp>=g.maxHp)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;target=n;}}if(target===undefined)continue;const q=w.positions.get(target)!,g=this.combat.fighters.get(target)!;if(best<=6){if(this.stock.mineral<1)continue;this.stock.mineral--;const before=g.hp;g.hp=Math.min(g.maxHp,g.hp+8);this.onHeal(id,target,g.hp-before);const m=w.motions.get(id)!;m.target=null;m.path=[];}else if(!w.motions.get(id)?.target){const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);w.move(id,{x:q.x+dx/d*4,z:q.z+dz/d*4});}}}
}
