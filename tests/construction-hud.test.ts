import {describe,expect,it} from 'vitest';
import {Group} from 'three';
import {buildings,type BuildingKind} from '../src/core/construction';
import {constructionVisual,facility} from '../src/render/machines';
import {organicFacilities} from '../src/render/organic';
import {crystalFacilityModels} from '../src/render/crystal';
import {commandArt} from '../src/command-art';

describe('construction commands and live building previews',()=>{
 const kinds=Object.keys(buildings) as BuildingKind[];
 it('offers a distinct miniature for every construction role',()=>{
  expect(new Set(kinds.map(commandArt)).size).toBe(kinds.length);
 });
 for(const kind of kinds){
  for(const race of ['machine','organic','crystal'] as const){
   it(race+' '+kind+' renders construction without hiding the HUD',()=>{
    const model=race==='machine'?facility(kind):race==='organic'?organicFacilities[kind]():crystalFacilityModels[kind]();
    const hp=new Group();model.add(hp);
    const stages=model.children.slice(0,4);
    expect(stages).toHaveLength(4);
    constructionVisual(model,0);
    expect(stages.map(g=>g.visible)).toEqual([true,false,false,false]);
    constructionVisual(model,.625);
    expect(stages[2].scale.y).toBeCloseTo(.5);
    expect(stages[3].visible).toBe(false);
    expect(hp.visible).toBe(true);
    expect(hp.scale.y).toBe(1);
    constructionVisual(model,1);
    expect(stages.every(g=>g.visible&&g.scale.y===1)).toBe(true);
   });
  }
 }
});
