import {Construction} from './construction';
export class Facilities {
 constructor(readonly construction:Construction){}
 get completed(){return [...this.construction.sites.values()].filter(s=>s.complete);}
 get powerSupply(){return 10+this.completed.filter(s=>s.kind==='generator').length*20;}
 get powerDemand(){return 5+this.completed.filter(s=>s.kind!=='generator').length*5;}
 get efficiency(){return Math.min(1,this.powerSupply/this.powerDemand);}
 get populationCap(){return 12+this.completed.filter(s=>s.kind==='supply').length*8;}
 get population(){return this.construction.world.positions.size;}
 get canProduce(){return this.population<this.populationCap;}
 sync(){this.construction.economy.extraDocks=this.completed.filter(s=>s.kind==='storage').map(s=>({x:s.position.x,z:s.position.z-3.5}));}
}
