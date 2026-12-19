import {it,expect} from 'vitest';
import {World} from '../src/core/world';
import {Economy} from '../src/core/economy';
import {Construction} from '../src/core/construction';
import {Facilities} from '../src/core/facilities';
import {Production} from '../src/core/production';
it('gathers, constructs and produces without duplicating resources',()=>{
 const w=new World(),id=w.spawn({x:0,z:0},4,.8);
 const e=new Economy(w,[{id:1,kind:'mineral',position:{x:0,z:0},remaining:40,renewable:false}],{x:0,z:0});
 const c=new Construction(w,e),f=new Facilities(c);e.register(id);
 for(let i=0;i<400;i++){w.step(.05);e.step(.05);}
 expect(e.stock.mineral).toBe(140);
 const site=c.reserve('factory',{x:6,z:0})!;c.assign(site,id);
 for(let i=0;i<800;i++){w.step(.05);e.step(.05);c.step(.05);f.sync();}
 expect(site.complete).toBe(true);
 const p=new Production(f,()=>{w.spawn({x:12,z:0},4,.8);return true;});
 expect(p.enqueue(site.id,'worker')).toBe(true);p.step(6);
 expect(w.positions.size).toBe(2);expect(e.stock.mineral).toBe(60);
});
