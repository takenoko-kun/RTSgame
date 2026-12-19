import * as T from 'three';
import {Chunks,CHUNK_SIZE,type Biome} from '../core/chunks';
const colors:Record<Biome,number>={grassland:0x819c59,desert:0xc5aa75,crystal:0x8075a5,forest:0x3e7254,frozen:0xb6d0db,volcanic:0x735044,ruins:0x8c8777};
export class Terrain {
 readonly meshes=new Map<string,T.Mesh>();
 private readonly geometry=new T.PlaneGeometry(CHUNK_SIZE,CHUNK_SIZE);
 private readonly materials=new Map<Biome,T.MeshStandardMaterial>();
 private key='';
 constructor(readonly scene:T.Scene,readonly chunks:Chunks,texture:T.Texture){for(const [k,color] of Object.entries(colors))this.materials.set(k as Biome,new T.MeshStandardMaterial({color,map:texture,roughness:1}));}
 refresh(x:number,z:number){const p=this.chunks.coords(x,z),key=p.x+','+p.z;if(key===this.key)return;this.key=key;const keep=new Set<string>();for(const c of this.chunks.around(x,z,2)){const id=c.x+','+c.z;keep.add(id);if(this.meshes.has(id))continue;const m=new T.Mesh(this.geometry,this.materials.get(c.biome)!);m.rotation.x=-Math.PI/2;m.position.set((c.x+.5)*CHUNK_SIZE,-.03,(c.z+.5)*CHUNK_SIZE);m.receiveShadow=true;this.scene.add(m);this.meshes.set(id,m);}for(const [id,m] of this.meshes)if(!keep.has(id)){this.scene.remove(m);this.meshes.delete(id);}}
}
