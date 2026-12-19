import {it,expect} from 'vitest';import {encodeSave,decodeSave} from '../src/core/save-transfer';
it('preserves nested maps and sets',()=>{const p={units:new Map([[1,{members:new Set([2,3])}]])};expect(decodeSave(encodeSave(p),()=>true)).toEqual(p);expect(()=>decodeSave(encodeSave(p),()=>false)).toThrow();});
