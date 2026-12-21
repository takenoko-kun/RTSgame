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
