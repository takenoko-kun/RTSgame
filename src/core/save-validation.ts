import {readRaidState} from './raids';
import {validDifficulty} from './difficulty';
import {isCivilization,movementProfile,type Civilization} from './civilizations';
import type {Kind} from '../render/machines';
const kinds=new Set(['worker','light','heavy','commander','scout','walker','artillery','aircraft','drone','enemyHQ']);
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object';
function validWaypoint(v:unknown){
 if(!object(v)||!finite(v.x)||!finite(v.z)||(v.lane!==undefined&&v.lane!==true))return false;
 const wait=v.wait;
 return wait===undefined||(v.lane===true&&object(wait)&&finite(wait.other)&&Number.isSafeInteger(wait.other)&&wait.other>0&&
  finite(wait.time)&&wait.time>0&&wait.time<=12&&finite(wait.dx)&&finite(wait.dz)&&Math.abs(Math.hypot(wait.dx,wait.dz)-1)<1e-6);
}
export function validSnapshot(value:unknown):boolean{
 if(!object(value))return false;const p=value;
 if(!finite(p.seed)||!finite(p.elapsed)||p.elapsed<0||(p.civilization!==undefined&&!isCivilization(p.civilization)))return false;
 if(!object(p.stock)||!['mineral','energy','rare','components'].every(k=>finite(p.stock && (p.stock as Record<string,unknown>)[k])&&Number((p.stock as Record<string,unknown>)[k])>=0))return false;
 if(!Array.isArray(p.deposits)||!Array.isArray(p.unitKinds)||!(p.positions instanceof Map)||!(p.fighters instanceof Map)||!(p.motions instanceof Map)||!(p.radii instanceof Map)||!(p.sites instanceof Map)||!(p.explored instanceof Set))return false;
 for(const k of ['stances','attackOrders','workers','powerPriorities','production','individuals','loadouts','squads','orders','ruins','enemyBases','baseNames','remains','retreat','scouts','bosses'])if(!(p[k] instanceof Map))return false;
 if(!(p.ruins instanceof Map))return false;
 for(const site of p.ruins.values()){
   if(!Array.isArray(site?.guardians)||site.guardians.some((id:unknown)=>!Number.isSafeInteger(id)||Number(id)<=0))return false;
 }
 if(p.openingLandmarks!==undefined&&(!Array.isArray(p.openingLandmarks)||p.openingLandmarks.some(k=>!['ridge','mesa','grove'].includes(k))))return false;
 const depositIds=new Set<number>();
 for(const d of p.deposits){
   if(!d||!Number.isSafeInteger(d.id)||d.id<=0||depositIds.has(d.id)||
      !finite(d.position?.x)||!finite(d.position?.z)||!finite(d.remaining)||d.remaining<0||
      !['mineral','energy','rare'].includes(d.kind)||typeof d.renewable!=='boolean')return false;
   depositIds.add(d.id);
 }
 if(!(p.enemyBases instanceof Map))return false;
 const assigned=new Set<number>();
 for(const [key,b] of p.enemyBases){
   if(typeof key!=='string'||!b||b.key!==key||typeof b.destroyed!=='boolean'||
      !finite(b.position?.x)||!finite(b.position?.z)||!(b.units instanceof Set))return false;
   if(b.isolatedCycles!==undefined&&(!Number.isInteger(b.isolatedCycles)||b.isolatedCycles<0||b.isolatedCycles>24))return false;
   if(b.civilization!==undefined&&!isCivilization(b.civilization))return false;
   for(const field of ['mineral','workers','factories','research','production']){
     if(!finite(b[field])||b[field]<0)return false;
   }
   if(b.occupiedBy!==undefined&&(!b.destroyed||b.occupiedBy===key||!p.enemyBases.has(b.occupiedBy)))return false;
   if(b.debris!==undefined&&(!Array.isArray(b.debris)||b.debris.length>8||
      b.debris.some((q:unknown)=>!object(q)||!finite(q.x)||!finite(q.z))))return false;
   const ids=[...b.units];
   if(b.headquarters!==undefined)ids.push(b.headquarters);
   for(const id of ids){
     if(!Number.isSafeInteger(id)||id<=0||assigned.has(id)||p.fighters.get(id)?.team===1)return false;
     assigned.add(id);
   }
 }
 if(!(p.generatedChunks instanceof Set)||!object(p.priorities)||!object(p.headquarters)||!readRaidState(p.raids)||!object(p.camera)||!['x','z','yaw','zoom'].every(k=>finite((p.camera as Record<string,unknown>)[k]))||Number(p.camera.zoom)<=0)return false;
 if(!object(p.research)||!object(p.research.levels)||!['military','economy','building','support'].every(k=>Number.isSafeInteger((p.research as {levels:Record<string,number>}).levels[k])&&(p.research as {levels:Record<string,number>}).levels[k]>=0))return false;
 if(p.sharedGrowth!==undefined){if(!(p.sharedGrowth instanceof Map))return false;for(const [k,g] of p.sharedGrowth)if(typeof k!=='string'||!object(g)||!Number.isSafeInteger(g.level)||Number(g.level)<1||!finite(g.xp)||g.xp<0)return false;}
 if(p.headquarters.hp!==undefined||p.headquarters.maxHp!==undefined){const h=p.headquarters;if(!finite(h.hp)||!finite(h.maxHp)||h.maxHp<=0||h.hp<0||h.hp>h.maxHp)return false;}
 if(!(p.individuals instanceof Map))return false;
 for(const [id,u] of p.individuals){if(!Number.isSafeInteger(id)||id<=0||!object(u)||typeof u.kind!=='string'||typeof u.alive!=='boolean'||!Number.isSafeInteger(u.level)||Number(u.level)<1||Number(u.level)>30||!finite(u.xp)||u.xp<0)return false;}
 for(const [id,s] of p.sites){if(!object(s)||id!==s.id||!object(s.position)||!finite(s.position.x)||!finite(s.position.z)||!object(s.obstacle)||!finite(s.obstacle.halfX)||!finite(s.obstacle.halfZ)||s.obstacle.halfX<=0||s.obstacle.halfZ<=0||(s.rotation!==undefined&&(!Number.isInteger(s.rotation)||Number(s.rotation)<0||Number(s.rotation)>3)))return false;}
 if(p.difficulty!==undefined&&!validDifficulty(p.difficulty))return false;
 for(const fighter of p.fighters.values()){
   const a=fighter?.approach;
   if(a===undefined)continue;
   if(!a||!Number.isSafeInteger(a.order)||a.order<=0||!finite(a.last?.x)||!finite(a.last?.z)||
      !Number.isInteger(a.stuck)||a.stuck<0||a.stuck>5||
      (a.via!==undefined&&(!finite(a.via?.x)||!finite(a.via?.z))))return false;
 }
 const seen=new Set<number>();for(const entry of p.unitKinds){if(!Array.isArray(entry)||!Number.isSafeInteger(entry[0])||!kinds.has(entry[1])||seen.has(entry[0])||!p.positions.has(entry[0]))return false;seen.add(entry[0]);}
 for(const [id,q] of p.positions){const f=p.fighters.get(id),m=p.motions.get(id),r=p.radii.get(id);if(!Number.isSafeInteger(id)||id<=0||!seen.has(id)||!q||!finite(q.x)||!finite(q.z)||!f||!finite(f.hp)||!finite(f.maxHp)||f.hp<=0||f.maxHp<=0||f.hp>f.maxHp||!m||!finite(m.speed)||m.speed<0||!Array.isArray(m.path)||!m.path.every(validWaypoint)||!finite(r)||r<0)return false;}
 return true;
}
export function restoredFlight(c:Civilization,units:Iterable<[number,string]>,fighters:Map<number,{team:number}>){const ids=new Set<number>();for(const [id,kind] of units){const f=fighters.get(id);if(f&&kind!=='enemyHQ'&&movementProfile(c,kind as Kind,f.team)==='air')ids.add(id);}return ids;}
