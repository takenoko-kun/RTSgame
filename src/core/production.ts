import {Facilities} from './facilities';
import type {Position} from './world';
export type Product='worker'|'light'|'heavy'|'scout'|'walker'|'artillery'|'aircraft'|'drone';
export const products={drone:{label:'支援ドローン',cost:50,time:14},aircraft:{label:'航空戦闘機',cost:90,time:22},artillery:{label:'長距離砲撃車',cost:80,time:20},walker:{label:'多脚型戦闘機',cost:45,time:12},scout:{label:'高速偵察車',cost:25,time:7},worker:{label:'万能作業機',cost:20,time:6},light:{label:'軽装甲戦闘車',cost:35,time:10},heavy:{label:'重装甲戦車',cost:55,time:15}};
export function factoryFor(kind:Product){return kind==='aircraft'||kind==='drone'?'airfactory':'factory';}
export interface Order{ id:number;kind:Product;progress:number;reserved:boolean;autoWorker?:boolean;squad?:number;rally?:Position }
export class Production{
 researchBonus=1;
 organic=false;
 crystal=false;
 profile(kind:Product){return this.crystal?{...products[kind],...crystalProduction[kind]}:this.organic?{...products[kind],...organicProduction[kind]}:products[kind];}
 readonly rallies=new Map<number,Position>();
 setRally(id:number,p:Position){if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||!this.facilities.completed.some(s=>s.id===id&&(s.kind==='factory'||s.kind==='airfactory')))return false;this.rallies.set(id,{...p});return true;}
 restoreQueues(q:Map<number,Order[]>){this.queues.clear();for(const [id,orders] of q)this.queues.set(id,structuredClone(orders));this.next=Math.max(0,...[...this.queues.values()].flat().map(o=>o.id))+1;}
 readonly queues=new Map<number,Order[]>();private next=1;
 constructor(readonly facilities:Facilities,readonly spawn:(kind:Product,p:Position,order?:Order)=>boolean){}
 enqueue(factory:number,kind:Product,squad?:number,autoWorker=false){if(!this.facilities.completed.some(s=>s.id===factory&&s.kind===factoryFor(kind)))return false;const q=this.queues.get(factory)??[];if(q.length>=20)return false;const stock=this.facilities.construction.economy.stock;const reserved=q.every(o=>o.reserved)&&stock.mineral>=this.profile(kind).cost;if(reserved)stock.mineral-=this.profile(kind).cost;q.push({id:this.next++,kind,progress:0,reserved,squad,...(autoWorker&&kind==='worker'?{autoWorker:true}:{})});this.queues.set(factory,q);return true;}
 reorder(factory:number,id:number,delta:number){const q=this.queues.get(factory),i=q?.findIndex(o=>o.id===id)??-1,next=i+delta;if(!q||!Number.isInteger(delta)||i<0||next<0||next>=q.length||q[i].progress>0||q[next].progress>0)return false;const [o]=q.splice(i,1);q.splice(next,0,o);return true;}
 cancel(factory:number,id:number){const q=this.queues.get(factory);const i=q?.findIndex(o=>o.id===id)??-1;if(!q||i<0)return false;const o=q[i];if(o.reserved&&o.progress===0)this.facilities.construction.economy.stock.mineral+=this.profile(o.kind).cost;q.splice(i,1);return true;}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;const stock=this.facilities.construction.economy.stock;for(const [id,q] of this.queues){const factory=this.facilities.completed.find(s=>s.id===id&&(s.kind==='factory'||s.kind==='airfactory'));if(!factory){for(const o of q)if(o.reserved&&o.progress===0)stock.mineral+=this.profile(o.kind).cost;this.queues.delete(id);this.rallies.delete(id);continue;}const o=q[0];if(!o)continue;const p=this.profile(o.kind);if(!o.reserved){if(stock.mineral<p.cost)continue;stock.mineral-=p.cost;o.reserved=true;}if(!this.facilities.canProduce)continue;o.progress=Math.min(1,o.progress+dt*this.researchBonus*(1+.15*Math.log(factory.level))*this.facilities.efficiencyFor(id)/p.time);if(o.progress>=1&&o.autoWorker&&o.kind==="worker"&&this.facilities.construction.economy.inDanger(factory.position,4))continue;if(o.progress>=1&&this.spawn(o.kind,factory.position,{...o,rally:o.autoWorker&&o.kind==='worker'?undefined:this.rallies.get(id)}))q.shift();}}
}

export const organicProduction:Record<Product,{cost:number;time:number}>={worker:{cost:20,time:6},light:{cost:30,time:10},heavy:{cost:70,time:15},scout:{cost:20,time:6},walker:{cost:50,time:13},artillery:{cost:85,time:20},aircraft:{cost:80,time:20},drone:{cost:45,time:14}};

export const crystalProduction:Record<Product,{cost:number;time:number}>={worker:{cost:22,time:5},light:{cost:38,time:9},heavy:{cost:65,time:16},scout:{cost:28,time:6},walker:{cost:52,time:12},artillery:{cost:95,time:23},aircraft:{cost:95,time:21},drone:{cost:48,time:12}};
