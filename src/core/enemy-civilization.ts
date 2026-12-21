import type {Position} from './world';
export interface EnemyBase {key:string;position:Position;mineral:number;workers:number;factories:number;research:number;production:number;units:Set<number>;headquarters?:number;destroyed:boolean}
export class EnemyCivilizations {
 difficulty=1;
 readonly bases=new Map<string,EnemyBase>();private elapsed=0;
 constructor(readonly spawn:(base:EnemyBase,kind:'light'|'heavy')=>number|undefined,readonly alive:(id:number)=>boolean){}
 register(key:string,position:Position){if(this.bases.has(key))return;this.bases.set(key,{key,position:{...position},mineral:60,workers:3,factories:0,research:0,production:0,units:new Set(),destroyed:false});}
 step(dt:number){if(!Number.isFinite(dt)||dt<=0)return;this.elapsed+=dt;if(this.elapsed<1)return;const t=this.elapsed*this.difficulty;this.elapsed=0;for(const b of this.bases.values()){if(b.destroyed)continue;if(b.headquarters!==undefined&&!this.alive(b.headquarters)){b.destroyed=true;continue;}for(const id of b.units)if(!this.alive(id))b.units.delete(id);b.mineral+=b.workers*t*.5;if(!b.factories&&b.mineral>=60){b.mineral-=60;b.factories=1;}if(b.workers<6&&b.mineral>=80){b.mineral-=20;b.workers++;}if(b.research<10&&b.mineral>=120){b.mineral-=80;b.research++;}if(!b.factories||b.units.size>=6)continue;b.production=Math.min(15,b.production+t*b.factories);const kind=b.research>=2?'heavy':'light',cost=kind==='heavy'?55:35;if(b.production>=15&&b.mineral>=cost){const id=this.spawn(b,kind);if(id!==undefined){b.mineral-=cost;b.production=0;b.units.add(id);}}}}
}
