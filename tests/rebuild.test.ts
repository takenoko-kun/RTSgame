import {Combat} from '../src/core/combat';
import {Raids,raiderIds} from '../src/core/raids';
import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Progression} from '../src/core/progression';
import {canRebuild,rebuildPosition,emergencyStock} from '../src/core/rebuild';
it('requires destroyed headquarters and no living friendly units',()=>{
 expect(canRebuild(1,[])).toBe(false);expect(canRebuild(0,[{team:1,hp:1}])).toBe(false);expect(canRebuild(0,[{team:2,hp:10}])).toBe(true);
});
it('rebuild finds unoccupied terrain and preserves shared growth with new level one worker',()=>{
 const w=new World([{x:0,z:8,halfX:3.9,halfZ:3.9}],100),g=new Progression();
 g.register(1,'worker','old');g.gain(1,500);g.death(1);const shared=structuredClone(g.shared);
 const p=rebuildPosition(w,{x:0,z:8},.5)!;expect(w.clear(p,.5)).toBe(true);
 w.spawn(p,4,.5);g.register(2,'worker','new');expect(g.individuals.get(2)!.level).toBe(1);expect(g.shared).toEqual(shared);
 const stock={mineral:200,energy:0};emergencyStock(stock);expect(stock).toEqual({mineral:200,energy:50});
});

it('rebuild withdraws raiders without deaths, preserving guards and factions',()=>{
 const w=new World(),dead:number[]=[],c=new Combat(w,id=>dead.push(id));
 const ids=[2,2,3].map((team,i)=>{
  const id=w.spawn({x:i*5,z:0},0);
  c.register(id,{team,maxHp:100,damage:5,range:15,cooldown:1,projectileSpeed:2});
  return id;
 });
 const [raid,guard,rival]=ids;
 c.attack(rival,raid);
 c.step(.1);
 expect(c.shots.size).toBeGreaterThan(0);
 for(const id of raiderIds(c.fighters,[{guardians:[guard]}]))c.withdraw(id);
 expect([...c.fighters.keys()]).toEqual([guard,rival]);
 expect(w.positions.has(raid)).toBe(false);
 expect(c.orders.has(rival)).toBe(false);
 expect([...c.shots.values()].some(s=>s.source===raid||s.target===raid)).toBe(false);
 expect(dead).toEqual([]);
});

it('preserves the wave and grants at least 120 simulation seconds after rebuilding',()=>{
 for(const frequency of [.25,1,1.5,3]){
  const r=new Raids(()=>true,()=>1,()=>0);
  r.frequency=frequency;r.wave=3;r.remaining=5;r.pending=['heavy'];
  r.resetAfterRebuild();
  expect(r.pending).toEqual([]);
  r.step(119);expect(r.wave).toBe(3);
  r.step(1);expect(r.wave).toBe(4);
 }
});
