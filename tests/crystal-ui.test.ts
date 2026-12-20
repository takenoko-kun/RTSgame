import {it,expect} from 'vitest';
import {crystalBuildingNames,headquartersNames,civilizations} from '../src/core/civilizations';
import {buildings} from '../src/core/construction';
it('defines unique crystal names for every building and headquarters',()=>{expect(Object.keys(crystalBuildingNames).sort()).toEqual(Object.keys(buildings).sort());expect(new Set([...Object.values(crystalBuildingNames),headquartersNames.crystal]).size).toBe(14);expect(civilizations.crystal.specialResource).toBe('共鳴結晶');});
