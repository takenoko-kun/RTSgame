export type Raider='light'|'heavy';
export function* raiderIds(fighters:ReadonlyMap<number,{team:number}>,sites:Iterable<{guardians:number[]}>){
 const guards=new Set<number>();
 for(const site of sites)for(const id of site.guardians)guards.add(id);

 for(const [id,f] of fighters)if(f.team===2&&!guards.has(id))yield id;
}
export function raidCount(fighters:ReadonlyMap<number,{team:number}>,sites:Iterable<{guardians:number[]}>){
 let count=0;
 for(const _ of raiderIds(fighters,sites))count++;
 return count;
}

type RaidState={remaining:number;wave:number;pending:Raider[]};
export function readRaidState(value:unknown):RaidState|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return;
 const r=value as Partial<RaidState>;
 if(Object.keys(r).length===0)return {remaining:120,wave:0,pending:[]};
 if(typeof r.wave!=='number'||!Number.isSafeInteger(r.wave)||r.wave<0||
    typeof r.remaining!=='number'||!Number.isFinite(r.remaining)||r.remaining<0||
    !Array.isArray(r.pending)||r.pending.length>8)return;
 for(const kind of r.pending)if(kind!=='light'&&kind!=='heavy')return;
 return {wave:r.wave,remaining:r.remaining,pending:[...r.pending]};
}

// Workers reflect economic growth but cannot defend a base by themselves.
export function raidPopulation(
 fighters:ReadonlyMap<number,{team:number;hp:number;damage:number}>,
 workers:ReadonlyMap<number,unknown>,
 poweredTurrets:number
){
 let armed=0,miners=0;
 for(const [id,f] of fighters){
  if(f.team!==1||f.hp<=0)continue;
  if(workers.has(id))miners++;
  else if(f.damage>0)armed++;
 }
 return armed+Math.min(2,Math.floor(miners/3))+Math.min(1,poweredTurrets);
}

export class Raids {
 frequency=1;
 remaining=120;wave=0;pending:Raider[]=[];
 // Only delay the advance without a visible target. Reuse the saved first-wave clock.
 openingPatrol(heavy:boolean){
  if(this.wave!==0)return false;
  // Send the light patrol first. If it has already been lost, the lone
  // heavy can respond after the initial grace period instead of waiting.
  const threshold=heavy?(this.enemyCount()===1?90:60):75;
  return this.remaining>threshold+1e-9;
 }
 constructor(readonly spawn:(kind:Raider)=>boolean,readonly friendlyCount:()=>number,readonly enemyCount:()=>number){}
 resetAfterRebuild(){
  this.pending=[];
  this.remaining=Math.max(this.remaining,120*this.frequency);
 }
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;
 if(this.pending.length){if(this.enemyCount()<20&&this.spawn(this.pending[0]))this.pending.shift();return;}
 this.remaining=Math.max(0,this.remaining-dt*this.frequency);if(this.remaining>1e-9)return;
 if(this.enemyCount()>=12){this.remaining=30;return;}
 const strength=Math.min(8,Math.max(1,Math.floor(this.friendlyCount()/3)),2+Math.floor(this.wave/2));
 this.wave++;this.pending=Array.from({length:strength},(_,i)=>this.wave>=3&&i%3===2?'heavy':'light');this.remaining=120;
 }
}

// Only report mobile forces in sight. A raid announcement alone is not contact.
export function nearbyIncursion(
 fighters:ReadonlyMap<number,{team:number;hp:number;damage:number;armor?:string}>,
 positions:ReadonlyMap<number,{x:number;z:number}>,
 sites:Iterable<{guardians:number[]}>,
 home:{x:number;z:number},
 visible:(x:number,z:number)=>boolean
){
 let nearest=28**2,raid=false;
 let position:{x:number;z:number}|undefined;
 const guards=new Set<number>();
 for(const site of sites)for(const id of site.guardians)guards.add(id);
 for(const [id,f] of fighters){
  if(f.team<2||f.hp<=0||f.damage<=0||f.armor==='structure'||guards.has(id))continue;
  const p=positions.get(id);
  if(!p)continue;
  const d=(p.x-home.x)**2+(p.z-home.z)**2;
  if(d>28**2||!visible(p.x,p.z))continue;
  if(f.team===2)raid=true;
  else if(d<=nearest){nearest=d;position=p;}
 }
 return position?{position,raid}:undefined;
}
