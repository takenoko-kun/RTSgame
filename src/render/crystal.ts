import * as T from 'three';
const crystalGeometry=new T.OctahedronGeometry(1,0);
const crystalMaterial=new T.MeshStandardMaterial({color:0x76b9dd,roughness:.23,metalness:.45,emissive:0x245b83,emissiveIntensity:.45});
const darkMaterial=new T.MeshStandardMaterial({color:0x26394f,roughness:.4,metalness:.6});
const coreMaterial=new T.MeshStandardMaterial({color:0xc9faff,emissive:0x72dfff,emissiveIntensity:1.5});
function shard(g:T.Group,x:number,y:number,z:number,sx:number,sy:number,sz:number,m=crystalMaterial){const o=new T.Mesh(crystalGeometry,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
export function crystalWorker(){const g=new T.Group(),body=new T.Group();g.add(body);shard(body,0,.68,0,.32,.47,.34);shard(body,0,.65,0,.16,.18,.37,coreMaterial);const arms:T.Mesh[]=[];for(const side of [-1,1]){const a=shard(body,side*.31,.52,.12,.12,.25,.17,darkMaterial);a.rotation.z=side*.45;arms.push(a);shard(body,side*.18,.35,-.22,.11,.16,.12);}g.userData.body=body;g.userData.arms=arms;g.userData.wheels=[];return g;}
export function animateCrystalWorker(g:T.Group,time:number,gathering=false){const body=g.userData.body as T.Group;body.position.y=.06*Math.sin(time*3);const arms=g.userData.arms as T.Mesh[];arms.forEach((a,i)=>{a.rotation.x=gathering?Math.sin(time*9+i)*.55:0;});}
