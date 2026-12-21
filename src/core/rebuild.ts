import type {Position,World} from './world';
export function canRebuild(hp:number,fighters:Iterable<{team:number;hp:number}>){if(!Number.isFinite(hp)||hp!==0)return false;for(const f of fighters)if(f.team===1&&f.hp>0)return false;return true;}
export function rebuildPosition(world:World,center:Position,radius:number):Position|undefined{
 for(let ring=6;ring<=30;ring+=3)for(let i=0;i<16;i++){const angle=i*Math.PI/8,p={x:center.x+Math.cos(angle)*ring,z:center.z+Math.sin(angle)*ring};if(!world.clear(p,radius))continue;let occupied=false;for(const [id,q] of world.positions){if(Math.hypot(p.x-q.x,p.z-q.z)<radius+(world.radii.get(id)??0)){occupied=true;break;}}if(!occupied)return p;}
 return undefined;
}
export function emergencyStock(stock:{mineral:number;energy:number}){stock.mineral=Math.max(stock.mineral,100);stock.energy=Math.max(stock.energy,50);}
