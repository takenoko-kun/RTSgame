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
 readonly longHaulCapacity=13;
 onDelivery:(id:Entity,amount:number)=>void=()=>{};
 extraDocks:Position[]=[];
 nearestDock(pos:Position){return [this.dock,...this.extraDocks].filter(p=>this.world.clear(p,.8)).sort((a,b)=>distance(pos,a)-distance(pos,b))[0]??this.dock;}
 readonly priorities:Record<Deposit['kind'],number>={mineral:2,energy:2,rare:1};
 setPriority(kind:Deposit['kind'],value:number){if(Number.isInteger(value)&&value>=0&&value<=3){this.priorities[kind]=value;for(const [id,j] of this.jobs){if(!j.auto||j.cargo>0)continue;j.deposit=null;j.timer=0;const m=this.world.motions.get(id);if(m){m.target=null;m.path=[];}}}}
 resume(id:Entity){const j=this.jobs.get(id);if(j){this.fleeing.delete(j);j.auto=true;j.deposit=null;j.timer=0;j.phase='idle';const m=this.world.motions.get(id);if(m){m.target=null;m.path=[];}}}
 constructor(readonly world:World,readonly deposits:Deposit[],readonly dock:Position){}
 register(id:Entity){this.jobs.set(id,{deposit:null,cargo:0,kind:'mineral',phase:'idle',timer:0,auto:true});}
 manual(id:Entity){const j=this.jobs.get(id);if(j){this.fleeing.delete(j);j.auto=false;j.phase='idle';j.deposit=null;j.timer=0;}}
 assign(id:Entity,deposit:number){const j=this.jobs.get(id);if(!j||!this.deposits.some(d=>d.id===deposit&&this.canMine(d)))return;this.fleeing.delete(j);j.auto=true;j.deposit=deposit;j.phase='idle';j.timer=0;}
 private progress=new WeakMap<Job,{x:number;z:number;elapsed:number;attempt:number}>();
 private returns=new WeakMap<Job,{best:number,elapsed:number,blocked?:boolean}>();
 private clearReturnLane(id:Entity,j:Job,pos:Position,dock:Position,dt:number){
  const gap=distance(pos,dock),trip=this.returns.get(j);
  if(gap<=30){this.returns.delete(j);return;}
  if(!trip||gap<trip.best-2){this.returns.set(j,{best:gap,elapsed:0});return;}
  if((trip.elapsed+=dt)<30)return;
  trip.elapsed=0;
  // Sideways movement around another loaded worker can mask a jam.
  for(const [other,job] of this.jobs){
   const p=this.world.positions.get(other);
   if(id===other||!p||!job.auto||job.phase!=='return'||!job.cargo||job.kind!=='mineral'||distance(pos,p)>6)continue;
   const away=Math.atan2(pos.z-p.z,pos.x-p.x);
   for(const turn of [0,.5,-.5,1,-1,1.5,-1.5,2,-2]){
    const goal={x:pos.x+6*Math.cos(away+turn),z:pos.z+6*Math.sin(away+turn)};
    if(!this.world.canStepTo(id,goal)||this.inDanger(goal,0))continue;
    trip.blocked=false;
    this.progress.delete(j);
    this.world.move(id,goal);
    return;
   }
  }
  // A lone carrier can orbit its escort without coming any closer to home.
  if(!trip.blocked){trip.blocked=true;return;}
  trip.blocked=false;
  this.detourSolo(id,j,pos,dock);
 }
 private detourSolo(id:Entity,j:Job,pos:Position,dock:Position){
  const heading=Math.atan2(dock.z-pos.z,dock.x-pos.x);
  for(const turn of [0,.65,-.65,1,-1,1.4,-1.4,1.9,-1.9,2.4,-2.4]){
   const goal={x:pos.x+8*Math.cos(heading+turn),z:pos.z+8*Math.sin(heading+turn)};
   if(!this.world.canStepTo(id,goal)||this.inDanger(goal,0))continue;
   this.progress.delete(j);
   this.world.move(id,goal);
   return;
  }
 }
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
    if(this.deposits.some(d=>d.id===job.deposit&&d.kind==='mineral'&&distance(d.position,this.dock)>30)){
     const radius=this.world.radii.get(id)!;
     // Alternate sides, checking the whole sidestep rather than only its endpoint.
     for(let i=0;i<16;i++){
      const turn=a+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8;
      const q={x:pos.x+4*Math.cos(turn),z:pos.z+4*Math.sin(turn)};
      if(!this.world.segment(pos,q,radius))continue;
      this.world.move(id,q);
      if(this.world.motions.get(id)?.target)return false;
     }
    }
    this.world.move(id,{x:pos.x+4*Math.cos(a),z:pos.z+4*Math.sin(a)});
    return false;
  }

  if(this.world.motions.get(id)?.target)return false;
  const angle=Math.atan2(pos.z-p.z,pos.x-p.x);
  for(let i=0;i<12;i++){const a=angle+i*Math.PI/6;const goal={x:p.x+Math.cos(a)*range*.8,z:p.z+Math.sin(a)*range*.8};if(!this.world.clear(goal,this.world.radii.get(id)!))continue;this.world.move(id,goal);if(this.world.motions.get(id)?.target)break;}
  return false;
 }
 // Sample armed enemies four times per second. Only automatic jobs may be diverted.
 threats?:ReadonlyMap<Entity,{team:number;damage:number;range:number;hp:number}>;
 private fleeing=new WeakMap<Job,number>();
 private scan=0;
 private flightProgress=new WeakMap<Job,Position>();
 // Reconsider renewable assignments only between loads. Leave part of the crew on energy.
 private trips=new WeakMap<Job,{deposit:number,best:number,elapsed:number}>();
 private resupply(id:Entity,pos:Position,j:Job,blocked?:number){
  if(this.stock.mineral>=150)return;
  if(!this.priorities.mineral||this.priorities.mineral<Math.max(this.priorities.energy,this.priorities.rare))return;
  if(!this.deposits.some(d=>d.kind==='mineral'&&!d.renewable&&d.remaining<=0))return;
  let miners=0,active=0;
  for(const job of this.jobs.values()){
   if(!job.auto)continue;
   active++;
   if(job!==j&&this.deposits.some(d=>d.id===job.deposit&&d.kind==='mineral'&&d.remaining>0))miners++;
  }
  const longHaul=miners===2&&active>=6&&this.stock.mineral<75;
  if(!longHaul&&miners>=Math.min(2,Math.ceil(active/3)))return;
  const dock=this.nearestDock(pos),radius=this.world.radii.get(id)!;
  const candidates=this.deposits.filter(d=>d.id!==blocked&&d.kind==='mineral'&&d.remaining>0&&distance(d.position,dock)<=128&&this.canMine(d));
  // One extra carrier only when every remaining nearby deposit needs a long haul.
  if(longHaul&&candidates.some(d=>distance(d.position,this.nearestDock(d.position))<100))return;
  candidates.sort((a,b)=>distance(a.position,dock)-distance(b.position,dock));
  for(const side of [false,true])for(const d of candidates){
   const a=Math.atan2(pos.z-d.position.z,pos.x-d.position.x);
   // Check the same approach ring used for gathering before skipping a deposit.
   let reachable=false;
   for(let i=side?1:0;i<(side?12:1);i++){
    const angle=a+i*Math.PI/6;
    const goal={x:d.position.x+2.4*Math.cos(angle),z:d.position.z+2.4*Math.sin(angle)};
    if(this.world.clear(goal,radius)&&this.world.route(pos,goal,radius)){reachable=true;break;}
   }
   if(!reachable)continue;
   j.deposit=d.id;j.timer=0;
   const m=this.world.motions.get(id)!;m.target=null;m.path=[];
   this.progress.delete(j);
   return d;
  }
 }
 inDanger(p:Position,margin:number){
  if(!this.threats)return false;
  for(const [id,f] of this.threats){
   if(f.team===1||f.hp<=0||f.damage<=0)continue;
   const q=this.world.positions.get(id);
   if(q&&distance(p,q)<=f.range+margin)return true;
  }
  return false;
 }
 private checkSafety(){
  if(!this.threats)return;
  for(const [id,j] of this.jobs){
   if(!j.auto)continue;
   const p=this.world.positions.get(id);
   if(!p)continue;
   let danger:Position|undefined,best=Infinity;
   let firstTeam=0,crossfire=false;
   const nearby:{position:Position;range:number}[]=[];
   for(const [enemy,f] of this.threats){
    if(f.team===1||f.damage<=0||f.hp<=0)continue;
    const q=this.world.positions.get(enemy);
    if(!q)continue;
    const d=(p.x-q.x)**2+(p.z-q.z)**2;
    if(d>(f.range+6)**2)continue;
    if(firstTeam&&firstTeam!==f.team)crossfire=true;
    firstTeam=f.team;
    nearby.push({position:q,range:f.range});
    if(d<best){danger=q;best=d;}
   }
   if(!danger)continue;
   const m=this.world.motions.get(id)!;
   const last=this.flightProgress.get(j);
   const stalled=this.fleeing.has(j)&&last&&distance(last,p)<.15&&m.target;
   this.flightProgress.set(j,{...p});
   // A route around a friendly can lead back towards the guns even if
   // the endpoint is safe. Check the actual next leg after each replan.
   const next=m.path[0];
   const unsafe=!!next&&this.fleeing.has(j)&&nearby.some(t=>{
    const dx=next.x-p.x,dz=next.z-p.z;
    const along=(t.position.x-p.x)*dx+(t.position.z-p.z)*dz;
    if(along<=0)return false;
    const u=Math.min(1,along/(dx*dx+dz*dz));
    return Math.hypot(p.x+u*dx-t.position.x,p.z+u*dz-t.position.z)
      <Math.min(t.range+5,distance(p,t.position)-.25);
   });
   const blocked=m.target&&this.fleeing.has(j)&&!this.world.segment(p,m.target,this.world.radii.get(id)!);
   const clearance=(q:Position)=>nearby.reduce((n,t)=>Math.min(n,distance(q,t.position)-t.range),Infinity);
   if(unsafe){
    // Prefer a short unobstructed exit to a long detour. If boxed in,
    // keep the cargo and reconsider once the adjacent space clears.
    const dock=this.nearestDock(p),limit=Math.max(22,distance(p,dock));
    let best=clearance(p),exit:Position|undefined;
    for(const length of [5,2,1]){
     for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      const q={x:p.x+length*Math.cos(a),z:p.z+length*Math.sin(a)};
      const score=clearance(q);
      if(score<=best||distance(q,dock)>limit||!this.world.canStepTo(id,q))continue;
      best=score;exit=q;
     }
     if(exit)break;
    }
    m.path=[];m.target=null;
    if(exit)this.world.move(id,exit);
    this.fleeing.set(j,3);j.phase='idle';j.timer=0;
    continue;
   }
   if(crossfire||stalled||blocked||distance(danger,this.dock)<14){
    // Rank short, directly reachable exits by the smallest clearance to any weapon.
    const dock=this.nearestDock(p),limit=Math.max(22,distance(p,dock));
    const radius=this.world.radii.get(id)!;
    let goal:Position|undefined,score=clearance(p);
    for(let i=0;i<16;i++){
     const a=i*Math.PI/8;
     const q={x:p.x+7*Math.cos(a),z:p.z+7*Math.sin(a)};
     if(distance(q,dock)>limit)continue;
     let value=clearance(q);
     if(stalled||blocked){
      for(const other of this.jobs.keys()){
       const target=this.world.motions.get(other)?.target;
       if(other!==id&&target&&distance(target,q)<2)value-=2;
      }
     }
     if(value<=score||!this.world.segment(p,q,radius))continue;
     score=value;goal=q;
    }
    if(goal){
     if(stalled||blocked||!m.target||clearance(m.target)<score-1||!this.fleeing.has(j)){
      this.progress.delete(j);this.world.move(id,goal);
     }
     this.fleeing.set(j,3);j.phase='idle';j.timer=0;
     continue;
    }
   }
   if(!this.fleeing.has(j)||!m.target||distance(m.target,danger)<distance(p,danger)){
    const dock=this.nearestDock(p);
    const angle=Math.atan2(dock.z-danger.z,dock.x-danger.x);
    this.progress.delete(j);
    m.target=null;m.path=[];
    for(const turn of [0,1,-1,2,-2]){
     const goal={x:dock.x+8*Math.cos(angle+turn),z:dock.z+8*Math.sin(angle+turn)};
     // Do not cross an attacker to reach the far side of a dock.
     if((goal.x-p.x)*(danger.x-p.x)+(goal.z-p.z)*(danger.z-p.z)>0)continue;
     if(distance(goal,danger)<=distance(p,danger)||!this.world.clear(goal,this.world.radii.get(id)!))continue;
     this.world.move(id,goal);
     if(m.target)break;
    }
    if(!m.target||distance(m.target,danger)<=distance(p,danger)){
     const away=Math.atan2(p.z-danger.z,p.x-danger.x);
     // A pursuer between the worker and home should not drive it off the map.
     const limit=Math.max(22,distance(p,dock));
     for(const turn of [0,1.2,-1.2,1.8,-1.8]){
      const goal={x:p.x+7*Math.cos(away+turn),z:p.z+7*Math.sin(away+turn)};
      if(distance(goal,dock)>limit||distance(goal,danger)<=distance(p,danger))continue;
      this.world.move(id,goal);
      if(m.target)break;
     }
    }
   }
   this.fleeing.set(j,3);
   j.phase='idle';j.timer=0;
  }
 }
 step(dt:number){
  if(!Number.isFinite(dt)||dt<=0)return;
  this.scan-=dt;
  if(this.scan<=0){this.scan=.25;this.checkSafety();}
  for(const [id,j] of this.jobs){
   const pos=this.world.positions.get(id);if(!pos){this.jobs.delete(id);continue;}if(!j.auto)continue;
   const remaining=this.fleeing.get(j);
   if(remaining!==undefined){
    if(remaining>dt){this.fleeing.set(j,remaining-dt);continue;}
    this.fleeing.delete(j);
    const motion=this.world.motions.get(id)!;
    motion.target=null;motion.path=[];
   }
   if(j.cargo>0&&j.phase!=='gather'){j.phase='return';
    const dock=this.nearestDock(pos);
    if(j.kind==='mineral')this.clearReturnLane(id,j,pos,dock,dt);
    if(this.approach(id,dock,3.5,dt)){this.returns.delete(j);this.stock[j.kind]+=j.cargo;this.onDelivery(id,j.cargo);j.cargo=0;j.phase='idle';const m=this.world.motions.get(id)!;m.target=null;m.path=[];
    if(j.kind==='energy'&&j.auto)this.resupply(id,pos,j);}continue;}
   let d=this.deposits.find(d=>d.id===j.deposit&&(d.renewable||d.remaining>0));
   const stale=!d&&j.deposit!==null&&this.world.motions.get(id)?.target&&
     this.deposits.some(old=>old.id===j.deposit&&distance(old.position,this.dock)>30);
   if(stale||(d&&!this.canMine(d))){
     const motion=this.world.motions.get(id);
     if(motion){motion.target=null;motion.path=[];}
     this.progress.delete(j);
     j.deposit=null;j.timer=0;d=undefined;
   }
   if(!d)d=this.resupply(id,pos,j);
   if(!d){d=this.deposits.filter(d=>(d.renewable||d.remaining>0)&&this.priorities[d.kind]>0&&this.canMine(d)).sort((a,b)=>this.priorities[b.kind]-this.priorities[a.kind]||distance(pos,a.position)-distance(pos,b.position))[0];j.deposit=d?.id??null;j.timer=0;}
   if(!d){j.phase='idle';continue;}
   // Sidesteps alone can loop around a congested passage without getting closer.
   if(d.kind==='mineral'&&distance(d.position,this.dock)>30&&j.cargo===0){
    const gap=distance(pos,d.position);
    const trip=this.trips.get(j);
    if(!trip||trip.deposit!==d.id||gap<trip.best-2)this.trips.set(j,{deposit:d.id,best:gap,elapsed:0});
    else if((trip.elapsed+=dt)>=30&&gap>3){
     this.trips.delete(j);
     d=this.resupply(id,pos,j,d.id)??d;
    }
   }
   j.phase='travel';if(!this.approach(id,d.position,3,dt))continue;
   const m=this.world.motions.get(id)!;m.target=null;m.path=[];this.trips.delete(j);j.phase='gather';j.timer+=dt*this.researchBonus;
   if(j.timer>=2){
    j.timer=0;
    // Amortize distant mineral trips without creating extra ore.
    const capacity=d.kind==='mineral'&&!d.renewable&&distance(d.position,this.nearestDock(d.position))>=100?this.longHaulCapacity:10;
    const amount=d.renewable?10:Math.min(capacity,d.remaining);if(!d.renewable)d.remaining-=amount;j.cargo=amount;j.kind=d.kind;j.phase='return';}
  }
 }
}
