import { describe, expect, it } from 'vitest';
import {
  cycleUnlockedSkin,
  findNextLockedSkin,
  isMascotSkinId,
  listUnlockedSkins,
} from '../../src/domain/progression/mascotSkins';

describe('mascotSkins', () => {
  it('libera visuais conforme as estrelas', () => {
    expect(listUnlockedSkins(0)).toEqual(['classic']);
    expect(listUnlockedSkins(12)).toEqual(['classic', 'lime']);
    expect(listUnlockedSkins(72)).toHaveLength(5);
    expect(listUnlockedSkins(120)).toHaveLength(7);
    expect(listUnlockedSkins(216)).toHaveLength(9);
  });

  it('indica o próximo visual a liberar', () => {
    expect(findNextLockedSkin(0)).toBe('lime');
    expect(findNextLockedSkin(72)).toBe('ruby');
    expect(findNextLockedSkin(120)).toBe('emerald');
    expect(findNextLockedSkin(185)).toBeUndefined();
  });

  it('alterna só entre os liberados', () => {
    expect(cycleUnlockedSkin('classic', 0)).toBe('classic');
    expect(cycleUnlockedSkin('classic', 30)).toBe('lime');
    expect(cycleUnlockedSkin('violet', 30)).toBe('classic');
  });

  it('valida ids', () => {
    expect(isMascotSkinId('gold')).toBe(true);
    expect(isMascotSkinId('rainbow')).toBe(false);
  });
});
