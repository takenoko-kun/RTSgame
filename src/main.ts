import * as THREE from 'three';
import {World} from './core/world';
import {FixedClock} from './core/clock';
import './style.css';
const app=document.querySelector<HTMLElement>('#app')!;
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
app.append(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x34443c);
const camera=new THREE.OrthographicCamera(-20,20,12,-12,.1,200);
const focus=new THREE.Vector3();let yaw=0;
function updateCamera(){camera.position.set(focus.x+Math.sin(yaw)*26,45,focus.z+Math.cos(yaw)*26);camera.lookAt(focus);camera.updateMatrixWorld();}
updateCamera();
scene.add(new THREE.HemisphereLight(0xe0edff,0x536044,2));
const light=new THREE.DirectionalLight(0xffffff,2); light.position.set(15,30,10);scene.add(light);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:0x647b50}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
const grid=new THREE.GridHelper(100,50,0x53654c,0x53654c);grid.position.y=.02;scene.add(grid);
const obstacles=[{x:0,z:-13,halfX:7,halfZ:2},{x:15,z:4,halfX:3,halfZ:5},{x:-16,z:5,halfX:3,halfZ:4}];
const world=new World(obstacles),clock=new FixedClock();
for(const o of obstacles){const rock=new THREE.Mesh(new THREE.BoxGeometry(o.halfX*2,2.5,o.halfZ*2),new THREE.MeshStandardMaterial({color:0x77796d,roughness:1}));rock.position.set(o.x,1.25,o.z);scene.add(rock);}
const meshes=new Map<number,THREE.Group>();
const steel=new THREE.MeshStandardMaterial({color:0x8ca7b5,metalness:.4,roughness:.6});
const dark=new THREE.MeshStandardMaterial({color:0x344550});
const cyan=new THREE.MeshStandardMaterial({color:0x6edce6,emissive:0x227788});
function box(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material,parent:THREE.Group){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);
}
for(let i=0;i<9;i++){
 const id=world.spawn({x:(i%3-1)*4,z:(Math.floor(i/3)-1)*4},4,1.8);
 const g=new THREE.Group();box(2.2,.65,2.7,0,.65,0,steel,g);
 box(.55,.65,2.9,-1,.35,0,dark,g);box(.55,.65,2.9,1,.35,0,dark,g);
 box(1.2,.55,1.3,0,1.2,0,steel,g);box(.23,.23,1.6,0,1.3,-1,steel,g);
 box(.65,.18,.1,0,.8,1.4,cyan,g);
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.65,1.8,32),new THREE.MeshBasicMaterial({color:0x75e2ae,side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.05;ring.name='selection';ring.visible=false;g.add(ring);
 g.userData.entity=id;scene.add(g);meshes.set(id,g);
}
const hud=document.createElement('aside');hud.innerHTML='<strong>RTSgame / Ver.0.1 試作</strong><span>左ドラッグ：範囲選択　右クリック：移動　WASD：カメラ　QE：回転　Space：停止</span><output></output>';app.append(hud);
const out=hud.querySelector('output')!;
const selected=new Set<number>();let speed=1;
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
function cast(e:PointerEvent){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);}
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
const canvas=renderer.domElement;
const marquee=document.createElement('div');marquee.style.cssText='position:fixed;display:none;pointer-events:none;border:1px solid #8be8b7;background:#75e2ae22;z-index:5';app.append(marquee);
let drag:{x:number,y:number,id:number}|null=null;
function refreshSelection(){for(const [id,g] of meshes)g.getObjectByName('selection')!.visible=selected.has(id);}
canvas.addEventListener('pointerdown',e=>{
 if(e.button===0){drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);}
 else if(e.button===2&&selected.size){cast(e);const hit=ray.intersectObject(ground)[0];if(hit){const ids=[...selected],cols=Math.ceil(Math.sqrt(ids.length));ids.forEach((id,i)=>world.move(id,{x:THREE.MathUtils.clamp(hit.point.x+(i%cols-(cols-1)/2)*3.8,-48,48),z:THREE.MathUtils.clamp(hit.point.z+(Math.floor(i/cols)-(Math.ceil(ids.length/cols)-1)/2)*3.8,-48,48)}));}}
});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const x=Math.min(drag.x,e.clientX),y=Math.min(drag.y,e.clientY),w=Math.abs(drag.x-e.clientX),h=Math.abs(drag.y-e.clientY);if(Math.hypot(w,h)>5){Object.assign(marquee.style,{display:'block',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});}});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const start=drag;drag=null;marquee.style.display='none';if(!e.shiftKey)selected.clear();
 if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>5){
 const r=canvas.getBoundingClientRect();for(const [id,g] of meshes){const p=g.position.clone();p.y=0.8;p.project(camera);const x=r.left+(p.x+1)*r.width/2,y=r.top+(1-p.y)*r.height/2;if(p.z>=-1&&p.z<=1&&x>=Math.min(start.x,e.clientX)&&x<=Math.max(start.x,e.clientX)&&y>=Math.min(start.y,e.clientY)&&y<=Math.max(start.y,e.clientY))selected.add(id);}
 }else{cast(e);const hits=ray.intersectObjects([...meshes.values()],true).filter(h=>h.object.name!=='selection');let obj:THREE.Object3D|null=hits[0]?.object??null;while(obj&&obj.userData.entity===undefined)obj=obj.parent;if(obj){const id=Number(obj.userData.entity);if(e.shiftKey&&selected.has(id))selected.delete(id);else selected.add(id);}}
 refreshSelection();
});
canvas.addEventListener('pointercancel',()=>{drag=null;marquee.style.display='none';});
const keys=new Set<string>();
window.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);}if(e.code==='Space'&&!e.repeat)speed=speed===0?1:0;});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();drag=null;marquee.style.display='none';});
function moveCamera(dt:number){if(drag)return;const t=Math.min(.05,Math.max(0,dt));yaw+=((keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0))*t*1.5;const x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),z=(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0);const n=Math.max(1,Math.hypot(x,z)),v=18*t/camera.zoom/n;focus.x=THREE.MathUtils.clamp(focus.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*v,-45,45);focus.z=THREE.MathUtils.clamp(focus.z+(-x*Math.sin(yaw)+z*Math.cos(yaw))*v,-45,45);updateCamera();}
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();camera.zoom=THREE.MathUtils.clamp(camera.zoom*Math.exp(-e.deltaY*.001),.4,3);camera.updateProjectionMatrix();},{passive:false});
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);const a=w/h;camera.left=-12*a;camera.right=12*a;camera.top=12;camera.bottom=-12;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
let last=performance.now();document.addEventListener('visibilitychange',()=>{last=performance.now();clock.reset();});
renderer.setAnimationLoop(now=>{const dt=(now-last)/1000;last=now;if(!document.hidden){moveCamera(dt);clock.advance(dt,speed,t=>world.step(t));}for(const [id,g] of meshes){const p=world.positions.get(id)!;const dx=p.x-g.position.x,dz=p.z-g.position.z;if(Math.hypot(dx,dz)>.001)g.rotation.y=Math.atan2(-dx,-dz);g.position.set(p.x,0,p.z);}out.value= speed===0?'停止中': '選択: '+selected.size+'体';renderer.render(scene,camera);});
