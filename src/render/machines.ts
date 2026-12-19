import * as T from 'three';
export type Kind='worker'|'light'|'heavy'|'commander';
export const stats:Record<Kind,{radius:number,speed:number,label:string,scale:number}>={worker:{radius:.8,speed:4,label:'万能作業機',scale:.5},light:{radius:1.36,speed:6,label:'軽装甲戦闘車',scale:.85},heavy:{radius:2.08,speed:3,label:'重装甲戦車',scale:1.3},commander:{radius:3.44,speed:2.5,label:'大型指揮官機',scale:2.15}};
const mat=(color:number,metalness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness:.65});
const steel=mat(0x8299a6),edge=mat(0xb2c3cb),dark=mat(0x293842),rubber=mat(0x20282b,.1),yellow=mat(0xc9a13b),glow=new T.MeshStandardMaterial({color:0x72e4ef,emissive:0x237c8b,emissiveIntensity:1.4});
const geometries=new Map<string,T.BufferGeometry>();
function part(g:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material){const k=[w,h,d].join(',');let geo=geometries.get(k);if(!geo){geo=new T.BoxGeometry(w,h,d);geometries.set(k,geo);}const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);g.add(mesh);return mesh;}
const cylinder=new T.CylinderGeometry(1,1,1,12);
function cyl(g:T.Group,r:number,l:number,x:number,y:number,z:number,m:T.Material,axis:'x'|'y'|'z'='y'){const mesh=new T.Mesh(cylinder,m);mesh.scale.set(r,l,r);mesh.position.set(x,y,z);if(axis==='x')mesh.rotation.z=Math.PI/2;if(axis==='z')mesh.rotation.x=Math.PI/2;g.add(mesh);return mesh;}
function stripe(g:T.Group,x:number,y:number,z:number){for(let i=0;i<5;i++)part(g,.11,.045,.24,x+i*.11,y,z,i%2?dark:yellow);}
export function machine(kind:Kind):T.Group{
 const root=new T.Group(),g=new T.Group();root.add(g);g.scale.setScalar(stats[kind].scale);
 const wheels:T.Group[]=[];root.userData.wheels=wheels;
 const tracked=kind==='heavy'||kind==='commander';
 part(g,1.65,.48,2.15,0,.58,0,steel);part(g,1.45,.18,1.85,0,.91,.03,edge);
 for(const side of [-1,1]){
  if(tracked){part(g,.42,.58,2.35,side*.88,.34,0,rubber);for(let i=0;i<8;i++){part(g,.45,.07,.13,side*.88,.65,-1.05+i*.3,dark);cyl(g,.24,.08,side*1.12,.34,-.9+i*.25,edge,'x');}}
  else for(const z of [-.78,0,.78]){const wheel=new T.Group();wheel.position.set(side*.92,.32,z);g.add(wheel);cyl(wheel,.31,.24,0,0,0,rubber,'x');cyl(wheel,.18,.26,0,0,0,edge,'x');for(let i=0;i<6;i++){const a=i*Math.PI/3;part(wheel,.03,.065,.065,side*.14,Math.cos(a)*.12,Math.sin(a)*.12,dark);}wheels.push(wheel);}
  part(g,.22,.27,1.65,side*.78,.8,0,steel);part(g,.08,.12,.55,side*.91,.82,.35,glow);
  for(let i=0;i<4;i++)part(g,.16,.04,.07,side*.57,1.02,.35+i*.13,dark);
 }
 part(g,.7,.12,.09,0,.68,-1.1,glow);stripe(g,-.28,.99,-.78);
 if(kind==='worker'){
  part(g,.8,.46,.72,0,1.12,.42,dark);part(g,.68,.07,.55,0,1.39,.42,edge);
  const arm=new T.Group();arm.position.set(0,1.02,-.3);g.add(arm);cyl(arm,.16,.48,0,.05,0,edge,'x');const beam=part(arm,.24,.78,.24,0,.3,-.27,steel);beam.rotation.x=-.65;
  const tool=part(arm,.23,.23,.7,0,.55,-.68,edge);tool.rotation.x=.3;cyl(arm,.16,.45,0,.49,-1.03,dark,'z');root.userData.arm=arm;
 }else{
  const turret=new T.Group();turret.position.y=1.03;g.add(turret);cyl(turret,.52,.16,0,.02,0,dark);part(turret,.95,.42,.85,0,.26,0,steel);part(turret,.8,.08,.72,0,.51,0,edge);
  const barrels=kind==='commander'?[-.23,.23]:[0];for(const x of barrels){cyl(turret,kind==='light'?.075:.12,1.05,x,.3,-.85,edge,'z');cyl(turret,.17,.22,x,.3,-1.38,dark,'z');}
  root.userData.turret=turret;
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
