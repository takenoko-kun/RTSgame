export const CHUNK_SIZE=64;
export type Biome='grassland'|'desert'|'crystal'|'forest'|'frozen'|'volcanic'|'ruins';
export interface Chunk {x:number;z:number;biome:Biome;deposits:{x:number;z:number;kind:'mineral'|'energy'|'rare';amount:number}[]}
function hash(seed:number,x:number,z:number){let n=(seed^Math.imul(x,374761393)^Math.imul(z,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;}
export class Chunks {
 readonly loaded=new Map<string,Chunk>();
 constructor(readonly seed:number){}
 coords(x:number,z:number){return {x:Math.floor(x/CHUNK_SIZE),z:Math.floor(z/CHUNK_SIZE)};}
 generate(x:number,z:number):Chunk{const biomes:Biome[]=['grassland','desert','crystal','forest','frozen','volcanic','ruins'];const biome=x===0&&z===0?'grassland':biomes[hash(this.seed,Math.floor(x/3),Math.floor(z/3))%biomes.length];const deposits:Chunk['deposits']=[];for(let i=0;i<3;i++){const n=hash(this.seed+i+1,x,z),m=hash(this.seed+i+11,x,z);deposits.push({x:x*CHUNK_SIZE+8+n%48,z:z*CHUNK_SIZE+8+m%48,kind:i===0?'mineral':i===1?'energy':'rare',amount:200+n%400});}return {x,z,biome,deposits};}
 load(x:number,z:number){const key=x+','+z;let c=this.loaded.get(key);if(!c){c=this.generate(x,z);this.loaded.set(key,c);}return c;}
 around(x:number,z:number,radius=1){const p=this.coords(x,z),result:Chunk[]=[];const r=Math.max(0,Math.min(4,Math.floor(radius)));for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)result.push(this.load(p.x+dx,p.z+dz));return result;}
}
