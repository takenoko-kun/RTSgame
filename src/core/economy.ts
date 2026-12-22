import {World,type Entity,type Position} from './world';
export type Resource='mineral'|'energy'|'rare'|'components';
export interface Deposit {id:number;kind:Exclude<Resource,'components'>;position:Position;remaining:number;renewable:boolean}
export interface Job {deposit:number|null;cargo:number;kind:Resource;phase:'idle'|'travel'|'gather'|'return';timer:number;auto:boolean}
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z);
export class Economy {
 readonly stock:Record<Resource,number>={mineral:100,energy:50,rare:0,components:0};
 readonly jobs=new Map<Entity,Job>();
 canMine:(d:Deposit)=>boolean=()=>true;
 researchBonus=1;
 onDelivery:(id:Entity,amount:number)=>void=()=>{};
 extraDocks:Position[]=[];
 nearestDock(pos:Position){return [this.dock,...this.extraDocks].filter(p=>this.world.clear(p,.8)).sort((a,b)=>distance(pos,a)-distance(pos,b))[0]??this.dock;}
 readonly priorities:Record<Deposit['kind'],number>={mineral:2,energy:2,rare:1};
 setPriority(kind:Deposit['kind'],value:number){if(Number.isInteger(value)&&value>=0&&value<=3){this.priorities[kind]=value;for(const [id,j] of this.jobs){if(!j.auto||j.cargo>0)continue;j.deposit=null;j.timer=0;const m=this.world.motions.get(id);if(m){m.target=null;m.path=[];}}}}
 resume(id:Entity){const j=this.jobs.get(id);if(j){j.auto=true;j.deposit=null;j.timer=0;j.phase='idle';const m=this.world.motions.get(id);if(m){m.target=null;m.path=[];}}}
 constructor(readonly world:World,readonly deposits:Deposit[],readonly dock:Position){}
 register(id:Entity){this.jobs.set(id,{deposit:null,cargo:0,kind:'mineral',phase:'idle',timer:0,auto:true});}
 manual(id:Entity){const j=this.jobs.get(id);if(j){j.auto=false;j.phase='idle';j.deposit=null;j.timer=0;}}
 assign(id:Entity,deposit:number){const j=this.jobs.get(id);if(!j||!this.deposits.some(d=>d.id===deposit&&this.canMine(d)))return;j.auto=true;j.deposit=deposit;j.phase='idle';j.timer=0;}
 private progress=new WeakMap<Job,{x:number;z:number;elapsed:number;attempt:number}>();
 private approach(id:Entity,p:Position,range:number,dt:number):boolean{
  const pos=this.world.positions.get(id)!;const job=this.jobs.get(id)!;
  if(distance(pos,p)<=range){this.progress.delete(job);return true;}
  let watch=this.progress.get(job);
  if(!watch){watch={...pos,elapsed:0,attempt:0};this.progress.set(job,watch);}
  if(this.world.motions.get(id)?.target)watch.elapsed+=dt;
  if(distance(pos,watch)>1){watch.x=pos.x;watch.z=pos.z;watch.elapsed=0;}
  if(watch.elapsed>=2){
    watch.elapsed=0;
    // A blocked worker backs out sideways before approaching again.
    const a=Math.atan2(pos.z-p.z,pos.x-p.x)+(++watch.attempt%2?1:-1)*1.3;
    this.world.move(id,{x:pos.x+4*Math.cos(a),z:pos.z+4*Math.sin(a)});
    return false;
  }

  if(this.world.motions.get(id)?.target)return false;
  const angle=Math.atan2(pos.z-p.z,pos.x-p.x);
  for(let i=0;i<12;i++){const a=angle+i*Math.PI/6;const goal={x:p.x+Math.cos(a)*range*.8,z:p.z+Math.sin(a)*range*.8};if(!this.world.clear(goal,this.world.radii.get(id)!))continue;this.world.move(id,goal);if(this.world.motions.get(id)?.target)break;}
  return false;
 }
 step(dt:number){
  if(!Number.isFinite(dt)||dt<=0)return;
  for(const [id,j] of this.jobs){
   const pos=this.world.positions.get(id);if(!pos){this.jobs.delete(id);continue;}if(!j.auto)continue;
   if(j.cargo>0&&j.phase!=='gather'){j.phase='return';if(this.approach(id,this.nearestDock(pos),3.5,dt)){this.stock[j.kind]+=j.cargo;this.onDelivery(id,j.cargo);j.cargo=0;j.phase='idle';const m=this.world.motions.get(id)!;m.target=null;m.path=[];}continue;}
   let d=this.deposits.find(d=>d.id===j.deposit&&(d.renewable||d.remaining>0));
   if(d&&!this.canMine(d)){
     const motion=this.world.motions.get(id);
     if(motion){motion.target=null;motion.path=[];}
     j.deposit=null;j.timer=0;d=undefined;
   }
   if(!d){d=this.deposits.filter(d=>(d.renewable||d.remaining>0)&&this.priorities[d.kind]>0&&this.canMine(d)).sort((a,b)=>this.priorities[b.kind]-this.priorities[a.kind]||distance(pos,a.position)-distance(pos,b.position))[0];j.deposit=d?.id??null;j.timer=0;}
   if(!d){j.phase='idle';continue;}
   j.phase='travel';if(!this.approach(id,d.position,3,dt))continue;
   const m=this.world.motions.get(id)!;m.target=null;m.path=[];j.phase='gather';j.timer+=dt*this.researchBonus;
   if(j.timer>=2){j.timer=0;const amount=d.renewable?10:Math.min(10,d.remaining);if(!d.renewable)d.remaining-=amount;j.cargo=amount;j.kind=d.kind;j.phase='return';}
  }
 }
}
