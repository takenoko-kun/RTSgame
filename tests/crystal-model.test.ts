import {it,expect} from 'vitest';import {Box3,Vector3} from 'three';import {crystalWorker,animateCrystalWorker} from '../src/render/crystal';
it('creates a compact hovering worker with animated gathering arms',()=>{const g=crystalWorker();const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(1);expect(b.z).toBeLessThan(1);expect(g.userData.arms).toHaveLength(2);animateCrystalWorker(g,.5,true);expect(g.userData.body.position.y).not.toBe(0);expect(g.userData.arms[0].rotation.x).not.toBe(0);});

import {crystalRaider,animateCrystalRaider} from '../src/render/crystal';
it('animates paired raider blades and resets attack pose',()=>{const g=crystalRaider();const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(1.7);expect(b.z).toBeLessThan(1.7);animateCrystalRaider(g,.5,.5);expect(g.userData.blades[0].position.z).toBeCloseTo(.4);animateCrystalRaider(g,1,1);expect(g.userData.blades[0].position.z).toBeCloseTo(.15);});

import {crystalHeavy,animateCrystalHeavy} from '../src/render/crystal';
it('heavy crystal has paired armor and bounded recoil',()=>{const g=crystalHeavy();const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(2.6);expect(b.z).toBeLessThan(2.6);expect(g.userData.armor).toHaveLength(2);animateCrystalHeavy(g,.5,.5);expect(g.userData.emitter.position.z).toBeCloseTo(.47);animateCrystalHeavy(g,1,1);expect(g.userData.emitter.position.z).toBeCloseTo(.65);});

import {crystalCommander,animateCrystalCommander} from '../src/render/crystal';
it('commander has eight orbiting crystals and reversible resonance',()=>{const g=crystalCommander();expect(g.userData.halo.children).toHaveLength(8);animateCrystalCommander(g,1,1);expect(g.userData.halo.scale.x).toBeGreaterThan(1);expect(g.userData.halo.rotation.y).toBeCloseTo(.35);animateCrystalCommander(g,2,0);expect(g.userData.halo.scale.x).toBe(1);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(4.3);expect(b.z).toBeLessThan(4.3);});

import {crystalScout,animateCrystalScout} from '../src/render/crystal';
it('scout has compact dimensions and rotating sensor',()=>{const g=crystalScout();const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(.8);expect(b.z).toBeLessThan(.8);expect(g.userData.sensor.children).toHaveLength(3);animateCrystalScout(g,1,true);expect(g.userData.sensor.rotation.y).toBe(2);expect(g.userData.body.rotation.x).toBeCloseTo(-.16);animateCrystalScout(g,2,false);expect(g.userData.body.rotation.x).toBe(0);});

import {crystalWalker,animateCrystalWalker} from '../src/render/crystal';
it('walker has six articulated legs and elevated anti-air emitters',()=>{const g=crystalWalker();expect(g.userData.legs).toHaveLength(6);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(2);expect(b.z).toBeLessThan(2);animateCrystalWalker(g,.2,true,.5);expect(g.userData.legs[0].rotation.x).not.toBe(0);expect(g.userData.aim.rotation.x).toBeCloseTo(-.55);expect(g.userData.aim.position.z).toBeCloseTo(-.12);animateCrystalWalker(g,0,false,0);expect(g.userData.aim.position.z).toBeCloseTo(0);});

import {crystalArtillery,animateCrystalArtillery} from '../src/render/crystal';
it('artillery has four focusing crystals and reversible recoil',()=>{const g=crystalArtillery();expect(g.userData.focus.children).toHaveLength(4);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThanOrEqual(2);expect(b.z).toBeLessThan(2.5);animateCrystalArtillery(g,1,.5);expect(g.userData.cannon.position.z).toBeCloseTo(-.15);expect(g.userData.focus.scale.x).toBeCloseTo(1.2);animateCrystalArtillery(g,2,1);expect(g.userData.cannon.position.z).toBeCloseTo(.05);expect(g.userData.focus.scale.x).toBeCloseTo(1);});

import {crystalAircraft,animateCrystalAircraft} from '../src/render/crystal';
it('aircraft has two wings and bounded banking',()=>{const g=crystalAircraft();expect(g.userData.wings).toHaveLength(2);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(2);expect(b.z).toBeLessThan(2);animateCrystalAircraft(g,1,2,.5);expect(g.userData.body.rotation.z).toBeCloseTo(-.35);expect(g.userData.wings[0].rotation.y).toBeCloseTo(-.18);animateCrystalAircraft(g,2,0,1);expect(g.userData.body.rotation.z).toBeCloseTo(0);expect(g.userData.wings[0].rotation.y).toBeCloseTo(0);});

import {crystalHealer,animateCrystalHealer,crystalModels} from '../src/render/crystal';
it('healer has four orbiting shards and reversible healing pulse',()=>{const g=crystalHealer();expect(g.userData.orbit.children).toHaveLength(4);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(1.2);expect(b.z).toBeLessThan(1.2);animateCrystalHealer(g,1,true);expect(g.userData.orbit.scale.x).toBeGreaterThan(1);animateCrystalHealer(g,2,false);expect(g.userData.orbit.scale.x).toBe(1);});
it('registers nine distinct crystal model factories',()=>{expect(Object.keys(crystalModels).sort()).toEqual(['worker','light','heavy','commander','scout','walker','artillery','aircraft','drone'].sort());expect(new Set(Object.values(crystalModels)).size).toBe(9);});

it('all crystal factories produce independent finite model transforms',()=>{for(const make of Object.values(crystalModels)){const a=make(),b=make();expect(a).not.toBe(b);expect(a.children[0]).not.toBe(b.children[0]);a.position.x=10;expect(b.position.x).toBe(0);a.updateMatrixWorld(true);a.traverse(o=>{expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true);});const bounds=new Box3().setFromObject(a);expect(bounds.isEmpty()).toBe(false);expect(bounds.min.y).toBeGreaterThanOrEqual(-.01);}});

import {crystalHeadquarters,animateCrystalHeadquarters} from '../src/render/crystal';
it('headquarters fits its footprint and animates eight orbiting crystals',()=>{const g=crystalHeadquarters();expect(g.userData.orbit.children).toHaveLength(8);animateCrystalHeadquarters(g,1);expect(g.userData.orbit.rotation.y).toBeCloseTo(.18);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThanOrEqual(7.8);expect(b.z).toBeLessThanOrEqual(7.8);});

import {crystalGenerator,animateCrystalGenerator} from '../src/render/crystal';
it('generator fits four-meter footprint and has four construction stages',()=>{const g=crystalGenerator();expect(g.children).toHaveLength(4);expect(g.userData.orbit.children).toHaveLength(6);animateCrystalGenerator(g,1,1);expect(g.userData.core.scale.y).not.toBe(1.1);animateCrystalGenerator(g,1,0);expect(g.userData.core.scale.y).toBeCloseTo(1.1);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(4);expect(b.z).toBeLessThan(4);});

import {crystalSupply,animateCrystalSupply} from '../src/render/crystal';
it('supply has four stages and four independently animated pods',()=>{const g=crystalSupply();expect(g.children).toHaveLength(4);expect(g.userData.pods).toHaveLength(4);animateCrystalSupply(g,1,1);expect(g.userData.pods[0].position.y).not.toBe(1.05);animateCrystalSupply(g,1,0);expect(g.userData.pods[0].scale.y).toBeCloseTo(.58);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(4);expect(b.z).toBeLessThan(4);});

import {crystalStorage,animateCrystalStorage} from '../src/render/crystal';
it('storage shows bounded fill across four reserve crystals',()=>{const g=crystalStorage();expect(g.children).toHaveLength(4);expect(g.userData.reserves).toHaveLength(4);animateCrystalStorage(g,1,.5,true);expect(g.userData.reserves[0].scale.y).toBeCloseTo(.65);expect(g.userData.reserves[3].scale.y).toBeCloseTo(.18);animateCrystalStorage(g,2,2,false);expect(g.userData.reserves[3].scale.y).toBeCloseTo(.65);expect(g.userData.intake.scale.y).toBeCloseTo(.35);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(4);expect(b.z).toBeLessThan(4);});

import {crystalGroundTransfer,animateCrystalGroundTransfer} from '../src/render/crystal';
it('ground transfer has four stages and reversible bounded formation',()=>{const g=crystalGroundTransfer();expect(g.children).toHaveLength(4);expect(g.userData.pylons).toHaveLength(4);expect(g.userData.ring.children).toHaveLength(8);animateCrystalGroundTransfer(g,1,2,true);expect(g.userData.projection.visible).toBe(true);expect(g.userData.projection.scale.y).toBeCloseTo(.65);const b=new Box3().setFromObject(g).getSize(new Vector3());expect(b.x).toBeLessThan(6);expect(b.z).toBeLessThan(6);animateCrystalGroundTransfer(g,2,1,false);expect(g.userData.projection.visible).toBe(false);expect(g.userData.ring.rotation.y).toBe(0);expect(g.userData.pylons[0].scale.y).toBeCloseTo(.9);animateCrystalGroundTransfer(g,NaN,NaN,true);expect(g.userData.projection.visible).toBe(false);expect(g.userData.ring.rotation.y).toBe(0);});
