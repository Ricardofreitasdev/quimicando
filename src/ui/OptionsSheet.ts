import Phaser from 'phaser';
import { portraitFontSizes, portraitMetrics, themeColors } from '../config/theme';
import { translate } from '../services/i18n/i18n';
import { soundService, toggleSoundMuted } from '../services/serviceRegistry';
import { createButton } from './Button';
import { addScreenBackdrop, getDesignCenter, getVisibleBounds } from './layout';
import { createPanel } from './Panel';

export interface OptionsSheetItem {
  readonly label: string;
  readonly onSelect: () => void;
}

type SheetObject = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth;

const sheetDepth = 450;
const rowSpacing = portraitMetrics.touchTargetMinimum + portraitMetrics.gap;
const sheetPadding = 40;

function describeSoundState(): string {
  return translate(soundService.isMuted() ? 'sound.off' : 'sound.on');
}

/**
 * Folha de opções que sobe da base da tela (perto do polegar): som, os itens da tela
 * e "Fechar". Tocar fora também fecha.
 */
export function showOptionsSheet(scene: Phaser.Scene, items: readonly OptionsSheetItem[]): void {
  const centerX = getDesignCenter().x;
  const sheetObjects: SheetObject[] = [];
  const keep = <Kept extends SheetObject>(sheetObject: Kept): Kept => {
    sheetObject.setDepth(sheetDepth);
    sheetObjects.push(sheetObject);
    return sheetObject;
  };
  const close = (): void => {
    for (const sheetObject of sheetObjects) {
      sheetObject.destroy();
    }
  };

  keep(addScreenBackdrop(scene, 0x05070f, 0.75)).on('pointerup', close);

  const rowCount = items.length + 2;
  const sheetHeight = rowCount * rowSpacing + sheetPadding * 2;
  const sheetBottom = getVisibleBounds().bottom - portraitMetrics.gap;
  const sheetTop = sheetBottom - sheetHeight;
  keep(
    createPanel(
      scene,
      centerX,
      sheetTop + sheetHeight / 2,
      portraitMetrics.contentWidth,
      sheetHeight,
      { borderColor: themeColors.primary },
    ),
  ).setInteractive(
    new Phaser.Geom.Rectangle(
      centerX - portraitMetrics.contentWidth / 2,
      sheetTop,
      portraitMetrics.contentWidth,
      sheetHeight,
    ),
    Phaser.Geom.Rectangle.Contains,
  );

  const buttonWidth = portraitMetrics.contentWidth - sheetPadding * 2;
  const rowY = (rowIndex: number): number =>
    sheetTop + sheetPadding + rowSpacing * rowIndex + rowSpacing / 2;
  const addRow = (
    rowIndex: number,
    label: string,
    variant: 'primary' | 'secondary',
    onSelect: () => void,
  ): ReturnType<typeof createButton> =>
    keep(
      createButton(scene, centerX, rowY(rowIndex), {
        label,
        variant,
        fontSize: portraitFontSizes.body,
        minWidth: buttonWidth,
        minHeight: portraitMetrics.touchTargetMinimum,
        onClick: onSelect,
      }),
    );

  const soundButton = addRow(0, describeSoundState(), 'primary', () => {
    toggleSoundMuted();
    soundService.playClick();
    soundButton.setLabel(describeSoundState());
  });
  items.forEach((item, itemIndex) => {
    addRow(itemIndex + 1, item.label, 'primary', () => {
      soundService.playClick();
      close();
      item.onSelect();
    });
  });
  addRow(rowCount - 1, translate('options.close'), 'secondary', () => {
    soundService.playClick();
    close();
  });
}
