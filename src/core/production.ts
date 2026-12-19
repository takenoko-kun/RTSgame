import {Facilities} from './facilities';
import type {Position} from './world';
export type Product='worker'|'light'|'heavy';
export const products={worker:{label:'万能作業機',cost:20,time:6},light:{label:'軽装甲戦闘車',cost:35,time:10},heavy:{label:'重装甲戦車',cost:55,time:15}};
export interface Order{ id:number;kind:Product;progress:number;reserved:boolean }
export class Production{
 readonly queues=new Map<number,Order[]>();private next=1;
 readonly targets:Record<Product,number>={worker:0,light:0,heavy:0};
 auto(count:(kind:Product)=>number){const factories=this.facilities.completed.filter(s=>s.kind==='factory');for(const kind of Object.keys(this.targets) as Product[]){const pending=[...this.queues.values()].flat().filter(o=>o.kind===kind).length;if(count(kind)+pending>=this.targets[kind]||!this.facilities.canProduce)continue;const factory=factories.filter(s=>(this.queues.get(s.id)?.length??0)<20).sort((a,b)=>(this.queues.get(a.id)?.length??0)-(this.queues.get(b.id)?.length??0))[0];if(factory&&this.facilities.construction.economy.stock.mineral>=products[kind].cost)this.enqueue(factory.id,kind);}}
 constructor(readonly facilities:Facilities,readonly spawn:(kind:Product,p:Position)=>boolean){}
 enqueue(factory:number,kind:Product){if(!this.facilities.completed.some(s=>s.id===factory&&s.kind==='factory'))return false;const q=this.queues.get(factory)??[];if(q.length>=20)return false;const stock=this.facilities.construction.economy.stock;const reserved=stock.mineral>=products[kind].cost;if(reserved)stock.mineral-=products[kind].cost;q.push({id:this.next++,kind,progress:0,reserved});this.queues.set(factory,q);return true;}
 cancel(factory:number,id:number){const q=this.queues.get(factory);const i=q?.findIndex(o=>o.id===id)??-1;if(!q||i<0)return false;const o=q[i];if(o.reserved&&o.progress===0)this.facilities.construction.economy.stock.mineral+=products[o.kind].cost;q.splice(i,1);return true;}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;const stock=this.facilities.construction.economy.stock;for(const [id,q] of this.queues){const factory=this.facilities.completed.find(s=>s.id===id&&s.kind==='factory');if(!factory){for(const o of q)if(o.reserved&&o.progress===0)stock.mineral+=products[o.kind].cost;this.queues.delete(id);continue;}const o=q[0];if(!o)continue;const p=products[o.kind];if(!o.reserved){if(stock.mineral<p.cost)continue;stock.mineral-=p.cost;o.reserved=true;}if(!this.facilities.canProduce)continue;o.progress=Math.min(1,o.progress+dt*this.facilities.efficiency/p.time);if(o.progress>=1&&this.spawn(o.kind,factory.position))q.shift();}}
}
