import {World,type Position,type Entity} from './world';
export class Orders {
 readonly queues=new Map<Entity,Position[]>();
 constructor(readonly world:World,readonly start:(id:Entity,p:Position)=>void){}
 append(id:Entity,p:Position){if(!this.world.positions.has(id)||!Number.isFinite(p.x)||!Number.isFinite(p.z))return false;const q=this.queues.get(id)??[];if(q.length>=64)return false;q.push({...p});this.queues.set(id,q);return true;}
 clear(id:Entity){this.queues.delete(id);}
 step(){for(const [id,q] of this.queues){if(!this.world.positions.has(id)){this.clear(id);continue;}if(this.world.motions.get(id)?.target)continue;const p=q.shift();if(p)this.start(id,p);if(!q.length)this.clear(id);}}
}
