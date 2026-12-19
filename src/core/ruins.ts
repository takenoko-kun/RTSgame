import type {Chunk} from './chunks';import type {Position} from './world';
export interface Ruin {key:string;position:Position;progress:number;complete:boolean;discovered:boolean;guardians:number[];secured:boolean}
export class Ruins {
 readonly sites=new Map<string,Ruin>();
 generate(c:Chunk){const key=c.x+','+c.z;if(c.biome!=='ruins'||this.sites.has(key))return;this.sites.set(key,{key,position:{x:c.x*64+32,z:c.z*64+32},progress:0,complete:false,discovered:false,guardians:[],secured:false});}
 work(key:string,dt:number,stock:{mineral:number;rare:number;components:number}){const s=this.sites.get(key);if(!s||!s.discovered||!s.secured||s.complete||!Number.isFinite(dt)||dt<=0)return false;s.progress=Math.min(1,s.progress+dt/15);if(s.progress>=1){s.complete=true;stock.mineral+=100;stock.rare+=25;stock.components+=5;}return true;}
}
