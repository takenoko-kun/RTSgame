import type {Fighter} from './combat';
export function applyGrowth(f:Fighter,base:{maxHp:number;damage:number},factor:number){
 if(!Number.isFinite(factor)||factor<1||f.hp<=0)return;
 const ratio=f.hp/f.maxHp;
 f.maxHp=base.maxHp*factor;f.hp=f.maxHp*ratio;f.damage=base.damage*factor;
}
