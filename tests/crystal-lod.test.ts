import {it,expect} from 'vitest';
import * as T from 'three';
import {UnitLOD,crystalLODGeometry} from '../src/render/unit-lod';
import {stats,type Kind} from '../src/render/machines';
it('creates finite low triangle crystal silhouettes for all roles',()=>{for(const k of Object.keys(stats) as Kind[]){const g=crystalLODGeometry(k);expect(g.attributes.position.count/3).toBeLessThanOrEqual(40);expect(Array.from(g.attributes.position.array).every(Number.isFinite)).toBe(true);expect(g.boundingBox!.max.y).toBeGreaterThan(g.boundingBox!.min.y);g.dispose();}});
it('separates crystal and machine batches and clears stale instances',()=>{const scene=new T.Scene(),lod=new UnitLOD(scene);lod.begin();expect(lod.add('worker',1,0,0,0,0,true)).toBe(true);expect(lod.add('worker',1,1,0,0,0)).toBe(true);lod.end();expect(scene.children).toHaveLength(2);expect(scene.children.map(x=>(x as T.InstancedMesh).count)).toEqual([1,1]);lod.begin();lod.end();expect(scene.children.map(x=>(x as T.InstancedMesh).count)).toEqual([0,0]);});
it('falls back when a batch is full',()=>{const lod=new UnitLOD(new T.Scene());lod.begin();for(let i=0;i<1024;i++)expect(lod.add('scout',1,i,0,0,0,true)).toBe(true);expect(lod.add('scout',1,1024,0,0,0,true)).toBe(false);});
