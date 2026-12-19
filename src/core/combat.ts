import {World,type Entity,type Position} from './world';
export interface Fighter {team:number;hp:number;maxHp:number;damage:number;range:number;cooldown:number;remaining:number;projectileSpeed:number}
export interface Shot {id:number;source:Entity;target:Entity;team:number;damage:number;speed:number;position:Position}
export class Combat {
 readonly fighters=new Map<Entity,Fighter>();
 readonly shots=new Map<number,Shot>();
 private next=1;
 constructor(readonly world:World,readonly onDeath:(id:Entity)=>void=()=>{}){}
 register(id:Entity,stats:Omit<Fighter,'remaining'|'hp'>){if(!this.world.positions.has(id)||![stats.maxHp,stats.damage,stats.range,stats.cooldown,stats.projectileSpeed].every(Number.isFinite)||stats.maxHp<=0||stats.damage<0||stats.range<0||stats.cooldown<=0||stats.projectileSpeed<=0)throw Error('Invalid fighter');this.fighters.set(id,{...stats,hp:stats.maxHp,remaining:0});}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;
 for(const [id,f] of this.fighters){const p=this.world.positions.get(id);if(!p){this.fighters.delete(id);continue;}f.remaining=Math.max(0,f.remaining-dt);if(f.remaining>0||f.damage===0)continue;
 let target:Entity|undefined,best=f.range;
 for(const [other,g] of this.fighters){if(g.team===f.team||g.hp<=0)continue;const q=this.world.positions.get(other);if(!q)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<=best&&this.world.segment(p,q,0)){target=other;best=d;}}
 if(target!==undefined){const shot={id:this.next++,source:id,target,team:f.team,damage:f.damage,speed:f.projectileSpeed,position:{...p}};this.shots.set(shot.id,shot);f.remaining=f.cooldown;}
 }
 for(const [id,s] of this.shots){const q=this.world.positions.get(s.target),f=this.fighters.get(s.target);if(!q||!f||f.team===s.team){this.shots.delete(id);continue;}const dx=q.x-s.position.x,dz=q.z-s.position.z,d=Math.hypot(dx,dz),travel=Math.min(d,s.speed*dt);const next=d>0?{x:s.position.x+dx/d*travel,z:s.position.z+dz/d*travel}:{...q};if(!this.world.segment(s.position,next,0)){this.shots.delete(id);continue;}s.position=next;if(travel>=d){this.shots.delete(id);f.hp=Math.max(0,f.hp-s.damage);if(f.hp===0){this.fighters.delete(s.target);this.world.remove(s.target);this.onDeath(s.target);}}}
 }
}
