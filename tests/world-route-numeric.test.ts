import {it,expect} from 'vitest';import {World} from '../src/core/world';
it('routes across negative grid coordinates without key collisions',()=>{const w=new World([{x:-10,z:-10,halfX:3,halfZ:8}],40);let p={x:-20,z:-10};const goal={x:5,z:-10},path=w.route(p,goal,.5);expect(path).not.toBeNull();for(const q of path!){expect(w.segment(p,q,.5)).toBe(true);p=q;}expect(p).toEqual(goal);});
