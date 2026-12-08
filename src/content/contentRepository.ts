import type { ElementDefinition } from '../domain/element/ElementDefinition';
import type {
  BondLevelDefinition,
  CampaignLevel,
  CarbonLevelDefinition,
  LevelDefinition,
} from '../domain/level/LevelDefinition';
import { locateLevel, type LevelLocation } from '../domain/progression/campaign';
import elementsData from './elements.json';
import atomBuilderLevelsData from './levels/atom-builder.json';
import bondLevelsData from './levels/bonds.json';
import carbonLevelsData from './levels/carbon.json';
import ionLevelsData from './levels/ions.json';

// JSON importado tem tipos largos (string); a integridade é garantida por tests/content.
export const elementDefinitions = elementsData as readonly ElementDefinition[];
export const atomBuilderLevels = atomBuilderLevelsData as readonly LevelDefinition[];
export const ionLevels = ionLevelsData as readonly LevelDefinition[];
export const bondLevels = bondLevelsData as readonly BondLevelDefinition[];
export const carbonLevels = carbonLevelsData as readonly CarbonLevelDefinition[];

export type CampaignWorldId = 'atoms' | 'ions' | 'bonds' | 'carbon';

export interface CampaignWorld {
  readonly id: CampaignWorldId;
  readonly levels: readonly CampaignLevel[];
}

/** Mundos em ordem: o próximo abre quando o anterior é concluído. */
export const campaignWorlds: readonly CampaignWorld[] = [
  { id: 'atoms', levels: atomBuilderLevels },
  { id: 'ions', levels: ionLevels },
  { id: 'bonds', levels: bondLevels },
  { id: 'carbon', levels: carbonLevels },
];

/** Todas as fases da campanha em sequência; o índice da cena é a posição aqui. */
export const campaignLevels: readonly CampaignLevel[] = campaignWorlds.flatMap(
  (world) => world.levels,
);

const levelCountsByWorld = campaignWorlds.map((world) => world.levels.length);

export interface CampaignLevelLocation extends LevelLocation {
  readonly world: CampaignWorld;
}

export function locateCampaignLevel(campaignIndex: number): CampaignLevelLocation {
  const location = locateLevel(levelCountsByWorld, campaignIndex);
  const world = campaignWorlds[location.worldIndex];
  if (world === undefined) {
    throw new RangeError(`Mundo inexistente: ${location.worldIndex}`);
  }
  return { ...location, world };
}

export function findElementBySymbol(symbol: string): ElementDefinition | undefined {
  return elementDefinitions.find((element) => element.symbol === symbol);
}

export function findElementByAtomicNumber(atomicNumber: number): ElementDefinition | undefined {
  return elementDefinitions.find((element) => element.atomicNumber === atomicNumber);
}

export function getElementBySymbol(symbol: string): ElementDefinition {
  const element = findElementBySymbol(symbol);
  if (element === undefined) {
    throw new Error(`Elemento não encontrado no conteúdo: ${symbol}`);
  }
  return element;
}
