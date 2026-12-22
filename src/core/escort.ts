import type {Combat} from './combat';
import type {Economy} from './economy';

// Escort assignments are derived from the saved stance and active mining jobs.
export class MiningEscort {
 private elapsed=0;
 constructor(readonly combat:Combat,readonly economy:Economy,readonly busy:(id:number)=>boolean){}
 step(dt:number){
  if(!Number.isFinite(dt)||dt<=0)return;
  this.elapsed+=dt;
  if(this.elapsed<.5)return;
  this.elapsed=0;
  const c=this.combat,w=c.world,e=this.economy;
  if(!Array.from(c.stances.values()).includes('escort'))return;
  const miners:{id:number,deposit:{x:number,z:number}}[]=[];
  for(const [id,j] of e.jobs){
   if(!j.auto||!w.positions.has(id))continue;
   const d=e.deposits.find(d=>d.id===j.deposit);
   if(d?.kind==='mineral'&&Math.hypot(d.position.x-e.dock.x,d.position.z-e.dock.z)>30)miners.push({id,deposit:d.position});
  }
  let index=0;
  for(const [id,stance] of c.stances){
   const f=c.fighters.get(id),p=w.positions.get(id);
   if(stance!=='escort'||!f||f.team!==1||!f.damage||!p||c.orders.has(id)||c.manualMoves.has(id)||this.busy(id))continue;
   const i=index++,job=miners[i%miners.length],miner=job?w.positions.get(job.id):undefined;
   const center=miner??e.dock,m=w.motions.get(id)!;
   // Hold a flank outside the unloading lane while the miner is near home.
   if(miner&&Math.hypot(miner.x-e.dock.x,miner.z-e.dock.z)<13){
    const heading=Math.atan2(job.deposit.z-e.dock.z,job.deposit.x-e.dock.x);
    const side=i%2?-1:1;
    let held=false;
    for(const turn of [.45,-.45,.8,-.8]){
     const angle=heading+side*turn;
     const q={x:e.dock.x+15*Math.cos(angle),z:e.dock.z+15*Math.sin(angle)};
     if(Math.hypot(p.x-q.x,p.z-q.z)<2){m.target=null;m.path=[];held=true;break;}
     if(m.target&&Math.hypot(m.target.x-q.x,m.target.z-q.z)<1){held=true;break;}
     if(!w.clear(q,w.radii.get(id)!))continue;
     w.move(id,q);
     if(m.target){held=true;break;}
    }
    if(held)continue;
   }
   const dist=Math.hypot(p.x-center.x,p.z-center.z);
   if(dist<=(miner?4:8)){m.target=null;m.path=[];continue;}
   if(m.target&&Math.hypot(m.target.x-center.x,m.target.z-center.z)<5)continue;
   const angle=Math.atan2(p.z-center.z,p.x-center.x);
   for(const turn of [0,1,-1,2,-2,Math.PI]){
    const q={x:center.x+3*Math.cos(angle+turn),z:center.z+3*Math.sin(angle+turn)};
    w.move(id,q);
    if(m.target)break;
   }
  }
 }
}
