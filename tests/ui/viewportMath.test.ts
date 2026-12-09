import { describe, expect, it } from 'vitest';
import {
  computeCenteredCameraScroll,
  computeDesignSize,
  computeRenderScale,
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

describe('computeRenderScale', () => {
  it('acompanha a densidade de um iPhone (3 pixels por ponto)', () => {
    // 393 pt × 3 = 1179 pixels para 720 de design: 1,64, arredondado para 1,75.
    expect(computeRenderScale(393, 659, { width: 720, height: 1207 }, 3)).toBe(1.75);
  });

  it('não passa do máximo', () => {
    expect(computeRenderScale(430, 932, { width: 720, height: 1560 }, 3)).toBe(2);
  });

  it('não passa de 1× quando a tela tem menos pixels que a área de design', () => {
    expect(computeRenderScale(1280, 720, { width: 1280, height: 720 }, 1)).toBe(1);
  });

  it('arredonda para cima em passos de 0,25', () => {
    expect(computeRenderScale(1600, 900, { width: 1280, height: 720 }, 1)).toBe(1.25);
  });
});

describe('computeCenteredCameraScroll', () => {
  it('sem zoom, centraliza a área de design', () => {
    expect(computeCenteredCameraScroll(800, 720, { width: 720, height: 720 }, 1)).toEqual({
      x: -40,
      y: 0,
    });
  });

  it('com zoom 2, a área de design continua no centro', () => {
    const scroll = computeCenteredCameraScroll(1600, 1440, { width: 720, height: 720 }, 2);
    // Visível: 800×720 em unidades de design; começa em x = −40.
    expect(scroll.x - (800 / 2 - 1600 / 2)).toBe(-40);
  });
});
