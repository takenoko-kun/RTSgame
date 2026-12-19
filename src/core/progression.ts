export interface Growth {level:number;xp:number}
export interface Individual extends Growth {kind:string;name:string}
export class Progression {
 readonly individuals=new Map<number,Individual>();
 readonly shared=new Map<string,Growth>();
 register(id:number,kind:string,name:string){if(this.individuals.has(id))return;this.individuals.set(id,{kind,name,level:1,xp:0});if(!this.shared.has(kind))this.shared.set(kind,{level:1,xp:0});}
 threshold(level:number){return 100+50*(level-1);}
 gain(id:number,xp:number){const unit=this.individuals.get(id);if(!unit||!Number.isFinite(xp)||xp<=0)return;this.advance(unit,xp,30);this.advance(this.shared.get(unit.kind)!,xp,Infinity);}
 private advance(g:Growth,xp:number,cap:number){if(g.level>=cap)return;g.xp+=Math.min(xp,100000);while(g.level<cap&&g.xp>=this.threshold(g.level)){g.xp-=this.threshold(g.level);g.level++;}if(g.level>=cap)g.xp=0;}
 multiplier(id:number){const u=this.individuals.get(id);if(!u)return 1;const shared=this.shared.get(u.kind)?.level??1;return 1+(u.level-1)*.3/29+.15*Math.log1p(shared-1);}
}
