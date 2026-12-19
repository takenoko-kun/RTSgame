import * as T from 'three';import {Fog} from '../core/fog';
export class FogOverlay {
 readonly mesh:T.InstancedMesh;private dummy=new T.Object3D();private dark=new T.Color(0x080d12);private memory=new T.Color(0x52606a);
 constructor(scene:T.Scene,readonly fog:Fog){this.mesh=new T.InstancedMesh(new T.PlaneGeometry(fog.size,fog.size),new T.MeshBasicMaterial({transparent:true,opacity:.76,depthWrite:false}),4096);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.dummy.rotation.x=-Math.PI/2;scene.add(this.mesh);}
 refresh(x:number,z:number){const a=Math.floor(x/this.fog.size),b=Math.floor(z/this.fog.size);let n=0;for(let j=-31;j<=31;j++)for(let i=-31;i<=31;i++){const px=(a+i+.5)*this.fog.size,pz=(b+j+.5)*this.fog.size,s=this.fog.state(px,pz);if(s===2)continue;this.dummy.position.set(px,.08,pz);this.dummy.updateMatrix();this.mesh.setMatrixAt(n,this.dummy.matrix);this.mesh.setColorAt(n,s===0?this.dark:this.memory);n++;}this.mesh.count=n;this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;}
}
