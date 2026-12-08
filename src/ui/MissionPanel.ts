import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../config/theme';
import type { AtomComposition } from '../domain/atom/Atom';
import { particleBuildOrder, type ParticleCountKey } from '../domain/level/guideSteps';
import type { LevelGuidance } from '../domain/level/LevelDefinition';
import { translate, type TranslationKey } from '../services/i18n/i18n';
import { createPanel } from './Panel';
import { particleAppearances } from './particleAppearance';

const panelWidth = 330;
const rowHeight = 46;
const headerHeight = 40;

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

  constructor(
    private readonly scene: Phaser.Scene,
    centerX: number,
    topY: number,
    private readonly guidance: LevelGuidance,
    private readonly target: AtomComposition,
    /** Íon: a fórmula dos elétrons vira "= Z − carga". */
    private readonly isIon = false,
  ) {
    const panelHeight = headerHeight + rowHeight * particleBuildOrder.length + 10;
    createPanel(scene, centerX, topY + panelHeight / 2, panelWidth, panelHeight);
    scene.add
      .text(centerX, topY + 20, translate('mission.panelTitle'), {
        fontFamily,
        fontSize: '16px',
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
    const left = centerX - panelWidth / 2;

    this.scene.add.circle(left + 30, rowY, 13, toColorNumber(appearance.color));
    this.scene.add
      .text(left + 30, rowY, appearance.chargeSymbol, {
        fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: themeColors.background,
      })
      .setOrigin(0.5);
    this.scene.add
      .text(left + 54, rowY, translate(appearance.nameKey), {
        fontFamily,
        fontSize: '20px',
        color: themeColors.textPrimary,
      })
      .setOrigin(0, 0.5);

    if (this.guidance === 'formulas') {
      this.scene.add
        .text(left + 146, rowY, translate(this.formulaKeyFor(particleKey)), {
          fontFamily,
          fontSize: '17px',
          color: themeColors.highlight,
        })
        .setOrigin(0, 0.5);
    }

    const valueText = this.scene.add
      .text(left + panelWidth - 48, rowY, '', {
        fontFamily,
        fontSize: '22px',
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(1, 0.5);
    const checkText = this.scene.add
      .text(left + panelWidth - 22, rowY, '✓', {
        fontFamily,
        fontSize: '24px',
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
