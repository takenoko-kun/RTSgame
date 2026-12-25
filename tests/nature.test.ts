import * as T from 'three';
import {expect,it} from 'vitest';
import {Chunks} from '../src/core/chunks';
import {Fog} from '../src/core/fog';
import {Ruins} from '../src/core/ruins';
import type {Deposit} from '../src/core/economy';
import {landmarks,makeLandmark,makeDeposit,makeRuin} from '../src/render/landmarks';
import {depositAt,natureInfo,obstacleAt,groundPoint} from '../src/render/nature-guide';
import {FogOverlay} from '../src/render/fog';
import {Terrain} from '../src/render/terrain';

it('keeps original footprints but draws three distinct continuous silhouettes',()=>{
  expect(landmarks.map(o=>[o.x,o.z,o.halfX,o.halfZ])).toEqual([[0,-13,7,2],[15,4,3,5],[-16,5,3,4]]);
  const sizes=new Set<number>();
  const fog=new Fog();
  for(const o of landmarks){
    const g=makeLandmark(o);g.updateMatrixWorld();
    const box=new T.Box3().setFromObject(g.children[1],true);
    expect(g.children).toHaveLength(2);
    const stone=g.children[1] as T.Mesh;
    const bounds=new T.Box3().setFromBufferAttribute(stone.geometry.attributes.position as T.BufferAttribute);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.max.y).toBeGreaterThan(2.9);
    expect(box.isEmpty()).toBe(false);
    expect(box.min.x).toBeLessThan(o.x-.9*o.halfX);
    expect(box.max.z).toBeGreaterThan(o.z+.9*o.halfZ);
    sizes.add(stone.geometry.attributes.position.count);
    expect(obstacleAt({x:o.x+o.halfX+.01,z:o.z})).toBeUndefined();
    expect(natureInfo(o,[],fog,new Ruins(),()=>true)).toBeUndefined();
    fog.update([{position:o,radius:5}]);
    expect(natureInfo(o,[],fog,new Ruins(),()=>true)?.detail).toContain('採掘不可');
  }
  expect(sizes.size).toBe(3);
});

it('shares buffers between discoveries with independent position and visibility',()=>{
  const names=new Set<string>();
  for(const make of [()=>makeDeposit('mineral'),()=>makeDeposit('energy'),()=>makeDeposit('rare'),makeRuin]){
    const a=make(),b=make();
    a.position.x=49;a.visible=false;
    expect(b.position.x).toBe(0);expect(b.visible).toBe(true);
    names.add(a.name);
    for(let i=0;i<a.children.length;i++){
      const g=(a.children[i] as T.Mesh).geometry;
      expect(g).toBe((b.children[i] as T.Mesh).geometry);
      g.computeBoundingSphere();
      expect(Number.isFinite(g.boundingSphere!.radius)).toBe(true);
    }
  }
  expect(names.size).toBe(4);
});

it('pairs hover with gathering, keeps hidden occupation and amount private, ignores exhausted nodes',()=>{
  const fog=new Fog(),ruins=new Ruins();
  const p={x:11,z:7};
  const d:Deposit={position:p,id:1,remaining:172,kind:'rare',renewable:false};
  const info=(can=true)=>natureInfo(p,[d],fog,ruins,()=>can)?.detail;
  expect(info()).toBeUndefined();
  expect(depositAt(p,[d],fog)).toBeUndefined();
  fog.update([{position:p,radius:5}]);
  expect(info()).toContain('172');
  expect(info(false)).toContain('占領中');
  fog.update([]);
  expect(info(false)).toBe(info(true));expect(info()).toContain('視界外');
  expect(depositAt(p,[d],fog)).toBe(d);
  fog.update([{position:p,radius:5}]);
  d.remaining=0;
  expect(info()).toBeUndefined();
  expect(depositAt(p,[d],fog)).toBeUndefined();
  d.kind='energy';d.renewable=true;
  expect(info()).toContain('枯渇なし');
});

it('keeps flat picking under the tree canopy for arbitrary camera angles',()=>{
  for(const yaw of [0,.73,2.7,4.14]){
    const camera=new T.OrthographicCamera(-20,20,12,-12,.1,200);
    camera.position.set(26*Math.sin(yaw),45,26*Math.cos(yaw));
    camera.lookAt(0,0,0);camera.updateMatrixWorld();
    const v=new T.Vector3(-16,0,5).project(camera),ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(v.x,v.y),camera);
    const p=groundPoint(ray)!;
    expect(p.x).toBeCloseTo(-16);expect(p.z).toBeCloseTo(5);
    expect(obstacleAt(p)?.kind).toBe('grove');
  }
});

it('blends neighboring tile vertices, frees culled geometry and repeats ground cover on return',()=>{
  const chunks=new Chunks(20261220),t=new Terrain(new T.Scene(),chunks);
  t.refresh(0,0);
  expect(t.meshes.size).toBe(25);expect(chunks.loaded.size).toBe(25);
  const old=t.meshes.get('-1,0')!,right=t.meshes.get('0,0')!;
  const pixels=(old.material as T.MeshStandardMaterial).map!.image.data as Uint8Array;
  expect(pixels.every(k=>k>=166)).toBe(true); // grain must saturate, never wrap to black
  const stride=old.geometry.parameters.widthSegments+1;
  for(let row=0;row<stride;row++){
    const v=(m:typeof old,i:number)=>new T.Vector3().fromBufferAttribute(m.geometry.attributes.color,row*stride+i);
    expect(v(old,stride-1)).toEqual(v(right,0));
  }
  const scatter=(m:typeof old)=>(m.children[0] as T.Mesh).geometry;
  const sample=scatter(old).attributes.position.array.slice(0,180);
  let disposed=0;
  old.geometry.addEventListener('dispose',()=>disposed++);
  expect(new Set([...t.meshes.values()].map(scatter)).size).toBeLessThanOrEqual(11);
  t.setDetail(false);t.refresh(256,-172);
  expect(disposed).toBe(1);
  expect([...t.meshes.values()].every(m=>!m.children[0].visible)).toBe(true);
  t.refresh(0,0);
  expect(scatter(t.meshes.get('-1,0')!)).toBe(scatter(old));
  expect(scatter(t.meshes.get('-1,0')!).attributes.position.array.slice(0,180)).toEqual(sample);
  t.setDetail(true);expect(t.meshes.get('0,0')!.children[0].visible).toBe(true);
});

it('maps fog to cell centers including negative coordinates and only uploads when needed',()=>{
  const f=new Fog(),overlay=new FogOverlay(new T.Scene(),f);
  const reset=()=>overlay.refresh(-1,-2);
  f.update([{position:{x:-2,z:2},radius:1}]);
  reset();
  const alpha=(x:number,z:number)=>overlay.map.image.data[4*((31-z)*63+31+x)+3];
  expect(overlay.mesh.position.x).toBe(-2);
  expect(alpha(0,1)).toBe(0);expect(alpha(0,-1)).toBeGreaterThan(0);
  const initial=overlay.map.version;reset();expect(overlay.map.version).toBe(initial);
  f.update([]);reset();expect(overlay.map.version).toBeGreaterThan(initial);
  expect(alpha(0,1)).toBeGreaterThan(0);expect(alpha(0,1)).toBeLessThan(alpha(0,-1));
});
