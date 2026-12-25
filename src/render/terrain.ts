import * as T from 'three';
import {Chunks,CHUNK_SIZE as size,type Biome} from '../core/chunks';
import {Facets,ring,shade,stream,tau} from './nature-geometry';

const palette:Record<Biome,[number,number]>={
  grassland:[0x4a753e,0x90a955],desert:[0xb68348,0xeac078],
  crystal:[0x504f78,0x9c87ab],forest:[0x245242,0x528148],
  frozen:[0x739eaf,0xd2e1da],volcanic:[0x392f34,0x835347],ruins:[0x64644f,0xa3956e]
};
const colors=new Map(Object.entries(palette).map(([k,[a,b]])=>[k,[shade(a),shade(b)]]));
const divisions=16;
const fade=(v:number)=>v*v*(3-2*v);
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
function noise(x:number,z:number,period=256){
  const ix=Math.floor(x),iz=Math.floor(z),u=fade(x-ix),v=fade(z-iz);
  const at=(i:number,j:number)=>{
    const n=Math.imul(i&(period-1),374761393)^Math.imul(j&(period-1),668265263);
    const m=Math.imul(n^(n>>>13),1274126177);
    return ((m^(m>>>16))>>>0)/4294967296;
  };
  return (at(ix,iz)*(1-u)+at(ix+1,iz)*u)*(1-v)+(at(ix,iz+1)*(1-u)+at(ix+1,iz+1)*u)*v;
}

// Periodic fine grain. The broader patches come from world-space vertex colors.
function groundTexture(){
  const n=512,data=new Uint8Array(n*n*4),rand=stream(208);
  for(let i=0;i<n*n;i++){
    const x=(i%n)/n,z=Math.floor(i/n)/n;
    const k=Math.min(255,166+37*noise(x*8,z*8,8)+23*noise(x*32,z*32,32)+18*noise(x*128,z*128,128)+rand()*24);
    data.set([k,k,k,255],4*i);
  }
  const map=new T.DataTexture(data,n,n);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.repeat.set(2,2);map.needsUpdate=true;
  return map;
}

// Tapered strokes embedded just above the flat ground. Ice and lava follow a
// broken path, sand follows continuous wind ripples.
function fissure(b:Facets,x:number,z:number,r:number,hot:boolean,rand:()=>number){
  const a=rand()*tau,c=Math.cos(a),s=Math.sin(a);
  const color=shade(hot?0xec753b:0xd5f0ff),edge=shade(hot?0x472e30:0x678fa4);
  const length=hot?3:5;
  let w=r*(hot?.25:.16);
  for(let i=0;i<length;i++){
    const turn=(rand()-.5)*r*3.4,step=r*(.84+1.63*rand());
    const u=x+step*c-turn*s,v=z+step*s+turn*c;
    b.tri([x,.022,z],[x-s*w,.022,z+c*w],[u,.022,v],color);
    b.tri([x,.021,z],[x+s*w,.021,z-c*w],[u,.021,v],edge);
    if(i===1)b.tri([x,.023,z],[x+c*w,.023,z+s*w],[x-s*step,.023,z+c*step],color);
    x=u;z=v;w*=.82;
  }
}

export class Terrain {
  readonly meshes=new Map<string,T.Mesh<T.PlaneGeometry>>();
  private readonly material=new T.MeshStandardMaterial({map:groundTexture(),vertexColors:true,roughness:1});
  private readonly nearby=new Map<string,Biome>();
  // Four mixed starting tiles plus one geometry per distant biome.
  private readonly cover=new Map<string,T.Mesh>();
  // Retain the outgoing row for short camera reversals, then release its GPU buffers.
  private readonly spare=new Map<string,T.Mesh<T.PlaneGeometry>>();
  private key='';
  private detail=true;
  constructor(readonly scene:T.Scene,readonly chunks:Chunks){}
  setDetail(on:boolean){
    this.detail=on;
    for(const tile of this.meshes.values())tile.children[0].visible=on;
  }
  private biome(i:number,j:number){
    const id=i+','+j;
    let biome=this.nearby.get(id);
    if(!biome){
      biome=this.chunks.generate(i,j).biome;
      this.nearby.set(id,biome);
    }
    return biome;
  }
  private tint(biome:Biome,k:number){
    const [dark,light]=colors.get(biome)!;
    return dark.clone().lerp(light,k);
  }
  // Warp borders before interpolation so tile edges do not form a grid.
  color(x:number,z:number){
    const u=x+10*(noise(x/14,z/15)-.5),v=z+10*(noise(z/16,x/13)-.5);
    const i=Math.floor(u/size-.5),j=Math.floor(v/size-.5);
    const a=fade(clamp((u-(i+1)*size)/18+.5)),b=fade(clamp((v-(j+1)*size)/18+.5));
    const k=clamp(.87*noise(x/10,z/10)+.48*noise(x/3,z/3)-.13);
    const t=fade(clamp((Math.hypot(u,v)-32)/21));
    if(!t)return this.tint('grassland',k);
    const at=(col:number,row:number)=>this.tint(this.biome(col,row),k);
    const row=(z:number)=>a===1?at(i+1,z):a===0?at(i,z):at(i,z).lerp(at(i+1,z),a);
    const patch=b===1?row(j+1):b===0?row(j):row(j).lerp(row(j+1),b);
    return t===1?patch:this.tint('grassland',k).lerp(patch,t);
  }
  private understory(i:number,j:number){
    const mixed=(i===-1||i===0)&&(j===-1||j===0),biome=this.biome(i,j);
    const key=mixed?i+','+j:biome;
    let source=this.cover.get(key);
    const code=Math.imul(i,73856093)^Math.imul(j,19349663);
    if(!source){
      source=this.buildCover(mixed?code:palette[biome][0],biome,mixed?i:2,mixed?j:2);
      this.cover.set(key,source);
    }
    const mesh=source.clone();mesh.visible=this.detail;
    if(!mixed)mesh.rotation.y=(code&3)*tau/4;
    return mesh;
  }
  private buildCover(seed:number,region:Biome,i:number,j:number){
    const b=new Facets(),rand=stream(this.chunks.seed^seed);
    for(let n=0;n<289;n++){
      const x=(rand()-.5)*size,z=(rand()-.5)*size,wx=(i+.5)*size+x,wz=(j+.5)*size+z;
      const biome=Math.hypot(wx,wz)<45?'grassland':region;
      const r=.16+rand()*.18;
      if(biome==='grassland'||biome==='forest'){
        if(noise(wx/5,wz/5)<.36)continue;
        const forest=biome==='forest';
        const leaves=forest?0x56a778:rand()>.39?0x91b244:0x537d3f;
        for(let k=0;k<4;k++)b.tuft(x+rand()*1.4-.7,0,z+rand()*1.4-.7,r*(1.16-rand()*.36),leaves,rand,5);
        if(forest&&n%2===0){
          // Wide, two-tone rosettes stay below the units' hulls.
          for(let k=0;k<7;k++){
            const a=k*2.4+n,d=r*(1.1+rand()),u=Math.cos(a)*d,v=Math.sin(a)*d;
            b.tri([x,.027,z],[x+u*.5-v*.23,r*.86,z+v*.5+u*.23],[x+u,r*.46,z+v],shade(0x3d8664));
            b.tri([x,.027,z],[x+u*.5+v*.23,r*.86,z+v*.5-u*.23],[x+u,r*.46,z+v],shade(0x65ac68));
          }
        }
        if(n%6===0)for(let k=0;k<3;k++){
          const dx=x+rand()*.55,dz=z+rand()*.48;
          b.cap(ring(dx,r*.43,dz,.108,.108,5),[dx,r*.53,dz],forest?0xbc9bca:0xf5d87a);
        }
      }else if(biome==='desert'){
        const count=1+Math.floor(rand()*4),drift=rand()-.5;
        for(let k=0;k<count;k++){
          const u=x+.13*k,v=z+k*r,d=r*(2+rand()*2);
          b.tri([u-d,.016,v-r*drift],[u,.018,v+r*.62],[u+d,.016,v+r*drift],shade(0xe1b674));
          b.tri([u-d,.016,v-r*drift],[u,.018,v-r*.22],[u+d,.016,v+r*drift],shade(0xb38a56));
        }
        if(n%4===0)b.tuft(x,0,z,r*1.19,0xad8e41,rand);
      }else if(biome==='frozen'){
        if(n%3===0)fissure(b,x,z,r,false,rand);
        else b.cap(ring(x,.012,z,r*1.73,r,6,rand()),[x+.09,r*.24,z],0xc4dbe3);
      }else if(biome==='ruins'){
        const a=tau/8+.17*rand();
        for(let k=0;k<=n%3;k++){
          const dx=x+k*r*2.31;
          b.cap(ring(dx,.022,z,r*1.55,r*1.55,4,a),[dx,.06,z],(n+k)%2?0x98886b:0x817564);
        }
      }else if(biome==='crystal'){
        const a=rand()*tau;
        for(let k=0;k<=n%3;k++){
          const dx=x+Math.cos(a+k)*r*1.4,dz=z+Math.sin(a+k)*r*1.4;
          b.cap(ring(dx,.012,dz,r*1.02,r*.82,6,a),[dx+.07,r*.36,dz],k?0x9d94bb:0x716793);
        }
      }else{
        if(n%3===0)fissure(b,x,z,r,true,rand);
        for(let k=0;k<=n%4;k++){
          const dx=x+rand()-.5,dz=z+rand()-.5,d=r*(1.2-.21*k);
          b.cap(ring(dx,.011,dz,d,d*.78,5,rand()),[dx+.07,d*.76,dz],k?0x583e3a:0x403537);
        }
      }
    }
    const mesh=b.mesh();mesh.castShadow=false;mesh.receiveShadow=false;mesh.visible=this.detail;
    return mesh;
  }
  refresh(x:number,z:number){
    const p=this.chunks.coords(x,z),key=p.x+','+p.z;
    if(key===this.key)return;
    this.key=key;this.nearby.clear();
    const keep=new Set<string>();
    for(const c of this.chunks.around(x,z,2)){
      const id=c.x+','+c.z;keep.add(id);
      if(this.meshes.has(id))continue;
      const cached=this.spare.get(id);
      if(cached){
        this.spare.delete(id);cached.children[0].visible=this.detail;
        this.scene.add(cached);this.meshes.set(id,cached);
        continue;
      }
      const cx=(c.x+.5)*size,cz=(c.z+.5)*size;
      const geometry=new T.PlaneGeometry(size,size,divisions,divisions);
      geometry.rotateX(-Math.PI/2);
      const points=geometry.attributes.position,colors=new Float32Array(points.count*3);
      for(let i=0;i<points.count;i++)this.color(cx+points.getX(i),cz+points.getZ(i)).toArray(colors,i*3);
      geometry.setAttribute('color',new T.BufferAttribute(colors,3));
      const tile=new T.Mesh(geometry,this.material);
      tile.receiveShadow=true;tile.position.set(cx,0,cz);
      tile.add(this.understory(c.x,c.z));
      this.scene.add(tile);this.meshes.set(id,tile);
    }
    for(const [id,tile] of this.meshes)if(!keep.has(id)){
      this.scene.remove(tile);this.meshes.delete(id);
      this.spare.set(id,tile);
      if(this.spare.size>9){
        const [key,old]=this.spare.entries().next().value!;
        old.geometry.dispose();
        this.spare.delete(key);
      }
    }
  }
}
