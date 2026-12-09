import Phaser from 'phaser';
import { fontFamily, portraitFontSizes, portraitMetrics, themeColors } from '../config/theme';
import { translate } from '../services/i18n/i18n';
import { soundService } from '../services/serviceRegistry';
import { createButton } from './Button';
import { getDesignCenter, getDesignSize, getVisibleBounds } from './layout';
import { showOptionsSheet, type OptionsSheetItem } from './OptionsSheet';

export interface TopBarOptions {
  readonly title: string;
  readonly titleColor?: string;
  /** Sem valor: a tela não tem voltar (ex.: menu principal). */
  readonly onBack?: () => void;
  /** Itens extras da folha de opções, além de som e fechar. */
  readonly optionItems?: readonly OptionsSheetItem[];
}

const barButtonFontSize = portraitFontSizes.body;

/** Centro vertical da barra superior do celular em pé. */
export function getTopBarCenterY(): number {
  return getVisibleBounds().top + portraitMetrics.topBarHeight / 2;
}

/** Onde o conteúdo abaixo da barra superior pode começar. */
export function getTopBarBottom(): number {
  return getVisibleBounds().top + portraitMetrics.topBarHeight;
}

/**
 * Barra superior do celular em pé, igual em todas as telas: voltar sempre no canto
 * esquerdo, título no meio e "⋯" (som e opções) no canto direito.
 */
export function createTopBar(scene: Phaser.Scene, options: TopBarOptions): void {
  const centerY = getTopBarCenterY();
  const { sideMargin } = portraitMetrics;

  if (options.onBack !== undefined) {
    const onBack = options.onBack;
    const backButton = createButton(scene, 0, centerY, {
      label: translate('topBar.back'),
      variant: 'secondary',
      fontSize: barButtonFontSize,
      onClick: () => {
        soundService.playClick();
        onBack();
      },
    });
    backButton.setX(sideMargin + backButton.width / 2);
  }

  scene.add
    .text(getDesignCenter().x, centerY, options.title, {
      fontFamily,
      fontSize: `${portraitFontSizes.emphasis}px`,
      fontStyle: 'bold',
      color: options.titleColor ?? themeColors.textPrimary,
      align: 'center',
    })
    .setOrigin(0.5);

  const optionsButton = createButton(scene, 0, centerY, {
    label: '⋯',
    variant: 'secondary',
    fontSize: barButtonFontSize,
    minWidth: portraitMetrics.touchTargetMinimum,
    onClick: () => {
      soundService.playClick();
      showOptionsSheet(scene, options.optionItems ?? []);
    },
  });
  optionsButton.setX(getDesignSize().width - sideMargin - optionsButton.width / 2);
}
