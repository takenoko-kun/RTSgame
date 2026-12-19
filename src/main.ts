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
camera.position.set(0,45,26); camera.lookAt(0,0,0);
scene.add(new THREE.HemisphereLight(0xe0edff,0x536044,2));
const light=new THREE.DirectionalLight(0xffffff,2); light.position.set(15,30,10);scene.add(light);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:0x647b50}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
const grid=new THREE.GridHelper(100,50,0x53654c,0x53654c);grid.position.y=.02;scene.add(grid);
const world=new World(),clock=new FixedClock();
const meshes=new Map<number,THREE.Group>();
const steel=new THREE.MeshStandardMaterial({color:0x8ca7b5,metalness:.4,roughness:.6});
const dark=new THREE.MeshStandardMaterial({color:0x344550});
const cyan=new THREE.MeshStandardMaterial({color:0x6edce6,emissive:0x227788});
function box(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material,parent:THREE.Group){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);
}
for(let i=0;i<9;i++){
 const id=world.spawn({x:(i%3-1)*4,z:(Math.floor(i/3)-1)*4},4);
 const g=new THREE.Group();box(2.2,.65,2.7,0,.65,0,steel,g);
 box(.55,.65,2.9,-1,.35,0,dark,g);box(.55,.65,2.9,1,.35,0,dark,g);
 box(1.2,.55,1.3,0,1.2,0,steel,g);box(.23,.23,1.6,0,1.3,-1,steel,g);
 box(.65,.18,.1,0,.8,1.4,cyan,g);
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.65,1.8,32),new THREE.MeshBasicMaterial({color:0x75e2ae,side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.05;ring.name='selection';ring.visible=false;g.add(ring);
 g.userData.entity=id;scene.add(g);meshes.set(id,g);
}
const hud=document.createElement('aside');hud.innerHTML='<strong>RTSgame / Ver.0.1 試作</strong><span>左クリック：選択　右クリック：移動　Space：停止</span><output></output>';app.append(hud);
const out=hud.querySelector('output')!;
let selected:number|null=null,speed=1;
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
function cast(e:PointerEvent){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);}
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
renderer.domElement.addEventListener('pointerdown',e=>{
 cast(e);
 if(e.button===0){
  const hits=ray.intersectObjects([...meshes.values()],true).filter(h=>h.object.name!=='selection');
  let obj:THREE.Object3D|null=hits[0]?.object??null;
  while(obj && obj.userData.entity===undefined)obj=obj.parent;
  selected=obj?.userData.entity??null;
  for(const [id,g] of meshes)g.getObjectByName('selection')!.visible=id===selected;
 }else if(e.button===2&&selected!==null){
  const hit=ray.intersectObject(ground)[0];if(hit)world.move(selected,{x:hit.point.x,z:hit.point.z});
 }
});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();speed=speed===0?1:0;}});
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();camera.zoom=THREE.MathUtils.clamp(camera.zoom*Math.exp(-e.deltaY*.001),.4,3);camera.updateProjectionMatrix();},{passive:false});
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);const a=w/h;camera.left=-12*a;camera.right=12*a;camera.top=12;camera.bottom=-12;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
let last=performance.now();document.addEventListener('visibilitychange',()=>{last=performance.now();clock.reset();});
renderer.setAnimationLoop(now=>{const dt=(now-last)/1000;last=now;if(!document.hidden)clock.advance(dt,speed,t=>world.step(t));for(const [id,g] of meshes){const p=world.positions.get(id)!;g.position.set(p.x,0,p.z);}out.value= speed===0?'停止中': '選択: '+(selected??'なし');renderer.render(scene,camera);});
