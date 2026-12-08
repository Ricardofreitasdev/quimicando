import type { ElementDefinition } from '../domain/element/ElementDefinition';
import type { LevelDefinition } from '../domain/level/LevelDefinition';
import elementsData from './elements.json';
import atomBuilderLevelsData from './levels/atom-builder.json';

// JSON importado tem tipos largos (string); a integridade é garantida por tests/content.
export const elementDefinitions = elementsData as readonly ElementDefinition[];
export const atomBuilderLevels = atomBuilderLevelsData as readonly LevelDefinition[];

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
