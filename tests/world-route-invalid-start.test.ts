import {it,expect} from 'vitest';import {World} from '../src/core/world';
it('rejects invalid starting positions before searching',()=>{const w=new World([{x:0,z:0,halfX:3,halfZ:3}],50);expect(w.route({x:0,z:0},{x:20,z:0},.5)).toBeNull();expect(w.route({x:-51,z:0},{x:20,z:0},.5)).toBeNull();});
