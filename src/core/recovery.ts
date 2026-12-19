import {Progression} from './progression';
import type {Position} from './world';
export class Recovery {
 readonly remains=new Map<number,{position:Position;recovered:boolean}>();
 constructor(readonly progression:Progression){}
 register(id:number,position:Position){if(this.progression.individuals.get(id)?.alive===false)this.remains.set(id,{position:{...position},recovered:false});}
 recover(id:number,worker:Position){const r=this.remains.get(id);if(!r||r.recovered||Math.hypot(worker.x-r.position.x,worker.z-r.position.z)>3)return false;r.recovered=true;return true;}
 revive(id:number,stock:{mineral:number},normalCost:number,spawn:()=>number|undefined){const r=this.remains.get(id),u=this.progression.individuals.get(id);if(!r?.recovered||!u||u.alive||!Number.isFinite(normalCost)||normalCost<0)return false;const cost=Math.ceil(normalCost/2);if(stock.mineral<cost)return false;const next=spawn();if(next===undefined)return false;if(!this.progression.revive(id,next))return false;stock.mineral-=cost;this.remains.delete(id);return true;}
}
