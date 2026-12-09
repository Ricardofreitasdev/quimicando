import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';
import type { AtomComposition } from '../domain/atom/Atom';
import { particleBuildOrder, type ParticleCountKey } from '../domain/level/guideSteps';
import type { LevelGuidance } from '../domain/level/LevelDefinition';
import { translate, type TranslationKey } from '../services/i18n/i18n';
import { createPanel } from './Panel';
import { particleAppearances } from './particleAppearance';

/** regular: paisagem. large: celular em pé, com textos maiores. */
export type MissionPanelSizing = 'regular' | 'large';

interface MissionPanelMetrics {
  readonly width: number;
  readonly rowHeight: number;
  readonly headerHeight: number;
  readonly titleFontSize: number;
  readonly nameFontSize: number;
  readonly formulaFontSize: number;
  readonly valueFontSize: number;
  readonly iconRadius: number;
  readonly iconFontSize: number;
  readonly iconX: number;
  readonly nameX: number;
  readonly formulaX: number;
  readonly valueRightInset: number;
  readonly checkRightInset: number;
}

const metricsBySizing: Readonly<Record<MissionPanelSizing, MissionPanelMetrics>> = {
  regular: {
    width: 330,
    rowHeight: 46,
    headerHeight: 40,
    titleFontSize: 16,
    nameFontSize: 20,
    formulaFontSize: 17,
    valueFontSize: 22,
    iconRadius: 13,
    iconFontSize: 16,
    iconX: 30,
    nameX: 54,
    formulaX: 146,
    valueRightInset: 48,
    checkRightInset: 22,
  },
  large: {
    width: 340,
    rowHeight: 56,
    headerHeight: 40,
    titleFontSize: 22,
    nameFontSize: 24,
    formulaFontSize: 22,
    valueFontSize: 30,
    iconRadius: 16,
    iconFontSize: 20,
    iconX: 30,
    nameX: 56,
    formulaX: 160,
    valueRightInset: 50,
    checkRightInset: 24,
  },
};

/** Altura do painel, para quem precisa reservar espaço para ele. */
export function measureMissionPanelHeight(sizing: MissionPanelSizing): number {
  const metrics = metricsBySizing[sizing];
  return metrics.headerHeight + metrics.rowHeight * particleBuildOrder.length + 10;
}

interface MissionRow {
  readonly valueText: Phaser.GameObjects.Text;
  readonly checkText: Phaser.GameObjects.Text;
}

/**
 * Lista de partículas da missão. O nível de ajuda define o que aparece:
 * alvo exato com ✓, só a fórmula, ou apenas a contagem atual.
 */
export class MissionPanel {
  private readonly rows: Record<ParticleCountKey, MissionRow>;
  private readonly metrics: MissionPanelMetrics;

  constructor(
    private readonly scene: Phaser.Scene,
    centerX: number,
    topY: number,
    private readonly guidance: LevelGuidance,
    private readonly target: AtomComposition,
    /** Íon: a fórmula dos elétrons vira "= Z − carga". */
    private readonly isIon = false,
    sizing: MissionPanelSizing = 'regular',
  ) {
    this.metrics = metricsBySizing[sizing];
    const { width, rowHeight, headerHeight } = this.metrics;
    const panelHeight = measureMissionPanelHeight(sizing);
    createPanel(scene, centerX, topY + panelHeight / 2, width, panelHeight);
    scene.add
      .text(centerX, topY + headerHeight / 2, translate('mission.panelTitle'), {
        fontFamily,
        fontSize: `${this.metrics.titleFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);

    const createRowAt = (particleKey: ParticleCountKey): MissionRow => {
      const rowIndex = particleBuildOrder.indexOf(particleKey);
      return this.createRow(
        particleKey,
        centerX,
        topY + headerHeight + rowHeight * (rowIndex + 0.5),
      );
    };
    this.rows = {
      protonCount: createRowAt('protonCount'),
      neutronCount: createRowAt('neutronCount'),
      electronCount: createRowAt('electronCount'),
    };
  }

  update(current: AtomComposition): void {
    const showsTargets = this.guidance === 'step-by-step' || this.guidance === 'show-targets';
    for (const particleKey of particleBuildOrder) {
      const row = this.rows[particleKey];
      const currentCount = current[particleKey];
      const targetCount = this.target[particleKey];
      row.valueText.setText(showsTargets ? `${currentCount} / ${targetCount}` : `${currentCount}`);
      row.checkText.setVisible(showsTargets && currentCount === targetCount);
    }
  }

  private createRow(particleKey: ParticleCountKey, centerX: number, rowY: number): MissionRow {
    const appearance = particleAppearances[particleKey];
    const metrics = this.metrics;
    const left = centerX - metrics.width / 2;
    const right = left + metrics.width;

    this.scene.add.circle(
      left + metrics.iconX,
      rowY,
      metrics.iconRadius,
      toColorNumber(appearance.color),
    );
    this.scene.add
      .text(left + metrics.iconX, rowY, appearance.chargeSymbol, {
        fontFamily,
        fontSize: `${metrics.iconFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.background,
      })
      .setOrigin(0.5);
    this.scene.add
      .text(left + metrics.nameX, rowY, translate(appearance.nameKey), {
        fontFamily,
        fontSize: `${metrics.nameFontSize}px`,
        color: themeColors.textPrimary,
      })
      .setOrigin(0, 0.5);

    if (this.guidance === 'formulas') {
      this.scene.add
        .text(left + metrics.formulaX, rowY, translate(this.formulaKeyFor(particleKey)), {
          fontFamily,
          fontSize: `${metrics.formulaFontSize}px`,
          color: themeColors.textSecondary,
        })
        .setOrigin(0, 0.5);
    }

    // Com fórmulas não há ✓: o número vai para a borda e sobra espaço para a fórmula.
    const isLargeWithFormulas = this.guidance === 'formulas' && metrics === metricsBySizing.large;
    const valueRightInset = isLargeWithFormulas
      ? metrics.checkRightInset - 8
      : metrics.valueRightInset;
    const valueText = this.scene.add
      .text(right - valueRightInset, rowY, '', {
        fontFamily,
        fontSize: `${metrics.valueFontSize}px`,
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(1, 0.5);
    const checkText = this.scene.add
      .text(right - metrics.checkRightInset, rowY, '✓', {
        fontFamily,
        fontSize: `${Math.max(metrics.valueFontSize, 24)}px`,
        fontStyle: 'bold',
        color: themeColors.success,
      })
      .setOrigin(0.5)
      .setVisible(false);

    return { valueText, checkText };
  }

  private formulaKeyFor(particleKey: ParticleCountKey): TranslationKey {
    if (this.isIon && particleKey === 'electronCount') {
      return 'mission.formula.ionElectronCount';
    }
    return `mission.formula.${particleKey}`;
  }
}
