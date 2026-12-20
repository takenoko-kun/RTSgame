import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
import {Research,crystalResearch,organicEvolution,type Branch} from '../src/core/research';
function setup(){const w=new World(),e=new Economy(w,[],{x:0,z:0}),c=new Construction(w,e),f=new Facilities(c),r=new Research(f);return {e,c,f,r};}
it('selects four crystal profiles without changing other civilizations',()=>{const {r}=setup();for(const k of Object.keys(crystalResearch) as Branch[]){expect(r.profile(k).factor).toBe(.05);r.organic=true;expect(r.profile(k)).toEqual(organicEvolution[k]);r.organic=false;r.crystal=true;expect(r.profile(k)).toEqual(crystalResearch[k]);r.crystal=false;}});
it('reserves mineral, refunds unstarted research and applies only completed branch',()=>{const {e,c,f,r}=setup();r.crystal=true;e.stock.mineral=10000;expect(r.enqueue('military')).toBe(false);const s=c.reserve('research',{x:0,z:8})!;s.complete=true;const g=c.reserve('generator',{x:10,z:8})!;g.complete=true;const before=e.stock.mineral;expect(r.enqueue('military')).toBe(true);expect(e.stock.mineral).toBe(before-50);expect(r.enqueue('support')).toBe(false);expect(r.cancel()).toBe(true);expect(e.stock.mineral).toBe(before);expect(r.enqueue('military')).toBe(true);r.step(1);expect(r.active!.progress).toBeGreaterThan(0);expect(r.cancel()).toBe(true);expect(e.stock.mineral).toBe(before-50);expect(r.enqueue('military')).toBe(true);r.step(1000);expect(r.levels.military).toBe(1);expect(r.bonus('military')).toBeCloseTo(1+.07*Math.log(2));expect(r.bonus('support')).toBe(1);expect(r.cost('military')).toBe(75);});
