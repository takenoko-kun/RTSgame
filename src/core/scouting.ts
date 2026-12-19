import {Combat} from './combat';import {Fog} from './fog';import type {Position} from './world';
function wontScout(c:Combat,id:number){return (c.world.motions.get(id)?.speed??0)<8;}
export class Scouting {
 radius=100;readonly scouts=new Map<number,{home:Position;target?:Position}>();private elapsed=0;
 constructor(readonly combat:Combat,readonly fog:Fog){}
 enable(id:number){const p=this.combat.world.positions.get(id),f=this.combat.fighters.get(id);if(!p||!f||f.team!==1||(!f.damage&&wontScout(this.combat,id)))return false;this.scouts.set(id,{home:{...p}});this.combat.setStance(id,'passive');return true;}
 cancel(id:number){if(this.scouts.delete(id))this.combat.setStance(id,'hold');}
 step(dt:number){this.elapsed+=dt;if(this.elapsed<1)return;this.elapsed=0;const w=this.combat.world;for(const [id,s] of this.scouts){const p=w.positions.get(id),f=this.combat.fighters.get(id);if(!p||!f){this.scouts.delete(id);continue;}if(f.hp/f.maxHp<.5){this.cancel(id);this.combat.clearOrder(id);w.move(id,s.home);continue;}if(w.motions.get(id)?.target)continue;let best=Infinity,target:Position|undefined;for(let z=-this.radius;z<=this.radius;z+=12)for(let x=-this.radius;x<=this.radius;x+=12){if(Math.hypot(x,z)>this.radius)continue;const q={x:s.home.x+x,z:s.home.z+z};if(this.fog.state(q.x,q.z)!==0||!w.clear(q,w.radii.get(id)??0))continue;if([...this.scouts].some(([n,a])=>n!==id&&a.target&&Math.hypot(a.target.x-q.x,a.target.z-q.z)<20))continue;if([...this.combat.fighters].some(([n,g])=>{const e=w.positions.get(n);return g.team!==1&&e&&this.fog.state(e.x,e.z)===2&&Math.hypot(e.x-q.x,e.z-q.z)<20;}))continue;const d=Math.hypot(p.x-q.x,p.z-q.z);if(d<best){best=d;target=q;}}if(target){this.combat.clearOrder(id);w.move(id,target);s.target=target;}else{this.cancel(id);w.move(id,s.home);}}}
}
