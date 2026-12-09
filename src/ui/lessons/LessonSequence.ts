import Phaser from 'phaser';
import { portraitFontSizes, portraitMetrics, themeColors, toColorNumber } from '../../config/theme';
import { translate, type TranslationKey } from '../../services/i18n/i18n';
import { soundService } from '../../services/serviceRegistry';
import { createButton, type Button } from '../Button';
import { addScreenBackdrop, isPortraitLayout } from '../layout';
import { hideSceneMascots, Mascot } from '../mascot/Mascot';
import { createPanel } from '../Panel';
import {
  getLessonCardGeometry,
  LessonCardRenderer,
  lessonCards,
  type LessonCardId,
} from './lessonCards';

export interface LessonSequenceOptions {
  readonly cardIds: readonly LessonCardId[];
  /** Texto do botão no último cartão. */
  readonly finishLabelKey: TranslationKey;
  readonly onFinish: () => void;
  /** Mostra o botão "Pular" (só faz sentido em sequências longas). */
  readonly canSkip: boolean;
  /** Sobreposição: escurece e bloqueia o que estiver atrás. */
  readonly isOverlay: boolean;
}

const overlayDepth = 300;

type OwnedObject = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth;

/**
 * Sequência de cartões de lição comentados pelo Bóris. Usada no wizard
 * completo e nas lições curtas que aparecem antes de uma fase.
 */
export class LessonSequence {
  private readonly scene: Phaser.Scene;
  private readonly options: LessonSequenceOptions;
  private readonly renderer: LessonCardRenderer;
  private readonly mascot: Mascot;
  private readonly nextButton: Button;
  private readonly progressDots: Phaser.GameObjects.Arc[];
  private readonly ownedObjects: OwnedObject[] = [];
  private cardContent?: Phaser.GameObjects.Container;
  private cardPosition = 0;
  private showSceneMascots: () => void = () => undefined;

  constructor(scene: Phaser.Scene, options: LessonSequenceOptions) {
    this.scene = scene;
    this.options = options;
    this.renderer = new LessonCardRenderer(scene);
    const geometry = getLessonCardGeometry();
    const centerX = geometry.centerX;

    if (options.isOverlay) {
      this.showSceneMascots = hideSceneMascots(scene);
      // Opaco: nada da cena de trás vaza por baixo do cartão e dos pontinhos.
      this.own(addScreenBackdrop(scene, 0x05070f, 1));
    }
    this.own(
      createPanel(scene, centerX, geometry.centerY, geometry.width, geometry.height, {
        borderColor: themeColors.primary,
        surfaceAlpha: 1,
      }),
    );
    this.mascot = this.own(
      new Mascot(scene, geometry.mascotX, geometry.mascotY, {
        pixelScale: 3,
        bubbleMaximumWidth: geometry.mascotBubbleWidth,
      }),
    );

    const hasSeveralCards = options.cardIds.length > 1;
    this.progressDots = options.cardIds.map((_, dotIndex) =>
      this.own(
        scene.add
          .circle(
            centerX + (dotIndex - (options.cardIds.length - 1) / 2) * 28,
            geometry.progressDotsY,
            7,
          )
          .setVisible(hasSeveralCards),
      ),
    );

    this.nextButton = isPortraitLayout()
      ? this.createPortraitButtons(centerX, geometry.buttonsY)
      : this.createLandscapeButtons(centerX, geometry.width, geometry.buttonsY);

    this.renderCard();
  }

  private createLandscapeButtons(centerX: number, cardWidth: number, buttonsY: number): Button {
    if (this.options.canSkip) {
      this.own(
        createButton(this.scene, centerX - cardWidth / 2 + 120, buttonsY, {
          label: translate('intro.skip'),
          variant: 'secondary',
          fontSize: 24,
          onClick: () => this.finish(),
        }),
      );
    }
    return this.own(
      createButton(
        this.scene,
        this.options.canSkip ? centerX + cardWidth / 2 - 140 : centerX,
        buttonsY,
        {
          label: translate('intro.next'),
          variant: 'accent',
          fontSize: 32,
          onClick: () => this.showNextCard(),
        },
      ),
    );
  }

  /** Em pé: "Próximo" largo na base; "Pular", quando há, menor à esquerda. */
  private createPortraitButtons(centerX: number, buttonsY: number): Button {
    const { contentWidth, gap, primaryButtonHeight } = portraitMetrics;
    const left = centerX - contentWidth / 2;
    const skipWidth = this.options.canSkip ? 200 : 0;
    if (this.options.canSkip) {
      this.own(
        createButton(this.scene, left + skipWidth / 2, buttonsY, {
          label: translate('intro.skip'),
          variant: 'secondary',
          fontSize: portraitFontSizes.body,
          minWidth: skipWidth,
          minHeight: primaryButtonHeight,
          onClick: () => this.finish(),
        }),
      );
    }
    const nextLeft = this.options.canSkip ? left + skipWidth + gap : left;
    const nextRight = left + contentWidth;
    return this.own(
      createButton(this.scene, (nextLeft + nextRight) / 2, buttonsY, {
        label: translate('intro.next'),
        variant: 'accent',
        fontSize: portraitFontSizes.emphasis,
        minWidth: nextRight - nextLeft,
        minHeight: primaryButtonHeight,
        onClick: () => this.showNextCard(),
      }),
    );
  }

  /** Guarda o objeto para destruir no fim e, na sobreposição, põe acima da fase. */
  private own<LayeredObject extends OwnedObject>(gameObject: LayeredObject): LayeredObject {
    if (this.options.isOverlay) {
      gameObject.setDepth(overlayDepth);
    }
    this.ownedObjects.push(gameObject);
    return gameObject;
  }

  private showNextCard(): void {
    soundService.playClick();
    if (this.cardPosition >= this.options.cardIds.length - 1) {
      this.finish();
      return;
    }
    this.cardPosition += 1;
    this.renderCard();
  }

  private renderCard(): void {
    this.destroyCardContent();
    const cardId = this.options.cardIds[this.cardPosition];
    if (cardId === undefined) {
      return;
    }
    const card = lessonCards[cardId];

    this.cardContent = this.renderer.create(card);
    if (this.options.isOverlay) {
      this.cardContent.setDepth(overlayDepth + 1);
    }
    this.centerCardContentVertically(this.cardContent);
    this.cardContent.setAlpha(0).setX(40);
    this.scene.tweens.add({
      targets: this.cardContent,
      alpha: 1,
      x: 0,
      duration: 250,
      ease: 'Quad.easeOut',
    });
    this.mascot.say(translate(card.mascotKey), card.mascotMood);

    this.progressDots.forEach((dot, dotIndex) => {
      const isCurrent = dotIndex === this.cardPosition;
      dot.setFillStyle(toColorNumber(isCurrent ? themeColors.primary : themeColors.border));
    });
    const isLastCard = this.cardPosition === this.options.cardIds.length - 1;
    this.nextButton.setLabel(translate(isLastCard ? this.options.finishLabelKey : 'intro.next'));
  }

  private destroyCardContent(): void {
    if (this.cardContent === undefined) {
      return;
    }
    this.scene.tweens.killTweensOf(this.cardContent.list);
    this.cardContent.destroy();
    this.cardContent = undefined;
  }

  /**
   * Em pé, o bloco ilustração + texto fica centrado no cartão: a sobra vira
   * margem igual em cima e embaixo, nunca um vazio só no pé.
   */
  private centerCardContentVertically(cardContent: Phaser.GameObjects.Container): void {
    if (!isPortraitLayout()) {
      return;
    }
    const geometry = getLessonCardGeometry();
    const contentBounds = cardContent.getBounds();
    const cardTop = geometry.centerY - geometry.height / 2;
    const centeredShift = geometry.centerY - contentBounds.centerY;
    // Nunca sobe além da margem de cima do cartão.
    const shift = Math.max(centeredShift, cardTop + 40 - contentBounds.top);
    cardContent.setY(cardContent.y + Math.max(0, shift));
  }

  private finish(): void {
    this.destroyCardContent();
    for (const ownedObject of this.ownedObjects) {
      ownedObject.destroy();
    }
    this.showSceneMascots();
    this.options.onFinish();
  }
}
