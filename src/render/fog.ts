import * as T from 'three';
import {Fog} from '../core/fog';

// One texel per simulation cell, aligned on the cell center. Linear filtering affects
// only ground shading. Units and targeting still use the exact logical Fog state.
const width=63,radius=(width-1)/2;
const tint=[[9,16,24,218],[49,66,79,162],[9,16,24,0]];
export class FogOverlay {
  private readonly pixels=new Uint8Array(width*width*4);
  readonly map=new T.DataTexture(this.pixels,width,width);
  readonly mesh:T.Mesh;
  constructor(scene:T.Scene,readonly fog:Fog){
    this.map.minFilter=this.map.magFilter=T.LinearFilter;
    this.map.colorSpace=T.SRGBColorSpace;
    const side=width*fog.size;
    this.mesh=new T.Mesh(new T.PlaneGeometry(side,side),
      new T.MeshBasicMaterial({map:this.map,transparent:true,depthWrite:false,toneMapped:false,fog:false}));
    this.mesh.rotation.x=-Math.PI/2;this.mesh.renderOrder=5;
    scene.add(this.mesh);
  }
  refresh(x:number,z:number){
    const size=this.fog.size,cx=(Math.floor(x/size)+.5)*size,cz=(Math.floor(z/size)+.5)*size;
    this.mesh.position.set(cx,.41,cz);
    let dirty=false;
    for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
      const offset=((radius-j)*width+radius+i)*4;
      const color=tint[this.fog.state(cx+i*size,cz+j*size)];
      if(color[3]===this.pixels[offset+3]&&this.pixels[offset])continue;
      this.pixels.set(color,offset);
      dirty=true;
    }
    if(dirty)this.map.needsUpdate=true;
  }
}
