import Phaser from 'phaser';
import { fontFamily, portraitFontSizes, portraitMetrics, themeColors } from '../config/theme';
import { soundService } from '../services/serviceRegistry';
import { createButton } from './Button';
import { addScreenBackdrop, getDesignCenter } from './layout';
import { createPanel } from './Panel';

export interface ConfirmDialogOptions {
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
}

type DialogObject = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth;

const dialogDepth = 500;
const panelWidth = 620;
const panelHeight = 420;

/** Pergunta de sim ou não por cima de tudo (ex.: sair da fase e perder a montagem). */
export function showConfirmDialog(scene: Phaser.Scene, options: ConfirmDialogOptions): void {
  const center = getDesignCenter();
  const dialogObjects: DialogObject[] = [];
  const keep = <Kept extends DialogObject>(dialogObject: Kept): Kept => {
    dialogObject.setDepth(dialogDepth);
    dialogObjects.push(dialogObject);
    return dialogObject;
  };
  const close = (): void => {
    for (const dialogObject of dialogObjects) {
      dialogObject.destroy();
    }
  };

  keep(addScreenBackdrop(scene, 0x05070f, 0.85));
  keep(
    createPanel(scene, center.x, center.y, panelWidth, panelHeight, {
      borderColor: themeColors.accent,
    }),
  );
  keep(
    scene.add
      .text(center.x, center.y - 100, options.message, {
        fontFamily,
        fontSize: `${portraitFontSizes.body}px`,
        fontStyle: 'bold',
        color: themeColors.textPrimary,
        align: 'center',
        wordWrap: { width: panelWidth - 80 },
      })
      .setOrigin(0.5),
  );
  keep(
    createButton(scene, center.x, center.y + 20, {
      label: options.cancelLabel,
      variant: 'success',
      fontSize: portraitFontSizes.body,
      minWidth: panelWidth - 80,
      minHeight: portraitMetrics.touchTargetMinimum,
      onClick: () => {
        soundService.playClick();
        close();
      },
    }),
  );
  keep(
    createButton(scene, center.x, center.y + 140, {
      label: options.confirmLabel,
      variant: 'secondary',
      fontSize: portraitFontSizes.body,
      minWidth: panelWidth - 80,
      minHeight: portraitMetrics.touchTargetMinimum,
      onClick: () => {
        soundService.playClick();
        close();
        options.onConfirm();
      },
    }),
  );
}
