import { describe, expect, it } from 'vitest';
import { firstCampaignIndexOfWorld, locateLevel } from '../../src/domain/progression/campaign';

const levelCountsByWorld = [24, 16];

describe('locateLevel', () => {
  it('localiza fases do primeiro e do segundo mundo', () => {
    expect(locateLevel(levelCountsByWorld, 0)).toEqual({
      worldIndex: 0,
      levelIndexInWorld: 0,
      levelCountInWorld: 24,
    });
    expect(locateLevel(levelCountsByWorld, 23).worldIndex).toBe(0);
    expect(locateLevel(levelCountsByWorld, 24)).toEqual({
      worldIndex: 1,
      levelIndexInWorld: 0,
      levelCountInWorld: 16,
    });
  });

  it('recusa índice fora da campanha', () => {
    expect(() => locateLevel(levelCountsByWorld, 40)).toThrow(RangeError);
  });
});

describe('firstCampaignIndexOfWorld', () => {
  it('soma as fases dos mundos anteriores', () => {
    expect(firstCampaignIndexOfWorld(levelCountsByWorld, 0)).toBe(0);
    expect(firstCampaignIndexOfWorld(levelCountsByWorld, 1)).toBe(24);
  });
});
