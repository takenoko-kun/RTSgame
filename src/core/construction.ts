import {World,type Entity,type Position,type Obstacle} from './world';
import {Economy} from './economy';
export type BuildingKind='generator'|'supply'|'storage'|'factory'|'electronics'|'wall'|'turret'|'gate';
export const buildings={generator:{label:'発電施設',cost:40,half:2,seconds:12},supply:{label:'供給施設',cost:30,half:2,seconds:10},storage:{label:'資源集積所',cost:35,half:2,seconds:12},factory:{label:'車両工場',cost:60,half:2,seconds:18},electronics:{label:'電子部品工場',cost:50,half:2,seconds:15},gate:{label:'防衛ゲート',cost:20,half:1,seconds:8},wall:{label:'防衛壁',cost:8,half:1,seconds:4},turret:{label:'迎撃タレット',cost:45,half:1,seconds:12}};
export interface Site {id:number;kind:BuildingKind;position:Position;progress:number;complete:boolean;obstacle:Obstacle;workers:Set<Entity>;open?:boolean}
export class Construction{
 readonly sites=new Map<number,Site>();private next=1;
 constructor(readonly world:World,readonly economy:Economy){}
 snap(p:Position){return {x:Math.round(p.x/2)*2,z:Math.round(p.z/2)*2};}
 wallLine(a:Position,b:Position){a=this.snap(a);b=this.snap(b);const dx=b.x-a.x,dz=b.z-a.z;const horizontal=Math.abs(dx)>=Math.abs(dz);const delta=horizontal?dx:dz;return Array.from({length:Math.min(51,Math.abs(delta)/2+1)},(_,i)=>({x:a.x+(horizontal?Math.sign(delta)*i*2:0),z:a.z+(horizontal?0:Math.sign(delta)*i*2)}));}
 reserveWallLine(a:Position,b:Position){const points=this.wallLine(a,b);if(points.some(p=>!this.valid('wall',p))||this.economy.stock.mineral<points.length*buildings.wall.cost)return [];return points.map(p=>this.reserve('wall',p)!).filter(Boolean);}
 valid(kind:BuildingKind,p:Position){const h=buildings[kind].half;if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)+h>this.world.limit||Math.abs(p.z)+h>this.world.limit)return false;
 if(Math.hypot(p.x,p.z-8)>25)return false;
 if(this.world.obstacles.some(o=>Math.abs(p.x-o.x)<h+o.halfX+((kind==='wall'||kind==='gate')?0:.1)&&Math.abs(p.z-o.z)<h+o.halfZ+((kind==='wall'||kind==='gate')?0:.1)))return false;
 if([...this.sites.values()].some(s=>Math.abs(p.x-s.position.x)<h+s.obstacle.halfX&&Math.abs(p.z-s.position.z)<h+s.obstacle.halfZ))return false;
 if(this.economy.deposits.some(d=>(d.renewable||d.remaining>0)&&Math.abs(p.x-d.position.x)<h+2&&Math.abs(p.z-d.position.z)<h+2))return false;
 for(const [id,q] of this.world.positions){const r=this.world.radii.get(id)!;if(Math.abs(p.x-q.x)<h+r&&Math.abs(p.z-q.z)<h+r)return false;}return true;}
 reserve(kind:BuildingKind,p:Position):Site|null{p=this.snap(p);const b=buildings[kind];if(!this.valid(kind,p)||this.economy.stock.mineral<b.cost)return null;
 this.economy.stock.mineral-=b.cost;const obstacle={...p,halfX:b.half,halfZ:b.half};const site:Site={id:this.next++,kind,position:p,progress:0,complete:false,obstacle,workers:new Set()};this.sites.set(site.id,site);this.world.obstacles.push(obstacle);
 for(const [id,m] of this.world.motions)if(m.target)this.world.move(id,m.target);return site;}
 release(id:Entity){for(const s of this.sites.values())s.workers.delete(id);}
 assign(site:Site,id:Entity){if(site.complete||!this.economy.jobs.has(id))return;this.release(id);this.economy.manual(id);const m=this.world.motions.get(id);if(m){m.target=null;m.path=[];}site.workers.add(id);}
 cancel(id:number){const s=this.sites.get(id);if(!s||s.complete)return false;if(s.progress===0)this.economy.stock.mineral+=buildings[s.kind].cost;const index=this.world.obstacles.indexOf(s.obstacle);if(index>=0)this.world.obstacles.splice(index,1);for(const w of s.workers)this.economy.resume(w);this.sites.delete(id);return true;}
 demolish(id:number){const s=this.sites.get(id);if(!s||!s.complete)return false;const index=this.world.obstacles.indexOf(s.obstacle);if(index>=0)this.world.obstacles.splice(index,1);this.sites.delete(id);return true;}
 setGate(id:number,open:boolean){const s=this.sites.get(id);if(!s?.complete||s.kind!=='gate')return false;if(!!s.open===open)return true;if(!open){for(const [id,p] of this.world.positions){const r=this.world.radii.get(id)!;if(Math.abs(p.x-s.position.x)<1+r&&Math.abs(p.z-s.position.z)<1+r)return false;}this.world.obstacles.push(s.obstacle);}else{const i=this.world.obstacles.indexOf(s.obstacle);if(i>=0)this.world.obstacles.splice(i,1);}s.open=open;for(const [id,m] of this.world.motions)if(m.target)this.world.move(id,m.target);return true;}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;for(const s of this.sites.values()){if(s.complete)continue;let active=0;for(const id of s.workers){const p=this.world.positions.get(id),m=this.world.motions.get(id);if(!p||!m){s.workers.delete(id);continue;}const h=buildings[s.kind].half,r=this.world.radii.get(id)!;const dx=Math.abs(p.x-s.position.x),dz=Math.abs(p.z-s.position.z);if(Math.max(dx,dz)<=h+r+1.1){active++;m.target=null;m.path=[];continue;}if(m.target)continue;const a=Math.atan2(p.z-s.position.z,p.x-s.position.x);for(let i=0;i<8;i++){const angle=a+i*Math.PI/4;const k=(h+r+.6)/Math.max(Math.abs(Math.cos(angle)),Math.abs(Math.sin(angle)));this.world.move(id,{x:s.position.x+Math.cos(angle)*k,z:s.position.z+Math.sin(angle)*k});if(m.target)break;}}
 s.progress=Math.min(1,s.progress+active*dt/buildings[s.kind].seconds);if(s.progress>=1){s.complete=true;for(const id of [...s.workers]){const next=[...this.sites.values()].find(n=>!n.complete&&n.kind==='wall'&&!n.workers.size);if(s.kind==='wall'&&next)this.assign(next,id);else this.economy.resume(id);}s.workers.clear();}}}
}
