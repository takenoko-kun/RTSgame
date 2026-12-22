import type {Position} from './world';
import type {Civilization} from './civilizations';
import type {Deposit} from './economy';

function species(key:string):Civilization{
 let hash=0;
 for(const c of key)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
 return (['machine','organic','crystal'] as const)[hash%3];
}
export interface EnemyBase {isolatedCycles?:number;civilization?:Civilization;key:string;position:Position;mineral:number;workers:number;factories:number;research:number;production:number;units:Set<number>;headquarters?:number;debris?:Position[];occupiedBy?:string;destroyed:boolean}
// Passive production fills a reserve. Mining and conquest can exceed it.
export const reserveLimit=240;
export function passiveIncome(stock:number,workers:number,seconds:number){
 return Math.min(Math.max(0,reserveLimit-stock),workers*seconds*.5);
}
export class EnemyCivilizations {
 difficulty=1;
 /** Stable faction IDs for discovered bases; 1 is player, 2 is legacy raiders. */
 factionId(key:string):number{const keys=[...this.bases.keys()];const index=keys.indexOf(key);if(index<0)throw Error('Unknown enemy base');return index+3;}
 private warElapsed=0;
 get warSeconds(){return this.warElapsed;}
 restoreWarSeconds(value?:number){
   this.warElapsed=typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<30?value:0;
 }
 restoreFactions(fighters:ReadonlyMap<number,{team:number}>){
   for(const [key,base] of this.bases){
     base.civilization??=species(key);
     const team=this.factionId(key);
     const assign=(id:number)=>{
       const fighter=fighters.get(id);
       if(fighter&&fighter.team!==1)fighter.team=team;
     };
     base.units.forEach(assign);
     if(base.headquarters!==undefined)assign(base.headquarters);
   }
 }
 readonly bases=new Map<string,EnemyBase>();private elapsed=0;
 constructor(readonly spawn:(base:EnemyBase,kind:'light'|'heavy')=>number|undefined,readonly alive:(id:number)=>boolean,readonly attack?:(id:number,target:number)=>void){}
 register(key:string,position:Position,civilization=species(key)){if(this.bases.has(key))return;this.bases.set(key,{key,civilization,position:{...position},mineral:60,workers:3,factories:0,research:0,production:0,units:new Set(),destroyed:false});}
 onFall?:(base:EnemyBase,occupied:boolean,released:EnemyBase[])=>void;
 recordDebris(team:number,p:Position){
   const base=[...this.bases.values()][team-3];
   if(!base||!Number.isFinite(p.x)||!Number.isFinite(p.z))return;
   const debris=base.debris??=[];
   debris.push({x:p.x,z:p.z});
   if(debris.length>8)debris.shift();
 }
 battlefield(visible:(p:Position)=>boolean){
   const sites:{position:Position,hq:boolean,occupied:boolean}[]=[];
   for(const b of this.bases.values()){
     if(b.destroyed&&visible(b.position))sites.push({position:b.position,hq:true,occupied:this.controls(b)});
     if(Array.isArray(b.debris))for(const p of b.debris.slice(-8)){
       if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&visible(p))
         sites.push({position:p,hq:false,occupied:false});
     }
   }
   return sites;
 }
 controls(base:EnemyBase){
   if(!base.destroyed)return true;
   const owner=base.occupiedBy===undefined?undefined:this.bases.get(base.occupiedBy);
   return !!owner&&!owner.destroyed&&owner.headquarters!==undefined&&this.alive(owner.headquarters);
 }
 conquer(target:number,team?:number){
   const base=[...this.bases.values()].find(b=>b.headquarters===target&&!b.destroyed);
   if(!base||team===this.factionId(base.key))return 0;
   base.destroyed=true;
   const released:EnemyBase[]=[];
   for(const land of this.bases.values()){
     if(land.occupiedBy===base.key){released.push(land);delete land.occupiedBy;}
   }
   const victor=team===undefined?undefined:[...this.bases.values()][team-3];
   if(team!==1&&(!victor||victor.destroyed||victor.headquarters===undefined||!this.alive(victor.headquarters))){this.onFall?.(base,false,released);return 0;}
   const loot=Math.floor(base.mineral);
   base.mineral-=loot;
   if(!victor){this.onFall?.(base,false,released);return loot;}
   base.occupiedBy=victor.key;
   victor.mineral+=loot;this.onFall?.(base,true,released);
   return 0;
 }
 deposits:readonly Deposit[]=[];
 mineralOwner(d:Deposit){
   if(d.kind!=='mineral'||d.renewable||!(d.remaining>0))return;
   let nearest=Infinity,owner:EnemyBase|undefined,tied=false;
   for(const land of this.bases.values()){
     const candidate=land.destroyed?(land.occupiedBy===undefined?undefined:this.bases.get(land.occupiedBy)):land;
     if(!candidate||candidate.destroyed||candidate.headquarters===undefined||!this.alive(candidate.headquarters))continue;
     const distance=(land.position.x-d.position.x)**2+(land.position.z-d.position.z)**2;
     if(distance>35**2)continue;
     if(distance<nearest){nearest=distance;owner=candidate;tied=false;}
     else if(distance===nearest&&candidate!==owner)tied=true;
   }
   return tied?undefined:owner;
 }
 private harvest(cycles:number){
   for(const d of this.deposits){
     const owner=this.mineralOwner(d);
     if(!owner)continue;
     const amount=Math.min(10*cycles,d.remaining);
     d.remaining-=amount;
     owner.mineral+=amount;
   }
 }
 private bordersMeet(a:EnemyBase,b:EnemyBase){
   for(const left of this.bases.values()){
     if(!left.destroyed||left.occupiedBy!==a.key)continue;
     for(const right of this.bases.values()){
       if(!right.destroyed||right.occupiedBy!==b.key)continue;
       if(Math.hypot(left.position.x-right.position.x,left.position.z-right.position.z)<=448)return true;
     }
   }
   return false;
 }
 stepWars(dt:number){
   if(!Number.isFinite(dt)||dt<=0)return;
   this.warElapsed+=dt;
   if(this.warElapsed+1e-9<30)return;
   const cycles=Math.floor((this.warElapsed+1e-9)/30);
   this.warElapsed=Math.max(0,this.warElapsed-cycles*30);
   this.harvest(cycles);
   const bases=[...this.bases.values()].filter(b=>!b.destroyed&&(b.headquarters===undefined||this.alive(b.headquarters)));
   if(this.attack){
     const livingHQs=bases.filter(b=>b.headquarters!==undefined).length;
     const endgame=livingHQs<=3;
     for(const a of bases){
       if(a.headquarters===undefined)continue;
       let rival:EnemyBase|undefined,best=448**2;
       for(const b of bases){
         if(a===b||b.headquarters===undefined)continue;
         const d=(a.position.x-b.position.x)**2+(a.position.z-b.position.z)**2;
         if(d<=best){best=d;rival=b;}
       }
       // A captured frontier can expose either side to a longer expedition.
       if(endgame&&best>384**2&&(a.isolatedCycles??0)+cycles>=24){
         let frontier=best;
         for(const b of bases){
           if(a===b||b.headquarters===undefined)continue;
           const d=(a.position.x-b.position.x)**2+(a.position.z-b.position.z)**2;
           if(d<=448**2||d>896**2)continue;
           if(livingHQs===2&&a.research===10&&b.research===10&&(d<=704**2||this.bordersMeet(a,b))){
             best=d;rival=b;break;
           }
           if(d>704**2)continue;
           for(const land of this.bases.values()){
             if(!land.destroyed)continue;
             const other=land.occupiedBy===a.key?b:land.occupiedBy===b.key?a:undefined;
             if(!other)continue;
             const gap=(land.position.x-other.position.x)**2+(land.position.z-other.position.z)**2;
             if(gap<frontier||(!rival&&gap===frontier)){
               frontier=gap;best=d;rival=b;
             }
           }
         }
       }
       let remaining=2;
       if(best>91**2){
         const age=a.isolatedCycles=Math.min(24,(a.isolatedCycles??0)+cycles);
         // A full army can also commit a fifth unit in a mature two-HQ duel.
         if(age<6||best>(age<12?192:age<18?288:age<24?384:896)**2)continue;
         const strength=[...a.units].filter(this.alive).length;
         if(strength<4)continue;
         remaining=(best>448**2||(livingHQs===2&&age>=24&&a.research===10))&&strength===6?5:Math.min(4,strength-2);
       }else a.isolatedCycles=0;
       if(rival?.headquarters===undefined)continue;
       if(best>91**2)a.isolatedCycles=0;

       for(const id of a.units){
         if(!this.alive(id))continue;
         this.attack(id,rival.headquarters);
         if(--remaining===0)break;
       }
     }
     return;
   }
   for(let i=0;i<bases.length;i++)for(let j=i+1;j<bases.length;j++){const a=bases[i],b=bases[j];if(Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z)>91||![...a.units].some(this.alive)||![...b.units].some(this.alive))continue;const loss=Math.min(5,a.mineral,b.mineral);a.mineral-=loss;b.mineral-=loss;}}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;this.stepWars(dt);this.elapsed+=dt;if(this.elapsed+1e-9<1)return;const seconds=Math.floor(this.elapsed+1e-9);this.elapsed=Math.max(0,this.elapsed-seconds);const t=seconds*this.difficulty;for(const b of this.bases.values()){if(b.destroyed)continue;if(b.headquarters!==undefined&&!this.alive(b.headquarters)){b.destroyed=true;continue;}for(const id of b.units)if(!this.alive(id))b.units.delete(id);b.mineral+=passiveIncome(b.mineral,b.workers,t);if(!b.factories&&b.mineral>=60){b.mineral-=60;b.factories=1;}if(b.workers<6&&b.mineral>=80){b.mineral-=20;b.workers++;}if(b.research<10&&b.mineral>=120){b.mineral-=80;b.research++;}if(!b.factories||b.units.size>=6)continue;b.production=Math.min(15,b.production+t*b.factories);const kind=b.research>=2?'heavy':'light',cost=kind==='heavy'?55:35;if(b.production>=15&&b.mineral>=cost){const id=this.spawn(b,kind);if(id!==undefined){b.mineral-=cost;b.production=0;b.units.add(id);}}}}
}
