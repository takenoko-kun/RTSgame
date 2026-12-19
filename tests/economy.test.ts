import {describe,it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy,type Deposit} from '../src/core/economy';
describe('economy',()=>{
 it('deposits only after transport and conserves finite resources',()=>{const w=new World(),id=w.spawn({x:0,z:0},4,.5);const d:Deposit={id:1,kind:'mineral',position:{x:8,z:0},remaining:15,renewable:false};const e=new Economy(w,[d],{x:0,z:0});e.register(id);for(let i=0;i<1200;i++){w.step(.05);e.step(.05);expect(e.stock.mineral-100+d.remaining+e.jobs.get(id)!.cargo).toBe(15);}expect(e.stock.mineral).toBe(115);});
 it('manual order disables automation',()=>{const w=new World(),id=w.spawn({x:0,z:0},4);const e=new Economy(w,[],{x:0,z:0});e.register(id);e.manual(id);w.move(id,{x:4,z:0});e.step(1);expect(w.motions.get(id)!.target).toEqual({x:4,z:0});});
 it('renewable energy is not depleted',()=>{const w=new World(),id=w.spawn({x:0,z:0},4);const d:Deposit={id:1,kind:'energy',position:{x:0,z:0},remaining:0,renewable:true};const e=new Economy(w,[d],{x:0,z:0});e.register(id);for(let i=0;i<200;i++)e.step(.05);expect(e.stock.energy).toBeGreaterThan(50);expect(d.remaining).toBe(0);});
});