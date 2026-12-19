import * as THREE from 'three';
import {Combat,type Stance} from './core/combat';
import {Automation} from './core/automation';
import {Facilities} from './core/facilities';
import {Production,products,type Product} from './core/production';
import {Construction,buildings,type BuildingKind} from './core/construction';
import {Economy,type Deposit} from './core/economy';
import {World} from './core/world';
import {FixedClock} from './core/clock';
import './style.css';
import {machine,headquarters,facility,constructionVisual,stats,type Kind} from './render/machines';
const app=document.querySelector<HTMLElement>('#app')!;
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
app.append(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x34443c);
const camera=new THREE.OrthographicCamera(-20,20,12,-12,.1,200);
const focus=new THREE.Vector3();let yaw=0;
function updateCamera(){camera.position.set(focus.x+Math.sin(yaw)*26,45,focus.z+Math.cos(yaw)*26);camera.lookAt(focus);camera.updateMatrixWorld();}
updateCamera();
scene.add(new THREE.HemisphereLight(0xe0edff,0x536044,1.5));
const light=new THREE.DirectionalLight(0xffffff,2); light.position.set(25,45,20);light.castShadow=true;light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:140});light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.035;scene.add(light);
const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=256;const ctx=texCanvas.getContext('2d')!;
let seed=12345;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const pixels=ctx.createImageData(256,256);
for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4;const v=Math.sin(x*Math.PI/32)*Math.cos(y*Math.PI/64)*9+(random()-.5)*18;pixels.data[i]=91+v;pixels.data[i+1]=111+v;pixels.data[i+2]=68+v;pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);
const texture=new THREE.CanvasTexture(texCanvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(12,12);texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({map:texture,roughness:1}));ground.receiveShadow=true;
ground.rotation.x=-Math.PI/2;scene.add(ground);
const grid=new THREE.GridHelper(100,50,0x53654c,0x53654c);grid.position.y=.02;grid.visible=false;scene.add(grid);
const obstacles=[{x:0,z:-13,halfX:7,halfZ:2},{x:15,z:4,halfX:3,halfZ:5},{x:-16,z:5,halfX:3,halfZ:4}];
const world=new World([...obstacles,{x:0,z:8,halfX:3.9,halfZ:3.9}]),clock=new FixedClock();
const hq=headquarters();hq.position.set(0,0,8);scene.add(hq);hq.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
for(const o of obstacles){const rock=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(o.halfX*2,.65,o.halfZ*2),new THREE.MeshStandardMaterial({color:0x666b5d,roughness:1}));base.position.y=.325;rock.add(base);for(let i=0;i<Math.ceil(o.halfX*o.halfZ);i++){const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(.12,.07,.32+random()*.15),roughness:1}));stone.scale.set(.6+random(),.65+random(),.6+random());stone.position.set((random()-.5)*Math.max(0,o.halfX*2-2),.7,(random()-.5)*Math.max(0,o.halfZ*2-2));stone.rotation.y=random()*6.28;rock.add(stone);}rock.position.set(o.x,0,o.z);rock.traverse(n=>{if(n instanceof THREE.Mesh){n.castShadow=true;n.receiveShadow=true;}});scene.add(rock);}
const deposits:Deposit[]=[{id:1,kind:'mineral',position:{x:-9,z:-9},remaining:500,renewable:false},{id:2,kind:'energy',position:{x:10,z:10},remaining:0,renewable:true},{id:3,kind:'rare',position:{x:11,z:-14},remaining:200,renewable:false}];
const economy=new Economy(world,deposits,{x:0,z:2});
const construction=new Construction(world,economy);const facilities=new Facilities(construction);
const resourceMeshes=new Map<number,THREE.Group>();
for(const d of deposits){const g=new THREE.Group();g.position.set(d.position.x,0,d.position.z);const color=d.kind==='mineral'?0x8faec9:d.kind==='energy'?0x53e6c4:0xc59af2;const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.2,roughness:.5});for(let i=0;i<5;i++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.55+i*.12),mat);m.scale.y=1.5;m.position.set(Math.cos(i*2.4)*.8,.8,Math.sin(i*2.4)*.8);m.castShadow=true;g.add(m);}scene.add(g);resourceMeshes.set(d.id,g);}
const meshes=new Map<number,THREE.Group>();
const selected=new Set<number>();
const bursts:{mesh:THREE.Mesh,age:number}[]=[];const wrecks:THREE.Group[]=[];const burstGeo=new THREE.IcosahedronGeometry(1,1);
const combat=new Combat(world,id=>{const g=meshes.get(id);if(g){meshes.delete(id);g.getObjectByName('selection')!.visible=false;g.getObjectByName('hpBar')!.visible=false;g.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial){o.material=o.material.clone();o.material.color.multiplyScalar(.32);o.material.emissive.setHex(0);}});g.rotation.z=.12;wrecks.push(g);const mesh=new THREE.Mesh(burstGeo,new THREE.MeshBasicMaterial({color:0xffa43c,transparent:true,opacity:1,depthWrite:false}));mesh.position.copy(g.position);mesh.position.y=1;scene.add(mesh);bursts.push({mesh,age:0});}selected.delete(id);construction.release(id);economy.jobs.delete(id);});
facilities.populationCount=()=>[...combat.fighters.values()].filter(f=>f.team===1).length;
function effect(x:number,z:number,color:number,y=1){if(bursts.length>=150)return;const mesh=new THREE.Mesh(burstGeo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false}));mesh.position.set(x,y,z);mesh.scale.setScalar(.2);scene.add(mesh);bursts.push({mesh,age:0});}
combat.onFire=shot=>{const g=meshes.get(shot.source),q=world.positions.get(shot.target);if(!g||!q)return;const dx=q.x-shot.position.x,dz=q.z-shot.position.z,d=Math.hypot(dx,dz)||1;const recoil=g.userData.recoil as THREE.Group|undefined;if(recoil)recoil.position.z=.28;const reach=1.5*g.userData.scale;effect(shot.position.x+dx/d*reach,shot.position.z+dz/d*reach,0xffe7a0,1.3*g.userData.scale);};
combat.onImpact=p=>effect(p.x,p.z,0xff9c42);
let smokeTime=0;
const shotMeshes=new Map<number,THREE.Mesh>();const shotGeo=new THREE.SphereGeometry(.13,8,6),shotMat=new THREE.MeshBasicMaterial({color:0xffcc66});
const roster:{kind:Kind,x:number,z:number}[]=[
 ...Array.from({length:6},(_,i)=>({kind:'worker' as const,x:-8+i*2.1,z:1})),
 {kind:'light',x:-6,z:-5},{kind:'heavy',x:0,z:-5},{kind:'commander',x:7,z:-5}
];
function spawnUnit(u:{kind:Kind,x:number,z:number,team?:number}){
 const st=stats[u.kind],id=world.spawn({x:u.x,z:u.z},st.speed,st.radius);
 if(u.kind==='worker'&&u.team!==2){economy.register(id);if(id<=6)economy.assign(id,1+Math.floor((id-1)/2));}
 const g=machine(u.kind);const team=u.team??1;combat.register(id,{team,maxHp:u.kind==='heavy'?240:u.kind==='commander'?400:100,damage:u.kind==='worker'?0:u.kind==='heavy'?35:20,range:10,cooldown:1.5,projectileSpeed:16});g.userData.team=team;const hp=new THREE.Group();hp.name='hpBar';const bg=new THREE.Mesh(new THREE.PlaneGeometry(1.8,.16),new THREE.MeshBasicMaterial({color:0x26323a,depthTest:false}));const fill=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.1),new THREE.MeshBasicMaterial({color:team===1?0x72e3a5:0xe87562,depthTest:false}));bg.renderOrder=20;fill.renderOrder=21;hp.add(bg,fill);hp.position.y=2.4*st.scale;g.add(hp);g.userData.hpBar=hp;g.userData.hpFill=fill;if(team===2){g.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial){o.material=o.material.clone();o.material.color.lerp(new THREE.Color(0xa64a38),.6);}});}
 const ring=new THREE.Mesh(new THREE.RingGeometry(st.radius*.94,st.radius,32),new THREE.MeshBasicMaterial({color:0x75e2ae,side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.05;ring.name='selection';ring.visible=false;g.add(ring);
 g.position.set(u.x,0,u.z);g.traverse(o=>{if(o instanceof THREE.Mesh&&o.name!=='selection'){o.castShadow=true;o.receiveShadow=true;}});g.userData.entity=id;g.userData.label=st.label;g.userData.kind=u.kind;g.userData.scale=st.scale;scene.add(g);meshes.set(id,g);
}
for(const u of roster)spawnUnit(u);
spawnUnit({kind:'light',x:19,z:-8,team:2});spawnUnit({kind:'heavy',x:23,z:-12,team:2});
const production=new Production(facilities,(kind,p)=>{const r=stats[kind].radius;for(let i=0;i<16;i++){const a=i*Math.PI/8,k=(2+r+.8)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));const x=p.x+Math.cos(a)*k,z=p.z+Math.sin(a)*k;if(!world.clear({x,z},r))continue;if([...world.positions].some(([id,q])=>Math.hypot(q.x-x,q.z-z)<r+world.radii.get(id)!))continue;spawnUnit({kind,x,z});return true;}return false;});
const automation=new Automation(facilities,production,kind=>[...meshes.values()].filter(g=>g.userData.kind===kind&&g.userData.team===1).length);
const hud=document.createElement('aside');hud.innerHTML='<strong>RTSgame / Ver.0.3 試作</strong><span>左ドラッグ：範囲選択　右クリック：移動　WASD：カメラ　QE：回転　Space：停止</span><output></output>';app.append(hud);
const out=hud.querySelector('output')!;
const controls=document.createElement('section');controls.className='controls';controls.innerHTML='<span>機械文明 ｜ 開発試作</span><span>車両生産試作</span><div class="speeds"></div>';app.append(controls);const stock=document.createElement('div');stock.className='stock';controls.prepend(stock);
let speed=1;
const stanceSelect=document.createElement('select');stanceSelect.setAttribute('aria-label','戦闘姿勢');for(const [k,label] of [['hold','位置保持'],['aggressive','積極攻撃'],['defensive','防衛'],['passive','非攻撃']])stanceSelect.add(new Option(label,k));controls.append(stanceSelect);const stanceApply=document.createElement('button');stanceApply.textContent='戦闘姿勢を適用';controls.append(stanceApply);stanceApply.onclick=()=>{for(const id of selected)combat.setStance(id,stanceSelect.value as Stance);stanceApply.blur();};
const autoButton=document.createElement('button');autoButton.textContent='選択作業機：自動作業再開';autoButton.onclick=()=>{for(const id of selected){construction.release(id);economy.resume(id);}autoButton.blur();};controls.append(autoButton);
const jobStatus=document.createElement('span');controls.append(jobStatus);const facilityStatus=document.createElement('span');controls.append(facilityStatus);
const speedButtons=new Map<number,HTMLButtonElement>();for(const value of [0,1,2,4,10]){const b=document.createElement('button');b.textContent=value===0?'停止':value+'×';b.onclick=()=>{speed=value;b.blur();};controls.querySelector('.speeds')!.append(b);speedButtons.set(value,b);}
let buildKind:BuildingKind|null=null;const buildStatus=document.createElement('span');controls.append(buildStatus);
const buildSelect=document.createElement('select');buildSelect.innerHTML='<option value="">建築を選択</option>'+Object.entries(buildings).map(([k,b])=>'<option value="'+k+'">'+b.label+' / 鉱物'+b.cost+'</option>').join('');controls.append(buildSelect);buildSelect.onchange=()=>{buildKind=(buildSelect.value||null) as BuildingKind|null;buildSelect.blur();};
const ghost=new THREE.Mesh(new THREE.BoxGeometry(4,2,4),new THREE.MeshBasicMaterial({color:0x75e2ae,transparent:true,opacity:.35,depthWrite:false}));ghost.visible=false;scene.add(ghost);
const siteMeshes=new Map<number,THREE.Group>();
const siteSelect=document.createElement('select');siteSelect.setAttribute('aria-label','管理する施設');controls.append(siteSelect);
const powerPriority=document.createElement('select');powerPriority.setAttribute('aria-label','施設電力優先度');for(const [i,label] of ['低','中','高'].entries())powerPriority.add(new Option('電力優先 '+label,String(i+1)));controls.append(powerPriority);powerPriority.onchange=()=>{facilities.setPriority(Number(siteSelect.value),Number(powerPriority.value));powerPriority.blur();};const sitePower=document.createElement('span');controls.append(sitePower);
const removeButton=document.createElement('button');removeButton.textContent='建築取消・解体';controls.append(removeButton);
removeButton.onclick=()=>{const id=Number(siteSelect.value),site=construction.sites.get(id);if(!site)return;if(site.complete&&!window.confirm('施設を解体しますか？ 資源は返還されません。'))return;const ok=site.complete?construction.demolish(id):construction.cancel(id);if(ok)buildStatus.textContent='施設を撤去しました';removeButton.blur();};
const productSelect=document.createElement('select');productSelect.setAttribute('aria-label','生産ユニット');for(const [k,p] of Object.entries(products))productSelect.add(new Option(p.label+' / 鉱物'+p.cost,k));controls.append(productSelect);
const produceButton=document.createElement('button');produceButton.textContent='選択工場で生産';controls.append(produceButton);produceButton.onclick=()=>{if(production.enqueue(Number(siteSelect.value),productSelect.value as Product))buildStatus.textContent='生産予約完了';produceButton.blur();};
const targets=document.createElement('div');targets.className='targets';controls.append(targets);
function targetInput(label:string,change:(v:number)=>void){const l=document.createElement('label');l.textContent=label+' ';const input=document.createElement('input');input.type='number';input.min='0';input.max='10000';input.value='0';input.onchange=()=>{const n=Math.max(0,Math.min(10000,Math.floor(Number(input.value)||0)));input.value=String(n);change(n);};l.append(input);targets.append(l);}
targetInput('電子部品目標',v=>automation.componentTarget=v);for(const kind of Object.keys(products) as Product[])targetInput(products[kind].label+'目標',v=>automation.targets[kind]=v);
const queueStatus=document.createElement('span');controls.append(queueStatus);
const priorityPanel=document.createElement('div');priorityPanel.className='priorities';controls.append(priorityPanel);
for(const [kind,label] of [['mineral','鉱物'],['energy','エネルギー'],['rare','希少鉱石']] as const){const l=document.createElement('label');l.textContent=label+'優先 ';const select=document.createElement('select');for(let i=0;i<=3;i++)select.add(new Option(['停止','低','中','高'][i],String(i)));select.value=String(economy.priorities[kind]);select.onchange=()=>{economy.setPriority(kind,Number(select.value));select.blur();};l.append(select);priorityPanel.append(l);}

const cancelOrder=document.createElement('button');cancelOrder.textContent='先頭生産取消';controls.append(cancelOrder);cancelOrder.onclick=()=>{const id=Number(siteSelect.value),o=production.queues.get(id)?.[0];if(o)production.cancel(id,o.id);cancelOrder.blur();};
let siteSignature='';
function refreshSites(){const signature=[...construction.sites.values()].map(s=>s.id+':'+s.complete).join(',');if(signature!==siteSignature){const old=siteSelect.value;siteSelect.replaceChildren(new Option('施設管理',''));for(const s of construction.sites.values())siteSelect.add(new Option(buildings[s.kind].label+' #'+s.id+(s.complete?' 完成':' 建設中'),String(s.id)));siteSelect.value=old;siteSignature=signature;}removeButton.disabled=!construction.sites.has(Number(siteSelect.value));for(const [id,mesh] of siteMeshes)if(!construction.sites.has(id)){scene.remove(mesh);siteMeshes.delete(id);}}

const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
function cast(e:PointerEvent){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);}
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
const canvas=renderer.domElement;
const marquee=document.createElement('div');marquee.style.cssText='position:fixed;display:none;pointer-events:none;border:1px solid #8be8b7;background:#75e2ae22;z-index:5';app.append(marquee);
let drag:{x:number,y:number,id:number}|null=null;
function refreshSelection(){for(const [id,g] of meshes)g.getObjectByName('selection')!.visible=selected.has(id);}
canvas.addEventListener('pointerdown',e=>{
 if(buildKind){if(e.button===2){buildKind=null;buildSelect.value='';ghost.visible=false;return;}if(e.button===0){cast(e);const hit=ray.intersectObject(ground)[0];if(hit){const site=construction.reserve(buildKind,{x:hit.point.x,z:hit.point.z});if(site){for(const id of selected)construction.assign(site,id);if(!site.workers.size){const id=[...economy.jobs.keys()].find(id=>![...construction.sites.values()].some(s=>s.workers.has(id)));if(id!==undefined)construction.assign(site,id);}buildStatus.textContent='建築予約完了';buildKind=null;buildSelect.value='';ghost.visible=false;}else buildStatus.textContent='建築不可：場所または資源を確認';}return;}}
 if(e.button===0){drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);}
 else if(e.button===2&&selected.size){cast(e);const enemyHits=ray.intersectObjects([...meshes.values()].filter(g=>g.userData.team===2),true);let enemy:THREE.Object3D|null=enemyHits[0]?.object??null;while(enemy&&enemy.userData.entity===undefined)enemy=enemy.parent;if(enemy){for(const id of selected)combat.attack(id,Number(enemy.userData.entity));return;}for(const id of selected)combat.clearOrder(id);const hit=ray.intersectObject(ground)[0];if(hit){const ids=[...selected],cols=Math.ceil(Math.sqrt(ids.length)),spacing=Math.max(...ids.map(id=>world.radii.get(id)!))*2+.4;ids.forEach((id,i)=>{const site=[...construction.sites.values()].find(s=>!s.complete&&Math.abs(s.position.x-hit.point.x)<2&&Math.abs(s.position.z-hit.point.z)<2);if(site&&economy.jobs.has(id)){construction.assign(site,id);return;}construction.release(id);const deposit=deposits.find(d=>Math.hypot(d.position.x-hit.point.x,d.position.z-hit.point.z)<2);if(deposit&&economy.jobs.has(id)){economy.assign(id,deposit.id);const m=world.motions.get(id)!;m.target=null;m.path=[];return;}economy.manual(id);world.move(id,{x:THREE.MathUtils.clamp(hit.point.x+(i%cols-(cols-1)/2)*spacing,-48,48),z:THREE.MathUtils.clamp(hit.point.z+(Math.floor(i/cols)-(Math.ceil(ids.length/cols)-1)/2)*spacing,-48,48)});});}}
});
canvas.addEventListener('pointermove',e=>{if(buildKind){cast(e);const hit=ray.intersectObject(ground)[0];ghost.visible=!!hit;if(hit){const p=construction.snap({x:hit.point.x,z:hit.point.z});ghost.position.set(p.x,1,p.z);ghost.material.color.set(construction.valid(buildKind,p)&&economy.stock.mineral>=buildings[buildKind].cost?0x75e2ae:0xe65e55);}return;}if(!drag||drag.id!==e.pointerId)return;const x=Math.min(drag.x,e.clientX),y=Math.min(drag.y,e.clientY),w=Math.abs(drag.x-e.clientX),h=Math.abs(drag.y-e.clientY);if(Math.hypot(w,h)>5){Object.assign(marquee.style,{display:'block',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});}});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const start=drag;drag=null;marquee.style.display='none';if(!e.shiftKey)selected.clear();
 if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>5){
 const r=canvas.getBoundingClientRect();for(const [id,g] of meshes){if(g.userData.team!==1)continue;const p=g.position.clone();p.y=0.8;p.project(camera);const x=r.left+(p.x+1)*r.width/2,y=r.top+(1-p.y)*r.height/2;if(p.z>=-1&&p.z<=1&&x>=Math.min(start.x,e.clientX)&&x<=Math.max(start.x,e.clientX)&&y>=Math.min(start.y,e.clientY)&&y<=Math.max(start.y,e.clientY))selected.add(id);}
 }else{cast(e);const hits=ray.intersectObjects([...meshes.values()],true).filter(h=>h.object.name!=='selection'&&h.object.parent?.name!=='hpBar');let obj:THREE.Object3D|null=hits[0]?.object??null;while(obj&&obj.userData.entity===undefined)obj=obj.parent;if(obj&&obj.userData.team===1){const id=Number(obj.userData.entity);if(e.shiftKey&&selected.has(id))selected.delete(id);else selected.add(id);}}
 refreshSelection();
});
canvas.addEventListener('pointercancel',()=>{drag=null;marquee.style.display='none';});
const keys=new Set<string>();
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);}if(e.code==='Space'&&!e.repeat)speed=speed===0?1:0;});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();drag=null;marquee.style.display='none';});
function moveCamera(dt:number){if(drag)return;const t=Math.min(.05,Math.max(0,dt));yaw+=((keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0))*t*1.5;const x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),z=(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0);const n=Math.max(1,Math.hypot(x,z)),v=18*t/camera.zoom/n;focus.x=THREE.MathUtils.clamp(focus.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*v,-45,45);focus.z=THREE.MathUtils.clamp(focus.z+(-x*Math.sin(yaw)+z*Math.cos(yaw))*v,-45,45);updateCamera();}
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();camera.zoom=THREE.MathUtils.clamp(camera.zoom*Math.exp(-e.deltaY*.001),.4,3);camera.updateProjectionMatrix();},{passive:false});
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);const a=w/h;camera.left=-12*a;camera.right=12*a;camera.top=12;camera.bottom=-12;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
let last=performance.now();document.addEventListener('visibilitychange',()=>{last=performance.now();clock.reset();});
renderer.setAnimationLoop(now=>{const dt=(now-last)/1000;last=now;if(!document.hidden){moveCamera(dt);clock.advance(dt,speed,t=>{world.step(t);economy.step(t);construction.step(t);facilities.sync();production.step(t);automation.step(t);combat.step(t);smokeTime+=t;for(const [id,g] of meshes){const recoil=g.userData.recoil as THREE.Group|undefined;if(recoil)recoil.position.z=Math.max(0,recoil.position.z-t*1.8);if(smokeTime>=.3){const f=combat.fighters.get(id)!;const p=world.positions.get(id)!;if(f.hp/f.maxHp<.5)effect(p.x,p.z,0x51565a,1.5*g.userData.scale);if(f.hp/f.maxHp<.2)effect(p.x,p.z,0xff681f,1.1*g.userData.scale);}}if(smokeTime>=.3)smokeTime=0;for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.age+=t;b.mesh.scale.setScalar(.3+b.age*4);(b.mesh.material as THREE.MeshBasicMaterial).opacity=Math.max(0,1-b.age/.6);if(b.age>=.6){scene.remove(b.mesh);(b.mesh.material as THREE.Material).dispose();bursts.splice(i,1);}}});}for(const [id,g] of meshes){const p=world.positions.get(id)!;const dx=p.x-g.position.x,dz=p.z-g.position.z;const distance=Math.hypot(dx,dz);if(distance>.001){const target=Math.atan2(-dx,-dz);const delta=Math.atan2(Math.sin(target-g.rotation.y),Math.cos(target-g.rotation.y));g.rotation.y+=delta*Math.min(1,Math.max(0,dt)*12);g.userData.travel=(g.userData.travel??0)+distance;for(const wheel of (g.userData.wheels as THREE.Group[]))wheel.rotation.x-=distance/(.31*g.userData.scale);const arm=g.userData.arm as THREE.Group|undefined;if(arm)arm.rotation.x=Math.sin(g.userData.travel*5)*.045;}g.position.set(p.x,0,p.z);const hp=g.userData.hpBar as THREE.Group;hp.quaternion.copy(g.quaternion.clone().invert().multiply(camera.quaternion));const turret=g.userData.turret as THREE.Group|undefined;const target=world.positions.get(combat.aim.get(id)??-1);if(turret&&target&&speed>0){const angle=Math.atan2(p.x-target.x,p.z-target.z)-g.rotation.y;const delta=Math.atan2(Math.sin(angle-turret.rotation.y),Math.cos(angle-turret.rotation.y));turret.rotation.y+=delta*Math.min(1,Math.max(0,dt)*10);}const fighter=combat.fighters.get(id)!;const fill=g.userData.hpFill as THREE.Mesh;fill.scale.x=fighter.hp/fighter.maxHp;fill.position.x=-.85*(1-fill.scale.x);}out.value= speed===0?'停止中': '選択: '+selected.size+'体'+(selected.size===1?' / '+meshes.get([...selected][0])?.userData.label:'');jobStatus.textContent='作業中 '+[...economy.jobs.values()].filter(j=>j.auto&&j.phase!=='idle').length+' / '+economy.jobs.size+' ｜ 運搬中 '+[...economy.jobs.values()].filter(j=>j.cargo>0).length;autoButton.disabled=![...selected].some(id=>economy.jobs.has(id));refreshSites();for(const site of construction.sites.values()){let mesh=siteMeshes.get(site.id);if(!mesh){mesh=facility(site.kind);mesh.position.set(site.position.x,0,site.position.z);scene.add(mesh);siteMeshes.set(site.id,mesh);}constructionVisual(mesh,site.progress);}
const factory=construction.sites.get(Number(siteSelect.value));powerPriority.disabled=!factory?.complete||factory.kind==='generator';powerPriority.value=String(facilities.priorities.get(Number(siteSelect.value))??2);sitePower.textContent=powerPriority.disabled?'':'施設効率 '+Math.round(facilities.efficiencyFor(Number(siteSelect.value))*100)+'%';produceButton.disabled=!(factory?.complete&&factory.kind==='factory');const q=production.queues.get(Number(siteSelect.value))??[];cancelOrder.disabled=!q.length;queueStatus.textContent=q.length?'生産 '+products[q[0].kind].label+' '+Math.round(q[0].progress*100)+'% / '+q.length+'件':'';facilityStatus.textContent='電力 '+facilities.powerDemand+'/'+facilities.powerSupply+' ｜ 効率 '+Math.round(facilities.efficiency*100)+'% ｜ 人口 '+facilities.population+'/'+facilities.populationCap;stock.textContent='鉱物 '+economy.stock.mineral+' ｜ エネルギー '+economy.stock.energy+' ｜ 希少鉱石 '+economy.stock.rare+' ｜ 電子部品 '+economy.stock.components;for(const d of deposits)resourceMeshes.get(d.id)!.visible=d.renewable||d.remaining>0;for(const [value,b] of speedButtons)b.setAttribute('aria-pressed',String(value===speed));for(const [id,m] of shotMeshes)if(!combat.shots.has(id)){scene.remove(m);shotMeshes.delete(id);}for(const [id,shot] of combat.shots){let m=shotMeshes.get(id);if(!m){m=new THREE.Mesh(shotGeo,shotMat);scene.add(m);shotMeshes.set(id,m);}m.position.set(shot.position.x,1,shot.position.z);}renderer.render(scene,camera);});
