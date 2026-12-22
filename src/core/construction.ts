import {World,type Entity,type Position,type Obstacle} from './world';
import {Economy} from './economy';
export type BuildingKind='generator'|'supply'|'storage'|'factory'|'electronics'|'recovery'|'research'|'airfactory'|'radar'|'outpost'|'wall'|'turret'|'gate';
export const buildings={generator:{label:'発電施設',cost:40,half:2,seconds:12},supply:{label:'供給施設',cost:30,half:2,seconds:10},storage:{label:'資源集積所',cost:35,half:2,seconds:12},factory:{label:'車両工場',cost:60,half:2,seconds:18},airfactory:{label:'航空機工場',cost:100,half:3,seconds:25},radar:{label:'レーダー施設',cost:65,half:2,seconds:15},outpost:{label:'前線基地',cost:120,half:3,seconds:30},research:{label:'研究施設',cost:75,half:2,seconds:20},recovery:{label:'修理・復活施設',cost:65,half:2,seconds:18},electronics:{label:'電子部品工場',cost:50,half:2,seconds:15},gate:{label:'防衛ゲート',cost:20,half:1,seconds:8},wall:{label:'防衛壁',cost:8,half:1,seconds:4},turret:{label:'迎撃タレット',cost:45,half:1,seconds:12}};
export const buildingHp:Record<BuildingKind,number>={generator:300,supply:250,storage:250,factory:500,electronics:350,recovery:450,research:400,outpost:800,airfactory:550,radar:300,wall:400,turret:300,gate:300};
export function quarterTurn(n:number){return Number.isSafeInteger(n)?((n%4)+4)%4:0;}
export interface Site {rotation?:number;id:number;kind:BuildingKind;position:Position;progress:number;complete:boolean;obstacle:Obstacle;workers:Set<Entity>;open?:boolean;hp:number;maxHp:number;level:number}
export class Construction{
 researchBonus=1;
 onDestroyed:(site:Site)=>void=()=>{};
 onWork:(id:Entity,amount:number)=>void=()=>{};
 readonly sites=new Map<number,Site>();private next=1;
 constructor(readonly world:World,readonly economy:Economy){}
 restore(sites:Map<number,Site>,nextId?:number){const copy=structuredClone(sites);let max=0;for(const [id,s] of copy){if(id!==s.id||!Number.isSafeInteger(id)||id<=0||!Object.hasOwn(buildings,s.kind)||!Number.isFinite(s.position.x)||!Number.isFinite(s.position.z)||!Number.isFinite(s.progress)||s.progress<0||s.progress>1)throw Error('Invalid saved site');s.rotation=quarterTurn(s.rotation??0);max=Math.max(max,id);}for(const s of this.sites.values()){this.world.removeObstacle(s.obstacle);}this.sites.clear();for(const [id,s] of copy){this.sites.set(id,s);if(!(s.kind==='gate'&&s.open))this.world.addObstacle(s.obstacle);}this.next=Math.max(max+1,nextId??1);}
 get nextSiteId(){return this.next;}
 upgradeCost(s:Site){return Math.ceil(buildings[s.kind].cost*(.5+.25*(s.level-1)));}
 upgrade(id:number){const s=this.sites.get(id);if(!s?.complete)return false;const cost=this.upgradeCost(s);if(this.economy.stock.mineral<cost)return false;this.economy.stock.mineral-=cost;const ratio=s.hp/s.maxHp;s.level++;s.maxHp=buildingHp[s.kind]*(1+.15*Math.log(s.level));s.hp=s.maxHp*ratio;return true;}
 snap(p:Position){return {x:Math.round(p.x/2)*2,z:Math.round(p.z/2)*2};}
 wallLine(a:Position,b:Position){a=this.snap(a);b=this.snap(b);const dx=b.x-a.x,dz=b.z-a.z;const horizontal=Math.abs(dx)>=Math.abs(dz);const delta=horizontal?dx:dz;return Array.from({length:Math.min(51,Math.abs(delta)/2+1)},(_,i)=>({x:a.x+(horizontal?Math.sign(delta)*i*2:0),z:a.z+(horizontal?0:Math.sign(delta)*i*2)}));}
 reserveWallLine(a:Position,b:Position,rotation=0){const points=this.wallLine(a,b);if(points.some(p=>!this.valid('wall',p))||this.economy.stock.mineral<points.length*buildings.wall.cost)return [];return points.map(p=>this.reserve('wall',p,rotation)!).filter(Boolean);}
 canClaim:(p:Position)=>boolean=()=>false;
 owns(p:Position){return Math.hypot(p.x,p.z-8)<=25||[...this.sites.values()].some(s=>s.complete&&s.kind==='outpost'&&Math.hypot(p.x-s.position.x,p.z-s.position.z)<=25);}
 private overlapsSite(p:Position,h:number){for(const s of this.sites.values())if(Math.abs(p.x-s.position.x)<h+s.obstacle.halfX&&Math.abs(p.z-s.position.z)<h+s.obstacle.halfZ)return true;return false;}
 valid(kind:BuildingKind,p:Position){const h=buildings[kind].half;if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)+h>this.world.limit||Math.abs(p.z)+h>this.world.limit)return false;
 if(!this.owns(p)&&!(kind==='outpost'&&this.canClaim(p)))return false;
 if(this.world.obstacles.some(o=>Math.abs(p.x-o.x)<h+o.halfX+((kind==='wall'||kind==='gate')?0:.1)&&Math.abs(p.z-o.z)<h+o.halfZ+((kind==='wall'||kind==='gate')?0:.1)))return false;
 if(this.overlapsSite(p,h))return false;
 if(this.economy.deposits.some(d=>(d.renewable||d.remaining>0)&&Math.abs(p.x-d.position.x)<h+2&&Math.abs(p.z-d.position.z)<h+2))return false;
 for(const [id,q] of this.world.positions){const r=this.world.radii.get(id)!;if(Math.abs(p.x-q.x)<h+r&&Math.abs(p.z-q.z)<h+r)return false;}return true;}
 reserve(kind:BuildingKind,p:Position,rotation=0):Site|null{p=this.snap(p);const b=buildings[kind];if(!this.valid(kind,p)||this.economy.stock.mineral<b.cost)return null;
 this.economy.stock.mineral-=b.cost;const obstacle={...p,halfX:b.half,halfZ:b.half};const site:Site={id:this.next++,kind,rotation:quarterTurn(rotation),position:p,progress:0,complete:false,obstacle,workers:new Set(),level:1,hp:buildingHp[kind],maxHp:buildingHp[kind]};this.sites.set(site.id,site);this.world.addObstacle(obstacle);
 this.world.replanBlockedRoutes();return site;}
 release(id:Entity){for(const s of this.sites.values())s.workers.delete(id);}
 assign(site:Site,id:Entity){if(site.complete||!this.economy.jobs.has(id))return;this.release(id);this.economy.manual(id);const m=this.world.motions.get(id);if(m){m.target=null;m.path=[];}site.workers.add(id);}
 cancel(id:number){const s=this.sites.get(id);if(!s||s.complete)return false;if(s.progress===0)this.economy.stock.mineral+=buildings[s.kind].cost;this.world.removeObstacle(s.obstacle);for(const w of s.workers)this.economy.resume(w);this.sites.delete(id);return true;}
 demolish(id:number){const s=this.sites.get(id);if(!s||!s.complete)return false;this.world.removeObstacle(s.obstacle);this.sites.delete(id);return true;}
 damage(id:number,amount:number){const s=this.sites.get(id);if(!s||!Number.isFinite(amount)||amount<=0)return false;s.hp=Math.max(0,s.hp-amount);if(s.hp===0){this.world.removeObstacle(s.obstacle);for(const w of s.workers)this.economy.resume(w);this.sites.delete(id);this.onDestroyed(s);this.world.replanRoutes();}return true;}
 setGate(id:number,open:boolean){const s=this.sites.get(id);if(!s?.complete||s.kind!=='gate')return false;if(!!s.open===open)return true;if(!open){for(const [id,p] of this.world.positions){const r=this.world.radii.get(id)!;if(Math.abs(p.x-s.position.x)<1+r&&Math.abs(p.z-s.position.z)<1+r)return false;}this.world.addObstacle(s.obstacle);}else{this.world.removeObstacle(s.obstacle);}s.open=open;this.world.replanRoutes();return true;}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;for(const s of this.sites.values()){if(s.complete)continue;let active=0;const contributors:Entity[]=[];for(const id of s.workers){const p=this.world.positions.get(id),m=this.world.motions.get(id);if(!p||!m){s.workers.delete(id);continue;}const h=buildings[s.kind].half,r=this.world.radii.get(id)!;const dx=Math.abs(p.x-s.position.x),dz=Math.abs(p.z-s.position.z);if(Math.max(dx,dz)<=h+r+1.1){active++;contributors.push(id);m.target=null;m.path=[];continue;}if(m.target)continue;const a=Math.atan2(p.z-s.position.z,p.x-s.position.x);for(let i=0;i<8;i++){const angle=a+i*Math.PI/4;const k=(h+r+.6)/Math.max(Math.abs(Math.cos(angle)),Math.abs(Math.sin(angle)));this.world.move(id,{x:s.position.x+Math.cos(angle)*k,z:s.position.z+Math.sin(angle)*k});if(m.target)break;}}
 const before=s.progress;s.progress=Math.min(1,s.progress+active*dt*this.researchBonus/buildings[s.kind].seconds);if(active)for(const id of contributors)this.onWork(id,(s.progress-before)*buildings[s.kind].seconds/active);if(s.progress>=1){s.complete=true;for(const id of [...s.workers]){const next=[...this.sites.values()].find(n=>!n.complete&&n.kind==='wall'&&!n.workers.size);if(s.kind==='wall'&&next)this.assign(next,id);else this.economy.resume(id);}s.workers.clear();}}}
}
