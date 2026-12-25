import {distribute} from './core/distribute';
import {MiningEscort} from './core/escort';
import {difficultyPresets,restoreDifficulty,rescaleEnemy,type Difficulty} from './core/difficulty';
let difficulty:Difficulty={...difficultyPresets.normal};
import {canRebuild,rebuildPosition,emergencyStock} from './core/rebuild';
import * as THREE from 'three';
import {Repair} from './core/repair';
import {Defense} from './core/defense';
import {Siege} from './core/siege';
import {Reinforcement} from './core/reinforcement';
import {Squads} from './core/squads';
import {Orders} from './core/orders';
import {EnemyCivilizations} from './core/enemy-civilization';
import {Raids,nearbyIncursion,raidPopulation,raidCount,raiderIds,readRaidState} from './core/raids';
import {applyGrowth} from './core/growth-stats';
import {Research,technologies,type Branch} from './core/research';
import {Recovery} from './core/recovery';
import {Equipment,equipment,type Slot} from './core/equipment';
import {Scouting} from './core/scouting';
import {Retreat} from './core/retreat';
import {Abilities,abilities,type Ability} from './core/abilities';
import {CommanderSkills,skills,type Skill} from './core/commander';
import {Progression} from './core/progression';
import {Fog} from './core/fog';
import {Minimap,type Marker} from './render/minimap';
import {FogOverlay} from './render/fog';
import {Ruins} from './core/ruins';
import {exportSave,importSave} from './core/save-transfer';
import {validSnapshot,restoredFlight} from './core/save-validation';
import {SaveStore,Autosave} from './core/save';
import {Notifications,type Severity} from './core/notifications';
import {Tutorial,lessons} from './core/tutorial';
import {Achievements,milestones} from './core/achievements';
import {Statistics} from './core/statistics';
import {Environment} from './core/environment';
import {EnvironmentVisual} from './render/environment';
import {Chunks} from './core/chunks';
import {Terrain} from './render/terrain';
import {landmarks,startingDeposits,startingJobs,startingStock,outsideOpening,chunkDeposit,legacyLandmarks,expandLegacyDeposits,type Landmark} from './core/opening';
import {makeLandmark,makeDeposit,makeRuin,depositStyles} from './render/landmarks';
import {NatureGuide,groundPoint,depositAt,obstacleAt} from './render/nature-guide';
import {Quality,qualityPresets} from './core/quality';
import {GameAudio} from './render/audio';
import {civilizations,unitProfile,movementProfile,movementHeight,crystalBuildingNames,headquartersNames,type Civilization} from './core/civilizations';
import {organicModels,animateOrganicWorker,animateOrganicRaider,animateOrganicHeavy,animateOrganicCommander,animateOrganicScout,animateOrganicHunter,animateOrganicArtillery,animateOrganicAircraft,animateOrganicHealer} from './render/organic';
import {crystalModels,animateCrystalWorker,animateCrystalRaider,animateCrystalHeavy,animateCrystalCommander,animateCrystalScout,animateCrystalWalker,animateCrystalArtillery,animateCrystalAircraft,animateCrystalHealer,crystalFacilityModels,animateCrystalHeadquarters,animateCrystalGenerator,animateCrystalSupply,animateCrystalStorage,animateCrystalGroundTransfer,animateCrystalAirTransfer,animateCrystalSynthesizer,animateCrystalRestoration,animateCrystalResearch,animateCrystalSensorTower,animateCrystalOutpost,animateCrystalWall,animateCrystalGate,animateCrystalTurret} from './render/crystal';
import {organicFacilities,organicHeadquarters,animateOrganicHeadquarters,animateOrganicGenerator,animateOrganicSupply,animateOrganicStorage,animateOrganicHatchery,animateOrganicAirHatchery,animateOrganicTissueFactory,animateOrganicRecovery,animateOrganicResearch,animateOrganicRadar,animateOrganicOutpost,animateOrganicWall,animateOrganicGate,animateOrganicTurret} from './render/organic';
import {UnitLOD} from './render/unit-lod';
import {BattleEffects} from './render/battle-effects';
import {SupportDrones} from './core/support';
import {Bosses} from './core/boss';
import {crystalShield,restoreShield,Combat,type Stance} from './core/combat';
import {Automation} from './core/automation';
import {Facilities} from './core/facilities';
import {Production,products,factoryFor,type Product} from './core/production';
import {Construction,buildings,quarterTurn,type BuildingKind} from './core/construction';
import {Economy,type Deposit} from './core/economy';
import {World} from './core/world';
import {FixedClock} from './core/clock';
import './style.css';
import {createRouteOverlay} from './render/route-overlay';
import {createHud} from './hud';
import {choices,item} from './choices';
import {commandArt} from './command-art';
import {disposeMachine,machine,headquarters,facility,constructionVisual,stats,type Kind} from './render/machines';
let civilization:Civilization='machine';
const organicBuildingNames:Record<BuildingKind,string>={generator:'生体発電器官',supply:'群体供給巣',storage:'資源貯蔵嚢',factory:'地上孵化巣',airfactory:'飛翔孵化巣',electronics:'生体組織生成巣',recovery:'再生施設',research:'進化研究巣',radar:'感覚塔',outpost:'前線群体巣',wall:'甲殻防壁',gate:'生体門',turret:'防衛触手'};function buildingLabel(k:BuildingKind){return civilization==='crystal'?crystalBuildingNames[k]:civilization==='organic'?organicBuildingNames[k]:buildings[k].label;}
const app=document.querySelector<HTMLElement>('#app')!;
const renderer=new THREE.WebGLRenderer({antialias:true});
const quality=new Quality();renderer.setPixelRatio(Math.min(devicePixelRatio,qualityPresets[quality.level].ratio));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
app.append(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x34443c);
const camera=new THREE.OrthographicCamera(-20,20,12,-12,.1,200);
const focus=new THREE.Vector3();let yaw=0;
function updateCamera(){camera.position.set(focus.x+Math.sin(yaw)*26,45,focus.z+Math.cos(yaw)*26);camera.lookAt(focus);camera.updateMatrixWorld();}
updateCamera();
const ambient=new THREE.HemisphereLight(0xe0edff,0x536044,1.5);scene.add(ambient);
const light=new THREE.DirectionalLight(0xffffff,2); light.position.set(25,45,20);light.castShadow=true;light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:140});light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.035;scene.add(light);const notifications=new Notifications();const tutorial=new Tutorial();const achievements=new Achievements();const statistics=new Statistics();const environment=new Environment();const environmentVisual=new EnvironmentVisual(scene,light,ambient);
const fog=new Fog();const fogOverlay=new FogOverlay(scene,fog);const ruins=new Ruins();const ruinMeshes=new Map<string,THREE.Group>();const ruinJobs=new Map<number,string>();const spawnedGuardians=new Set<string>();const chunks=new Chunks(20261220);const terrain=new Terrain(scene,chunks);terrain.refresh(0,0);
const grid=new THREE.GridHelper(100,50,0x53654c,0x53654c);grid.position.y=.02;grid.visible=false;scene.add(grid);
const obstacles:Landmark[]=[...landmarks];
const world=new World([...obstacles,{x:0,z:8,halfX:3.9,halfZ:3.9}],10000),clock=new FixedClock();
let hq=headquarters();hq.position.set(0,0,8);scene.add(hq);hq.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
const terrainObjects=landmarks.map(o=>({o,model:makeLandmark(o)}));
for(const {model} of terrainObjects)scene.add(model);
const deposits:Deposit[]=startingDeposits();
const economy=new Economy(world,deposits,{x:0,z:2});
Object.assign(economy.stock,startingStock);
const construction=new Construction(world,economy);const facilities=new Facilities(construction);
const resourceMeshes=new Map<number,THREE.Group>();
function addResourceMesh(d:Deposit){
 const g=makeDeposit(d.kind);
 g.position.set(d.position.x,0,d.position.z);
 scene.add(g);resourceMeshes.set(d.id,g);
}
for(const d of deposits)addResourceMesh(d);
const generatedChunks=new Set<string>();let nextDeposit=deposits.length+1;let fogElapsed=1;function updateFog(dt:number){fogElapsed+=dt;if(fogElapsed<.2)return;fogElapsed=0;const sources=[{position:{x:0,z:8},radius:20}];for(const [id,p] of world.positions)if(combat.fighters.get(id)?.team===1)sources.push({position:p,radius:meshes.get(id)?.userData.kind==='scout'?24:14});for(const s of construction.sites.values())if(s.complete)sources.push({position:s.position,radius:s.kind==='radar'?Math.max(12,48*facilities.efficiencyFor(s.id)):12});fog.update(sources);}
function discoverResources(){for(const [id,p] of world.positions){if(combat.fighters.get(id)?.team!==1)continue;for(const c of chunks.around(p.x,p.z,0)){const key=c.x+','+c.z;if(generatedChunks.has(key))continue;generatedChunks.add(key);ruins.generate(c);if(Math.hypot(c.x*64+32,c.z*64+32)>100&&Math.abs(c.x*31+c.z*17)%7===0&&enemyCivilizations.bases.size<20&&!construction.owns({x:c.x*64+32,z:c.z*64+32}))enemyCivilizations.register(key,{x:c.x*64+32,z:c.z*64+32});for(const r of c.deposits){if(!outsideOpening(r))continue;const d=chunkDeposit(nextDeposit++,r);deposits.push(d);addResourceMesh(d);}}}}
const meshes=new Map<number,THREE.Group>();
const progression=new Progression();const commanderSkills=new CommanderSkills();const activeAbilities=new Abilities();function commanderId(){return [...progression.individuals].find(([,u])=>u.kind==='commander'&&u.alive)?.[0];}const loadouts=new Equipment();const recovery=new Recovery(progression);const recoveryJobs=new Map<number,number>();const wreckById=new Map<number,THREE.Group>();const growthBase=new Map<number,{maxHp:number;damage:number;speed:number;factor:number}>();
const selected=new Set<number>();const squads=new Squads();
function disposeOwned(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){if(o.userData.ownedGeometry)o.geometry.dispose();if(o.userData.ownedMaterial){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}}});}
const bursts:{mesh:THREE.Mesh,age:number}[]=[];const wrecks:THREE.Group[]=[];const burstGeo=new THREE.IcosahedronGeometry(1,1);
const combat=new Combat(world,id=>{const g=meshes.get(id);if(g){meshes.delete(id);if(g.userData.team>=3){
  if(g.userData.kind!=='enemyHQ')enemyCivilizations.recordDebris(g.userData.team,g.position);
  scene.remove(g);disposeOwned(g);
  if(fog.state(g.position.x,g.position.z)===2)effect(g.position.x,g.position.z,0xffa43c);
}else{
g.getObjectByName('selection')!.visible=false;g.getObjectByName('hpBar')!.visible=false;g.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial){const previous=o.material;o.material=previous.clone();if(o.userData.ownedMaterial)previous.dispose();o.userData.ownedMaterial=true;o.material.color.multiplyScalar(.32);o.material.emissive.setHex(0);}});g.rotation.z=.12;wrecks.push(g);wreckById.set(id,g);const mesh=new THREE.Mesh(burstGeo,new THREE.MeshBasicMaterial({color:0xffa43c,transparent:true,opacity:1,depthWrite:false}));mesh.position.copy(g.position);mesh.position.y=1;scene.add(mesh);bursts.push({mesh,age:0});}}selected.delete(id);growthBase.delete(id);loadouts.installed.delete(id);progression.death(id);if(g&&!(g.userData.team>=3))recovery.register(id,{x:g.position.x,z:g.position.z});recoveryJobs.delete(id);squads.removeUnit(id);construction.release(id);economy.jobs.delete(id);});
const siege=new Siege(combat,construction);let fallen=false;siege.onHeadquartersDestroyed=()=>{effect(0,8,0xff8133,2);};
const gatherOnce=new Map<number,{deposit:number;delivered:boolean}>();
const orders=new Orders(world,(id,p)=>{combat.clearOrder(id);repair.release(id);construction.release(id);economy.manual(id);world.move(id,p);},(id,target)=>combat.attack(id,target),id=>retreat.jobs.has(id)||combat.orders.has(id)||repair.jobs.has(id)||gatherOnce.has(id)||[...construction.sites.values()].some(s=>s.workers.has(id)),(id,kind,target)=>{if(!economy.jobs.has(id))return;repair.release(id);construction.release(id);if(kind==='build'){const s=construction.sites.get(target);if(s&&!s.complete)construction.assign(s,id);}else if(kind==='gather'){const d=deposits.find(d=>d.id===target);if(d&&economy.canMine(d)&&(d.renewable||d.remaining>0)){economy.assign(id,target);gatherOnce.set(id,{deposit:target,delivered:false});}}else{const f=target<0?construction.sites.get(-target):combat.fighters.get(target);if(f&&f.hp<f.maxHp){economy.manual(id);repair.jobs.set(id,target);}}});
const scouting=new Scouting(combat,fog);const retreat=new Retreat(combat,facilities);const bosses=new Bosses(combat);const bossWarnings=new Map<number,THREE.Mesh>();const defense=new Defense(facilities,combat);const repair=new Repair(construction,combat);combat.onDamage=(source,target,amount,team)=>{progression.gain(source,amount*.5);progression.gain(target,amount*.1);progression.record(source,'damage',amount);progression.record(target,'received',amount);if(combat.fighters.get(target)?.hp===0){
  progression.record(source,'kills',1);
  const loot=enemyCivilizations.conquer(target,team);
  if(loot>0){
    economy.stock.mineral+=loot;
    notify('conquest','敵司令部を破壊、鉱物 +'+loot,'info');
  }
}};economy.onDelivery=(id,amount)=>{progression.gain(id,amount);progression.record(id,'delivery',amount);};construction.onWork=(id,amount)=>{progression.gain(id,amount*2);progression.record(id,'work',amount);};repair.onRepair=(id,amount)=>{progression.gain(id,amount*.5);progression.record(id,'repair',amount);};
facilities.populationCount=()=>[...combat.fighters.values()].filter(f=>f.team===1).length;
function effect(x:number,z:number,color:number,y=1){if(bursts.length>=150)return;const mesh=new THREE.Mesh(burstGeo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false}));mesh.position.set(x,y,z);mesh.scale.setScalar(.2);scene.add(mesh);bursts.push({mesh,age:0});}
const gameAudio=new GameAudio();combat.onFire=shot=>{const attacker=meshes.get(shot.source);if(attacker&&(attacker.userData.organic||attacker.userData.crystal))attacker.userData.attackAt=environment.elapsed;if(fog.state(shot.position.x,shot.position.z)===2)gameAudio.effect(shot.weapon==='missile'?'missile':'fire',Math.hypot(shot.position.x-focus.x,shot.position.z-focus.z));const g=meshes.get(shot.source),q=world.positions.get(shot.target);if(!g||!q)return;const dx=q.x-shot.position.x,dz=q.z-shot.position.z,d=Math.hypot(dx,dz)||1;const recoil=g.userData.recoil as THREE.Group|undefined;if(recoil)recoil.position.z=.28;const reach=1.5*g.userData.scale;effect(shot.position.x+dx/d*reach,shot.position.z+dz/d*reach,0xffe7a0,1.3*g.userData.scale);};
const unitLOD=new UnitLOD(scene);const battleEffects=new BattleEffects(scene);combat.onImpact=(p,shot)=>{if(fog.state(p.x,p.z)!==2)return;gameAudio.effect(shot?.arc||shot?.weapon==='missile'?'blast':'fire',Math.hypot(p.x-focus.x,p.z-focus.z));effect(p.x,p.z,0xff9c42,shot?.arc?3:1);if(qualityPresets[quality.level].particles)battleEffects.emit(p.x,.6,p.z,shot?.arc||shot?.weapon==='missile'?'blast':'spark');};
let smokeTime=0;
const siegeMeshes=new Map<number,THREE.Mesh>();
const shotMeshes=new Map<number,THREE.Mesh>();const shotGeo=new THREE.SphereGeometry(.13,8,6),shotMat=new THREE.MeshBasicMaterial({color:0xffcc66});
const roster:{kind:Kind,x:number,z:number}[]=[
 ...Array.from({length:6},(_,i)=>({kind:'worker' as const,x:-8+i*2.1,z:1})),
 {kind:'light',x:-6,z:-5},{kind:'heavy',x:0,z:-5},{kind:'commander',x:7,z:-5}
];
const supportDrones=new SupportDrones(combat,economy.stock);supportDrones.onHeal=(source)=>{const g=meshes.get(source);if(g&&(g.userData.organic||g.userData.crystal))g.userData.healAt=environment.elapsed;};
function spawnUnit(u:{kind:Kind,x:number,z:number,team?:number},restoreId?:number){
 const organicProfile=unitProfile(civilization,u.kind,u.team??1);const st={...stats[u.kind],speed:organicProfile?.speed??stats[u.kind].speed,label:(u.team??1)===1?civilizations[civilization].units[u.kind]:stats[u.kind].label},id=restoreId??world.spawn({x:u.x,z:u.z},st.speed,st.radius,movementProfile(civilization,u.kind,u.team??1)==='air');if((u.team??1)===1)progression.register(id,u.kind,st.label+' #'+id);
 if(u.kind==='worker'&&(u.team??1)===1){economy.register(id);if(id<=startingJobs.length)economy.assign(id,startingJobs[id-1]);}
 const team=u.team??1;const race=team===1?civilization:enemyRace(team);const organic=race==='organic';const crystal=race==='crystal';const g=crystal?crystalModels[u.kind]():organic?organicModels[u.kind]():machine(u.kind);
 if((organic||crystal)&&st.modelRatio!==1){
  const rig=new THREE.Group();
  rig.add(...g.children.slice());rig.scale.setScalar(st.modelRatio);g.add(rig);
 }
 g.userData.crystal=crystal;g.userData.organic=organic;combat.register(id,{team,maxHp:u.kind==='drone'?80:u.kind==='aircraft'?120:u.kind==='artillery'?180:u.kind==='walker'?160:u.kind==='scout'?65:u.kind==='heavy'?240:u.kind==='commander'?400:100,damage:u.kind==='worker'||u.kind==='scout'||u.kind==='drone'?0:u.kind==='aircraft'?32:u.kind==='artillery'?65:u.kind==='walker'?28:u.kind==='heavy'?35:20,range:u.kind==='artillery'?28:10,cooldown:u.kind==='artillery'?5:1.5,projectileSpeed:u.kind==='artillery'?12:16,artillery:u.kind==='artillery',armor:u.kind==='aircraft'||u.kind==='drone'?'air':u.kind==='heavy'||u.kind==='commander'||u.kind==='artillery'?'heavy':'light',weapon:u.kind==='aircraft'||u.kind==='walker'?'missile':u.kind==='artillery'?'shell':u.kind==='heavy'||u.kind==='commander'?'cannon':'kinetic'});if(team!==1){const f=combat.fighters.get(id)!;rescaleEnemy(f,difficultyPresets.normal,difficulty);}if(organicProfile){const f=combat.fighters.get(id)!;Object.assign(f,{hp:organicProfile.maxHp,maxHp:organicProfile.maxHp,damage:organicProfile.damage,range:organicProfile.range,cooldown:organicProfile.cooldown});}if(crystal){const f=combat.fighters.get(id)!;f.shield=crystalShield(f.maxHp);}if(team===1){loadouts.register(id,u.kind);const f=combat.fighters.get(id)!;growthBase.set(id,{maxHp:f.maxHp,damage:f.damage,speed:st.speed,factor:0});}if(u.kind==='drone'&&team===1)supportDrones.units.add(id);g.userData.team=team;const hp=new THREE.Group();hp.name='hpBar';const bg=new THREE.Mesh(new THREE.PlaneGeometry(1.8,.16),new THREE.MeshBasicMaterial({color:0x26323a,depthTest:false}));const fill=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.1),new THREE.MeshBasicMaterial({color:team===1?0x72e3a5:0xe87562,depthTest:false}));bg.renderOrder=20;fill.renderOrder=21;for(const m of [bg,fill]){m.userData.ownedGeometry=true;m.userData.ownedMaterial=true;}hp.add(bg,fill);if(crystal){const sb=new THREE.Mesh(new THREE.PlaneGeometry(1.8,.12),new THREE.MeshBasicMaterial({color:0x26323a,depthTest:false}));const sf=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.08),new THREE.MeshBasicMaterial({color:0x55bfff,depthTest:false}));sb.position.y=sf.position.y=.18;sb.renderOrder=20;sf.renderOrder=21;for(const bar of [sb,sf]){bar.userData.ownedGeometry=true;bar.userData.ownedMaterial=true;}hp.add(sb,sf);g.userData.shieldFill=sf;}hp.position.y=2.4*st.scale;g.add(hp);g.userData.hpBar=hp;g.userData.hpFill=fill;if(team!==1){g.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial){const previous=o.material;o.material=previous.clone();if(o.userData.ownedMaterial)previous.dispose();o.userData.ownedMaterial=true;o.material.color.lerp(new THREE.Color(0xa64a38),.6);}});}
 const ring=new THREE.Mesh(new THREE.RingGeometry(st.radius*.94,st.radius,32),new THREE.MeshBasicMaterial({color:0x75e2ae,side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.05;ring.name='selection';ring.visible=false;g.add(ring);
 g.position.set(u.x,0,u.z);g.traverse(o=>{if(o instanceof THREE.Mesh&&o.name!=='selection'){o.castShadow=true;o.receiveShadow=true;}});g.userData.entity=id;g.userData.label=organic?civilizations.organic.units[u.kind]:st.label;g.userData.kind=u.kind;g.userData.scale=st.scale;scene.add(g);meshes.set(id,g);return id;
}
for(const u of roster)spawnUnit(u);
// Stagger the two opening vehicles outside the starting work area.
spawnUnit({kind:'light',x:32,z:-8,team:2});spawnUnit({kind:'heavy',x:40,z:-12,team:2});
const enemyCivilizations=new EnemyCivilizations((base,kind)=>{const r=stats[kind].radius;for(let i=0;i<8;i++){const a=i*Math.PI/4,x=base.position.x+Math.cos(a)*8,z=base.position.z+Math.sin(a)*8;if(!world.clear({x,z},r)||[...world.positions].some(([id,p])=>Math.hypot(p.x-x,p.z-z)<r+world.radii.get(id)!))continue;const id=spawnUnit({kind,x,z,team:enemyCivilizations.factionId(base.key)});combat.setStance(id,'aggressive');const f=combat.fighters.get(id)!;f.damage*=1+.05*base.research;return id;}return undefined;},id=>combat.fighters.has(id),(id,target)=>{
  combat.attack(id,target);
  const p=world.positions.get(target);
  if(p&&fog.state(p.x,p.z)===2)notify('war-'+target,enemyLabel(combat.fighters.get(target)?.team??2)+'への攻撃命令','info',p,60);
});
enemyCivilizations.deposits=deposits;
economy.threats=combat.fighters;
economy.canMine=d=>!enemyCivilizations.mineralOwner(d);
function enemyRace(team:number){
  return team>=3?[...enemyCivilizations.bases.values()][team-3]?.civilization:undefined;
}
function enemyHQModel(team:number){
  const race=enemyRace(team);
  return race==='crystal'?crystalFacilityModels.headquarters():race==='organic'?organicHeadquarters():headquarters();
}
function enemyLabel(team:number){
  const race=enemyRace(team);
  return race?civilizations[race].label+' 敵司令部':'敵司令部';
}
enemyCivilizations.onFall=(base,occupied,released)=>{
  const p=base.position;
  if(fog.state(p.x,p.z)===2)notify('fall-'+base.key,occupied?'敵文明が旧司令部を占領（橙の円）':'敵司令部が陥落','info',p);
  for(const b of released){
    if(fog.state(b.position.x,b.position.z)===2)
      notify('free-'+b.key,'占領解除：旧司令部周辺','info',b.position);
  }
};
construction.canClaim=p=>fog.state(p.x,p.z)>0&&![...enemyCivilizations.bases.values()].some(b=>enemyCivilizations.controls(b)&&Math.hypot(p.x-b.position.x,p.z-b.position.z)<35)&&![...combat.fighters].some(([id,f])=>{const q=world.positions.get(id);return f.team!==1&&q&&Math.hypot(p.x-q.x,p.z-q.z)<20;});
function syncEnemyBases(){for(const b of enemyCivilizations.bases.values()){if(b.destroyed||b.headquarters!==undefined)continue;const p=b.position,r=3.9;if(!world.clear(p,r)||[...world.positions].some(([id,q])=>Math.hypot(q.x-p.x,q.z-p.z)<r+world.radii.get(id)!))continue;const id=world.spawn(p,0,r);combat.register(id,{team:enemyCivilizations.factionId(b.key),armor:'structure',maxHp:1000,damage:0,range:0,cooldown:1,projectileSpeed:1});rescaleEnemy(combat.fighters.get(id)!,difficultyPresets.normal,difficulty);const g=enemyHQModel(enemyCivilizations.factionId(b.key));g.position.set(p.x,0,p.z);g.userData.entity=id;g.userData.team=enemyCivilizations.factionId(b.key);g.userData.kind='enemyHQ';g.userData.label=enemyLabel(g.userData.team);g.userData.scale=1;g.userData.wheels=[];const ring=new THREE.Group();ring.name='selection';ring.visible=false;g.add(ring);const hp=new THREE.Group();hp.name='hpBar';hp.position.y=5;const fill=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.15),new THREE.MeshBasicMaterial({color:0xe87562,depthTest:false}));fill.userData.ownedGeometry=true;fill.userData.ownedMaterial=true;hp.add(fill);g.add(hp);g.userData.hpBar=hp;g.userData.hpFill=fill;scene.add(g);meshes.set(id,g);b.headquarters=id;}}
const raidGoal={x:0,z:-4};
combat.raidGoal=id=>{
 if(raids.openingPatrol(combat.fighters.get(id)?.armor==='heavy'))return;
 for(const site of ruins.sites.values())if(site.guardians.includes(id))return;
 return raidGoal;
};
const raids=new Raids(kind=>{const r=stats[kind].radius;for(const z of [-24,-18,-30,24,30])for(const x of [40,-40,34,-34]){if(!world.clear({x,z},r)||[...world.positions].some(([id,p])=>Math.hypot(p.x-x,p.z-z)<r+world.radii.get(id)!+.2))continue;const id=spawnUnit({kind,x,z,team:2});world.move(id,raidGoal);return true;}return false;},()=>{
 const sites=facilities.completed,power=facilities.efficiencySnapshot(sites);
 const turrets=sites.filter(site=>site.kind==='turret'&&(power.get(site.id)??0)>0).length;
 return raidPopulation(combat.fighters,economy.jobs,turrets);
},()=>raidCount(combat.fighters,ruins.sites.values()));
const research=new Research(facilities);
const production=new Production(facilities,(kind,p,order)=>{const r=stats[kind].radius;
 const rally=order?.rally;
 const facing=rally?Math.atan2(rally.z-p.z,rally.x-p.x):0;
 for(let i=0;i<16;i++){
 const offset=rally?(i%2?1:-1)*Math.ceil(i/2):i;
 const a=facing+offset*Math.PI/8,k=(2+r+.8)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));const x=p.x+Math.cos(a)*k,z=p.z+Math.sin(a)*k;if(!world.clear({x,z},r))continue;if([...world.positions].some(([id,q])=>Math.hypot(q.x-x,q.z-z)<r+world.radii.get(id)!))continue;if(rally&&movementProfile(civilization,kind,1)!=='air'&&world.clear(rally,r)&&!world.route({x,z},rally,r))continue;
 const id=spawnUnit({kind,x,z});if(order?.squad!==undefined)squads.groups.get(order.squad)?.members.add(id);if(order?.rally){economy.manual(id);combat.clearOrder(id);const slot=distribute(world,[id],order.rally).get(id);if(slot)world.move(id,slot);}return true;}return false;});
const reinforcement=new Reinforcement(squads,production,id=>meshes.get(id)?.userData.kind);
const automation=new Automation(facilities,production,kind=>[...meshes.values()].filter(g=>g.userData.kind===kind&&g.userData.team===1).length);
repair.reserve=()=>automation.rebuild.enabled&&automation.workerReserve
 ?automation.workerReserve+Math.max(buildings.turret.cost,automation.rebuild.reserve):0;
const hud=document.createElement('aside');hud.innerHTML='<strong>RTSgame / Ver.0.9 開発版</strong><span>左ドラッグ：範囲選択　右クリック：移動　WASD：カメラ　QE：回転　Space：停止</span><output></output>';app.append(hud);const basePanel=document.createElement('section');basePanel.className='base-panel';app.append(basePanel);const baseNames=new Map<number,string>();let baseSignature='';const territoryRings=new Map<number,THREE.Mesh>();const territoryMaterial=new THREE.MeshBasicMaterial({color:0x72d5b2,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false});const territoryGeometry=new THREE.RingGeometry(24.8,25,96);function refreshBases(){const bases=[{id:0,position:{x:0,z:8},hp:siege.headquarters.hp,maxHp:siege.headquarters.maxHp},...[...construction.sites.values()].filter(s=>s.complete&&s.kind==='outpost')];const keep=new Set(bases.map(b=>b.id));for(const [id,m] of territoryRings)if(!keep.has(id)){scene.remove(m);territoryRings.delete(id);}for(const b of bases){if(!territoryRings.has(b.id)){const m=new THREE.Mesh(territoryGeometry,territoryMaterial);m.rotation.x=-Math.PI/2;m.position.set(b.position.x,.12,b.position.z);scene.add(m);territoryRings.set(b.id,m);}}const sig=bases.map(b=>b.id+':'+Math.ceil(b.hp/b.maxHp*100)+':'+(baseNames.get(b.id)??'')).join('|');if(sig===baseSignature)return;baseSignature=sig;basePanel.replaceChildren();const title=document.createElement('strong');title.textContent='拠点管理 '+bases.length+'件';basePanel.append(title);for(const b of bases){const row=document.createElement('div');const name=baseNames.get(b.id)??(b.id===0?headquartersNames[civilization]:buildingLabel('outpost')+' #'+b.id);const jump=document.createElement('button');jump.textContent=name+' '+Math.ceil(b.hp/b.maxHp*100)+'%';jump.onclick=()=>{focus.set(b.position.x,0,b.position.z);terrain.refresh(focus.x,focus.z);updateCamera();jump.blur();};const rename=document.createElement('button');rename.textContent='改名';rename.onclick=()=>{const n=prompt('拠点名',name)?.trim();if(n){baseNames.set(b.id,n.slice(0,40));baseSignature='';}};row.append(jump,rename);basePanel.append(row);}}const minimap=new Minimap(app,fog,p=>{focus.x=THREE.MathUtils.clamp(p.x,-10000,10000);focus.z=THREE.MathUtils.clamp(p.z,-10000,10000);terrain.refresh(focus.x,focus.z);updateCamera();});const rubble=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x52443b,roughness:1}),20*9*3);
rubble.count=0;rubble.frustumCulled=false;scene.add(rubble);
const shard=new THREE.Object3D();
function drawBattlefield(markers:Marker[]){
  let count=0;
  for(const site of enemyCivilizations.battlefield(p=>fog.state(p.x,p.z)===2)){
    const {position:p,hq,occupied}=site;
    if(hq)markers.push({position:p,color:occupied?'#ff922e':'#ccc1ad',size:5,radius:occupied?35:0});
    const s=hq?2.4:.55;
    for(let i=0;i<3&&count<rubble.instanceMatrix.count;i++){
      shard.position.set(p.x+(i-1)*s*.65,s*.2,p.z+(i%2)*s*.5);
      shard.rotation.set(.12*i,i*1.7,.18*i);
      shard.scale.set(s,.35*s,s*.55);
      shard.updateMatrix();rubble.setMatrixAt(count++,shard.matrix);
    }
  }
  rubble.count=count;rubble.instanceMatrix.needsUpdate=true;
}
let lastMap=0;function refreshMinimap(now:number){if(now-lastMap<150)return;lastMap=now;const markers:Marker[]=[{position:{x:0,z:8},color:'#8de5b0',size:6}];drawBattlefield(markers);for(const [id,p] of world.positions){const f=combat.fighters.get(id);if(!f||f.team!==1&&fog.state(p.x,p.z)!==2)continue;markers.push({position:p,color:f.team===1?'#72e3a5':'#ed7562',size:3});}for(const s of construction.sites.values())markers.push({position:s.position,color:'#9fc4de',size:4});for(const d of deposits)if((d.renewable||d.remaining>0)&&fog.state(d.position.x,d.position.z)>0)markers.push({position:d.position,color:fog.state(d.position.x,d.position.z)===2&&!economy.canMine(d)?'#ff922e':depositStyles[d.kind].color,size:4,kind:d.kind});minimap.draw(focus,markers,(camera.right-camera.left)/camera.zoom,(camera.top-camera.bottom)/camera.zoom); }
const out=hud.querySelector('output')!;const raidStatus=document.createElement('span');hud.append(raidStatus);const hqStatus=document.createElement('span');hud.append(hqStatus);const unitHistory=document.createElement('span');hud.append(unitHistory);
const controls=document.createElement('section');controls.className='controls';controls.innerHTML='<span class="civilization-heading">機械文明 ｜ 開発試作</span><div class="speeds"></div>';app.append(controls);const difficultySelect=choices('難易度','scale-choices',[
 item('easy','イージー','bars1'),item('normal','ノーマル','bars2'),item('hard','ハード','bars3'),
 item('expert','エキスパート','bars5'),item('custom','カスタム')
]);
controls.append(difficultySelect);const difficultyInputs=new Map<keyof Difficulty,HTMLInputElement>();function syncDifficultyUI(){const match=Object.entries(difficultyPresets).find(([,v])=>Object.keys(v).every(k=>v[k as keyof Difficulty]===difficulty[k as keyof Difficulty]));difficultySelect.value=match?.[0]??'custom';for(const [k,input] of difficultyInputs)input.value=String(difficulty[k]);}function applyDifficulty(next:Difficulty){for(const f of combat.fighters.values())if(f.team!==1)rescaleEnemy(f,difficulty,next);difficulty=next;raids.frequency=next.raids;enemyCivilizations.difficulty=next.economy;syncDifficultyUI();}for(const [k,label] of [['hp','敵HP'],['damage','敵攻撃'],['raids','襲撃頻度'],['economy','敵経済']] as const){const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.type='number';input.min='.25';input.max='3';input.step='.05';input.value='1';input.onchange=()=>{applyDifficulty(restoreDifficulty({...difficulty,[k]:Number(input.value)}));};l.append(input);controls.append(l);difficultyInputs.set(k,input);}difficultySelect.onchange=()=>{if(difficultySelect.value!=='custom')applyDifficulty({...difficultyPresets[difficultySelect.value as keyof typeof difficultyPresets]});};syncDifficultyUI();const stock=document.createElement('div');stock.className='stock';controls.prepend(stock);const qualitySelect=choices('画質設定','scale-choices',[item('auto','自動'),...qualityPresets.map((p,i)=>item(i,p.label,'bars'+(i+1)))]);
controls.append(qualitySelect);const qualityStatus=document.createElement('span');controls.append(qualityStatus);function applyQuality(){const p=qualityPresets[quality.level];renderer.setPixelRatio(Math.min(devicePixelRatio,p.ratio));renderer.shadowMap.enabled=p.shadows;terrain.setDetail(quality.level>0);renderer.shadowMap.needsUpdate=true;qualityStatus.textContent=p.label+' / '+Math.round(quality.fps)+' FPS';}qualitySelect.onchange=()=>{quality.auto=qualitySelect.value==='auto';if(!quality.auto)quality.level=Number(qualitySelect.value);applyQuality();qualitySelect.blur();};const audioButton=document.createElement('button');audioButton.textContent='音声 OFF';controls.append(audioButton);audioButton.onclick=async()=>{try{await gameAudio.toggle();audioButton.textContent='音声 '+(gameAudio.enabled?'ON':'OFF');}catch{audioButton.textContent='音声利用不可';}audioButton.blur();};const volume=document.createElement('input');volume.type='range';volume.min='0';volume.max='100';volume.value='35';volume.setAttribute('aria-label','音量');volume.oninput=()=>gameAudio.setVolume(Number(volume.value)/100);controls.append(volume);const noticeButton=document.createElement('button');noticeButton.textContent='通知履歴';controls.append(noticeButton);const noticePanel=document.createElement('section');noticePanel.className='notice-panel';app.append(noticePanel);const noticeHistory=document.createElement('section');noticeHistory.className='wiki-panel';noticeHistory.hidden=true;app.append(noticeHistory);function notify(key:string,message:string,severity:Severity,p?:{x:number;z:number},cooldown=15){const n=notifications.push(key,message,severity,environment.elapsed,p,cooldown);if(n&&severity!=='info')gameAudio.effect('notice');if(n&&severity==='critical'&&notifications.autoPause)speed=0;}let noticeSig='';function refreshNotices(){const sig=notifications.history.filter(n=>environment.elapsed-n.time<20).slice(0,4).map(n=>n.id).join(',');if(sig===noticeSig)return;noticeSig=sig;noticePanel.replaceChildren();for(const n of notifications.history.filter(n=>environment.elapsed-n.time<20).slice(0,4)){const b=document.createElement('button');b.className='notice-'+n.severity;b.textContent=n.message;b.onclick=()=>{if(n.position){focus.set(n.position.x,0,n.position.z);terrain.refresh(focus.x,focus.z);updateCamera();}};noticePanel.append(b);}}function openNotices(){noticeHistory.hidden=false;noticeHistory.replaceChildren();const close=document.createElement('button');close.textContent='閉じる';close.onclick=()=>{noticeHistory.hidden=true;};const pause=document.createElement('button');pause.textContent='重大通知で停止 '+(notifications.autoPause?'ON':'OFF');pause.onclick=()=>{notifications.autoPause=!notifications.autoPause;openNotices();};noticeHistory.append(close,pause);for(const n of notifications.history){const b=document.createElement('button');b.className='notice-'+n.severity;b.textContent=Math.floor(n.time)+'秒：'+n.message;b.onclick=()=>{if(n.position){focus.set(n.position.x,0,n.position.z);terrain.refresh(focus.x,focus.z);updateCamera();noticeHistory.hidden=true;}};noticeHistory.append(b,document.createElement('br'));}}noticeButton.onclick=openNotices;let noticeElapsed=0,lastWave=0;const noticedSites=new Set<number>(),noticedRuins=new Set<string>();let lastResearch=0;function warnIncursion(){
 const threat=nearbyIncursion(combat.fighters,world.positions,ruins.sites.values(),siege.headquarters.position,
   (x,z)=>fog.state(x,z)===2);
 if(!threat)return;
 if(threat.raid)notify('raid-crossfire','通常襲撃と独立勢力が同時に接近！','critical',threat.position,30);
 else notify('incursion','独立勢力が司令部に接近','warning',threat.position,30);
}
function stepNotices(dt:number){noticeElapsed+=dt;if(noticeElapsed<1)return;noticeElapsed=0;warnIncursion();if(raids.wave>lastWave){lastWave=raids.wave;notify('raid','敵襲発生：第'+lastWave+'波','critical',{x:0,z:8});}if(economy.stock.mineral<10)notify('mineral','鉱物不足','warning');if(facilities.efficiency<1)notify('power','電力不足','warning');for(const site of facilities.completed)if(!noticedSites.has(site.id)){noticedSites.add(site.id);notify('site:'+site.id,buildingLabel(site.kind)+' 完成','info',site.position);}for(const r of ruins.sites.values())if(r.discovered&&!noticedRuins.has(r.key)){noticedRuins.add(r.key);notify('ruin:'+r.key,'古代遺跡を発見','info',r.position);}const total=Object.values(research.levels).reduce((a,b)=>a+b,0);if(total>lastResearch){lastResearch=total;notify('research','研究完了','info');}}
const tutorialPanel=document.createElement('section');tutorialPanel.className='tutorial-panel';app.append(tutorialPanel);const tutorialText=document.createElement('p');const tutorialSkip=document.createElement('button');tutorialSkip.textContent='スキップ';tutorialSkip.onclick=()=>{tutorial.skip();refreshTutorial();};tutorialPanel.append(tutorialText,tutorialSkip);const tutorialRestart=document.createElement('button');tutorialRestart.textContent='操作ガイド';controls.append(tutorialRestart);tutorialRestart.onclick=()=>{tutorial.restart();refreshTutorial();tutorialRestart.blur();};let tutorialSignature='';function refreshTutorial(){const lesson=tutorial.current;const sig=lesson?.key??'done';if(sig===tutorialSignature)return;tutorialSignature=sig;tutorialPanel.hidden=!lesson;if(lesson)tutorialText.textContent='チュートリアル '+(tutorial.index+1)+'/'+lessons.length+'：'+lesson.title+' — '+lesson.hint;for(const b of [buildSelect,productSelect,researchSelect,scoutButton])b.classList.remove('tutorial-highlight');if(lesson?.key==='build')buildSelect.classList.add('tutorial-highlight');if(lesson?.key==='produce')productSelect.classList.add('tutorial-highlight');if(lesson?.key==='research')researchSelect.classList.add('tutorial-highlight');if(lesson?.key==='explore')scoutButton.classList.add('tutorial-highlight');}function observeTutorial(){if(selected.size)tutorial.observe('select');if([...progression.individuals.values()].some(u=>u.history.delivery>0))tutorial.observe('gather');if(facilities.completed.length)tutorial.observe('build');if([...progression.individuals.keys()].some(id=>id>11))tutorial.observe('produce');if([...progression.individuals.values()].some(u=>u.history.kills>0))tutorial.observe('combat');if(Object.values(research.levels).some(n=>n>0))tutorial.observe('research');if(generatedChunks.size>4)tutorial.observe('explore');refreshTutorial();}
const achievementButton=document.createElement('button');controls.append(achievementButton);const achievementPanel=document.createElement('section');achievementPanel.className='wiki-panel';achievementPanel.hidden=true;app.append(achievementPanel);const achievementNotice=document.createElement('span');controls.append(achievementNotice);function refreshAchievements(){achievementPanel.replaceChildren();const close=document.createElement('button');close.textContent='閉じる';close.onclick=()=>{achievementPanel.hidden=true;};achievementPanel.append(close);const title=document.createElement('h2');title.textContent='文明ランク '+achievements.rank+' / '+achievements.title;achievementPanel.append(title);for(const a of milestones){const row=document.createElement('article');const label=document.createElement('strong');label.textContent=a.label;row.append(label);a.thresholds.forEach((n,i)=>{const b=document.createElement('button');b.textContent=(achievements.unlocked.has(a.key+':'+i)?'達成 ':'未達成 ')+n;b.disabled=!achievements.unlocked.has(a.key+':'+i);b.onclick=()=>{achievements.title=a.label+' '+(i+1);refreshAchievements();};row.append(b);});achievementPanel.append(row);}}achievementButton.onclick=()=>{achievementPanel.hidden=false;refreshAchievements();achievementButton.blur();};let achievementTime=0;function stepAchievements(dt:number){achievementTime+=dt;if(achievementTime<1)return;achievementTime=0;const added=achievements.update({population:facilities.population,buildings:facilities.completed.length,kills:[...progression.individuals.values()].reduce((n,u)=>n+u.history.kills,0),research:Object.values(research.levels).reduce((a,b)=>a+b,0),explored:fog.explored.size,outposts:facilities.completed.filter(s=>s.kind==='outpost').length,bossWins:[...ruins.sites.values()].reduce((n,r)=>n+r.victories,0)});if(added.length){achievementNotice.textContent='実績解除：'+added.join('、');if(!achievementPanel.hidden)refreshAchievements();}}const wikiButton=document.createElement('button');wikiButton.textContent='Wiki・図鑑';controls.append(wikiButton);const wikiPanel=document.createElement('section');wikiPanel.className='wiki-panel';wikiPanel.hidden=true;app.append(wikiPanel);const wikiClose=document.createElement('button');wikiClose.textContent='ゲームに戻る';const wikiSearch=document.createElement('input');wikiSearch.placeholder='ユニット・施設・研究を検索';const wikiCategory=choices('図鑑の分類','filter-choices',['すべて','ユニット','施設','研究','発見'].map(n=>item(n,n)));
const wikiList=document.createElement('div');wikiPanel.append(wikiClose,wikiSearch,wikiCategory,wikiList);function refreshWiki(){const entries:{category:string;name:string;detail:string}[]=[];for(const [k,v] of Object.entries(stats)){const p=k==='commander'?undefined:production.profile(k as Product),profile=unitProfile(civilization,k as Kind);entries.push({category:'ユニット',name:civilizations[civilization].units[k as Kind],detail:'移動速度 '+(unitProfile(civilization,k as Kind)?.speed??v.speed)+'m/s ｜ 当たり判定半径 '+v.radius+'m'+(profile?' ｜ 基礎HP '+profile.maxHp+' ｜ 攻撃 '+profile.damage:'')+(civilization==='crystal'&&profile?' ｜ シールド '+crystalShield(profile.maxHp).capacity:'')+(p?' ｜ 生産費 '+p.cost+'鉱物 ｜ 基本生産時間 '+p.time+'秒':'')});}for(const [k,v] of Object.entries(buildings))entries.push({category:'施設',name:buildingLabel(k as BuildingKind),detail:'建築費 '+v.cost+'鉱物 ｜ 建築時間 '+v.seconds+'秒 ｜ サイズ '+v.half*2+'m四方'});for(const [k,v] of Object.entries(technologies))entries.push({category:'研究',name:research.profile(k as Branch).label,detail:'現在 Lv.'+research.levels[k as Branch]+' ｜ 次の研究費 '+research.cost(k as Branch)+'鉱物 ｜ 基本研究時間 '+research.profile(k as Branch).time+'秒'});entries.push({category:'施設',name:headquartersNames[civilization],detail:'初期本拠地・領土の中心'});for(const r of ruins.sites.values())if(r.discovered)entries.push({category:'発見',name:'古代遺跡 '+r.key,detail:r.complete?'調査済み':r.secured?'制圧済み':'守護者あり'});const q=wikiSearch.value.trim().toLowerCase();wikiList.replaceChildren();for(const e of entries){if(wikiCategory.value!=='すべて'&&e.category!==wikiCategory.value||q&&!(e.name+' '+e.detail).toLowerCase().includes(q))continue;const card=document.createElement('article');const title=document.createElement('strong');title.textContent=e.name;const desc=document.createElement('p');desc.textContent=e.category+' ｜ '+e.detail;card.append(title,desc);wikiList.append(card);}
 if(!wikiList.childElementCount)wikiList.textContent=q?'該当する項目がありません。検索語か分類を変えてください。':'発見した遺跡はありません。';
}wikiButton.onclick=()=>{wikiPanel.hidden=false;refreshWiki();wikiButton.blur();};wikiClose.onclick=()=>{wikiPanel.hidden=true;wikiSearch.blur();};wikiSearch.oninput=refreshWiki;wikiCategory.onchange=refreshWiki;
const statsButton=document.createElement('button');statsButton.textContent='文明統計';controls.append(statsButton);const statsPanel=document.createElement('section');statsPanel.className='statistics-panel';statsPanel.hidden=true;app.append(statsPanel);const statsClose=document.createElement('button');statsClose.textContent='閉じる';const metricItems=()=>Object.entries({mineral:'鉱物',energy:'エネルギー',rare:'希少鉱石',components:civilizations[civilization].specialResource,population:'人口',kills:'撃破数',research:'研究レベル'}).map(([k,n])=>item(k,n));
const statsMetric=choices('統計指標','filter-choices',metricItems());
const statsCanvas=document.createElement('canvas');statsCanvas.width=640;statsCanvas.height=260;const statsSummary=document.createElement('p');statsPanel.append(statsClose,statsMetric,statsSummary,statsCanvas);statsButton.onclick=()=>{statsPanel.hidden=!statsPanel.hidden;statsButton.blur();};statsClose.onclick=()=>{statsPanel.hidden=true;};let statsLast=0;function refreshStatistics(now:number){if(statsPanel.hidden||now-statsLast<500)return;statsLast=now;const ctx=statsCanvas.getContext('2d')!,samples=statistics.samples,k=statsMetric.value as keyof import('./core/statistics').Sample;ctx.fillStyle='#15252d';ctx.fillRect(0,0,640,260);if(!samples.length){statsSummary.textContent='統計データの記録を待っています';return;}const max=Math.max(1,...samples.map(s=>s[k])),first=samples[0].time,span=Math.max(1,samples[samples.length-1].time-first);ctx.strokeStyle='#45616a';ctx.beginPath();ctx.moveTo(40,10);ctx.lineTo(40,230);ctx.lineTo(630,230);ctx.stroke();ctx.strokeStyle='#72d5b2';ctx.lineWidth=2;ctx.beginPath();samples.forEach((s,i)=>{const x=40+(s.time-first)/span*590,y=230-s[k]/max*210;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();ctx.fillStyle='#d8e5e9';ctx.font='12px sans-serif';ctx.fillText(String(Math.ceil(max)),5,20);ctx.fillText('0',20,230);statsSummary.textContent='人口 '+facilities.population+' / '+facilities.populationCap+' ｜ '+statsMetric.selectedLabel()+' '+samples[samples.length-1][k];}
const weatherButton=document.createElement('button');controls.append(weatherButton);weatherButton.onclick=()=>{environment.enabled=!environment.enabled;weatherButton.blur();};const ruinSelect=choices('調査対象','row-choices',[],'調査できる遺跡はありません。');controls.append(ruinSelect);const bossRetry=document.createElement('button');bossRetry.textContent='ボス再挑戦';controls.append(bossRetry);bossRetry.onclick=()=>{const key=ruinSelect.value;if(ruins.retry(key))spawnedGuardians.delete(key);bossRetry.blur();};const investigate=document.createElement('button');investigate.textContent='選択作業機で遺跡調査';controls.append(investigate);investigate.onclick=()=>{const r=ruins.sites.get(ruinSelect.value);if(!r?.discovered||!r.secured||r.complete)return;for(const id of selected){if(!economy.jobs.has(id))continue;orders.clear(id);repair.release(id);construction.release(id);recoveryJobs.delete(id);economy.manual(id);ruinJobs.set(id,r.key);world.move(id,r.position);}investigate.blur();};let ruinSignature='';function stepRuins(dt:number){ruins.step(dt);for(const r of ruins.sites.values()){if(!r.discovered&&fog.state(r.position.x,r.position.z)===2)r.discovered=true;if(r.discovered&&!spawnedGuardians.has(r.key)){const boss=Math.hypot(r.position.x,r.position.z)>180;const kind:Kind=boss?'commander':'heavy';const radius=stats[kind].radius;for(let i=0;i<8;i++){const a=i*Math.PI/4,x=r.position.x+Math.cos(a)*8,z=r.position.z+Math.sin(a)*8;if(!world.clear({x,z},radius)||[...world.positions].some(([id,p])=>Math.hypot(p.x-x,p.z-z)<radius+world.radii.get(id)!))continue;const id=spawnUnit({kind,x,z,team:2});const f=combat.fighters.get(id)!;const strength=1+Math.log1p(Math.hypot(x,z)/100)*.3;f.maxHp*=strength*(boss?3*(1+.25*r.victories):1);f.hp=f.maxHp;f.damage*=strength*(boss?1+.15*r.victories:1);combat.setStance(id,'defensive');if(boss){bosses.register(id,r.position);const model=meshes.get(id)!;for(const sign of [-1,1]){const armor=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.2,2.6),new THREE.MeshStandardMaterial({color:0x55434a,metalness:.7,roughness:.4}));armor.position.set(sign*2.1,1.5,0);model.add(armor);}}r.guardians.push(id);spawnedGuardians.add(r.key);break;}}if(spawnedGuardians.has(r.key)&&!r.secured&&r.guardians.length&&r.guardians.every(id=>!combat.fighters.has(id))){if(!ruins.victory(r.key,economy.stock))r.secured=true;}if(r.discovered&&!ruinMeshes.has(r.key)){const g=makeRuin();g.position.set(r.position.x,0,r.position.z);scene.add(g);ruinMeshes.set(r.key,g);}}for(const [id,key] of ruinJobs){const p=world.positions.get(id),r=ruins.sites.get(key);if(!p||!r||r.complete||!r.secured){ruinJobs.delete(id);if(p)economy.resume(id);continue;}if(Math.hypot(p.x-r.position.x,p.z-r.position.z)<3){const m=world.motions.get(id)!;m.target=null;m.path=[];ruins.work(key,dt,economy.stock);}else if(!world.motions.get(id)?.target)world.move(id,r.position);}}function refreshRuins(){const sites=[...ruins.sites.values()].filter(r=>r.discovered&&(!r.complete||r.victories>0)),sig=sites.map(r=>r.key+':'+r.secured+':'+Math.floor(r.progress*100)+':'+r.victories+':'+Math.ceil(r.retry)).join('|');if(sig===ruinSignature)return;ruinSignature=sig;const old=ruinSelect.value;ruinSelect.render(sites.map(r=>item(r.key,'遺跡 '+r.key,'ruin',r.complete&&r.secured?'勝利 '+r.victories+'回 / 再戦 '+Math.ceil(r.retry)+'秒':r.secured?Math.floor(r.progress*100)+'%':'守護者あり')));
 if(!old&&sites.length===1)ruinSelect.value=sites[0].key;
}
const scoutButton=document.createElement('button');scoutButton.textContent='選択機体を自動偵察';controls.append(scoutButton);scoutButton.onclick=()=>{for(const id of selected){if(retreat.jobs.has(id))continue;orders.clear(id);scouting.enable(id);}scoutButton.blur();};const scoutRadius=choices('偵察半径','scale-choices',[50,100,200].map((n,i)=>item(n,n+' m','bars'+(1+2*i))));
scoutRadius.value='100';controls.append(scoutRadius);scoutRadius.onchange=()=>{scouting.radius=Number(scoutRadius.value);scoutRadius.blur();};const scoutStatus=document.createElement('span');controls.append(scoutStatus);const retreatSelect=choices('自動撤退するHP','scale-choices',[0,20,30,40,50].map((n,i)=>item(n,n?n+'%':'OFF',n?'bars'+(i+1):'stop')));
retreatSelect.value='30';controls.append(retreatSelect);retreatSelect.onchange=()=>{retreat.threshold=Number(retreatSelect.value)/100;retreatSelect.blur();};const retreatStatus=document.createElement('span');controls.append(retreatStatus);const skillPanel=document.createElement('div');controls.append(skillPanel);const skillStatus=document.createElement('span');skillPanel.append(skillStatus);const skillButtons=new Map<Skill,HTMLButtonElement>();for(const k of Object.keys(skills) as Skill[]){const b=document.createElement('button');skillPanel.append(b);skillButtons.set(k,b);b.onclick=()=>{const id=commanderId();if(id!==undefined)commanderSkills.spend(k,progression.individuals.get(id)!.level);b.blur();};}const respec=document.createElement('button');respec.textContent='司令官スキル振り直し';skillPanel.append(respec);respec.onclick=()=>{const id=commanderId(),p=id===undefined?undefined:world.positions.get(id);if(p&&Math.hypot(p.x,p.z-8)<10&&![...combat.fighters].some(([n,f])=>f.team!==1&&Math.hypot((world.positions.get(n)?.x??999)-p.x,(world.positions.get(n)?.z??999)-p.z)<15))commanderSkills.reset();respec.blur();};const abilityButtons=new Map<Ability,HTMLButtonElement>();function activateAbility(k:Ability){const id=commanderId(),p=id===undefined?undefined:world.positions.get(id);if(!p||fallen)return false;return activeAbilities.activate(k,()=>{if(k==='overdrive')return true;let healed=false;for(const [n,f] of combat.fighters){const q=world.positions.get(n);if(f.team===1&&q&&Math.hypot(q.x-p.x,q.z-p.z)<=activeAbilities.radius ){healed=activeAbilities.restoreAlly(f)||healed;}}return healed;});}for(const k of Object.keys(abilities) as Ability[]){const b=document.createElement('button');skillPanel.append(b);abilityButtons.set(k,b);b.onclick=()=>{activateAbility(k);b.blur();};const a=document.createElement('button');a.textContent='自動 OFF';skillPanel.append(a);a.onclick=()=>{activeAbilities.auto[k]=!activeAbilities.auto[k];a.textContent='自動 '+(activeAbilities.auto[k]?'ON':'OFF');a.blur();};}function stepAbilities(dt:number){activeAbilities.step(dt);const id=commanderId(),p=id===undefined?undefined:world.positions.get(id);if(!p){activeAbilities.overdrive=0;return;}if(activeAbilities.auto.overdrive&&[...combat.fighters].some(([n,f])=>{const q=world.positions.get(n);return f.team!==1&&q&&Math.hypot(q.x-p.x,q.z-p.z)<15;}))activateAbility('overdrive');if(activeAbilities.auto.repair&&[...combat.fighters].some(([n,f])=>{const q=world.positions.get(n);return q&&activeAbilities.needsRepair(f)&&Math.hypot(q.x-p.x,q.z-p.z)<=activeAbilities.radius;}))activateAbility('repair');}
function refreshSkills(){for(const [k,b] of abilityButtons){b.textContent=activeAbilities.profile(k).label+(activeAbilities.remaining[k]>0?' '+Math.ceil(activeAbilities.remaining[k])+'秒':'');b.disabled=commanderId()===undefined||fallen||activeAbilities.remaining[k]>0;}const id=commanderId(),level=id===undefined?1:progression.individuals.get(id)!.level;skillStatus.textContent='司令官 SP '+commanderSkills.available(level);for(const [k,b] of skillButtons){b.textContent=commanderSkills.label(k)+' '+commanderSkills.ranks[k];b.disabled=id===undefined||commanderSkills.available(level)<1||commanderSkills.ranks[k]>=10;}}
const gearPanel=document.createElement('div');controls.append(gearPanel);const gearItems=()=>(['worker','light','heavy','commander','scout','walker','artillery','aircraft','drone'] as Kind[]).map(k=>item(k,civilizations[civilization].units[k]));
const gearKind=choices('装備を設定する機種','gear-choices',gearItems());
const slotButtons=new Map<Slot,HTMLButtonElement>();
function showGear(){
 for(const [slot,b] of slotButtons)b.textContent=equipment[slot].label+' Lv.'+(loadouts.templates.get(gearKind.value)?.[slot]??0);
}
gearKind.onchange=showGear;
gearPanel.append(gearKind);for(const slot of Object.keys(equipment) as Slot[]){const b=document.createElement('button');slotButtons.set(slot,b);gearPanel.append(b);b.onclick=()=>{const kind=gearKind.value,on=((loadouts.templates.get(kind)?.[slot]??0)+1)%3;if(loadouts.configure(kind,slot,on,research.levels[equipment[slot].branch]))b.textContent=equipment[slot].label+(' Lv.'+on);b.blur();};}const retrofit=document.createElement('button');retrofit.textContent='選択機体を改装';gearPanel.append(retrofit);retrofit.onclick=()=>{for(const id of selected){const p=world.positions.get(id),g=meshes.get(id);if(!p||!g||!facilities.completed.some(s=>s.kind==='recovery'&&Math.hypot(s.position.x-p.x,s.position.z-p.z)<8&&facilities.efficiencyFor(s.id)>0))continue;if(loadouts.retrofit(id,g.userData.kind,economy.stock)){const b=growthBase.get(id);if(b)b.factor=0;}}retrofit.blur();};
const technologyEffect:Record<Branch,string>={military:'耐久・攻撃',economy:'採集・生産',building:'建築速度',support:'修理速度'};
const researchPanel=document.createElement('div');controls.append(researchPanel);const researchItems=()=>(Object.keys(technologies) as Branch[]).map(k=>({
 ...item(k,research.profile(k).label,k,technologyEffect[k]+' Lv.'+research.levels[k]+' → '+(research.levels[k]+1)),
 cost:research.cost(k),seconds:research.profile(k).time,hint:'選択後に「研究開始」で確定'
}));
const researchSelect=choices('研究する技術','tech-choices',researchItems());
researchPanel.append(researchSelect);
const researchButton=document.createElement('button');
researchButton.textContent='研究開始';
researchPanel.append(researchButton);
researchButton.onclick=()=>{
 if(research.enqueue(researchSelect.value as Branch))ui.message(researchSelect.selectedLabel()+'を開始しました');
 refreshResearch();researchButton.blur();
};
const researchCancel=document.createElement('button');researchCancel.textContent='研究取消';researchPanel.append(researchCancel);researchCancel.onclick=()=>{
 if(research.active&&!confirmLoss(research.profile(research.active.branch).label,'研究取消',research.active.progress))return;
 research.cancel();refreshResearch();researchCancel.blur();
};const researchStatus=document.createElement('span');researchPanel.append(researchStatus);
const recoveryPanel=document.createElement('div');controls.append(recoveryPanel);const recoveredSelect=choices('回収済みの機体','row-choices',[],'回収済みの機体はありません。');recoveryPanel.append(recoveredSelect);const reviveButton=document.createElement('button');reviveButton.textContent='回収済み機体を復活';recoveryPanel.append(reviveButton);
const revivalQueue=new Map<number,number>();reviveButton.onclick=()=>{const id=Number(recoveredSelect.value);if(recovery.remains.get(id)?.recovered&&!revivalQueue.has(id))revivalQueue.set(id,0);reviveButton.blur();};
function stepRevival(dt:number){const factory=facilities.completed.find(s=>s.kind==='recovery');if(!factory)return;const entry=revivalQueue.entries().next().value;if(!entry)return;const [id,progress]=entry;const u=progression.individuals.get(id);if(!u||!recovery.remains.get(id)?.recovered){revivalQueue.delete(id);return;}const next=Math.min(1,progress+dt*research.bonus('support')*(1+.15*Math.log(factory.level))*facilities.efficiencyFor(factory.id)/12);revivalQueue.set(id,next);if(next<1)return;if(!u||!facilities.canProduce)return;const kind=u.kind as Kind;const cost=kind==='commander'?200:production.profile(kind as Product)?.cost;if(cost===undefined)return;if(recovery.revive(id,economy.stock,cost,()=>{const r=stats[kind].radius;for(let i=0;i<16;i++){const a=i*Math.PI/8,k=(2+r+.8)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));const x=factory.position.x+Math.cos(a)*k,z=factory.position.z+Math.sin(a)*k;if(!world.clear({x,z},r)||[...world.positions].some(([n,p])=>Math.hypot(p.x-x,p.z-z)<r+world.radii.get(n)!))continue;return spawnUnit({kind,x,z});}return undefined;}))revivalQueue.delete(id);}
const revivalStatus=document.createElement('span');recoveryPanel.append(revivalStatus);
let recoveryElapsed=0;function stepRecovery(dt:number){recoveryElapsed+=dt;if(recoveryElapsed<.5)return;recoveryElapsed=0;for(const [id,target] of recoveryJobs){const p=world.positions.get(id),r=recovery.remains.get(target),j=economy.jobs.get(id);if(!p||!r||r.recovered||!j||j.auto||repair.jobs.has(id)||[...construction.sites.values()].some(s=>s.workers.has(id))){recoveryJobs.delete(id);continue;}if(recovery.recover(target,p)){const g=wreckById.get(target);if(g){scene.remove(g);disposeOwned(g);wreckById.delete(target);const i=wrecks.indexOf(g);if(i>=0)wrecks.splice(i,1);}recoveryJobs.delete(id);economy.resume(id);continue;}if(!world.motions.get(id)?.target){world.move(id,r.position);if(!world.motions.get(id)?.target){recoveryJobs.delete(id);economy.resume(id);}}}for(const [id,j] of economy.jobs){if(!j.auto||j.cargo||recoveryJobs.has(id)||orders.queues.has(id))continue;const p=world.positions.get(id);if(!p)continue;const target=[...recovery.remains].filter(([n,r])=>!r.recovered&&![...recoveryJobs.values()].includes(n)&&Math.hypot(p.x-r.position.x,p.z-r.position.z)<15).sort((a,b)=>Math.hypot(p.x-a[1].position.x,p.z-a[1].position.z)-Math.hypot(p.x-b[1].position.x,p.z-b[1].position.z))[0];if(target){economy.manual(id);world.move(id,target[1].position);recoveryJobs.set(id,target[0]);}}}
let recoverySignature='';function refreshRecovery(){revivalStatus.textContent='復活予約 '+revivalQueue.size+'件'+(revivalQueue.size?' / '+Math.floor((revivalQueue.values().next().value??0)*100)+'%':'');const ids=[...recovery.remains].filter(([,r])=>r.recovered).map(([id])=>id);const sig=ids.join(',');if(sig===recoverySignature)return;recoverySignature=sig;const old=recoveredSelect.value;recoveredSelect.render(ids.map(id=>{
 const u=progression.individuals.get(id);
 return item(id,(u?.name??'機体')+' #'+id,u?.kind??'worker');
}));
 if(!old&&ids.length===1)recoveredSelect.value=String(ids[0]);
}
const orderPanel=document.createElement('div');controls.append(orderPanel);const orderList=choices('行動予約一覧','row-choices',[],'機体を1体選択すると行動予約を管理できます。');
orderPanel.append(orderList);
let patrolMode=false;
const patrolButton=document.createElement('button');patrolButton.textContent='巡回地点指定 (P)';orderPanel.append(patrolButton);patrolButton.onclick=()=>{togglePatrol();patrolButton.blur();};
const repeatButton=document.createElement('button');repeatButton.textContent='予約繰り返し';orderPanel.append(repeatButton);repeatButton.onclick=()=>{const on=![...selected].every(id=>orders.repeating.has(id));for(const id of selected)orders.setRepeat(id,on);repeatButton.blur();};
const orderKeys=new WeakMap<object,string>();
let nextKey=0,orderSignature='';
function actionKey(o:object){
 if(!orderKeys.has(o))orderKeys.set(o,String(++nextKey));
 return orderKeys.get(o)!;
}
function refreshOrders(){
 patrolButton.setAttribute('aria-pressed',String(patrolMode));
 repeatButton.setAttribute('aria-pressed',String(selected.size>0&&[...selected].every(id=>orders.repeating.has(id))));
 const id=selected.size===1?[...selected][0]:undefined;
 const q=id===undefined?[]:orders.queues.get(id)??[];
 const signature=id+':'+q.map(actionKey).join(',');
 if(signature===orderSignature)return;
 orderSignature=signature;
 orderList.caption.textContent='行動予約　'+q.length+'件';
 orderList.render(q.map((o,i)=>item(actionKey(o),(i+1)+'. '+({move:'移動',attack:'攻撃',gather:'採集',build:'建築',repair:'修理'}[o.kind])+(o.kind==='move'?' '+Math.round(o.position.x)+','+Math.round(o.position.z):' #'+Math.abs(o.target)),o.kind)));
 orderList.lastElementChild!.textContent=id===undefined?'機体を1体選択すると行動予約を管理できます。':'予約なし ・ Shift を押しながら命令すると追加できます。';
 if(!orderList.value&&q.length)orderList.value=actionKey(q[0]);
 syncOrderButtons();
}
const orderActions:HTMLButtonElement[]=[];
function syncOrderButtons(){
 const q=selected.size===1?orders.queues.get([...selected][0])??[]:[];
 const i=q.findIndex(o=>actionKey(o)===orderList.value);
 orderActions.forEach((b,j)=>b.disabled=i<0||(j===0&&i===0)||(j===1&&i===q.length-1));
}
orderList.onchange=syncOrderButtons;
for(const [label,delta] of [['↑ 前へ',-1],['↓ 後へ',1],['行動取消',0]] as const){
 const b=document.createElement('button');b.textContent=label;orderPanel.append(b);orderActions.push(b);
 b.onclick=()=>{
  if(selected.size!==1||!orderList.value)return;
  const id=[...selected][0],i=orders.queues.get(id)?.findIndex(o=>actionKey(o)===orderList.value)??-1;
  if(i<0)return;
  if(delta)orders.reorder(id,i,delta);else orders.cancel(id,i);
  refreshOrders();b.blur();
 };
}
const drawRoutes=createRouteOverlay(app,camera,world,orders,selected,o=>{
 if(o.kind==='move')return o.position;
 if(o.kind==='attack'){
  const p=world.positions.get(o.target);
  return p&&fog.state(p.x,p.z)===2?p:undefined;
 }
 if(o.kind==='gather')return deposits.find(d=>d.id===o.target)?.position;
 if(o.kind==='repair'&&o.target>0)return world.positions.get(o.target);
 return construction.sites.get(Math.abs(o.target))?.position;
});

let speed=1;
const escort=new MiningEscort(combat,economy,id=>orders.queues.has(id)||scouting.scouts.has(id)||retreat.jobs.has(id));
const stanceNames={hold:'位置保持',escort:'護衛',aggressive:'積極攻撃',defensive:'防衛',passive:'非攻撃'};
const stanceSelect=choices('戦闘姿勢','stances',Object.entries(stanceNames).map(([k,label])=>({
 ...item(k,label),hint:k==='escort'?'遠方採掘の護衛 ・ 攻撃できる機体のみ':'選択中の機体に適用'
})),'','');
controls.append(stanceSelect);
function syncStance(){
 const first=selected.values().next().value;
 const current=first===undefined?'':combat.stances.get(first)??'hold';
 let mixed=false,armed=0;
 for(const id of selected){
  if((combat.stances.get(id)??'hold')!==current)mixed=true;
  if(combat.fighters.get(id)?.damage)armed++;
 }
 stanceSelect.disabled=!selected.size;
 stanceSelect.buttons.get('escort')!.disabled=!armed;
 stanceSelect.value=mixed?'':current;
 const caption=!selected.size?'戦闘姿勢　機体を選択してください':'戦闘姿勢　'+selected.size+'体'+(mixed?' ・ 姿勢混在':'')+'　護衛可能 '+armed+'体';
 if(stanceSelect.caption.textContent!==caption)stanceSelect.caption.textContent=caption;
}
stanceSelect.onchange=()=>{
 const stance=stanceSelect.value as Stance;
 let count=0;
 for(const id of selected){
  if(stance==='escort'&&!combat.fighters.get(id)?.damage)continue;
  combat.setStance(id,stance);count++;
 }
 syncStance();
 ui.message((stance==='escort'?'遠方採掘の護衛':stanceNames[stance])+'を'+count+'体に適用');
};
const autoButton=document.createElement('button');autoButton.textContent='選択作業機：自動作業再開';autoButton.onclick=()=>{for(const id of selected){repair.release(id);construction.release(id);economy.resume(id);}autoButton.blur();};controls.append(autoButton);const squadPanel=document.createElement('div');controls.append(squadPanel);const squadItems=()=>Array.from({length:10},(_,i)=>{
 const g=squads.groups.get(i);
 return item(i,String(i),'squad',g?g.name+' ('+g.members.size+')':'未登録');
});
const squadSlot=choices('部隊番号','squads',squadItems());
squadPanel.append(squadSlot);const squadName=document.createElement('input');squadName.placeholder='部隊名';squadName.maxLength=40;squadPanel.append(squadName);const saveSquad=document.createElement('button');saveSquad.textContent='部隊登録';squadPanel.append(saveSquad);saveSquad.onclick=()=>{const n=Number(squadSlot.value);if(squads.assign(n,selected)&&squadName.value.trim())squads.rename(n,squadName.value);refreshSquads();saveSquad.blur();};const selectSquad=document.createElement('button');selectSquad.textContent='部隊選択';squadPanel.append(selectSquad);selectSquad.onclick=()=>{chooseSquad(Number(squadSlot.value));selectSquad.blur();};const refill=document.createElement('button');refill.textContent='現在編成を自動補充';squadPanel.append(refill);refill.onclick=()=>{const slot=Number(squadSlot.value),g=squads.groups.get(slot);if(g){const target={worker:0,light:0,heavy:0,scout:0,walker:0,artillery:0,aircraft:0,drone:0};for(const id of g.members){const kind=meshes.get(id)?.userData.kind as Product;if(kind in target)target[kind]++;}reinforcement.targets.set(slot,target);}refill.blur();};const stopRefill=document.createElement('button');stopRefill.textContent='補充停止';squadPanel.append(stopRefill);stopRefill.onclick=()=>{reinforcement.targets.delete(Number(squadSlot.value));stopRefill.blur();};function refreshSquads(){squadSlot.render(squadItems());}
squadSlot.onchange=()=>{squadName.value=squads.groups.get(Number(squadSlot.value))?.name??'';};
function chooseSquad(n:number){if(!squads.groups.has(n))return;selected.clear();for(const id of squads.select(n,id=>meshes.has(id)))selected.add(id);squadSlot.value=String(n);squadName.value=squads.groups.get(n)!.name;refreshSelection();}const repairButton=document.createElement('button');repairButton.textContent='自動修理 ON';controls.append(repairButton);repairButton.onclick=()=>{repair.enabled=!repair.enabled;repairButton.textContent='自動修理 '+(repair.enabled?'ON':'OFF');repairButton.blur();};
const jobStatus=document.createElement('span');controls.append(jobStatus);const facilityStatus=document.createElement('span');controls.append(facilityStatus);
const speedButtons=new Map<number,HTMLButtonElement>();for(const value of [0,1,2,4,10]){const b=document.createElement('button');b.textContent=value===0?'停止':value+'×';b.onclick=()=>{speed=value;b.blur();};controls.querySelector('.speeds')!.append(b);speedButtons.set(value,b);}
let wallStart:{x:number,z:number}|null=null;let buildKind:BuildingKind|null=null;let buildRotation=0;const buildStatus=document.createElement('span');controls.append(buildStatus);
const buildOrder:BuildingKind[]=[
 'generator','supply','storage','outpost','radar',
 'factory','airfactory','research','electronics','recovery',
 'wall','gate','turret'
];
const compactBuildNames:Record<BuildingKind,string>={
 generator:'発電',supply:'供給',storage:'集積',outpost:'前線基地',radar:'索敵',
 factory:'地上生産',airfactory:'航空生産',research:'研究',electronics:'専用資源',recovery:'修理復活',
 wall:'防壁',gate:'ゲート',turret:'砲台'
};
const buildingEffect:Record<BuildingKind,string>={
 generator:'電力 +20',supply:'人口枠 +8',storage:'資源の納入',outpost:'領土拡張',radar:'視界拡大',
 factory:'地上機生産',airfactory:'航空機生産',research:'技術強化',electronics:'専用資源',recovery:'復活・改装',
 wall:'通路を封鎖',gate:'開閉式の門',turret:'自動迎撃'
};
const buildItems=()=>buildOrder.map(k=>({
 ...item(k,buildingLabel(k),k,k==='electronics'?civilizations[civilization].specialResource+'生産':buildingEffect[k]),
 compact:compactBuildNames[k],cost:buildings[k].cost,seconds:buildings[k].seconds,hint:buildings[k].half*2+'m 四方'
}));
const buildSelect=choices('建築の種類','build-choices',buildItems(),'','');
controls.append(buildSelect);
const rotateBuild=document.createElement('button'),backBuild=document.createElement('button');
function buildTool(button:HTMLButtonElement,key:string,name:string,shortcut:string){
 button.className='choice palette-tool';
 button.innerHTML=commandArt(key)+'<span class="choice-name">'+name+'</span><small>'+shortcut+'</small>';
 buildSelect.grid.append(button);
}
buildTool(rotateBuild,'rotate','回転 0°','R');
buildTool(backBuild,'back','戻る','Esc');
rotateBuild.onclick=()=>{
 buildRotation=quarterTurn(buildRotation+1);
 rotateBuild.querySelector('span')!.textContent='回転 '+buildRotation*90+'°';
 ghost.rotation.y=buildRotation*Math.PI/2;
};
backBuild.onclick=()=>{clearPlacement();ui.open();};
buildSelect.onchange=()=>{
 buildKind=(buildSelect.value||null) as BuildingKind|null;
 command='';patrolMode=false;
 if(buildKind)ui.open();
};

const ghost=new THREE.Mesh(new THREE.BoxGeometry(4,2,4),new THREE.MeshBasicMaterial({color:0x75e2ae,transparent:true,opacity:.35,depthWrite:false}));ghost.visible=false;scene.add(ghost);
const siteMeshes=new Map<number,THREE.Group>();
const siteSelect=choices('管理する施設','row-choices sites',[],'建築から施設を配置してください。');
controls.append(siteSelect);const rallyButton=document.createElement('button');rallyButton.textContent='集合地点を指定（画面中央）';controls.append(rallyButton);rallyButton.onclick=()=>{production.setRally(Number(siteSelect.value),{x:focus.x,z:focus.z});rallyButton.blur();};const rallyClear=document.createElement('button');rallyClear.textContent='集合地点解除';controls.append(rallyClear);rallyClear.onclick=()=>{production.rallies.delete(Number(siteSelect.value));rallyClear.blur();};const rallyMarker=new THREE.Mesh(new THREE.RingGeometry(.65,.85,32),new THREE.MeshBasicMaterial({color:0x70e6ae,side:THREE.DoubleSide}));rallyMarker.rotation.x=-Math.PI/2;rallyMarker.visible=false;scene.add(rallyMarker);
const gateButton=document.createElement('button');gateButton.textContent='ゲート開閉';controls.append(gateButton);gateButton.onclick=()=>{const site=construction.sites.get(Number(siteSelect.value));if(site?.kind==='gate'&&!construction.setGate(site.id,!site.open))buildStatus.textContent='ゲート閉鎖不可：通行中';gateButton.blur();};
const powerPriority=choices('施設電力優先度','scale-choices',['低','中','高'].map((v,i)=>item(i+1,v,'bars'+(i*2+1))));
controls.append(powerPriority);powerPriority.onchange=()=>{facilities.setPriority(Number(siteSelect.value),Number(powerPriority.value));powerPriority.blur();};const sitePower=document.createElement('span');controls.append(sitePower);const upgradeButton=document.createElement('button');controls.append(upgradeButton);upgradeButton.onclick=()=>{const id=Number(siteSelect.value),site=construction.sites.get(id);const before=site?.level;if(site&&construction.upgrade(id)&&site.level!==before)notify('upgrade:'+id,buildingLabel(site.kind)+' Lv.'+site.level+' 強化完了','info',site.position,0);upgradeButton.blur();};
const removeButton=document.createElement('button');removeButton.textContent='建築取消・解体';controls.append(removeButton);
function confirmLoss(target:string,action:string,progress:number){
 return progress===0||window.confirm(target+' の'+action+'を実行しますか？ すでに着手したため、資源は返還されません。');
}
removeButton.classList.add('danger');
removeButton.onclick=()=>{
 const id=Number(siteSelect.value),site=construction.sites.get(id);
 if(!site||!confirmLoss(buildingLabel(site.kind)+' #'+id,site.complete?'解体':'建築取消',site.complete?1:site.progress))return;
 const ok=site.complete?construction.demolish(id):construction.cancel(id);
 if(ok){siteSelect.value='';refreshSites();buildStatus.textContent='施設を撤去しました';}
 removeButton.blur();
};
const productOrder:Product[]=['worker','scout','light','heavy','walker','artillery','aircraft','drone'];
const roles:Record<Product,string>={
 worker:'採集・建築',scout:'高速偵察',light:'軽装戦闘',heavy:'重装戦闘',walker:'地上戦闘',
 artillery:'長距離砲撃',aircraft:'空中戦闘',drone:'航空支援'
};
const productItems=(kind:BuildingKind|undefined)=>productOrder.filter(k=>!kind||factoryFor(k)===kind).map(k=>({
 ...item(k,civilizations[civilization].units[k],k,roles[k]),cost:production.profile(k).cost,
 seconds:production.profile(k).time,hint:'押すと1体予約'
}));
const productSelect=choices('生産ユニット','products',[],'完成した生産施設を選択してください。');
controls.append(productSelect);
productSelect.onchange=()=>{
 const factory=Number(siteSelect.value),kind=productSelect.value as Product;
 if(!production.enqueue(factory,kind)){
  ui.message('生産施設と予約の空きを確認してください');return;
 }
 const q=production.queues.get(factory)!;
 const entry=q[q.length-1];
 productSelect.value='';
 ui.message(civilizations[civilization].units[kind]+'を予約 ・ '+(entry.reserved?'鉱物確保済み':'資源待ち'));
 refreshProduction();
};

const targets=document.createElement('div');targets.className='targets';controls.append(targets);
const targetFields=new Map<Product|'components',HTMLInputElement>();
const reserveLabel=document.createElement('span');
function updateReserveLabel(){
 const cost=automation.rebuild.reserve;
 const label=cost?'砲台再建待ち　鉱物 '+Math.min(cost,economy.stock.mineral)+' / '+cost+
   (automation.rebuild.workerFloor?'（再建優先）':'（作業機の補充優先）')
   :'自動生産で作業機用に確保する鉱物 '+automation.workerReserve;
 if(reserveLabel.textContent!==label)reserveLabel.textContent=label;
}
function targetInput(key:Product|'components',label:string,change:(v:number)=>void){const l=document.createElement('label');l.textContent=label+' ';const input=document.createElement('input');input.type='number';input.min='0';input.max='10000';input.value='0';input.onchange=()=>{const n=Math.max(0,Math.min(10000,Math.floor(Number(input.value)||0)));input.value=String(n);change(n);updateReserveLabel();};targetFields.set(key,input);l.append(input);targets.append(l);}
targetInput('components','電子部品目標',v=>automation.componentTarget=v);for(const kind of Object.keys(products) as Product[])targetInput(kind,products[kind].label+'目標',v=>automation.targets[kind]=v);
const rebuildToggle=document.createElement('input');
rebuildToggle.type='checkbox';
rebuildToggle.onchange=()=>{automation.rebuild.enabled=rebuildToggle.checked;updateReserveLabel();};
const rebuildLabel=document.createElement('label');
rebuildLabel.append(rebuildToggle,'破壊された砲台を自動再建（鉱物45／基）');
targets.append(reserveLabel,rebuildLabel);
rebuildLabel.title='作業機目標を設定すると、軽装甲車の自動生産で追加の鉱物を確保します。軽装甲車5台以上で完成砲台がある場合は再建1基分、4台以上で遠方採掘3台以上なら作業機1台分。両方に該当するときは多い方を確保します。距離100以上の鉱物担当がいない場合、軽装甲車4台以上でHP25％以下の砲台が2基ある場合、合計2基分を確保します。';
const queueStatus=document.createElement('span');controls.append(queueStatus);
const priorityPanel=document.createElement('div');priorityPanel.className='priorities';controls.append(priorityPanel);
const priorities=(['mineral','energy','rare'] as const).map((kind,i)=>{
 const label=['鉱物','エネルギー','希少鉱石'][i];
 const group=choices(label+'の採集優先度','scale-choices',['停止','低','中','高'].map((v,n)=>item(n,v,n?'bars'+(2*n-1):'stop')));
 group.value=String(economy.priorities[kind]);
 group.onchange=()=>economy.setPriority(kind,Number(group.value));
 priorityPanel.append(group);
 return {kind,group};
});
const productionList=choices('生産予約','row-choices queue',[],'予約なし');
controls.append(productionList);
const productionActions:HTMLButtonElement[]=[];let productionSignature='',productSignature='',siteSignature='',techSignature='';
let facilitiesChoice='',productionChoice='';
function cancelProduction(factory:number,id:number){
 const order=production.queues.get(factory)?.find(o=>o.id===id);
 if(!order||!confirmLoss(civilizations[civilization].units[order.kind]+' #'+id,'生産取消',order.progress))return;
 if(production.cancel(factory,id)){
  ui.message(order.progress>0?'生産を中止しました':order.reserved?'予約取消 ・ 鉱物を返還しました':'予約を取り消しました');
  refreshProduction();
 }
}
for(const [label,delta] of [['↑ 前へ',-1],['↓ 後へ',1],['予約取消',0]] as const){
 const button=document.createElement('button');button.textContent=label;productionActions.push(button);
 button.onclick=()=>{
  if(!productionList.value)return;
  const factory=Number(siteSelect.value),id=Number(productionList.value);
  if(delta){production.reorder(factory,id,delta);refreshProduction();}
  else cancelProduction(factory,id);
  button.blur();
 };
}
const cancelOrder=document.createElement('button');
cancelOrder.textContent='先頭生産取消';
cancelOrder.classList.add('danger');
cancelOrder.onclick=()=>{
 const factory=Number(siteSelect.value),first=production.queues.get(factory)?.[0];
 if(first)cancelProduction(factory,first.id);
 cancelOrder.blur();
};
function refreshProduction(){
 const id=Number(siteSelect.value),factory=construction.sites.get(id);
 const kind=factory?.complete&&(factory.kind==='factory'||factory.kind==='airfactory')?factory.kind:undefined;
 const q=production.queues.get(id)??[];
 const key=[civilization,id,kind,q.length>=20].join(':');
 if(key!==productSignature){
  productSignature=key;
  productSelect.render(kind?productItems(kind):[]);
  productSelect.disabled=q.length>=20;
  productSelect.caption.textContent=kind?buildingLabel(kind)+' #'+id+(q.length>=20?' ・ 予約上限20件':' ・ 押すと1体予約'):'生産ユニット';
 }
 const sig=id+':'+facilities.canProduce+':'+q.map(o=>o.id+':'+o.reserved+':'+Math.floor(o.progress*100)+':'+(o.progress>0)).join(',');
 if(sig!==productionSignature){
  productionSignature=sig;
  productionList.render(q.map((o,i)=>item(o.id,(i+1)+'. '+civilizations[civilization].units[o.kind]+' #'+o.id,o.kind,
    !o.reserved?'資源待ち':o.progress===0?'鉱物確保済み':Math.floor(o.progress*100)+'% ・ 取消時返還なし')));
  if(!productionList.value&&q.length)productionList.value=String(q[0].id);
  cancelOrder.disabled=!q.length;
  queueStatus.textContent=q.length?'生産予約 '+q.length+' / 20 件　'+(!q[0].reserved?'資源待ち':!facilities.canProduce?'供給待ち':civilizations[civilization].units[q[0].kind]+' '+Math.floor(q[0].progress*100)+'%'):'';
  syncQueueActions();
 }
}
function syncQueueActions(){
 const q=production.queues.get(Number(siteSelect.value))??[];
 const i=q.findIndex(o=>o.id===Number(productionList.value));
 productionActions.forEach((b,n)=>{
  const other=q[i+(n===0?-1:1)];
  b.disabled=i<0||n!==2&&(!other||other.progress>0||q[i].progress>0);
 });
}
productionList.onchange=syncQueueActions;
function syncSite(){
 const site=construction.sites.get(Number(siteSelect.value));
 powerPriority.disabled=!site?.complete||site.kind==='generator'||site.kind==='wall';
 powerPriority.value=powerPriority.disabled?'':String(facilities.priorities.get(site!.id)??2);
 removeButton.disabled=!site;
 removeButton.textContent=!site?'建築取消・解体':(site.complete?'解体':'建築取消')+'　'+buildingLabel(site.kind)+' #'+site.id;
 siteSelect.caption.textContent=site?'管理する施設　'+buildingLabel(site.kind)+' #'+site.id:'管理する施設';
 refreshProduction();
}
siteSelect.onchange=syncSite;
function refreshSites(){
 const productionView=siteSelect.parentElement===productionPage;
 const sites=[...construction.sites.values()].filter(s=>!productionView||s.kind==='factory'||s.kind==='airfactory');
 const signature=[productionView,civilization,...sites.map(s=>s.id+':'+s.complete)].join(',');
 if(signature!==siteSignature){
  siteSignature=signature;
  siteSelect.render(sites.map(s=>item(s.id,buildingLabel(s.kind)+' #'+s.id,s.kind,s.complete?'完成':'建設中')));
  siteSelect.lastElementChild!.textContent=productionView?'先に'+buildingLabel('factory')+'か'+buildingLabel('airfactory')+'を建築してください。':'建築から施設を配置してください。';
  if(productionView&&!siteSelect.value&&sites.length===1&&sites[0].complete)siteSelect.value=String(sites[0].id);
  syncSite();
 }
 for(const [id,mesh] of siteMeshes)if(!construction.sites.has(id)){scene.remove(mesh);disposeOwned(mesh);siteMeshes.delete(id);}
}
function refreshResearch(){
 const branch=researchSelect.value as Branch;
 const cost=research.cost(branch);
 const sig=[civilization,...Object.values(research.levels)].join(':');
 if(sig!==techSignature){techSignature=sig;researchSelect.render(researchItems());}
 const active=research.active;
 const reason=active?'研究中':!facilities.completed.some(s=>s.kind==='research')?buildingLabel('research')+'が必要です':economy.stock.mineral<cost?'鉱物が'+(cost-economy.stock.mineral)+'不足':'';
 researchButton.disabled=!!reason;
 researchCancel.disabled=!active;
 const status=active?research.profile(active.branch).label+'　'+Math.floor(active.progress*100)+'%':research.profile(branch).label+' Lv.'+research.levels[branch]+'　'+(reason||'研究可能');
 if(researchStatus.textContent!==status)researchStatus.textContent=status;
}
researchSelect.onchange=refreshResearch;
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
function cast(e:PointerEvent){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);}
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
const canvas=renderer.domElement;
const natureGuide=new NatureGuide(app,canvas,obstacles);
const marquee=document.createElement('div');marquee.style.cssText='position:fixed;display:none;pointer-events:none;border:1px solid #8be8b7;background:#75e2ae22;z-index:5';app.append(marquee);
let drag:{x:number,y:number,id:number}|null=null;
function refreshSelection(){for(const [id,g] of meshes)g.getObjectByName('selection')!.visible=selected.has(id);}
canvas.addEventListener('pointerdown',e=>{
 ui.open();
 if(command&&e.button===2){clearPlacement();return;}
 if(command&&e.button===0){
  const key=command;command='';cast(e);
  const hit=groundPoint(ray);
  if(!hit)return;
  const pos=hit;
  if(key==='移動'){issueMove([...selected],pos,e.shiftKey);return;}
  if(key==='採掘'){
   const d=depositAt(pos,deposits,fog);
   if(!d){
    const o=obstacleAt(pos,obstacles);
    ui.message(o&&fog.state(o.x,o.z)>0?o.name+'は障害物です。採掘できません':'採掘できる資源を選択してください');
    return;
   }
   issueMining(d,e.shiftKey);return;
  }
  const friendly=key==='修理';
  let obj:THREE.Object3D|null=ray.intersectObjects([...meshes.values()].filter(g=>g.visible&&(g.userData.team===1)===friendly),true)[0]?.object??null;
  while(obj&&obj.userData.entity===undefined)obj=obj.parent;
  const target=Number(obj?.userData.entity);
  if(!friendly){
   if(!obj){ui.message('敵を選択してください');return;}
   issueAttack(target,e.shiftKey);
   return;
  }
  const site=[...construction.sites.values()].find(v=>v.complete&&v.hp<v.maxHp&&Math.abs(v.position.x-pos.x)<=v.obstacle.halfX+.5&&Math.abs(v.position.z-pos.z)<=v.obstacle.halfZ+.5);
  const f=combat.fighters.get(target);
  if(!site&&(!f||f.hp>=f.maxHp)){ui.message('損傷した味方か施設を選択してください');return;}
  for(const id of selected)if(economy.jobs.has(id)&&(site||id!==target)){
   const goal=site?-site.id:target;
   if(e.shiftKey)orders.appendWork(id,'repair',goal);else{halt(id);repair.jobs.set(id,goal);}
  }
  return;
 }
 if(buildKind){if(e.button===2){wallStart=null;buildKind=null;buildSelect.value='';ghost.visible=false;return;}if(e.button===0){cast(e);const hit=groundPoint(ray);if(hit){if(buildKind==='wall'){wallStart={x:hit.x,z:hit.z};canvas.setPointerCapture(e.pointerId);return;}const site=construction.reserve(buildKind,{x:hit.x,z:hit.z},buildRotation);if(site){for(const id of selected){repair.release(id);construction.assign(site,id);}if(!site.workers.size){const id=[...economy.jobs.keys()].find(id=>![...construction.sites.values()].some(s=>s.workers.has(id)));if(id!==undefined)construction.assign(site,id);}buildStatus.textContent='建築予約完了';buildKind=null;buildSelect.value='';ghost.visible=false;}else buildStatus.textContent=economy.stock.mineral<buildings[buildKind].cost?'鉱物が不足しています':'建築できない場所です。別の場所を選択してください';}return;}}
 if(e.button===0){drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);}
 else if(e.button===2&&selected.size){
  cast(e);
  if(!patrolMode){
   const enemyHits=ray.intersectObjects([...meshes.values()].filter(g=>g.userData.team!==1&&g.visible),true);
   let enemy:THREE.Object3D|null=enemyHits[0]?.object??null;
   while(enemy&&enemy.userData.entity===undefined)enemy=enemy.parent;
   if(enemy){issueAttack(Number(enemy.userData.entity),e.shiftKey);return;}
  }
  const pos=groundPoint(ray);
  if(!pos)return;
  if(patrolMode){issueMove([...selected],pos,false,true);patrolMode=false;return;}
  const site=[...construction.sites.values()].find(s=>(!s.complete||(e.shiftKey&&s.hp<s.maxHp))&&Math.abs(s.position.x-pos.x)<s.obstacle.halfX&&Math.abs(s.position.z-pos.z)<s.obstacle.halfZ);
  const deposit=!site&&depositAt(pos,deposits,fog);
  const blocked=!site&&!deposit&&obstacleAt(pos,obstacles);
  if(blocked&&fog.state(blocked.x,blocked.z)>0&&[...selected].some(id=>economy.jobs.has(id)))
   ui.message(blocked.name+'は障害物です。採掘できません');
  if(deposit&&[...selected].some(id=>economy.jobs.has(id)))issueMining(deposit,e.shiftKey);
  const moving:number[]=[];
  for(const id of selected){
   if(economy.jobs.has(id)){
    if(deposit)continue;
    if(site){
     if(e.shiftKey)orders.appendWork(id,site.complete?'repair':'build',site.complete?-site.id:site.id);
     else{halt(id);construction.assign(site,id);}
     continue;
    }
   }
   moving.push(id);
  }
  if(moving.length)issueMove(moving,pos,e.shiftKey);
 }
});
canvas.addEventListener('pointermove',e=>{if(buildKind){cast(e);const hit=groundPoint(ray);ghost.visible=!!hit;if(hit){const p=construction.snap({x:hit.x,z:hit.z});ghost.scale.set(buildings[buildKind].half/2,1,buildings[buildKind].half/2);ghost.scale.set(buildings[buildKind].half/2,1,buildings[buildKind].half/2);ghost.position.set(p.x,1,p.z);ghost.material.color.set(construction.valid(buildKind,p)&&economy.stock.mineral>=buildings[buildKind].cost?0x75e2ae:0xe65e55);}return;}if(!drag||drag.id!==e.pointerId)return;const x=Math.min(drag.x,e.clientX),y=Math.min(drag.y,e.clientY),w=Math.abs(drag.x-e.clientX),h=Math.abs(drag.y-e.clientY);if(Math.hypot(w,h)>5){Object.assign(marquee.style,{display:'block',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});}});
canvas.addEventListener('pointerup',e=>{
 if(wallStart){const start=wallStart;wallStart=null;cast(e);const hit=groundPoint(ray);if(hit){const sites=construction.reserveWallLine(start,{x:hit.x,z:hit.z},buildRotation);if(sites.length){const workers=[...economy.jobs.keys()].filter(id=>![...construction.sites.values()].some(s=>s.workers.has(id)));workers.sort((a,b)=>Number(selected.has(b))-Number(selected.has(a)));workers.slice(0,sites.length).forEach((id,i)=>construction.assign(sites[i],id));buildStatus.textContent='防衛壁 '+sites.length+'区画予約';}else buildStatus.textContent='壁建築不可：場所または資源を確認';}return;}

 if(!drag||drag.id!==e.pointerId)return;
 const start=drag;drag=null;marquee.style.display='none';if(!e.shiftKey)selected.clear();
 if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>5){
 const r=canvas.getBoundingClientRect();for(const [id,g] of meshes){if(g.userData.team!==1)continue;const p=g.position.clone();p.y=0.8;p.project(camera);const x=r.left+(p.x+1)*r.width/2,y=r.top+(1-p.y)*r.height/2;if(p.z>=-1&&p.z<=1&&x>=Math.min(start.x,e.clientX)&&x<=Math.max(start.x,e.clientX)&&y>=Math.min(start.y,e.clientY)&&y<=Math.max(start.y,e.clientY))selected.add(id);}
 }else{cast(e);const hits=ray.intersectObjects([...meshes.values()],true).filter(h=>h.object.name!=='selection'&&h.object.parent?.name!=='hpBar');let obj:THREE.Object3D|null=hits[0]?.object??null;while(obj&&obj.userData.entity===undefined)obj=obj.parent;if(obj&&obj.userData.team===1){const id=Number(obj.userData.entity);if(e.shiftKey&&selected.has(id))selected.delete(id);else selected.add(id);}}
 refreshSelection();
});
canvas.addEventListener('pointercancel',()=>{wallStart=null;drag=null;marquee.style.display='none';});
const keys=new Set<string>();
window.addEventListener('keydown',e=>{if(e.isComposing||e.target instanceof HTMLInputElement||!started||app.querySelector('.wiki-panel:not([hidden]),.statistics-panel:not([hidden])'))return;if(e.code==='Space'&&e.target instanceof HTMLButtonElement)return;if(e.code==='KeyP'&&!e.repeat){e.preventDefault();togglePatrol();return;}if(/^Digit[0-9]$/.test(e.code)){e.preventDefault();const n=Number(e.code.slice(-1));if(e.ctrlKey){squads.assign(n,selected);refreshSquads();}else chooseSquad(n);return;}if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);}if(e.code==='Space'&&!e.repeat)speed=speed===0?1:0;});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();drag=null;marquee.style.display='none';});
function moveCamera(dt:number){if(drag)return;const t=Math.min(.05,Math.max(0,dt));yaw+=((keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0))*t*1.5;const x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),z=(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0);const n=Math.max(1,Math.hypot(x,z)),v=18*t/camera.zoom/n;focus.x=THREE.MathUtils.clamp(focus.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*v,-10000,10000);focus.z=THREE.MathUtils.clamp(focus.z+(-x*Math.sin(yaw)+z*Math.cos(yaw))*v,-10000,10000);terrain.refresh(focus.x,focus.z);updateCamera();}
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();camera.zoom=THREE.MathUtils.clamp(camera.zoom*Math.exp(-e.deltaY*.001),.4,3);camera.updateProjectionMatrix();},{passive:false});
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);const a=w/h;camera.left=-12*a;camera.right=12*a;camera.top=12;camera.bottom=-12;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();

let last=performance.now();document.addEventListener('visibilitychange',()=>{last=performance.now();clock.reset();});
function snapshotGame(){return structuredClone({openingLandmarks:obstacles.map(o=>o.kind),civilization,difficulty,commanderRanks:commanderSkills.ranks,abilityState:{remaining:activeAbilities.remaining,auto:activeAbilities.auto,overdrive:activeAbilities.overdrive},automationState:{componentTarget:automation.componentTarget,targets:automation.targets,conversion:automation.snapshotProgress()},equipmentTemplates:loadouts.templates,revivalQueue,notifications:{history:notifications.history,autoPause:notifications.autoPause},tutorial:{index:tutorial.index,skipped:tutorial.skipped,completed:tutorial.completed},achievements:{unlocked:achievements.unlocked,rank:achievements.rank,title:achievements.title},statistics:statistics.samples,nextEntityId:world.nextEntityId,nextSiteId:construction.nextSiteId,debugMode,seed:chunks.seed,elapsed:environment.elapsed,weatherEnabled:environment.enabled,stock:economy.stock,deposits,flying:world.flying,positions:world.positions,motions:world.motions,radii:world.radii,fighters:combat.fighters,stances:combat.stances,attackOrders:combat.orders,unitKinds:[...meshes].map(([id,g]):[number,string]=>[id,g.userData.kind]),sites:construction.sites,workers:economy.jobs,priorities:economy.priorities,powerPriorities:facilities.priorities,production:production.queues,rallies:production.rallies,research:{levels:research.levels,active:research.active},individuals:progression.individuals,sharedGrowth:progression.shared,loadouts:loadouts.installed,squads:squads.groups,orders:orders.queues,explored:fog.explored,generatedChunks,ruins:ruins.sites,warSeconds:enemyCivilizations.warSeconds,enemyBases:enemyCivilizations.bases,baseNames,headquarters:siege.headquarters,raids:{wave:raids.wave,remaining:raids.remaining,pending:raids.pending},remains:recovery.remains,retreat:retreat.jobs,scouts:scouting.scouts,bosses:bosses.bosses,camera:{x:focus.x,z:focus.z,yaw,zoom:camera.zoom},speed,fallen});}
function replaceMap<K,V>(target:Map<K,V>,source:Map<K,V>){target.clear();for(const [k,v] of source)target.set(k,v);}
function restoreOpening(p:ReturnType<typeof snapshotGame>){
 const legacy=p.openingLandmarks===undefined;
 const sites=[...p.sites.values()].map(s=>s.obstacle);
 const active=legacy?legacyLandmarks(sites,p.deposits,p.positions,p.radii,p.motions)
  :landmarks.filter(o=>p.openingLandmarks.includes(o.kind));
 for(const o of obstacles)world.removeObstacle(o);
 obstacles.splice(0,obstacles.length,...active);
 for(const {o,model} of terrainObjects){
  model.visible=obstacles.includes(o);
  if(model.visible)world.addObstacle(o);
 }
 if(legacy){
  const known=[-1,0].flatMap(x=>[-1,0].filter(z=>p.generatedChunks.has(x+','+z)).map(z=>chunks.generate(x,z)));
  expandLegacyDeposits(p.deposits,sites,known);
 }
 for(const [id,kind] of p.unitKinds)if(kind!=='enemyHQ')p.radii.set(id,stats[kind as Kind].radius);
}
function restoreGame(p:ReturnType<typeof snapshotGame>){if(!validSnapshot(p)||p.seed!==chunks.seed||!['machine','organic','crystal'].includes(p.civilization??'machine'))throw Error('Invalid snapshot');p=structuredClone(p);replaceMap(enemyCivilizations.bases,p.enemyBases);enemyCivilizations.restoreFactions(p.fighters);enemyCivilizations.restoreWarSeconds(p.warSeconds);civilization=p.civilization??'machine';difficulty=restoreDifficulty(p.difficulty);raids.frequency=difficulty.raids;enemyCivilizations.difficulty=difficulty.economy;syncDifficultyUI();production.organic=civilization==='organic';production.crystal=civilization==='crystal';automation.resetProgress();research.organic=civilization==='organic';research.crystal=civilization==='crystal';commanderSkills.organic=civilization==='organic';activeAbilities.organic=civilization==='organic';activeAbilities.crystal=civilization==='crystal';commanderSkills.crystal=civilization==='crystal';scene.remove(hq);disposeOwned(hq);hq=civilization==='crystal'?crystalFacilityModels.headquarters():civilization==='organic'?organicHeadquarters():headquarters();hq.position.set(0,0,8);scene.add(hq);for(const g of meshes.values()){scene.remove(g);disposeOwned(g);}for(const g of wrecks){scene.remove(g);disposeOwned(g);}wrecks.length=0;wreckById.clear();for(const g of siteMeshes.values()){scene.remove(g);disposeOwned(g);}siteMeshes.clear();meshes.clear();supportDrones.units.clear();growthBase.clear();selected.clear();combat.fighters.clear();economy.jobs.clear();progression.individuals.clear();progression.shared.clear();loadouts.installed.clear();restoreOpening(p);world.restore(p.positions,p.motions,p.radii,p.nextEntityId);world.flying.clear();for(const id of restoredFlight(civilization,p.unitKinds,p.fighters))world.flying.add(id);construction.restore(p.sites,p.nextSiteId);if(p.openingLandmarks===undefined)world.replanBlockedRoutes();automation.restoreProgress(p.automationState?.conversion);for(const [id,kind] of p.unitKinds){const pos=world.positions.get(id),f=p.fighters.get(id);if(!pos||!f)continue;if(kind==='enemyHQ'){const g=enemyHQModel(f.team);g.position.set(pos.x,0,pos.z);Object.assign(g.userData,{entity:id,team:f.team,kind,label:enemyLabel(f.team),scale:1,wheels:[]});const ring=new THREE.Group();ring.name='selection';g.add(ring);const hp=new THREE.Group();hp.name='hpBar';hp.position.y=5;const fill=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.15),new THREE.MeshBasicMaterial({color:0xe87562}));fill.userData.ownedGeometry=true;fill.userData.ownedMaterial=true;hp.add(fill);g.add(hp);g.userData.hpBar=hp;g.userData.hpFill=fill;scene.add(g);meshes.set(id,g);}else spawnUnit({kind:kind as Kind,x:pos.x,z:pos.z,team:f.team},id);}replaceMap(combat.fighters,p.fighters);for(const [id,kind] of p.unitKinds){const f=combat.fighters.get(id);if(!f)continue;const profile=unitProfile(civilization,kind as Kind,f.team);if(civilization==='crystal'&&profile)f.shield=restoreShield(profile.maxHp,f.shield);else delete f.shield;}replaceMap(combat.stances,p.stances);replaceMap(combat.orders,p.attackOrders);replaceMap(economy.jobs,p.workers);Object.assign(economy.stock,p.stock);Object.assign(economy.priorities,p.priorities);replaceMap(facilities.priorities,p.powerPriorities);production.restoreQueues(p.production);replaceMap(production.rallies,p.rallies??new Map());Object.assign(research.levels,p.research.levels);research.active=p.research.active;replaceMap(progression.individuals,p.individuals);if(p.sharedGrowth)replaceMap(progression.shared,p.sharedGrowth);for(const u of progression.individuals.values())if(!progression.shared.has(u.kind))progression.shared.set(u.kind,{level:1,xp:0});replaceMap(loadouts.installed,p.loadouts);commanderSkills.reset();for(const k of Object.keys(skills) as Skill[]){const n=p.commanderRanks?.[k];if(Number.isInteger(n)&&n>=0&&n<=10)commanderSkills.ranks[k]=n;}for(const k of Object.keys(abilities) as Ability[]){const n=p.abilityState?.remaining?.[k];activeAbilities.remaining[k]=Number.isFinite(n)?Math.max(0,Math.min(activeAbilities.profile(k).cooldown,n)):0;activeAbilities.auto[k]=p.abilityState?.auto?.[k]===true;}activeAbilities.overdrive=Math.max(0,Math.min(activeAbilities.profile('overdrive').duration,Number(p.abilityState?.overdrive)||0));automation.componentTarget=Math.max(0,Math.min(10000,Number(p.automationState?.componentTarget)||0));for(const k of Object.keys(products) as Product[])automation.targets[k]=Math.max(0,Math.min(10000,Math.floor(Number(p.automationState?.targets?.[k])||0)));replaceMap(loadouts.templates,p.equipmentTemplates??new Map());replaceMap(revivalQueue,p.revivalQueue??new Map());replaceMap(squads.groups,p.squads);replaceMap(orders.queues,p.orders);fog.explored.clear();for(const k of p.explored)fog.explored.add(k);generatedChunks.clear();for(const k of p.generatedChunks)generatedChunks.add(k);for(const g of resourceMeshes.values())scene.remove(g);resourceMeshes.clear();deposits.splice(0,deposits.length,...p.deposits);nextDeposit=Math.max(3,...deposits.map(d=>d.id))+1;for(const d of deposits)addResourceMesh(d);replaceMap(ruins.sites,p.ruins);spawnedGuardians.clear();for(const r of ruins.sites.values())if(r.guardians.length||r.secured)spawnedGuardians.add(r.key);replaceMap(baseNames,p.baseNames);noticedSites.clear();for(const site of facilities.completed)noticedSites.add(site.id);noticedRuins.clear();for(const r of ruins.sites.values())if(r.discovered)noticedRuins.add(r.key);const raidState=readRaidState(p.raids)!;lastWave=raidState.wave;lastResearch=Object.values(p.research.levels).reduce((a,b)=>a+b,0);Object.assign(siege.headquarters,p.headquarters);Object.assign(raids,raidState);replaceMap(recovery.remains,p.remains);replaceMap(retreat.jobs,p.retreat);replaceMap(scouting.scouts,p.scouts);replaceMap(bosses.bosses,p.bosses);if(p.notifications){notifications.restore(p.notifications.history);notifications.autoPause=p.notifications.autoPause;}if(p.tutorial){tutorial.index=p.tutorial.index;tutorial.skipped=p.tutorial.skipped;tutorial.completed.clear();for(const k of p.tutorial.completed)tutorial.completed.add(k);}if(p.achievements){achievements.unlocked.clear();for(const id of p.achievements.unlocked)achievements.unlocked.add(id);achievements.rank=p.achievements.rank;achievements.title=p.achievements.title;}statistics.restore(p.statistics??[]);environment.elapsed=p.elapsed;environment.enabled=p.weatherEnabled;focus.set(p.camera.x,0,p.camera.z);yaw=p.camera.yaw;camera.zoom=p.camera.zoom;camera.updateProjectionMatrix();terrain.refresh(focus.x,focus.z);updateCamera();fallen=canRebuild(siege.headquarters.hp,combat.fighters.values());speed=0;facilities.sync();}
const debugPanel=document.createElement('section');debugPanel.className='debug-panel';debugPanel.hidden=true;app.append(debugPanel);const debugInfo=document.createElement('p');debugPanel.append(debugInfo);function debugAction(label:string,action:()=>void){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{if(debugMode)action();b.blur();};debugPanel.append(b);}debugAction('全資源 +10000',()=>{for(const k of ['mineral','energy','rare','components'] as const)economy.stock[k]+=10000;});for(const kind of ['worker','light','heavy','scout','walker','artillery','aircraft','drone'] as Kind[])debugAction(stats[kind].label+' 生成',()=>{const r=stats[kind].radius;for(let i=0;i<32;i++){const a=i*Math.PI/8,d=8+Math.floor(i/8)*5,x=focus.x+Math.cos(a)*d,z=focus.z+Math.sin(a)*d;if(!world.clear({x,z},r)||[...world.positions].some(([id,p])=>Math.hypot(p.x-x,p.z-z)<r+world.radii.get(id)!))continue;spawnUnit({kind,x,z});break;}});debugAction('研究Lv.+1',()=>{for(const k of Object.keys(research.levels) as Branch[])research.levels[k]++;});debugAction('建築即完成',()=>{for(const s of construction.sites.values())if(!s.complete){s.progress=1;s.complete=true;for(const id of s.workers)economy.resume(id);s.workers.clear();}});debugAction('襲撃開始',()=>{raids.remaining=0;});debugAction('周辺探索',()=>{for(let z=-20;z<=20;z++)for(let x=-20;x<=20;x++)fog.explored.add(fog.key(focus.x+x*fog.size,focus.z+z*fog.size));});debugAction('味方全回復',()=>{for(const f of combat.fighters.values())if(f.team===1)f.hp=f.maxHp;});let fps=0;function refreshDebug(dt:number){if(!debugMode)return;fps=fps*.9+(dt>0?1/dt:0)*.1;debugInfo.textContent='DEBUG ｜ FPS '+Math.round(fps)+' ｜ 機体 '+world.positions.size+' ｜ Draw '+renderer.info.render.calls+' ｜ Tri '+renderer.info.render.triangles+' ｜ Geometry '+renderer.info.memory.geometries;}
const saveStatus=document.createElement('span');saveStatus.textContent='保存準備中';controls.append(saveStatus);const rebuildButton=document.createElement('button');rebuildButton.textContent='文明を緊急再建';rebuildButton.hidden=true;controls.append(rebuildButton);rebuildButton.onclick=()=>{if(!started||!canRebuild(siege.headquarters.hp,combat.fighters.values()))return;const p=rebuildPosition(world,siege.headquarters.position,stats.worker.radius);if(!p){saveStatus.textContent='再建可能な空き地点がありません';return;}spawnUnit({kind:'worker',...p});siege.headquarters.hp=siege.headquarters.maxHp;siege.shots.clear();emergencyStock(economy.stock);for(const id of raiderIds(combat.fighters,ruins.sites.values())){
 combat.withdraw(id);
 const model=meshes.get(id);
 if(model){scene.remove(model);disposeOwned(model);meshes.delete(id);}
 growthBase.delete(id);
}
raids.resetAfterRebuild();fallen=false;speed=0;clock.reset();facilities.sync();rebuildButton.hidden=true;void autosave?.step(30);};const saveStore=new SaveStore<ReturnType<typeof snapshotGame>>();let autosave:Autosave<ReturnType<typeof snapshotGame>>|undefined;let started=false;let debugMode=false;const titleScreen=document.createElement('section');titleScreen.className='title-screen';titleScreen.innerHTML='<h1>RTSgame</h1><p>Ver.0.9 開発版</p>';const civilizationSelect=choices('文明選択','civilizations',Object.entries(civilizations).map(([key,def])=>({
 ...item(key,def.label,key,def.specialResource+(key==='crystal'?' ・ 試験版':'')),disabled:!def.available
})));
const debugStart=document.createElement('button');debugStart.textContent='開発者モード';const newGame=document.createElement('button');newGame.textContent='はじめから';const slotList=choices('オートセーブ','row-choices saves',[],'保存された文明はありません。');const continueGame=document.createElement('button');continueGame.textContent='続きから';const titleStatus=document.createElement('p');const exportButton=document.createElement('button');exportButton.textContent='セーブを書き出す';const importButton=document.createElement('button');importButton.textContent='セーブを読み込む';const fileInput=document.createElement('input');fileInput.type='file';fileInput.accept='.json,.gz';fileInput.hidden=true;titleScreen.append(civilizationSelect,newGame,slotList,continueGame,exportButton,importButton,debugStart,fileInput,titleStatus);debugStart.onclick=()=>{debugMode=true;begin('debug-'+crypto.randomUUID());debugPanel.hidden=false;};exportButton.onclick=async()=>{try{const r=await saveStore.readValidated(slotList.value,p=>validSnapshot(p)&&(p as ReturnType<typeof snapshotGame>).seed===chunks.seed&&!(p as ReturnType<typeof snapshotGame>).debugMode);if(!r)throw Error('No save');const {blob,extension}=await exportSave(r.record.payload);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='RTSgame-save'+extension;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{titleStatus.textContent='書き出し失敗';}};importButton.onclick=()=>fileInput.click();fileInput.onchange=async()=>{const file=fileInput.files?.[0];if(!file)return;try{const payload=await importSave(file,validSnapshot) as ReturnType<typeof snapshotGame>;if(payload.debugMode)throw Error('Debug saves cannot enter normal slots');await saveStore.write('移行文明-'+crypto.randomUUID(),payload);await refreshSlots();titleStatus.textContent='新しい保存枠に読み込みました';}catch{titleStatus.textContent='無効なセーブファイルです';}finally{fileInput.value='';}};app.append(titleScreen);function begin(slot:string){
 rebuildToggle.checked=automation.rebuild.enabled;
 for(const [key,field] of targetFields)field.value=String(key==='components'?automation.componentTarget:automation.targets[key]);
 updateReserveLabel();
 controls.querySelector('.civilization-heading')!.textContent=civilizations[civilization].label+' ｜ 開発試作';buildSelect.render(buildItems());refreshShortcuts();
 gearKind.render(gearItems());showGear();refreshSquads();
 for(const {kind,group} of priorities)group.value=String(economy.priorities[kind]);
 retrofit.textContent='選択ユニットを改装';
 baseSignature='';
 refreshResearch();
 for(const l of Array.from(targets.querySelectorAll('label'))){const node=l.firstChild;if(node?.nodeType===3){const raw=node.textContent??'';if(raw.includes('電子部品'))node.textContent=civilizations[civilization].specialResource+'目標 ';else for(const k of Object.keys(products) as Product[])if(raw===products[k].label+'目標 ')node.textContent=civilizations[civilization].units[k]+'目標 ';}}siteSignature='';refreshSites();statsMetric.render(metricItems());
 autosave=new Autosave(saveStore,slot,snapshotGame,e=>{saveStatus.textContent=e?'保存失敗':'保存 '+new Date().toLocaleTimeString('ja-JP');});started=true;clock.reset();titleScreen.remove();for(const el of Array.from(app.children))if(el instanceof HTMLElement)el.inert=false;updateFog(1);}async function refreshSlots(){try{const slots=(await saveStore.list()).filter(s=>s.slot!=='prototype-capture'&&!s.slot.startsWith('debug-')).sort((a,b)=>b.savedAt-a.savedAt);slotList.render(slots.map(s=>item(s.slot,s.slot.replace(/-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i,''),'slot',new Date(s.savedAt).toLocaleString('ja-JP')+' ・ '+s.slot.slice(-6))));
 if(!slotList.value&&slots.length)slotList.value=slots[0].slot;
 exportButton.disabled=!slots.length;
 continueGame.disabled=!slots.length;}catch{titleStatus.textContent='保存領域を読み込めません';continueGame.disabled=true;}}continueGame.disabled=true;exportButton.disabled=true;void refreshSlots();newGame.onclick=async()=>{newGame.disabled=true;continueGame.disabled=true;try{const name=prompt('文明名',civilizations[civilizationSelect.value as Civilization].label)?.trim();if(!name){newGame.disabled=false;void refreshSlots();return;}const slot=name.slice(0,40)+'-'+crypto.randomUUID();const initial=snapshotGame();initial.civilization=civilizationSelect.value as Civilization;if(initial.civilization!=='machine'){for(const [id,kind] of initial.unitKinds){const f=initial.fighters.get(id),m=initial.motions.get(id),p=unitProfile(initial.civilization,kind as Kind,f?.team??2);if(f?.team===1&&p){Object.assign(f,{hp:p.maxHp,maxHp:p.maxHp,damage:p.damage,range:p.range,cooldown:p.cooldown});if(m)m.speed=p.speed;}}}restoreGame(initial);camera.zoom=.68;camera.updateProjectionMatrix();await saveStore.write(slot,snapshotGame());begin(slot);}catch{titleStatus.textContent='新規セーブ作成失敗';newGame.disabled=false;void refreshSlots();}};continueGame.onclick=async()=>{newGame.disabled=true;continueGame.disabled=true;try{const result=await saveStore.readValidated(slotList.value,validSnapshot);if(!result||result.record.payload.debugMode)throw Error('No valid normal save');restoreGame(result.record.payload);begin(result.record.slot);if(result.recovered)saveStatus.textContent='破損データから自動復旧';}catch{titleStatus.textContent='復元に失敗しました。データ保護のため再読み込みしてください。';}};
let command='',lastHud=-Infinity;
function togglePatrol(){const enable=!patrolMode;clearPlacement();patrolMode=enable;}
function clearPlacement(){
 command='';patrolMode=false;wallStart=null;buildKind=null;buildSelect.value='';ghost.visible=false;
}
function halt(id:number){
 orders.clear(id);scouting.cancel(id);retreat.cancel(id);recoveryJobs.delete(id);ruinJobs.delete(id);
 gatherOnce.delete(id);combat.clearOrder(id);repair.release(id);construction.release(id);economy.manual(id);
 const motion=world.motions.get(id);if(motion){motion.target=null;motion.path=[];}
}
function issueMove(ids:number[],point:{x:number;z:number},queued:boolean,patrol=false){
 const slots=distribute(world,ids,point);
 let accepted=0;
 world.withObstacleGrid(()=>{
  for(const [id,p] of slots){
   if(queued){if(orders.append(id,p))accepted++;continue;}
   if(patrol){halt(id);if(orders.patrol(id,p))accepted++;continue;}
   const path=world.planMove(id,p,ids.length===1);
   if(!path)continue;
   halt(id);
   const m=world.motions.get(id)!;
   m.target=p;m.path=path;accepted++;
  }
 });
 if(accepted)tutorial.observe('move');
 if(!queued&&!patrol&&ids.length===1){
  const id=ids[0],goal=slots.get(id);
  // A blocked replacement click must not leave the old route running.
  if(!accepted){
   halt(id);
   ui.message(goal?'経路が見つからないため停止しました':'これ以上近づけないため停止しました');
   return;
  }
  if(goal&&Math.hypot(goal.x-point.x,goal.z-point.z)>.01){
   const landmark=economy.jobs.has(id)&&obstacleAt(point,obstacles);
   ui.message(landmark&&fog.state(landmark.x,landmark.z)>0
    ?landmark.name+'は障害物です。採掘できないため手前まで移動します'
    :'指定地点に入れないため、手前まで移動します');
  }
 }
 if(accepted<ids.length)ui.message((ids.length-accepted)+'体に'+(queued?'移動を予約できません':'移動先を確保できません'));
}
function issueAttack(target:number,queued:boolean){
 let capable=0;
 for(const id of selected){
  if(!combat.canAttack(id,target))continue;
  if(queued){if(orders.appendAttack(id,target))capable++;}
  else{halt(id);combat.attack(id,target);capable++;}
 }
 if(!capable)ui.message('この敵を攻撃できる機体を選択してください');
}
function issueMining(d:typeof deposits[number],queued:boolean){
 const owner=enemyCivilizations.mineralOwner(d);
 if(owner||!economy.canMine(d)||(!d.renewable&&d.remaining<=0)){
  if(owner&&fog.state(d.position.x,d.position.z)===2)
   notify('mine-'+d.id,enemyLabel(enemyCivilizations.factionId(owner.key))+'が鉱床を支配中','info',d.position);
  ui.message(owner&&fog.state(d.position.x,d.position.z)===2?'敵勢力が占領中です':'採掘できる資源を選択してください');return;
 }
 let workers=0;
 for(const id of selected)if(economy.jobs.has(id)){
  workers++;
  if(queued)orders.appendWork(id,'gather',d.id);else{halt(id);economy.assign(id,d.id);}
 }
 if(!workers)ui.message('作業機を選択してください');
}
function runAction(key:string){
 clearPlacement();
 if(key==='作業機'){
  const id=[...economy.jobs].find(([i,j])=>!j.auto&&!world.motions.get(i)?.target&&!repair.jobs.has(i)&&!Array.from(construction.sites.values()).some(s=>s.workers.has(i)))?.[0]??economy.jobs.keys().next().value;
  if(id===undefined){ui.message('作業機がありません');return;}
  selected.clear();selected.add(id);refreshSelection();
  const p=world.positions.get(id);if(p){focus.x=p.x;focus.z=p.z;updateCamera();}
 }else if(key==='自動作業'){
  for(const id of selected)if(economy.jobs.has(id)){halt(id);economy.resume(id);}
 }else if(key==='停止'){for(const id of selected)halt(id);}
 else if(key==='巡回'){patrolMode=true;}
 else if(key==='偵察'){scoutButton.click();}
 else if(['攻撃','移動','修理','採掘'].includes(key))command=key;
}


rebuildButton.className='emergency';app.append(rebuildButton);
const ui=createHud(app,controls,{
 '拠点':[basePanel,facilityStatus,jobStatus,weatherButton,priorityPanel,repairButton],
 '建築':[buildSelect,buildStatus],
 '施設':[siteSelect,gateButton,powerPriority,sitePower,upgradeButton,rallyButton,rallyClear,removeButton],
 '生産':[productSelect,queueStatus,productionList,...productionActions,cancelOrder,recoveryPanel],
 '自動生産':[targets],
 '研究':[researchPanel,gearPanel],
 '司令官':[skillPanel],
 '部隊':[squadPanel,orderPanel],
 '戦術':[stanceSelect,scoutRadius,scoutButton,scoutStatus,retreatSelect,retreatStatus,autoButton],
 '探索':[ruinSelect,bossRetry,investigate],
 '詳細':[hud,stock,controls.querySelector<HTMLElement>('.civilization-heading')!],
 'メニュー':[tutorialRestart,wikiButton,noticeButton,statsButton,achievementButton,achievementNotice,saveStatus,qualitySelect,qualityStatus,audioButton,volume,difficultySelect]
},runAction);
// Shortcuts enter the same placement mode as the full palette, including
// rotation, wall dragging, affordability checks and automatic worker selection.
const quickKinds:BuildingKind[]=['generator','supply','factory','research','wall','turret'];
const quickButtons=new Map<BuildingKind,HTMLButtonElement>();
function refreshShortcuts(){
 for(const k of quickKinds){
  const source=buildSelect.buttons.get(k)!;
  let b=quickButtons.get(k);
  if(!b){
   b=document.createElement('button');
   b.type='button';b.dataset.build=k;
   b.innerHTML=commandArt(k)+'<span></span><small></small>';
   b.onclick=e=>{
    if(e.detail)(e.currentTarget as HTMLButtonElement).blur();
    clearPlacement();
    source.click();
   };
   quickButtons.set(k,b);
   ui.shortcuts.append(b);
  }
  const name=buildingLabel(k);
  b.querySelector('span')!.textContent=name;
  b.toggleAttribute('data-long',name.length>6);
  if(name.length>5)b.dataset.short=compactBuildNames[k];
  else delete b.dataset.short;
  b.title='建築 ｜ '+source.title;
  b.dataset.missing='';
  updateBuildCost(k,b);
 }
}
refreshShortcuts();
function updateBuildCost(k:BuildingKind,b:HTMLButtonElement){
 const missing=Math.max(0,buildings[k].cost-economy.stock.mineral);
 if(b.dataset.missing===String(missing))return;
 b.dataset.missing=String(missing);
 b.classList.toggle('short',missing>0);
 b.setAttribute('aria-label',b.title+(missing?' ・ 鉱物が'+missing+'不足':''));
 if(b.dataset.build)b.querySelector('small')!.textContent='鉱物'+buildings[k].cost+'  '+(missing?'あと'+missing:buildings[k].seconds+'秒');
}
for(const el of Array.from(app.children))if(el instanceof HTMLElement&&el!==titleScreen)el.inert=true;
const facilitiesPage=siteSelect.parentElement!,productionPage=productSelect.parentElement!;
function placeSelector(){
 const parent=productionPage.hidden?facilitiesPage:productionPage;
 if(siteSelect.parentElement!==parent){
  // Remember the selected non-factory building when checking the production queue.
  const previous=siteSelect.value;
  if(parent===productionPage)facilitiesChoice=previous;
  else productionChoice=previous;
  parent.prepend(siteSelect);
  refreshSites();
  const saved=parent===productionPage?productionChoice:facilitiesChoice;
  if(saved&&siteSelect.buttons.has(saved)&&(!previous||!siteSelect.buttons.has(previous)||
     (parent===facilitiesPage&&construction.sites.get(Number(saved))?.kind!=='factory'&&construction.sites.get(Number(saved))?.kind!=='airfactory'))){
   siteSelect.value=saved;
  }
  syncSite();
 }
}
new MutationObserver(placeSelector).observe(productionPage,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('click',e=>{
 if(e.target instanceof Element&&e.target.closest('.tabs,.nav,.hq,.identity'))clearPlacement();
});
new MutationObserver(()=>{if(buildStatus.textContent)ui.message(buildStatus.textContent);}).observe(buildStatus,{childList:true});
tutorialRestart.addEventListener('click',()=>ui.open());
for(const [trigger,panel,name] of [[wikiButton,wikiPanel,'Wiki・図鑑'],[statsButton,statsPanel,'文明統計'],[noticeButton,noticeHistory,'通知履歴'],[achievementButton,achievementPanel,'実績']] as const){
 panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',name);
 let returnPage='';
 trigger.addEventListener('click',()=>{returnPage=controls.dataset.page??'メニュー';ui.open();});
 new MutationObserver(()=>{
  for(const el of Array.from(app.children))if(el instanceof HTMLElement&&el!==panel)el.inert=!panel.hidden;
  if(!panel.hidden)panel.querySelector('button')?.focus();
  else if(returnPage){ui.open(returnPage);trigger.focus();}
 }).observe(panel,{attributes:true,attributeFilter:['hidden']});
}
window.addEventListener('keydown',e=>{
 if(e.isComposing)return;
 const panel=app.querySelector<HTMLElement>('[role=dialog]:not([hidden])');
 if(panel){
  if(e.key==='Escape'){e.preventDefault();panel.hidden=true;}
  if(e.key==='Tab'){
   const buttons=panel.querySelectorAll<HTMLElement>('button:enabled,input:enabled');
   const first=buttons[0],last=buttons[buttons.length-1];
   if(!panel.contains(document.activeElement)){e.preventDefault();(e.shiftKey?last:first)?.focus();}
   else if(e.shiftKey&&e.target===first){e.preventDefault();last?.focus();}
   else if(!e.shiftKey&&e.target===last){e.preventDefault();first?.focus();}
  }
  return;
 }
 if(e.key==='Escape'){clearPlacement();ui.open();if(e.target instanceof HTMLElement)e.target.blur();}
 if(buildKind&&e.code==='KeyR'&&!(e.target instanceof HTMLInputElement))rotateBuild.click();
});
function refreshHud(now:number){
 if(now-lastHud<100)return;
 lastHud=now;
 if(!controls.hidden){
  if(controls.dataset.page==='戦術')syncStance();
  if(controls.dataset.page==='研究')refreshResearch();
  const ruin=ruins.sites.get(ruinSelect.value);
  bossRetry.disabled=!ruin?.complete||!ruin.secured||!ruin.victories||ruin.retry>0;
  investigate.disabled=!ruin?.secured||ruin.complete||![...selected].some(i=>economy.jobs.has(i));
  reviveButton.disabled=!recoveredSelect.value||revivalQueue.has(Number(recoveredSelect.value));
  if(controls.dataset.page==='建築')for(const k of buildOrder)updateBuildCost(k,buildSelect.buttons.get(k)!);
 }
 for(const [kind,b] of quickButtons){
  updateBuildCost(kind,b);
  const pressed=String(kind===buildKind);
  if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
 }
 const id=selected.values().next().value,base=siege.headquarters;
 const job=id===undefined?undefined:economy.jobs.get(id);
 let hp=0,max=0,workers=0,inTransit=0,queued=0;
 for(const i of selected){
  const f=combat.fighters.get(i);if(f){hp+=f.hp;max+=f.maxHp;}
  if(economy.jobs.has(i))workers++;
  if(world.motions.get(i)?.target)inTransit++;
  queued+=orders.queues.get(i)?.length??0;
 }
 const mode=!selected.size?'base':!workers?'army':workers===selected.size?'worker':'mixed';
 const time=Math.max(0,Math.ceil(raids.remaining/raids.frequency));
 let visibleRaiders=0;
 for(const i of raiderIds(combat.fighters,ruins.sites.values())){
  const pos=world.positions.get(i);
  if(pos&&fog.state(pos.x,pos.z)===2)visibleRaiders++;
 }
 const countdown='第'+(raids.wave+1)+'波まで '+String(Math.floor(time/60)).padStart(2,'0')+':'+String(time%60).padStart(2,'0');
 const wave=raids.pending.length?'第'+raids.wave+'波 襲撃中':(visibleRaiders?'敵 '+visibleRaiders+'体 視認　':'')+countdown;
 const title=id===undefined?headquartersNames[civilization]:selected.size>1?selected.size+'体を選択':meshes.get(id)?.userData.label||'ユニット';
 const moving=id!==undefined&&world.motions.get(id)?.target;
 const building=id!==undefined&&job&&Array.from(construction.sites.values()).some(site=>site.workers.has(id));
 const status=selected.size>1?(inTransit?'移動中 '+inTransit+' / '+selected.size+'体':'作業機 '+workers+' ・ 戦闘 '+(selected.size-workers)):id===undefined?'作業機 '+economy.jobs.size+'台 ・ 第'+raids.wave+'波':building?'建築中':repair.jobs.has(id)?'修理中':job?.auto?({idle:'自動作業',travel:'採掘へ移動',gather:'採掘中',return:'運搬中'})[job.phase]:moving?'移動中':combat.orders.has(id)?'攻撃中':'待機中';
 const prompt=buildKind?buildingLabel(buildKind)+'　'+(buildKind==='wall'?'ドラッグで連続配置':'左クリックで配置')+' ・ R 回転 '+buildRotation*90+'° ・ 右クリックで取消':patrolMode?'右クリックで巡回地点を指定':command?command+'　対象を左クリック・Esc 取消':speed===0&&!fallen?'一時停止中　Space または 1× で再開':'';
 const s=economy.stock;
 let facts:[string,string][];
 if(id===undefined){
  let pending=0;
  for(const q of production.queues.values())pending+=q.length;
  const complete=facilities.completed.length;
  facts=[['完成施設',complete+'棟'],['建築中',construction.sites.size-complete+'棟'],
    ['生産予約',pending+'件'],['電力効率',Math.round(facilities.efficiency*100)+'%']];
 }else if(selected.size>1){
  facts=[['作業機',workers+'体'],['戦闘機体',selected.size-workers+'体'],['移動中',inTransit+'体'],['行動予約',queued+'件']];
 }else{
  const f=combat.fighters.get(id);
  const cargo={mineral:'鉱物',energy:'エネルギー',rare:'希少鉱石',components:civilizations[civilization].specialResource};
  const deposit=job?.deposit!=null?economy.deposits.find(d=>d.id===job.deposit):undefined;
  facts=[['個体Lv.',String(progression.individuals.get(id)?.level??1)],['行動予約',queued+'件'],
   job?['採集先',deposit?cargo[deposit.kind]:'なし']:['攻撃力',String(Math.round(f?.damage??0))],
   job?['積荷',job.cargo?cargo[job.kind]+' '+job.cargo:'なし']:['射程',(f?.range??0)+' m']];
 }
 ui.update([s.mineral,s.energy,s.rare,s.components,facilities.powerDemand+'/'+facilities.powerSupply,facilities.population+'/'+facilities.populationCap],civilizations[civilization].specialResource,headquartersNames[civilization],Math.ceil(base.hp),base.maxHp,wave,mode,title,status,Math.ceil(max?hp:base.hp),max||base.maxHp,prompt,command||(buildKind?'建築':patrolMode?'巡回':job?.phase==='gather'?'採掘':''),facts);
}

renderer.setAnimationLoop(now=>{const dt=(now-last)/1000;last=now;if(!document.hidden&&started){fallen=canRebuild(siege.headquarters.hp,combat.fighters.values());rebuildButton.hidden=!fallen;if(fallen)speed=0;void autosave?.step(dt);moveCamera(dt);clock.advance(dt,fallen?0:speed,t=>{environment.step(t);stepNotices(t);stepAchievements(t);statistics.record({time:environment.elapsed,...economy.stock,population:facilities.population,kills:[...progression.individuals.values()].reduce((n,u)=>n+u.history.kills,0),research:Object.values(research.levels).reduce((a,b)=>a+b,0)});world.step(t);updateFog(t);discoverResources();stepRuins(t);orders.step();economy.step(t);for(const [id,g] of gatherOnce){const j=economy.jobs.get(id);if(!j){gatherOnce.delete(id);continue;}if(j.cargo>0)g.delivered=true;if((g.delivered&&j.cargo===0)||(!j.cargo&&j.deposit!==g.deposit)){gatherOnce.delete(id);economy.manual(id);const m=world.motions.get(id);if(m){m.target=null;m.path=[];}}}construction.step(t);facilities.sync();production.step(t);reinforcement.step(t);automation.step(t);escort.step(t);defense.step(t);combat.step(t);bosses.step(t);siege.step(t);repair.step(t);supportDrones.step(t);retreat.step(t);for(const id of retreat.jobs.keys())scouting.scouts.delete(id);scouting.step(t);stepRecovery(t);stepRevival(t);research.step(t);stepAbilities(t);economy.researchBonus=research.bonus('economy')*(commanderId()===undefined?1:commanderSkills.bonus('civilization'));production.researchBonus=research.bonus('economy');construction.researchBonus=research.bonus('building');repair.researchBonus=research.bonus('support')*(commanderId()===undefined?1:commanderSkills.bonus('support'));raids.step(t);syncEnemyBases();enemyCivilizations.step(t);for(const [id,b] of growthBase){const f=combat.fighters.get(id),m=world.motions.get(id);if(!f||!m)continue;const commander=commanderId(),cp=commander===undefined?undefined:world.positions.get(commander),p=world.positions.get(id);const aura=cp&&p&&Math.hypot(cp.x-p.x,cp.z-p.z)<=activeAbilities.radius?commanderSkills.bonus('combat')*(activeAbilities.overdrive>0?activeAbilities.attackMultiplier:1):1;const factor=progression.multiplier(id)*research.bonus('military')*aura;if(factor===b.factor)continue;const trait=progression.individuals.get(id)?.trait;const gear=loadouts.installed.get(id);applyGrowth(f,{maxHp:b.maxHp*(trait==='armored'?1.03:1)*(1+.1*(gear?.armor??0)),damage:b.damage*(trait==='powerful'?1.03:1)*(1+.1*(gear?.weapon??0))},factor);m.speed=b.speed*(1+(factor-1)*.25)*(trait==='swift'?1.03:1)*(1+.1*(gear?.drive??0));b.factor=factor;const model=meshes.get(id);if(model){const sig=JSON.stringify(gear);if(model.userData.gearSignature!==sig){const old=model.getObjectByName('gearVisual');if(old){old.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(o.material as THREE.Material).dispose();}});model.remove(old);}const trim=new THREE.Group();trim.name='gearVisual';const scale=model.userData.scale as number;for(const slot of ['armor','drive','weapon'] as Slot[]){const tier=gear?.[slot]??0;if(!tier)continue;const materialColor=slot==='armor'?0x8a9aa8:slot==='drive'?0x42bac8:0xc9a24e;for(const sign of [-1,1]){const part=new THREE.Mesh(new THREE.BoxGeometry(.18*scale,.16*scale,(.5+.2*tier)*scale),new THREE.MeshStandardMaterial({color:materialColor,metalness:.6,roughness:.4}));part.position.set(sign*(slot==='weapon'?.28:.65)*scale,(slot==='weapon'?1.3:slot==='armor'?.7:.35)*scale,0);trim.add(part);}}model.add(trim);model.userData.gearSignature=sig;}}}smokeTime+=t;for(const [id,g] of meshes){const recoil=g.userData.recoil as THREE.Group|undefined;if(recoil)recoil.position.z=Math.max(0,recoil.position.z-t*1.8);if(smokeTime>=.3){const f=combat.fighters.get(id)!;const p=world.positions.get(id)!;if(Math.hypot(p.x-focus.x,p.z-focus.z)>55||fog.state(p.x,p.z)!==2)continue;if(f.hp/f.maxHp<.5)effect(p.x,p.z,0x51565a,1.5*g.userData.scale);if(f.hp/f.maxHp<.2)effect(p.x,p.z,0xff681f,1.1*g.userData.scale);}}if(smokeTime>=.3)smokeTime=0;for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.age+=t;b.mesh.scale.setScalar(.3+b.age*4);(b.mesh.material as THREE.MeshBasicMaterial).opacity=Math.max(0,1-b.age/.6);if(b.age>=.6){scene.remove(b.mesh);(b.mesh.material as THREE.Material).dispose();bursts.splice(i,1);}}});}if(civilization==='crystal')animateCrystalHeadquarters(hq,environment.elapsed);else if(civilization==='organic')animateOrganicHeadquarters(hq,environment.elapsed);unitLOD.begin();for(const [id,g] of meshes){const p=world.positions.get(id)!;const dx=p.x-g.position.x,dz=p.z-g.position.z;const distance=Math.hypot(dx,dz);const detail=selected.has(id)||Math.hypot(p.x-focus.x,p.z-focus.z)<=55;const visibleUnit=g.userData.team===1||fog.state(p.x,p.z)===2;if(distance>.001){const target=Math.atan2(-dx,-dz);const delta=Math.atan2(Math.sin(target-g.rotation.y),Math.cos(target-g.rotation.y));g.rotation.y+=delta*Math.min(1,Math.max(0,dt)*12);g.userData.travel=(g.userData.travel??0)+distance;const legs=g.userData.legs as THREE.Group[]|undefined;if(detail&&visibleUnit&&legs&&!g.userData.organic&&!g.userData.crystal)legs.forEach((leg,i)=>{const phase=g.userData.travel*4+((i+Math.floor(i/3))%2)*Math.PI;leg.rotation.y=Math.sin(phase)*.28;leg.position.y=.65+Math.max(0,Math.sin(phase))*.13;});if(detail&&visibleUnit)for(const wheel of (g.userData.wheels as THREE.Group[]))wheel.rotation.x-=distance/(.31*g.userData.scale);const arm=g.userData.arm as THREE.Group|undefined;if(detail&&visibleUnit&&arm)arm.rotation.x=Math.sin(g.userData.travel*5)*.045;}g.position.set(p.x,g.userData.crystal?movementHeight(civilization,g.userData.kind as Kind,g.userData.team,environment.elapsed,!!world.motions.get(id)?.target):world.flying.has(id)?4:0,p.z);g.visible=visibleUnit;if(!g.visible)continue;const kind=g.userData.kind as Kind;if(g.userData.crystal&&detail&&speed>0){const d=g.userData.travel??0,t=environment.elapsed,age=t-(g.userData.attackAt??-100),attack=age>=0&&age<.65?age/.65:0;switch(kind){case 'worker':animateCrystalWorker(g,t,economy.jobs.get(id)?.phase==='gather');break;case 'light':animateCrystalRaider(g,t,attack);break;case 'heavy':animateCrystalHeavy(g,t,attack);break;case 'commander':animateCrystalCommander(g,t,activeAbilities.overdrive>0?1:0);break;case 'scout':animateCrystalScout(g,t,distance>.001);break;case 'walker':animateCrystalWalker(g,d,world.flying.has(combat.aim.get(id)??-1),attack);break;case 'artillery':animateCrystalArtillery(g,t,attack);break;case 'aircraft':animateCrystalAircraft(g,t,0,attack);break;case 'drone':animateCrystalHealer(g,t,t-(g.userData.healAt??-100)<.8);break;}}if(g.userData.organic&&detail&&speed>0){const d=g.userData.travel??0,t=environment.elapsed,age=t-(g.userData.attackAt??-100),attack=age>=0&&age<.65?age/.65:0;switch(kind){case 'worker':animateOrganicWorker(g,d,t,economy.jobs.get(id)?.phase==='gather');break;case 'light':animateOrganicRaider(g,d,attack);break;case 'heavy':animateOrganicHeavy(g,d,attack);break;case 'commander':animateOrganicCommander(g,d,t,activeAbilities.overdrive>0?1:0);break;case 'scout':animateOrganicScout(g,d,t);break;case 'walker':animateOrganicHunter(g,d,attack,world.flying.has(combat.aim.get(id)??-1));break;case 'artillery':animateOrganicArtillery(g,d,t,attack);break;case 'aircraft':animateOrganicAircraft(g,t,0,attack);break;case 'drone':animateOrganicHealer(g,t,t-(g.userData.healAt??-100)<.8);break;}}const far=Math.hypot(p.x-focus.x,p.z-focus.z)>55;if(g.visible&&far&&!selected.has(id)&&Object.prototype.hasOwnProperty.call(stats,kind)&&unitLOD.add(kind,g.userData.team,p.x,g.position.y,p.z,g.rotation.y,!!g.userData.crystal)){g.visible=false;continue;}const hp=g.userData.hpBar as THREE.Group;hp.quaternion.copy(g.quaternion.clone().invert().multiply(camera.quaternion));const turret=g.userData.turret as THREE.Group|undefined;const target=world.positions.get(combat.aim.get(id)??-1);if(turret&&target&&speed>0){const angle=Math.atan2(p.x-target.x,p.z-target.z)-g.rotation.y;const delta=Math.atan2(Math.sin(angle-turret.rotation.y),Math.cos(angle-turret.rotation.y));turret.rotation.y+=delta*Math.min(1,Math.max(0,dt)*10);}const fighter=combat.fighters.get(id)!;const fill=g.userData.hpFill as THREE.Mesh;fill.scale.x=fighter.hp/fighter.maxHp;fill.position.x=-.85*(1-fill.scale.x);const sf=g.userData.shieldFill as THREE.Mesh|undefined;if(sf&&fighter.shield){sf.scale.x=fighter.shield.value/fighter.shield.capacity;sf.position.x=-.85*(1-sf.scale.x);}}unitLOD.end();out.value= speed===0?'停止中': '選択: '+selected.size+'体'+(selected.size===1?' / '+(meshes.get([...selected][0])?.userData.label+' Lv.'+(progression.individuals.get([...selected][0])?.level??1)):'');jobStatus.textContent='作業中 '+[...economy.jobs.values()].filter(j=>j.auto&&j.phase!=='idle').length+' / '+economy.jobs.size+' ｜ 運搬中 '+[...economy.jobs.values()].filter(j=>j.cargo>0).length;autoButton.disabled=![...selected].some(id=>economy.jobs.has(id));refreshSites();for(const site of construction.sites.values()){let mesh=siteMeshes.get(site.id);if(!mesh){mesh=civilization==='crystal'?crystalFacilityModels[site.kind]():civilization==='organic'?organicFacilities[site.kind]():facility(site.kind);const bar=new THREE.Group();const bg=new THREE.Mesh(new THREE.PlaneGeometry(2,.18),new THREE.MeshBasicMaterial({color:0x26323a,depthTest:false}));const fill=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.12),new THREE.MeshBasicMaterial({color:0x72e3a5,depthTest:false}));bg.renderOrder=20;fill.renderOrder=21;for(const m of [bg,fill]){m.userData.ownedGeometry=true;m.userData.ownedMaterial=true;}bar.add(bg,fill);bar.position.y=3.6;mesh.add(bar);mesh.userData.siteBar=bar;mesh.userData.siteFill=fill;mesh.position.set(site.position.x,0,site.position.z);scene.add(mesh);siteMeshes.set(site.id,mesh);}mesh.rotation.y=(site.rotation??0)*Math.PI/2;constructionVisual(mesh,site.progress);if(civilization==='crystal'&&site.complete){const t=environment.elapsed,e=facilities.efficiencyFor(site.id),o=production.queues.get(site.id)?.[0];switch(site.kind){case 'generator':animateCrystalGenerator(mesh,t,1);break;case 'supply':animateCrystalSupply(mesh,t);break;case 'storage':animateCrystalStorage(mesh,t);break;case 'factory':animateCrystalGroundTransfer(mesh,t,o?.progress??0,!!o?.reserved&&e>0);break;case 'airfactory':animateCrystalAirTransfer(mesh,t,o?.progress??0,!!o?.reserved&&e>0);break;case 'electronics':animateCrystalSynthesizer(mesh,t,automation.progressFor(site.id),e>0&&economy.stock.components<automation.componentTarget&&economy.stock.mineral>=automation.recipe().mineral&&economy.stock.energy>=automation.recipe().energy);break;case 'recovery':animateCrystalRestoration(mesh,t,false,facilities.completed.find(s=>s.kind==='recovery')?.id===site.id?(revivalQueue.values().next().value??0):0);break;case 'research':{const a=facilities.completed.find(s=>s.kind==='research')?.id===site.id?research.active:null;animateCrystalResearch(mesh,t,a?.progress??0,!!a&&e>0);break;}case 'radar':animateCrystalSensorTower(mesh,t,e>0);break;case 'outpost':animateCrystalOutpost(mesh,t,e>0);break;case 'wall':animateCrystalWall(mesh,t,site.hp/site.maxHp);break;case 'gate':animateCrystalGate(mesh,site.open?1:0);break;case 'turret':animateCrystalTurret(mesh,defense.angles.get(site.id)??0);break;}}if(civilization==='organic'&&site.complete){const t=environment.elapsed,e=facilities.efficiencyFor(site.id);switch(site.kind){case 'generator':animateOrganicGenerator(mesh,t,1);break;case 'supply':animateOrganicSupply(mesh,t);break;case 'storage':animateOrganicStorage(mesh,t);break;case 'factory':{const o=production.queues.get(site.id)?.[0];animateOrganicHatchery(mesh,t,o?.progress??0,!!o?.reserved); }break;case 'airfactory':{const o=production.queues.get(site.id)?.[0];animateOrganicAirHatchery(mesh,t,o?.progress??0,!!o?.reserved); }break;case 'electronics':animateOrganicTissueFactory(mesh,t,e>0&&economy.stock.components<automation.componentTarget&&economy.stock.mineral>=10&&economy.stock.energy>=5);break;case 'recovery':animateOrganicRecovery(mesh,t,false,facilities.completed.find(s=>s.kind==='recovery')?.id===site.id?(revivalQueue.values().next().value??0):0);break;case 'research':{const active=facilities.completed.find(s=>s.kind==='research')?.id===site.id?research.active:null;animateOrganicResearch(mesh,t,active?.progress??0,!!active&&e>0);}break;case 'radar':animateOrganicRadar(mesh,t,e);break;case 'outpost':animateOrganicOutpost(mesh,t);break;case 'wall':animateOrganicWall(mesh,t);break;case 'gate':animateOrganicGate(mesh,site.open?1:0);break;case 'turret':animateOrganicTurret(mesh,t,defense.angles.get(site.id)??0);break;}}const radar=mesh.userData.radar as THREE.Group|undefined;if(radar&&site.complete)radar.rotation.y+=Math.min(dt,.1)*facilities.efficiencyFor(site.id)*speed;const tier=Math.min(4,Math.floor(Math.log2(site.level)));const previousLevel=mesh.userData.visualLevel as number|undefined;if(previousLevel!==undefined&&site.level>previousLevel)mesh.userData.upgradeFlash=environment.elapsed;mesh.userData.visualLevel=site.level;if(mesh.userData.upgradeTier!==tier){const old=mesh.getObjectByName('upgradeTrim');if(old){mesh.remove(old);old.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(o.material as THREE.Material).dispose();}});}const trim=new THREE.Group();trim.name='upgradeTrim';const h=site.obstacle.halfX;for(let i=0;i<tier;i++){for(const sign of [-1,1]){const plate=new THREE.Mesh(new THREE.BoxGeometry(.12,.16,h*1.65),new THREE.MeshStandardMaterial({color:0x7695a5,metalness:.65,roughness:.45,emissive:0x14363b}));plate.position.set(sign*(h-.14),.35+i*.24,0);plate.userData.ownedGeometry=true;plate.userData.ownedMaterial=true;trim.add(plate);}}for(let i=0;i<tier;i++){const beacon=new THREE.Mesh(new THREE.BoxGeometry(.25,.12,.25),new THREE.MeshStandardMaterial({color:0x7ce3e8,emissive:0x27949a,emissiveIntensity:1.2}));beacon.position.set((i%2?1:-1)*(h-.35),site.kind==='wall'?1.9:2.65,(i<2?-1:1)*(h-.35));beacon.userData.ownedGeometry=true;beacon.userData.ownedMaterial=true;trim.add(beacon);}mesh.add(trim);mesh.userData.upgradeTier=tier;}const trim=mesh.getObjectByName('upgradeTrim');if(trim)trim.visible=site.complete;let flash=mesh.userData.upgradeRing as THREE.Mesh|undefined;const age=environment.elapsed-(mesh.userData.upgradeFlash??-100);if(age<1.2&&site.complete){if(!flash){flash=new THREE.Mesh(new THREE.RingGeometry(.92,1,48),new THREE.MeshBasicMaterial({color:0x76e6d4,transparent:true,opacity:1,side:THREE.DoubleSide,depthWrite:false}));flash.rotation.x=-Math.PI/2;flash.position.y=.28;flash.userData.ownedGeometry=true;flash.userData.ownedMaterial=true;mesh.add(flash);mesh.userData.upgradeRing=flash;}flash.visible=true;flash.scale.setScalar(site.obstacle.halfX*(1+age*1.5));(flash.material as THREE.MeshBasicMaterial).opacity=Math.max(0,1-age/1.2);}else if(flash)flash.visible=false;const bar=mesh.userData.siteBar as THREE.Group;bar.visible=site.hp<site.maxHp;bar.quaternion.copy(camera.quaternion);const fill=mesh.userData.siteFill as THREE.Mesh;fill.scale.x=site.hp/site.maxHp;fill.position.x=-.95*(1-fill.scale.x);const door=mesh.userData.gateDoor as THREE.Group|undefined;if(door)door.position.y=site.open?2.1:0;const turret=mesh.userData.turret as THREE.Group|undefined;if(turret&&defense.angles.has(site.id))turret.rotation.y=defense.angles.get(site.id)!;}
const factory=construction.sites.get(Number(siteSelect.value));upgradeButton.disabled=!factory?.complete;upgradeButton.textContent=factory?'Lv.'+factory.level+' 強化 / 鉱物'+construction.upgradeCost(factory):'施設強化';gateButton.disabled=!(factory?.complete&&factory.kind==='gate');gateButton.textContent=factory?.open?'ゲートを閉じる':'ゲートを開く';sitePower.textContent=powerPriority.disabled?'':'施設効率 '+Math.round(facilities.efficiencyFor(Number(siteSelect.value))*100)+'%';const rally=production.rallies.get(Number(siteSelect.value));rallyMarker.visible=!!rally;if(rally)rallyMarker.position.set(rally.x,.15,rally.z);rallyButton.disabled=!factory?.complete||!(factory.kind==='factory'||factory.kind==='airfactory');rallyClear.disabled=!rally;for(const [id,mesh] of siteMeshes){const order=production.queues.get(id)?.[0];const active=!!order&&order.reserved&&order.progress>0&&order.progress<1&&facilities.efficiencyFor(id)>0;let light=mesh.userData.productionLight as THREE.Mesh|undefined;if(active&&!light){light=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),new THREE.MeshBasicMaterial({color:0x75e9ee}));light.position.set(0,2.8,0);light.userData.ownedGeometry=true;light.userData.ownedMaterial=true;mesh.add(light);mesh.userData.productionLight=light;}if(light){light.visible=active;light.scale.setScalar(.8+.3*Math.sin(environment.elapsed*8));}}refreshProduction();
 updateReserveLabel();
 facilityStatus.textContent='電力 '+facilities.powerDemand+'/'+facilities.powerSupply+' ｜ 効率 '+Math.round(facilities.efficiency*100)+'% ｜ 人口 '+facilities.population+'/'+facilities.populationCap;stock.textContent='鉱物 '+economy.stock.mineral+' ｜ エネルギー '+economy.stock.energy+' ｜ 希少鉱石 '+economy.stock.rare+' ｜ '+civilizations[civilization].specialResource+' '+economy.stock.components;for(const d of deposits)resourceMeshes.get(d.id)!.visible=(d.renewable||d.remaining>0)&&fog.state(d.position.x,d.position.z)>0&&Math.abs(d.position.x-focus.x)<180&&Math.abs(d.position.z-focus.z)<180;for(const [value,b] of speedButtons)b.setAttribute('aria-pressed',String(value===speed));for(const [id,m] of shotMeshes)if(!combat.shots.has(id)){scene.remove(m);shotMeshes.delete(id);}for(const [id,shot] of combat.shots){let m=shotMeshes.get(id);if(!m){m=new THREE.Mesh(shotGeo,shotMat);scene.add(m);shotMeshes.set(id,m);}m.position.set(shot.position.x,shot.height??1,shot.position.z);m.visible=fog.state(shot.position.x,shot.position.z)===2;m.scale.setScalar(shot.arc?1.8:shot.weapon==='missile'?1.3:1);if(qualityPresets[quality.level].particles&&m.visible&&speed>0&&shot.weapon==='missile'&&now-(m.userData.smokeAt??0)>75){m.userData.smokeAt=now;battleEffects.emit(shot.position.x,shot.height??1,shot.position.z,'smoke');}}for(const [id,m] of siegeMeshes)if(!siege.shots.has(id)){scene.remove(m);siegeMeshes.delete(id);}for(const [id,shot] of siege.shots){let m=siegeMeshes.get(id);if(!m){m=new THREE.Mesh(shotGeo,shotMat);scene.add(m);siegeMeshes.set(id,m);}m.position.set(shot.position.x,1,shot.position.z);}const individual=selected.size===1?progression.individuals.get([...selected][0]):undefined;unitHistory.textContent=individual?individual.name+' ｜ '+({armored:'頑丈',powerful:'高出力',swift:'俊敏'}[individual.trait])+' ｜ 撃破 '+individual.history.kills+' ｜ 納品 '+individual.history.delivery+' ｜ 修理 '+Math.floor(individual.history.repair):'';hqStatus.textContent=siege.headquarters.hp===0?headquartersNames[civilization]+(fallen?'陥落（緊急再建可能）':'陥落（味方全滅後に緊急再建可能）'):headquartersNames[civilization]+' HP '+Math.ceil(siege.headquarters.hp)+' / '+siege.headquarters.maxHp;raidStatus.textContent='襲撃 '+raids.wave+'回 ｜ 次回 '+Math.ceil(raids.remaining/raids.frequency)+'秒'+(raids.pending.length?' ｜ 敵出現中':'');scoutStatus.textContent='偵察中 '+scouting.scouts.size+'体';retreatStatus.textContent='撤退・復帰中 '+retreat.jobs.size+'体';refreshRuins();refreshSkills();refreshRecovery();refreshOrders();for(const [id,m] of bossWarnings)if(!bosses.bosses.get(id)?.warning){scene.remove(m);m.geometry.dispose();(m.material as THREE.Material).dispose();bossWarnings.delete(id);}for(const [id,b] of bosses.bosses){if(!b.warning)continue;let m=bossWarnings.get(id);if(!m){m=new THREE.Mesh(new THREE.RingGeometry(4.7,5,48),new THREE.MeshBasicMaterial({color:0xff493b,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;scene.add(m);bossWarnings.set(id,m);}m.position.set(b.warning.position.x,.12,b.warning.position.z);m.visible=fog.state(b.warning.position.x,b.warning.position.z)===2;}weatherButton.textContent='第'+environment.day+'日 '+String(Math.floor(environment.hour)).padStart(2,'0')+':'+String(Math.floor(environment.hour%1*60)).padStart(2,'0')+' '+(environment.enabled?{clear:'晴れ',rain:'雨',mist:'霧'}[environment.weather]:'演出OFF');environmentVisual.refresh(environment,focus);if(started){observeTutorial();refreshNotices();}achievementButton.textContent='実績 '+achievements.unlocked.size+'/28 ｜ 文明Lv.'+achievements.rank;refreshStatistics(now);refreshBases();refreshMinimap(now);refreshHud(now);
 natureGuide.refresh(now,camera,started&&!buildKind&&!drag&&!app.classList.contains('viewing')&&(!command||command==='採掘'),deposits,fog,ruins,economy.canMine);
 fogOverlay.refresh(focus.x,focus.z);gameAudio.step(combat.shots.size>0||raids.pending.length>0,environment.enabled&&environment.weather==='rain',!started||speed===0||fallen);if(started&&!document.hidden&&quality.sample(dt))applyQuality();qualityStatus.textContent=qualityPresets[quality.level].label+' / '+Math.round(quality.fps)+' FPS';battleEffects.step(started&&!document.hidden?dt*speed:0);renderer.render(scene,camera);drawRoutes(ui.showRoutes());refreshDebug(dt);});
