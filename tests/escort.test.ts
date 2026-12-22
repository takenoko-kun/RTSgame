import {expect,it} from 'vitest';
import {World} from '../src/core/world';
import {Combat} from '../src/core/combat';
import {Economy} from '../src/core/economy';
import {MiningEscort} from '../src/core/escort';

function scenario(){
 const w=new World(),c=new Combat(w);
 const e=new Economy(w,[{id:7,position:{x:60,z:0},kind:'mineral',remaining:20,renewable:false}],{x:0,z:0});
 const miner=w.spawn({x:40,z:0},4,.5),guard=w.spawn({x:0,z:0},6,.5);
 e.register(miner);e.assign(miner,7);
 c.register(guard,{team:1,damage:20,maxHp:100,range:10,cooldown:1,projectileSpeed:10});
 c.setStance(guard,'escort');
 const escort=new MiningEscort(c,e,()=>false);
 return {w,c,e,guard,miner,escort};
}
it('follows a distant miner, then returns when the mining order ends',()=>{
 const {w,e,guard,miner,escort}=scenario();
 escort.step(.5);
 expect(w.motions.get(guard)?.target?.x).toBeCloseTo(37);
 w.positions.get(guard)!.x=38;
 escort.step(.5);expect(w.motions.get(guard)?.target).toBeNull();
 e.manual(miner);escort.step(.5);
 expect(w.motions.get(guard)?.target?.x).toBeCloseTo(3);
});
it('leaves manual movement, patrol, retreat and attack orders alone',()=>{
 const {w,c,e,guard,escort}=scenario();
 new MiningEscort(c,e,()=>true).step(.5);
 expect(w.motions.get(guard)?.target).toBeNull();
 c.clearOrder(guard);w.move(guard,{x:0,z:12});escort.step(.5);
 expect(w.motions.get(guard)?.target?.z).toBe(12);
 c.setStance(guard,'escort');c.orders.set(guard,9);escort.step(.5);
 expect(w.motions.get(guard)?.target?.z).toBe(12);
});
it('fires at nearby threats without chasing them away from the convoy',()=>{
 const {w,c,guard,escort}=scenario();
 const enemy=w.spawn({x:5,z:0},1,.5);
 c.register(enemy,{team:2,damage:0,maxHp:100,range:0,cooldown:1,projectileSpeed:1});
 escort.step(.5);c.step(.5);
 expect(w.motions.get(guard)?.target?.x).toBeCloseTo(37);
 expect(c.shots.size>0||c.fighters.get(enemy)!.hp<100).toBe(true);
});

it('finds an offset exit between the factory and rock without crossing either',()=>{
 const w=new World([
  {x:-16,z:5,halfX:3,halfZ:4},{x:0,z:8,halfX:3.9,halfZ:3.9},
  {x:-8,z:6,halfX:2,halfZ:2},{x:-8,z:14,halfX:2,halfZ:2},
  {x:-15,z:12,halfX:2,halfZ:2}
 ]);
 let p={x:-6,z:10};
 const path=w.route(p,{x:0,z:-5},1.36);
 expect(path).not.toBeNull();
 for(const q of path!){expect(w.segment(p,q,1.36)).toBe(true);p=q;}
 expect(p).toEqual({x:0,z:-5});
});
it('keeps the unloading lane clear while the miner is near home',()=>{
 const {w,miner,guard,escort}=scenario();
 w.positions.get(miner)!.x=2;
 escort.step(.5);
 const target=w.motions.get(guard)!.target!;
 expect(Math.abs(target.z)).toBeGreaterThan(5);
 expect(Math.hypot(target.x,target.z)).toBeCloseTo(15);
});
