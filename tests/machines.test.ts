import {describe,it,expect} from 'vitest';
import {machine,headquarters,stats,type Kind} from '../src/render/machines';
import {Box3,Vector3} from 'three';
describe('machine models',()=>{
 for(const kind of Object.keys(stats) as Kind[])it(kind+' has finite bounds',()=>{const model=machine(kind);const size=new Box3().setFromObject(model).getSize(new Vector3());expect(size.x).toBeGreaterThan(0);expect(Number.isFinite(size.y)).toBe(true);expect(size.z).toBeGreaterThan(0);});
 it('headquarters fits its obstacle footprint',()=>{const size=new Box3().setFromObject(headquarters()).getSize(new Vector3());expect(size.x).toBeLessThanOrEqual(7.81);expect(size.z).toBeLessThanOrEqual(7.81);});
});