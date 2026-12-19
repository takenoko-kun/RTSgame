import {it,expect} from 'vitest';import {rotateBackups,type SaveRecord} from '../src/core/save';
it('keeps three prior generations in newest-first order',()=>{const r=(n:number):SaveRecord<number>=>({slot:'a',version:1,savedAt:n,payload:n});expect(rotateBackups(r(4),[r(3),r(2),r(1)]).map(x=>x.payload)).toEqual([4,3,2]);expect(rotateBackups(undefined,[])).toEqual([]);});
