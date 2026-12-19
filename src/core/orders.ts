import {World,type Position,type Entity} from './world';
export type Order={kind:'move';position:Position}|{kind:'attack';target:Entity}|{kind:'gather'|'build'|'repair';target:number};
export class Orders {
 readonly queues=new Map<Entity,Order[]>();
 readonly repeating=new Set<Entity>();
 setRepeat(id:Entity,on:boolean){if(on&&this.queues.get(id)?.length)this.repeating.add(id);else this.repeating.delete(id);}
 patrol(id:Entity,destination:Position){const p=this.world.positions.get(id);if(!p||!Number.isFinite(destination.x)||!Number.isFinite(destination.z))return false;this.clear(id);this.append(id,destination);this.append(id,p);this.setRepeat(id,true);return true;}
 constructor(readonly world:World,readonly start:(id:Entity,p:Position)=>void,readonly attack:(id:Entity,target:Entity)=>void=()=>{},readonly busy:(id:Entity)=>boolean=()=>false,readonly work:(id:Entity,kind:'gather'|'build'|'repair',target:number)=>void=()=>{}){}
 private push(id:Entity,order:Order){if(!this.world.positions.has(id))return false;const q=this.queues.get(id)??[];if(q.length>=64)return false;q.push(order);this.queues.set(id,q);return true;}
 append(id:Entity,p:Position){return Number.isFinite(p.x)&&Number.isFinite(p.z)&&this.push(id,{kind:'move',position:{...p}});}
 appendAttack(id:Entity,target:Entity){return id!==target&&this.world.positions.has(target)&&this.push(id,{kind:'attack',target});}
 appendWork(id:Entity,kind:'gather'|'build'|'repair',target:number){return this.push(id,{kind,target});}
 cancel(id:Entity,index:number){const q=this.queues.get(id);if(!q||!Number.isInteger(index)||index<0||index>=q.length)return false;q.splice(index,1);if(!q.length)this.clear(id);return true;}
 reorder(id:Entity,index:number,delta:number){const q=this.queues.get(id),next=index+delta;if(!q||!Number.isInteger(index)||!Number.isInteger(delta)||index<0||index>=q.length||next<0||next>=q.length)return false;const [o]=q.splice(index,1);q.splice(next,0,o);return true;}
 clear(id:Entity){this.queues.delete(id);this.repeating.delete(id);}
 step(){for(const [id,q] of this.queues){if(!this.world.positions.has(id)){this.clear(id);continue;}if(this.world.motions.get(id)?.target||this.busy(id))continue;const o=q.shift();if(o?.kind==='move')this.start(id,o.position);else if(o?.kind==='attack'){if(this.world.positions.has(o.target))this.attack(id,o.target);}else if(o)this.work(id,o.kind,o.target);if(o&&this.repeating.has(id)&&(o.kind==='move'||o.kind==='gather'))q.push(o);if(!q.length)this.clear(id);}}
}
