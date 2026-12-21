import {Construction} from './construction';
export class Facilities {
 readonly priorities=new Map<number,number>();
 setPriority(id:number,value:number){if(this.completed.some(s=>s.id===id&&s.kind!=='generator'&&s.kind!=='wall')&&Number.isInteger(value)&&value>=1&&value<=3)this.priorities.set(id,value);}
 efficiencyFor(id:number){const consumers=this.completed.filter(s=>s.kind!=='generator'&&s.kind!=='wall');const site=consumers.find(s=>s.id===id);if(!site)return 0;const priority=this.priorities.get(id)??2;const higher=consumers.filter(s=>(this.priorities.get(s.id)??2)>priority).length;const same=consumers.filter(s=>(this.priorities.get(s.id)??2)===priority).length;return Math.max(0,Math.min(1,(this.powerSupply-5-higher*5)/(same*5)));}
 efficiencySnapshot(sites=this.completed){const counts=new Map<number,number>();let supply=10;for(const s of sites){if(s.kind==='generator'){supply+=Math.floor(20*(1+.15*Math.log(s.level)));continue;}if(s.kind==='wall')continue;const p=this.priorities.get(s.id)??2;counts.set(p,(counts.get(p)??0)+1);}const tiers=new Map<number,number>();let remaining=supply-5;for(const p of [...counts.keys()].sort((a,b)=>b-a)){const demand=counts.get(p)!*5;tiers.set(p,Math.max(0,Math.min(1,remaining/demand)));remaining-=demand;}const result=new Map<number,number>();for(const s of sites)if(s.kind!=='generator'&&s.kind!=='wall')result.set(s.id,tiers.get(this.priorities.get(s.id)??2)!);return result;}
 constructor(readonly construction:Construction){}
 get completed(){return [...this.construction.sites.values()].filter(s=>s.complete);}
 get powerSupply(){return 10+this.completed.filter(s=>s.kind==='generator').reduce((n,s)=>n+Math.floor(20*(1+.15*Math.log(s.level))),0);}
 get powerDemand(){return 5+this.completed.filter(s=>s.kind!=='generator'&&s.kind!=='wall').length*5;}
 get efficiency(){return Math.min(1,this.powerSupply/this.powerDemand);}
 get populationCap(){return 12+this.completed.filter(s=>s.kind==='supply').reduce((n,s)=>n+Math.floor(8*(1+.15*Math.log(s.level))),0);}
 populationCount:()=>number=()=>this.construction.world.positions.size;
 get population(){return this.populationCount();}
 get canProduce(){return this.population<this.populationCap;}
 sync(){for(const id of this.priorities.keys())if(!this.construction.sites.has(id))this.priorities.delete(id);this.construction.economy.extraDocks=this.completed.filter(s=>s.kind==='storage'||s.kind==='outpost').map(s=>({x:s.position.x,z:s.position.z-s.obstacle.halfZ-1.5}));}
}
