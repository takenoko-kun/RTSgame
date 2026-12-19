import {it,expect} from 'vitest';import {Quality} from '../src/core/quality';
it('reduces quality after sustained low fps and respects manual mode',()=>{const q=new Quality();for(let i=0;i<150;i++)q.sample(1/30);expect(q.level).toBe(2);q.auto=false;for(let i=0;i<300;i++)q.sample(1/20);expect(q.level).toBe(2);});
