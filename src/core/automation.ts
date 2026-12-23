import {buildings} from './construction';
import {Reconstruction} from './reconstruction';
import {Facilities} from './facilities';
import {Production,products,factoryFor,type Product} from './production';
export const componentRecipes={standard:{mineral:10,energy:5,time:4},crystal:{mineral:6,energy:9,time:4}};
export class Automation {
 recipe(){return this.production.crystal?componentRecipes.crystal:componentRecipes.standard;}
 progressFor(id:number){return Math.min(1,(this.progress.get(id)??0)/this.recipe().time);}
 snapshotProgress(){return {rebuild:this.rebuild.snapshot(),progress:new Map(this.progress),elapsed:this.elapsed};}
 restoreProgress(state?:{progress:Map<number,number>;elapsed:number;rebuild?:ReturnType<Reconstruction["snapshot"]>}){this.resetProgress();if(!state||!(state.progress instanceof Map))return;this.rebuild.restore(state.rebuild);for(const [id,n] of state.progress)if(Number.isFinite(n)&&n>=0&&n<this.recipe().time&&this.facilities.completed.some(s=>s.id===id&&s.kind==='electronics'))this.progress.set(id,n);if(Number.isFinite(state.elapsed))this.elapsed=Math.max(0,Math.min(1,state.elapsed));}
 resetProgress(){this.rebuild.restore();this.progress.clear();this.elapsed=0;}
 componentTarget=0;
 readonly targets:Record<Product,number>={worker:0,light:0,heavy:0,scout:0,walker:0,artillery:0,aircraft:0,drone:0};
 private progress=new Map<number,number>();
 private elapsed=0;
 readonly rebuild:Reconstruction;
 constructor(readonly facilities:Facilities,readonly production:Production,readonly count:(kind:Product)=>number){this.rebuild=new Reconstruction(facilities.construction);}
 get workerReserve(){return Math.min(2,this.targets.worker)*this.production.profile('worker').cost;}
 private hasLongHaul(minimum:number){
  const e=this.facilities.construction.economy;
  let carriers=0;
  for(const j of e.jobs.values()){
   if(!j.auto||j.deposit===null)continue;
   const d=e.deposits.find(d=>d.id===j.deposit&&d.kind==='mineral');
   if(!d)continue;
   const dock=e.nearestDock(d.position);
   if(Math.hypot(d.position.x-dock.x,d.position.z-dock.z)>=100&&++carriers>=minimum)return true;
  }
  return false;
 }
 get longHaulReserve(){
  if(!this.rebuild.enabled||!this.workerReserve||this.count('light')<4)return 0;
  return this.hasLongHaul(3)?this.production.profile('worker').cost:0;
 }
 get expansionReserve(){
  if(!this.rebuild.enabled||!this.workerReserve)return 0;
  const lights=this.count('light');
  if(lights>=4&&!this.hasLongHaul(1)&&this.facilities.completed.filter(s=>s.kind==='turret'&&s.hp<=s.maxHp/4).length>=2)
   return 2*buildings.turret.cost-this.workerReserve;
  if(lights<5){
   if(!this.hasLongHaul(1))return 0;
   const incoming=[...this.production.queues.values()].flat().filter(o=>o.kind==='light').length;
   if(lights+incoming<5)return 0;
  }
  return this.facilities.completed.some(s=>s.kind==='turret')?buildings.turret.cost:0;
 }
 step(dt:number){
  if(!Number.isFinite(dt)||dt<=0)return;
  const stock=this.facilities.construction.economy.stock;
  const recipe=this.recipe();
  // Protect up to two replacement workers only when the player set a worker target.
  const reserve=Math.max(this.workerReserve,this.rebuild.reserve);
  const factories=this.facilities.completed.filter(s=>s.kind==='electronics');
  for(const id of this.progress.keys())if(!factories.some(s=>s.id===id))this.progress.delete(id);
  for(const f of factories){
   if(stock.components>=this.componentTarget||stock.mineral<recipe.mineral+reserve||stock.energy<recipe.energy)continue;
   const p=(this.progress.get(f.id)??0)+dt*(1+.15*Math.log(f.level))*this.facilities.efficiencyFor(f.id);
   if(p>=recipe.time){stock.mineral-=recipe.mineral;stock.energy-=recipe.energy;stock.components++;this.progress.set(f.id,0);}else this.progress.set(f.id,p);
  }
  this.elapsed+=dt;if(this.elapsed<1)return;this.elapsed=0;
  this.rebuild.step();
  const vehicles=this.facilities.completed.filter(s=>(s.kind==='factory'||s.kind==='airfactory')&&(this.production.queues.get(s.id)?.length??0)<20);
  const kinds=Object.keys(products) as Product[];
  kinds.unshift(...kinds.splice(kinds.indexOf('worker'),1));
  for(const kind of kinds){
   const queued=[...this.production.queues.values()].flat().filter(o=>o.kind===kind).length;
   if(this.count(kind)+queued>=this.targets[kind])continue;
   // Keep enough automatic miners to recover even if the last turret falls.
   const protectedOre=kind==='worker'?this.rebuild.workerFloor:reserve+(kind==='light'?Math.max(this.longHaulReserve,this.expansionReserve):0);
   if(stock.mineral<this.production.profile(kind).cost+protectedOre)continue;
   if(this.facilities.population+[...this.production.queues.values()].reduce((n,q)=>n+q.length,0)>=this.facilities.populationCap)break;
   const f=vehicles.filter(s=>(kind!=='worker'||!this.facilities.construction.economy.inDanger(s.position,4))&&s.kind===factoryFor(kind)&&(this.production.queues.get(s.id)?.length??0)<20).sort((a,b)=>(this.production.queues.get(a.id)?.length??0)-(this.production.queues.get(b.id)?.length??0))[0];
   if(f)this.production.enqueue(f.id,kind,undefined,kind==='worker');
  }
 }
}
