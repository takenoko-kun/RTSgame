import {Facilities} from './facilities';
export const technologies={military:{label:'軍事技術',cost:40},economy:{label:'経済技術',cost:35},building:{label:'建築技術',cost:35},support:{label:'支援技術',cost:40}};
export type Branch=keyof typeof technologies;
export class Research {
 readonly levels:Record<Branch,number>={military:0,economy:0,building:0,support:0};
 active:{branch:Branch;progress:number;cost:number}|null=null;
 constructor(readonly facilities:Facilities){}
 cost(branch:Branch){return Math.ceil(technologies[branch].cost*(1+this.levels[branch]*.5));}
 enqueue(branch:Branch){const stock=this.facilities.construction.economy.stock;if(this.active||!this.facilities.completed.some(s=>s.kind==='research')||stock.mineral<this.cost(branch))return false;const cost=this.cost(branch);stock.mineral-=cost;this.active={branch,progress:0,cost};return true;}
 cancel(){if(!this.active)return false;if(this.active.progress===0)this.facilities.construction.economy.stock.mineral+=this.active.cost;this.active=null;return true;}
 step(dt:number){if(!this.active||!Number.isFinite(dt)||dt<=0)return;const s=this.facilities.completed.find(s=>s.kind==='research');if(!s)return;this.active.progress=Math.min(1,this.active.progress+dt*(1+.15*Math.log(s.level))*this.facilities.efficiencyFor(s.id)/20);if(this.active.progress>=1){this.levels[this.active.branch]++;this.active=null;}}
 bonus(branch:Branch){return 1+.05*Math.log1p(this.levels[branch]);}
}
