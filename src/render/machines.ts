import * as T from 'three';
export type Kind='worker'|'light'|'heavy'|'commander'|'scout'|'walker'|'artillery'|'aircraft'|'drone';
// Collision, selection and visual scale all use the same footprint.
// Original model scales also give the conversion for non-mechanical rigs.
function unit(label:string,speed:number,radius:number,originalRadius=radius){
 return {label,speed,radius,scale:radius/1.6,modelRatio:radius/originalRadius};
}
export const stats:Record<Kind,ReturnType<typeof unit>>={
 worker:unit('万能作業機',4,.8),scout:unit('高速偵察車',9,.64),
 light:unit('軽装甲戦闘車',6,1.2,1.36),heavy:unit('重装甲戦車',3,1.52,2.08),
 commander:unit('大型指揮官機',2.5,2.16,3.44),artillery:unit('長距離砲撃車',2.8,1.76,2.24),
 walker:unit('多脚型戦闘機',4.8,1.44,1.6),aircraft:unit('航空戦闘機',11,1.6),
 drone:unit('支援ドローン',7,.96)
};
const mat=(color:number,metalness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness:.65});
const steel=mat(0x8299a6),edge=mat(0xb2c3cb),dark=mat(0x293842),rubber=mat(0x20282b,.1),yellow=mat(0xc9a13b),glow=new T.MeshStandardMaterial({color:0x72e4ef,emissive:0x237c8b,emissiveIntensity:1.4});
const geometries=new Map<string,T.BufferGeometry>();
function part(g:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material){const k=[w,h,d].join(',');let geo=geometries.get(k);if(!geo){geo=new T.BoxGeometry(w,h,d);geometries.set(k,geo);}const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);g.add(mesh);return mesh;}
const cylinder=new T.CylinderGeometry(1,1,1,12);
export function disposeMachine(root:T.Object3D){const sharedGeometry=new Set<T.BufferGeometry>([cylinder,...geometries.values()]);const sharedMaterial=new Set<T.Material>([steel,edge,dark,rubber,yellow,glow]);const disposedG=new Set<T.BufferGeometry>(),disposedM=new Set<T.Material>();root.traverse(o=>{if(!(o instanceof T.Mesh))return;if(!sharedGeometry.has(o.geometry)&&!disposedG.has(o.geometry)){o.geometry.dispose();disposedG.add(o.geometry);}for(const m of Array.isArray(o.material)?o.material:[o.material])if(!sharedMaterial.has(m)&&!disposedM.has(m)){m.dispose();disposedM.add(m);}});}

function cyl(g:T.Group,r:number,l:number,x:number,y:number,z:number,m:T.Material,axis:'x'|'y'|'z'='y'){const mesh=new T.Mesh(cylinder,m);mesh.scale.set(r,l,r);mesh.position.set(x,y,z);if(axis==='x')mesh.rotation.z=Math.PI/2;if(axis==='z')mesh.rotation.x=Math.PI/2;g.add(mesh);return mesh;}
function stripe(g:T.Group,x:number,y:number,z:number){for(let i=0;i<5;i++)part(g,.11,.045,.24,x+i*.11,y,z,i%2?dark:yellow);}
export function machine(kind:Kind):T.Group{
 const root=new T.Group(),g=new T.Group();root.add(g);g.scale.setScalar(stats[kind].scale);
 const wheels:T.Group[]=[];root.userData.wheels=wheels;if(kind==='drone'){part(g,1.1,.45,1.1,0,.5,0,steel);part(g,.6,.12,.6,0,.8,0,glow);for(const x of [-.8,.8])for(const z of [-.8,.8]){part(g,.18,.18,1.1,x*.5,.5,z*.5,dark).rotation.y=x*z*Math.PI/4;cyl(g,.45,.15,x,.55,z,edge);cyl(g,.32,.08,x,.64,z,glow);}cyl(g,.15,.6,0,.15,0,edge);return root;}if(kind==='aircraft'){part(g,.85,.55,2.5,0,.4,0,steel);part(g,3,.15,1.1,0,.4,.25,edge);for(const x of [-1.05,1.05]){cyl(g,.25,.9,x,.42,.45,dark,'z');cyl(g,.17,.08,x,.42,.94,glow,'z');}part(g,.55,.25,.8,0,.76,-.45,glow);part(g,.12,.8,.65,0,.8,.95,steel);return root;}
 const tracked=kind==='heavy'||kind==='commander'||kind==='artillery';
 part(g,1.65,.48,2.15,0,.58,0,steel);part(g,1.45,.18,1.85,0,.91,.03,edge);
 for(const side of [-1,1]){
  if(tracked){part(g,.42,.58,2.35,side*.88,.34,0,rubber);for(let i=0;i<8;i++){part(g,.45,.07,.13,side*.88,.65,-1.05+i*.3,dark);cyl(g,.24,.08,side*1.12,.34,-.9+i*.25,edge,'x');}}
  else if(kind!=='walker')for(const z of [-.78,0,.78]){const wheel=new T.Group();wheel.position.set(side*.92,.32,z);g.add(wheel);cyl(wheel,.31,.24,0,0,0,rubber,'x');cyl(wheel,.18,.26,0,0,0,edge,'x');for(let i=0;i<6;i++){const a=i*Math.PI/3;part(wheel,.03,.065,.065,side*.14,Math.cos(a)*.12,Math.sin(a)*.12,dark);}wheels.push(wheel);}
  part(g,.22,.27,1.65,side*.78,.8,0,steel);part(g,.08,.12,.55,side*.91,.82,.35,glow);
  for(let i=0;i<4;i++)part(g,.16,.04,.07,side*.57,1.02,.35+i*.13,dark);
 }
 if(kind==='walker'){const legs:T.Group[]=[];for(const side of [-1,1])for(const z of [-.78,0,.78]){const leg=new T.Group();leg.position.set(side*.72,.65,z);g.add(leg);const upper=part(leg,.65,.18,.2,side*.29,.08,0,steel);upper.rotation.z=side*.25;cyl(leg,.15,.23,side*.57,.13,0,edge,'z');const lower=part(leg,.18,.7,.2,side*.68,-.17,0,dark);lower.rotation.z=side*.4;part(leg,.32,.12,.36,side*.8,-.52,0,edge);legs.push(leg);}root.userData.legs=legs;}
 part(g,.7,.12,.09,0,.68,-1.1,glow);stripe(g,-.28,.99,-.78);
 if(kind==='scout'){part(g,.9,.45,1.1,0,1.15,0,dark);cyl(g,.07,1.4,0,1.8,.25,edge);const dish=part(g,1.1,.15,.55,0,2.45,.25,glow);dish.rotation.x=.35;part(g,.45,.18,.12,0,1.2,-.6,glow);}else if(kind==='worker'){
  part(g,.8,.46,.72,0,1.12,.42,dark);part(g,.68,.07,.55,0,1.39,.42,edge);
  const arm=new T.Group();arm.position.set(0,1.02,-.3);g.add(arm);cyl(arm,.16,.48,0,.05,0,edge,'x');const beam=part(arm,.24,.78,.24,0,.3,-.27,steel);beam.rotation.x=-.65;
  const tool=part(arm,.23,.23,.7,0,.55,-.68,edge);tool.rotation.x=.3;cyl(arm,.16,.45,0,.49,-1.03,dark,'z');root.userData.arm=arm;
 }else{
  const turret=new T.Group();turret.position.y=1.03;g.add(turret);cyl(turret,.52,.16,0,.02,0,dark);part(turret,.95,.42,.85,0,.26,0,steel);part(turret,.8,.08,.72,0,.51,0,edge);
  const recoil=new T.Group();turret.add(recoil);root.userData.recoil=recoil;
  const barrels=kind==='commander'?[-.23,.23]:[0];for(const x of barrels){cyl(recoil,kind==='light'?.075:.12,1.05,x,.3,-.85,edge,'z');cyl(recoil,.17,.22,x,.3,-1.38,dark,'z');}
  if(kind==='artillery'){recoil.rotation.x=.45;for(const x of [-.65,.65])part(g,.35,.28,1.5,x,1.1,.3,dark);}root.userData.turret=turret;
  if(kind==='commander'){for(const side of [-1,1]){part(g,.36,.5,.85,side*.65,1.15,.6,dark);part(g,.25,.08,.55,side*.65,1.45,.6,glow);}cyl(g,.035,.85,.55,1.45,.72,edge);part(g,.18,.13,.18,.55,1.9,.72,glow);}
 }
 return root;
}
export function headquarters():T.Group{
 const g=new T.Group();part(g,7.8,.35,7.8,0,.18,0,dark);part(g,6.8,2.1,6.8,0,1.4,0,steel);part(g,5.7,.3,5.7,0,2.6,0,edge);
 for(const x of [-3,3])for(const z of [-3,3]){part(g,.7,2.8,.7,x,1.55,z,dark);part(g,.52,.12,.52,x,3,z,yellow);}
 part(g,2.5,1.3,2.5,0,3.2,0,steel);part(g,2.1,.2,2.1,0,3.95,0,edge);cyl(g,.1,1.7,0,4.7,0,edge);cyl(g,.35,.15,0,5.6,0,glow);
 part(g,2.6,1.7,.15,0,1.2,-3.45,dark);for(let i=0;i<6;i++)part(g,.35,.15,.08,-1.05+i*.42,2.1,-3.55,i%2?dark:yellow);
 for(const x of [-2.2,2.2])part(g,.9,.22,.1,x,1.9,-3.45,glow);
 return g;
}

export function facility(kind:import('../core/construction').BuildingKind):T.Group{
 const root=new T.Group(),foundation=new T.Group(),frame=new T.Group(),equipment=new T.Group(),shell=new T.Group();
 root.add(foundation,frame,equipment,shell);root.userData.stages=[foundation,frame,equipment,shell];
 if(kind==='gate'){part(foundation,1.95,.12,1.95,0,.06,0,dark);for(const x of [-.85,.85])part(frame,.25,2.4,.5,x,1.2,0,steel);part(equipment,1.95,.25,.5,0,2.4,0,edge);const door=new T.Group();shell.add(door);part(door,1.45,1.9,.35,0,1.05,0,steel);root.userData.gateDoor=door;return root;}
 if(kind==='wall'||kind==='turret'){part(foundation,1.95,.24,1.95,0,.12,0,dark);part(frame,1.8,.6,1.8,0,.5,0,steel);if(kind==='wall'){part(equipment,1.95,1.1,1.95,0,1.1,0,steel);part(shell,1.95,.2,1.95,0,1.75,0,edge);}else{cyl(equipment,.65,.8,0,.9,0,edge);const turret=new T.Group();shell.add(turret);turret.position.y=1.5;part(turret,1,.5,.9,0,0,0,steel);cyl(turret,.12,.85,0,0,-.55,edge,'z');root.userData.turret=turret;}root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});return root;}
 if(kind==='airfactory'){part(foundation,5.9,.24,5.9,0,.12,0,dark);for(const x of [-2.5,2.5]){part(frame,.4,2.4,5,x,1.3,0,steel);part(shell,.7,.2,5.4,x,2.6,0,edge);}part(equipment,3.5,.15,3.5,0,.35,0,steel);for(const x of [-1.5,1.5])part(equipment,.12,.06,3.5,x,.46,0,yellow);part(shell,4.5,.4,.65,0,2.5,2.4,steel);return root;}if(kind==='radar'){part(foundation,3.9,.24,3.9,0,.12,0,dark);part(frame,1.4,1.8,1.4,0,1,0,steel);cyl(equipment,.22,2,0,2.2,0,edge);const dish=new T.Group();dish.position.y=3.3;shell.add(dish);part(dish,2.8,.2,1.1,0,0,0,edge).rotation.x=.4;part(dish,2.5,.08,.25,0,.18,0,glow);root.userData.radar=dish;return root;}
 part(foundation,3.9,.24,3.9,0,.12,0,dark);
 for(const x of [-1.65,1.65])for(const z of [-1.65,1.65]){part(frame,.24,2,.24,x,1.2,z,edge);part(frame,.35,.18,.35,x,.32,z,yellow);}
 for(const z of [-1.65,1.65])part(frame,3.5,.2,.2,0,2.15,z,edge);
 for(const x of [-1.65,1.65])part(frame,.2,.2,3.5,x,2.15,0,edge);
 if(kind==='generator'){
  for(const x of [-.85,.85]){cyl(equipment,.58,1.8,x,1.15,0,steel);for(const y of [.55,1.2,1.85])cyl(equipment,.63,.13,x,y,0,dark);cyl(equipment,.36,.12,x,2.12,0,glow);}
  part(shell,3.3,.5,.7,0,.55,1.35,steel);part(shell,3.3,.16,.8,0,2.35,1.35,edge);
 }else if(kind==='supply'){
  for(const x of [-.85,.85]){part(equipment,1.35,1.7,2.6,x,1.1,0,steel);for(const z of [-.8,0,.8])part(equipment,1.42,.14,.12,x,1.95,z,dark);}
  part(shell,3.4,.2,3.2,0,2.25,0,edge);
 }else if(kind==='storage'){
  for(const x of [-1,0,1])for(const z of [-.85,.25,1.35]){part(equipment,.82,.7,.85,x,.6,z,steel);part(equipment,.85,.08,.88,x,.99,z,yellow);}
  part(shell,3.4,.22,.65,0,2.25,1.35,edge);
 }else{
  part(equipment,2.2,.3,2.5,0,.4,0,dark);
  for(const x of [-1.3,1.3]){part(equipment,.55,1.4,1.6,x,.95,.25,steel);part(equipment,.25,.14,1.2,x,1.72,.25,glow);}
  part(shell,3.5,.25,3.5,0,2.4,0,steel);
  for(const x of [-1.65,1.65])part(shell,.25,1.9,3.4,x,1.2,0,steel);
  part(shell,3.4,1.9,.25,0,1.2,1.65,steel);
  if(kind==='recovery'){for(const x of [-1.4,1.4]){part(shell,.3,1.4,.3,x,2.8,0,steel);part(shell,.7,.25,.7,x,3.5,0,glow);}part(shell,2.8,.25,.5,0,3.5,0,steel);}
  if(kind==='electronics'){for(const x of [-.85,0,.85]){part(shell,.5,.55,1.5,x,2.8,0,dark);part(shell,.35,.08,1.2,x,3.1,0,glow);}}
  else {part(shell,3.4,.4,.3,0,2.05,-1.65,dark);for(let i=0;i<8;i++)part(shell,.36,.12,.06,-1.26+i*.36,2.05,-1.83,i%2?dark:yellow);}
 }
 for(const x of [-1.45,1.45])part(shell,.3,.18,.08,x,.5,-1.82,glow);
 root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});
 return root;
}
export function constructionVisual(root:T.Group,progress:number){
 // Organic and crystal models put the four construction groups first.
 // The health bar, upgrade parts and production lights are separate children.
 const stages=(root.userData.stages??=root.children.slice(0,4)) as T.Object3D[];
 for(let i=0;i<stages.length;i++){const p=T.MathUtils.clamp(progress*4-i,0,1);stages[i].visible=p>0||i===0;stages[i].scale.y=Math.max(.05,p);}
}
