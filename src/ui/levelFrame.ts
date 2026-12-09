import Phaser from 'phaser';
import { SceneKeys } from '../config/sceneKeys';
import { portraitFontSizes, portraitMetrics, themeColors } from '../config/theme';
import { translate } from '../services/i18n/i18n';
import { createButton, type Button } from './Button';
import { showConfirmDialog } from './ConfirmDialog';
import { getDesignCenter, getVisibleBounds } from './layout';
import { createTopBar, getTopBarBottom } from './TopBar';

/**
 * Moldura comum das fases com o celular em pé, de cima para baixo:
 * barra superior, faixa do Bóris, conteúdo da fase e, na base, a linha de ação.
 */
export interface PortraitLevelFrame {
  readonly mascot: { readonly x: number; readonly y: number };
  readonly mascotBubbleWidth: number;
  /** Onde o conteúdo da fase começa (abaixo do Bóris). */
  readonly contentTop: number;
  /** Centro da linha de ação (Confirmar e o botão ao lado). */
  readonly actionRowY: number;
  /** Onde o conteúdo da fase precisa terminar (acima da linha de ação). */
  readonly actionRowTop: number;
}

const mascotStripHeight = 140;
const mascotX = 60;
const mascotBubbleWidth = 580;

export function measurePortraitLevelFrame(): PortraitLevelFrame {
  const { bottom } = getVisibleBounds();
  const { wideGap, gap, primaryButtonHeight } = portraitMetrics;
  const barBottom = getTopBarBottom();
  const actionRowY = bottom - wideGap - primaryButtonHeight / 2;
  return {
    mascot: { x: mascotX, y: barBottom + mascotStripHeight / 2 },
    mascotBubbleWidth,
    contentTop: barBottom + mascotStripHeight,
    actionRowY,
    actionRowTop: actionRowY - primaryButtonHeight / 2 - gap,
  };
}

export interface LevelTopBarOptions {
  readonly title: string;
  readonly titleColor?: string;
  /** Há algo montado que se perde ao sair? Então pede confirmação. */
  readonly hasUnsavedProgress: () => boolean;
  readonly onHelp: () => void;
}

/** Barra superior de fase: voltar (confirmando se há montagem) e "⋯" com som e ajuda. */
export function createLevelTopBar(scene: Phaser.Scene, options: LevelTopBarOptions): void {
  const goToMenu = (): void => {
    scene.scene.start(SceneKeys.Menu);
  };
  createTopBar(scene, {
    title: options.title,
    titleColor: options.titleColor ?? themeColors.textPrimary,
    onBack: () => {
      if (!options.hasUnsavedProgress()) {
        goToMenu();
        return;
      }
      showConfirmDialog(scene, {
        message: translate('leave.message'),
        confirmLabel: translate('leave.confirm'),
        cancelLabel: translate('leave.cancel'),
        onConfirm: goToMenu,
      });
    },
    optionItems: [{ label: translate('options.help'), onSelect: options.onHelp }],
  });
}

export interface ActionRowButton {
  readonly label: string;
  readonly onClick: () => void;
}

export interface PortraitActionRowOptions {
  readonly positionY: number;
  /** Botão menor à esquerda (ajuda, recomeçar). */
  readonly leadingButton?: ActionRowButton & { readonly width: number };
  readonly confirmButton: ActionRowButton;
}

/** Linha de ação na base: Confirmar largo e, se houver, um botão menor à esquerda. */
export function createPortraitActionRow(
  scene: Phaser.Scene,
  options: PortraitActionRowOptions,
): Button {
  const { contentWidth, gap, primaryButtonHeight } = portraitMetrics;
  const left = getDesignCenter().x - contentWidth / 2;
  const right = left + contentWidth;
  const leadingButton = options.leadingButton;
  let confirmLeft = left;
  if (leadingButton !== undefined) {
    createButton(scene, left + leadingButton.width / 2, options.positionY, {
      label: leadingButton.label,
      variant: 'secondary',
      fontSize: portraitFontSizes.body,
      minWidth: leadingButton.width,
      minHeight: primaryButtonHeight,
      onClick: leadingButton.onClick,
    });
    confirmLeft = left + leadingButton.width + gap;
  }
  return createButton(scene, (confirmLeft + right) / 2, options.positionY, {
    label: options.confirmButton.label,
    variant: 'accent',
    fontSize: portraitFontSizes.emphasis,
    minWidth: right - confirmLeft,
    minHeight: primaryButtonHeight,
    onClick: options.confirmButton.onClick,
  });
}
