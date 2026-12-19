import {Squads} from './squads';
import {Production,products,factoryFor,type Product} from './production';
export class Reinforcement {
 readonly targets=new Map<number,Partial<Record<Product,number>>>();
 private elapsed=0;
 constructor(readonly squads:Squads,readonly production:Production,readonly kindOf:(id:number)=>string|undefined){}
 step(dt:number){this.elapsed+=dt;if(this.elapsed<1)return;this.elapsed=0;const p=this.production;
 for(const [slot,target] of this.targets){const g=this.squads.groups.get(slot);if(!g)continue;for(const kind of Object.keys(products) as Product[]){const orders=[...p.queues.values()].flat();if([...g.members].filter(id=>this.kindOf(id)===kind).length+orders.filter(o=>o.squad===slot&&o.kind===kind).length>=(target[kind]??0))continue;if(p.facilities.population+orders.length>=p.facilities.populationCap||p.facilities.construction.economy.stock.mineral<products[kind].cost)continue;const factory=p.facilities.completed.filter(s=>s.kind===factoryFor(kind)&&(p.queues.get(s.id)?.length??0)<20).sort((a,b)=>(p.queues.get(a.id)?.length??0)-(p.queues.get(b.id)?.length??0))[0];if(factory)p.enqueue(factory.id,kind,slot);}}
 }
}
