import * as T from 'three';
import {stats,type Kind} from './machines';
export class UnitLOD{
 private batches=new Map<string,T.InstancedMesh>();private counts=new Map<string,number>();private dummy=new T.Object3D();private geometry=new T.BoxGeometry(1,1,1);private capacity=1024;
 constructor(private scene:T.Scene){}
 begin(){this.counts.clear();}
 add(kind:Kind,team:number,x:number,y:number,z:number,yaw:number){const key=kind+':'+team;let batch=this.batches.get(key);if(!batch){batch=new T.InstancedMesh(this.geometry,new T.MeshStandardMaterial({color:team===1?0x8299a6:0xa64a38,roughness:.8}),this.capacity);batch.count=0;batch.frustumCulled=false;this.scene.add(batch);this.batches.set(key,batch);}const i=this.counts.get(key)??0;if(i>=this.capacity)return false;const r=stats[kind].radius;this.dummy.position.set(x,y+r*.35,z);this.dummy.rotation.set(0,yaw,0);this.dummy.scale.set(r*1.35,r*.7,r*1.8);this.dummy.updateMatrix();batch.setMatrixAt(i,this.dummy.matrix);this.counts.set(key,i+1);return true;}
 end(){for(const [key,b] of this.batches){b.count=this.counts.get(key)??0;b.instanceMatrix.needsUpdate=true;}}
}
