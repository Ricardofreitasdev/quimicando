import { describe, expect, it } from 'vitest';
import {
  computeDesignSize,
  computePortraitDesignHeight,
  computeVisibleBounds,
  designUnitsPerCssPixel,
  detectOrientation,
  landscapeDesignSize,
  portraitMaximumDesignHeight,
  portraitMinimumDesignHeight,
} from '../../src/ui/viewport/viewportMath';

describe('detectOrientation', () => {
  it('só considera retrato quando a tela é claramente mais alta', () => {
    expect(detectOrientation(390, 844)).toBe('portrait');
    expect(detectOrientation(1280, 720)).toBe('landscape');
    expect(detectOrientation(800, 820)).toBe('landscape');
  });
});

describe('computePortraitDesignHeight', () => {
  it('acompanha a proporção da tela', () => {
    expect(computePortraitDesignHeight(360, 700)).toBe(1400);
    expect(computePortraitDesignHeight(393, 659)).toBe(1207);
  });

  it('respeita o mínimo e o máximo', () => {
    expect(computePortraitDesignHeight(375, 553)).toBe(portraitMinimumDesignHeight);
    expect(computePortraitDesignHeight(300, 1000)).toBe(portraitMaximumDesignHeight);
  });
});

describe('computeDesignSize', () => {
  it('usa 1280×720 fixo em paisagem', () => {
    expect(computeDesignSize(1920, 1080)).toEqual(landscapeDesignSize);
  });

  it('usa 720 de largura no retrato', () => {
    expect(computeDesignSize(360, 800)).toEqual({ width: 720, height: 1560 });
  });
});

describe('designUnitsPerCssPixel', () => {
  it('converte pixels da tela em unidades de design', () => {
    expect(designUnitsPerCssPixel(360, 700, { width: 720, height: 1400 })).toBe(2);
  });
});

describe('computeVisibleBounds', () => {
  it('desconta notch e barra de gestos', () => {
    expect(computeVisibleBounds({ width: 720, height: 1400 }, { top: 100, bottom: 60 })).toEqual({
      top: 100,
      bottom: 1340,
      left: 0,
      right: 720,
    });
  });
});
