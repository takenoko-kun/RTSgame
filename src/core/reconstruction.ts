import {buildings,type Construction} from './construction';
import type {Position} from './world';

export class Reconstruction {
 enabled=false;
 private pending:Position[]=[];
 private active=new Set<number>();
 constructor(private b:Construction){
  b.onDestroyed=s=>{
   if(this.enabled&&s.kind==='turret'&&(s.complete||this.active.has(s.id))){
    this.pending.push({...s.position});
   }
   this.active.delete(s.id);
  };
 }
 snapshot(){return {enabled:this.enabled,pending:this.pending,active:[...this.active]};}
 restore(state?:ReturnType<Reconstruction['snapshot']>){
  this.enabled=state?.enabled===true;
  this.pending=Array.isArray(state?.pending)?state.pending.filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)).map(p=>({...p})):[];
  this.active=new Set(Array.isArray(state?.active)?state.active.filter(id=>this.b.sites.get(id)?.kind==='turret'):[]);
 }
 get reserve(){return this.enabled?Math.min(2,this.pending.length)*buildings.turret.cost:0;}
 get workerFloor(){
  if(!this.reserve)return 0;
  let miners=0;
  for(const [id,job] of this.b.economy.jobs){
   if(job.auto&&this.b.world.positions.has(id)&&++miners>=3)return this.reserve;
  }
  return 0;
 }
 step(){
  const b=this.b,e=b.economy,w=b.world;
  if(!this.enabled){this.pending=[];this.active.clear();return;}
  const worker=(p:Position)=>{
   let best=Infinity,chosen:number|undefined;
   for(const [id,j] of e.jobs){
    const q=w.positions.get(id);
    if(!q||!j.auto||j.cargo||e.inDanger(q,5))continue;
    const d=Math.hypot(q.x-p.x,q.z-p.z);
    if(d<best&&d<30){chosen=id;best=d;}
   }
   return chosen;
  };
  for(const id of this.active){
   const s=b.sites.get(id);
   if(!s||s.complete){this.active.delete(id);continue;}
   if(e.inDanger(s.position,5)){
    for(const key of s.workers)e.resume(key);
    s.workers.clear();
   }else if(!s.workers.size){
    const key=worker(s.position);
    if(key!==undefined)b.assign(s,key);
   }
  }
  this.pending=this.pending.filter(p=>b.owns(p)&&![...b.sites.values()].some(s=>
   Math.abs(s.position.x-p.x)<s.obstacle.halfX+1&&Math.abs(s.position.z-p.z)<s.obstacle.halfZ+1));
  if(e.stock.mineral<buildings.turret.cost)return;
  for(const p of this.pending){
   if(e.inDanger(p,6)||!b.valid('turret',p))continue;
   const key=worker(p);
   if(key===undefined)continue;
   const s=b.reserve('turret',p);
   if(!s)continue;
   this.pending.splice(this.pending.indexOf(p),1);
   this.active.add(s.id);
   b.assign(s,key);
   break;
  }
 }
}
