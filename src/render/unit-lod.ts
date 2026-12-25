import * as T from 'three';
import {stats,type Kind} from './machines';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
type Shard=[number,number,number,number,number,number];
const silhouettes:Record<Kind,Shard[]>={
worker:[[0,.68,0,.32,.47,.34],[-.26,.52,.12,.1,.21,.17],[.26,.52,.12,.1,.21,.17]],
light:[[0,.85,0,.43,.55,.62],[-.48,.72,.15,.18,.32,.64],[.48,.72,.15,.18,.32,.64]],
heavy:[[0,1.2,0,.78,.92,.85],[-.8,1.05,0,.38,.65,.76],[.8,1.05,0,.38,.65,.76]],
commander:[[0,1.9,0,.85,1.45,.85],[-1.35,1.8,0,.24,.65,.24],[1.35,1.8,0,.24,.65,.24],[0,1.8,1.35,.24,.65,.24],[0,1.8,-1.35,.24,.65,.24]],
scout:[[0,.65,0,.22,.38,.32],[0,.98,0,.15,.15,.15]],
walker:[[0,.9,0,.55,.55,.65],[-.65,.45,0,.32,.4,.65],[.65,.45,0,.32,.4,.65]],
artillery:[[0,.9,0,.65,.65,.8],[0,1.35,.65,.28,.28,.95]],
aircraft:[[0,.6,0,.35,.35,.8],[-.65,.6,0,.65,.12,.45],[.65,.6,0,.65,.12,.45]],
drone:[[0,.55,0,.3,.4,.3],[-.4,.55,0,.16,.22,.16],[.4,.55,0,.16,.22,.16]]
};
export function crystalLODGeometry(kind:Kind){const parts=silhouettes[kind].map(([x,y,z,sx,sy,sz])=>new T.OctahedronGeometry(1,0).scale(sx,sy,sz).translate(x,y,z));const geometry=mergeGeometries(parts)!;for(const p of parts)p.dispose();geometry.computeBoundingBox();return geometry;}
export class UnitLOD{
 private batches=new Map<string,T.InstancedMesh>();private counts=new Map<string,number>();private dummy=new T.Object3D();private geometry=new T.BoxGeometry(1,1,1);private capacity=1024;private crystalGeometries=new Map<Kind,T.BufferGeometry>();private crystalMaterial=new T.MeshStandardMaterial({color:0x76b9dd,roughness:.3,metalness:.4,emissive:0x245b83,emissiveIntensity:.45});
 constructor(private scene:T.Scene){}
 begin(){this.counts.clear();}
 add(kind:Kind,team:number,x:number,y:number,z:number,yaw:number,crystal=false){const key=kind+':'+team+':'+(crystal?'crystal':'machine');let batch=this.batches.get(key);if(!batch){let geometry:T.BufferGeometry=this.geometry;if(crystal){geometry=this.crystalGeometries.get(kind)??crystalLODGeometry(kind);this.crystalGeometries.set(kind,geometry);}batch=new T.InstancedMesh(geometry,crystal?this.crystalMaterial:new T.MeshStandardMaterial({color:team===1?0x8299a6:0xa64a38,roughness:.8}),this.capacity);batch.count=0;batch.frustumCulled=false;this.scene.add(batch);this.batches.set(key,batch);}const i=this.counts.get(key)??0;if(i>=this.capacity)return false;const r=stats[kind].radius;this.dummy.position.set(x,crystal?y:y+r*.35,z);this.dummy.rotation.set(0,yaw,0);if(crystal)this.dummy.scale.setScalar(stats[kind].modelRatio);else this.dummy.scale.set(r*1.35,r*.7,r*1.8);this.dummy.updateMatrix();batch.setMatrixAt(i,this.dummy.matrix);this.counts.set(key,i+1);return true;}
 end(){for(const [key,b] of this.batches){b.count=this.counts.get(key)??0;b.instanceMatrix.needsUpdate=true;}}
}
