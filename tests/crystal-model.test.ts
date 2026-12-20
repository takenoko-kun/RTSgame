import {it,expect} from 'vitest';import {Box3,Vector3} from 'three';import {crystalWorker,animateCrystalWorker} from '../src/render/crystal';
it('creates a compact hovering worker with animated gathering arms',()=>{const g=crystalWorker();const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(1);expect(b.z).toBeLessThan(1);expect(g.userData.arms).toHaveLength(2);animateCrystalWorker(g,.5,true);expect(g.userData.body.position.y).not.toBe(0);expect(g.userData.arms[0].rotation.x).not.toBe(0);});

import {crystalRaider,animateCrystalRaider} from '../src/render/crystal';
it('animates paired raider blades and resets attack pose',()=>{const g=crystalRaider();const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(1.7);expect(b.z).toBeLessThan(1.7);animateCrystalRaider(g,.5,.5);expect(g.userData.blades[0].position.z).toBeCloseTo(.4);animateCrystalRaider(g,1,1);expect(g.userData.blades[0].position.z).toBeCloseTo(.15);});

import {crystalHeavy,animateCrystalHeavy} from '../src/render/crystal';
it('heavy crystal has paired armor and bounded recoil',()=>{const g=crystalHeavy();const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(2.6);expect(b.z).toBeLessThan(2.6);expect(g.userData.armor).toHaveLength(2);animateCrystalHeavy(g,.5,.5);expect(g.userData.emitter.position.z).toBeCloseTo(.47);animateCrystalHeavy(g,1,1);expect(g.userData.emitter.position.z).toBeCloseTo(.65);});
