import {Combat} from './combat';import type {Position} from './world';
export class Bosses {
 readonly bosses=new Map<number,{home:Position;cooldown:number;warning?:{position:Position;remaining:number}}>();
 constructor(readonly combat:Combat){}
 register(id:number,home:Position){this.bosses.set(id,{home:{...home},cooldown:5});}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;const w=this.combat.world;for(const [id,b] of this.bosses){const p=w.positions.get(id),f=this.combat.fighters.get(id);if(!p||!f){this.bosses.delete(id);continue;}if(b.warning){b.warning.remaining-=dt;if(b.warning.remaining<=0){for(const [n,g] of this.combat.fighters){const q=w.positions.get(n);if(g.team===1&&q&&Math.hypot(q.x-b.warning.position.x,q.z-b.warning.position.z)<=5)this.combat.damageUnit(id,n,60);}b.warning=undefined;b.cooldown=12;}continue;}b.cooldown=Math.max(0,b.cooldown-dt);if(b.cooldown>0)continue;const target=[...this.combat.fighters].find(([n,g])=>{const q=w.positions.get(n);return g.team===1&&q&&Math.hypot(q.x-p.x,q.z-p.z)<18&&Math.hypot(q.x-b.home.x,q.z-b.home.z)<25;});if(target)b.warning={position:{...w.positions.get(target[0])!},remaining:2.5};}}
}
