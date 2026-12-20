import {Facilities} from './facilities';
export const technologies={military:{label:'軍事技術',cost:40},economy:{label:'経済技術',cost:35},building:{label:'建築技術',cost:35},support:{label:'支援技術',cost:40}};
export type Branch=keyof typeof technologies;
export const organicEvolution:Record<Branch,{label:string;cost:number;time:number;factor:number}>={military:{label:'戦闘器官進化',cost:45,time:22,factor:.065},economy:{label:'代謝効率進化',cost:30,time:18,factor:.06},building:{label:'甲殻形成進化',cost:35,time:20,factor:.055},support:{label:'再生能力進化',cost:40,time:20,factor:.07}};
export const crystalResearch:typeof organicEvolution={military:{label:'共鳴戦闘技術',cost:50,time:24,factor:.07},economy:{label:'エネルギー循環技術',cost:40,time:20,factor:.065},building:{label:'結晶構造技術',cost:40,time:22,factor:.06},support:{label:'共鳴修復技術',cost:45,time:21,factor:.075}};
export class Research {
 organic=false;
 crystal=false;
 profile(branch:Branch){return this.crystal?crystalResearch[branch]:this.organic?organicEvolution[branch]:{...technologies[branch],time:20,factor:.05};}
 readonly levels:Record<Branch,number>={military:0,economy:0,building:0,support:0};
 active:{branch:Branch;progress:number;cost:number}|null=null;
 constructor(readonly facilities:Facilities){}
 cost(branch:Branch){return Math.ceil(this.profile(branch).cost*(1+this.levels[branch]*.5));}
 enqueue(branch:Branch){const stock=this.facilities.construction.economy.stock;if(this.active||!this.facilities.completed.some(s=>s.kind==='research')||stock.mineral<this.cost(branch))return false;const cost=this.cost(branch);stock.mineral-=cost;this.active={branch,progress:0,cost};return true;}
 cancel(){if(!this.active)return false;if(this.active.progress===0)this.facilities.construction.economy.stock.mineral+=this.active.cost;this.active=null;return true;}
 step(dt:number){if(!this.active||!Number.isFinite(dt)||dt<=0)return;const s=this.facilities.completed.find(s=>s.kind==='research');if(!s)return;this.active.progress=Math.min(1,this.active.progress+dt*(1+.15*Math.log(s.level))*this.facilities.efficiencyFor(s.id)/this.profile(this.active.branch).time);if(this.active.progress>=1){this.levels[this.active.branch]++;this.active=null;}}
 bonus(branch:Branch){return 1+this.profile(branch).factor*Math.log1p(this.levels[branch]);}
}
