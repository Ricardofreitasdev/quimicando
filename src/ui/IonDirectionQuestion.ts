import Phaser from 'phaser';
import { fontFamily, portraitFontSizes, portraitMetrics, themeColors } from '../config/theme';
import { classifyIon } from '../domain/ion/ionCharge';
import { translate } from '../services/i18n/i18n';
import { soundService } from '../services/serviceRegistry';
import { createButton, type Button } from './Button';
import {
  addScreenBackdrop,
  byOrientation,
  getDesignCenter,
  getVisibleBounds,
  isPortraitLayout,
} from './layout';
import { hideSceneMascots, Mascot } from './mascot/Mascot';
import { createPanel } from './Panel';

export interface IonDirectionQuestionOptions {
  readonly elementName: string;
  readonly ionSymbol: string;
  readonly charge: number;
  /** Cada resposta errada conta como erro da fase. */
  readonly onWrongAnswer: () => void;
  readonly onCorrectAnswer: () => void;
}

type QuestionObject = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth;

const overlayDepth = 300;
const closeDelayMilliseconds = 1300;
/** Rótulo e respostas: 24 + 24 + 24 + 112 + 24. */
const portraitQuestionPanelHeight = 216;

/**
 * Antes de montar o íon, o jogador decide: o átomo perde ou ganha elétrons?
 * Ataca o erro clássico "cátion ganha elétrons".
 */
export function showIonDirectionQuestion(
  scene: Phaser.Scene,
  options: IonDirectionQuestionOptions,
): void {
  const centerX = getDesignCenter().x;
  const isPortrait = isPortraitLayout();
  const { top, bottom } = getVisibleBounds();
  // Em pé: o íon é o herói no meio da tela; o cartão na base só tem a
  // pergunta e as respostas, perto do polegar.
  const { contentWidth, gap, primaryButtonHeight, wideGap } = portraitMetrics;
  const portraitPanelBottom = bottom - wideGap;
  const portraitPanelTop = portraitPanelBottom - portraitQuestionPanelHeight;
  const panelCenterY = byOrientation(560, (portraitPanelTop + portraitPanelBottom) / 2);
  const panelHeight = byOrientation(200, portraitPanelBottom - portraitPanelTop);
  const panelWidth = byOrientation(620, contentWidth);
  const panelPadding = 24;
  const questionObjects: QuestionObject[] = [];
  const keep = <Kept extends QuestionObject>(questionObject: Kept): Kept => {
    questionObject.setDepth(overlayDepth);
    questionObjects.push(questionObject);
    return questionObject;
  };

  const showSceneMascots = hideSceneMascots(scene);
  keep(addScreenBackdrop(scene, 0x05070f, 1));
  keep(
    createPanel(scene, centerX, panelCenterY, panelWidth, panelHeight, {
      borderColor: themeColors.border,
      cornerRadius: byOrientation(20, 24),
      surfaceAlpha: 1,
    }),
  );
  const mascot = keep(
    new Mascot(scene, byOrientation(centerX - 370, 60), byOrientation(62, top + 75), {
      pixelScale: 3,
      bubbleMaximumWidth: byOrientation(700, 580),
    }),
  );
  mascot.say(
    translate('question.direction', { element: options.elementName, ion: options.ionSymbol }),
    'curious',
  );
  const portraitHeroY = (top + 150 + portraitPanelTop) / 2 - 40;
  keep(
    scene.add
      .text(centerX, byOrientation(260, portraitHeroY), options.ionSymbol, {
        fontFamily,
        fontSize: byOrientation('160px', '200px'),
        fontStyle: 'bold',
        color: themeColors.primary,
        padding: { x: 24, y: 24 },
      })
      .setOrigin(0.5),
  );
  {
    keep(
      scene.add
        .text(centerX, byOrientation(380, portraitHeroY + 140), options.elementName, {
          fontFamily,
          fontSize: `${byOrientation(26, portraitFontSizes.body)}px`,
          fontStyle: '700',
          color: themeColors.textSecondary,
        })
        .setOrigin(0.5),
    );
  }

  const isCation = classifyIon(options.charge) === 'cation';
  let isAnswered = false;
  const answer = (choseLoses: boolean): void => {
    if (isAnswered) {
      return;
    }
    if (choseLoses !== isCation) {
      soundService.playMistake();
      mascot.say(translate('question.wrong'), 'sad');
      options.onWrongAnswer();
      return;
    }
    isAnswered = true;
    soundService.playStar(1);
    mascot.say(
      translate(isCation ? 'question.correctCation' : 'question.correctAnion'),
      'celebrating',
    );
    scene.time.delayedCall(closeDelayMilliseconds, () => {
      for (const questionObject of questionObjects) {
        questionObject.destroy();
      }
      showSceneMascots();
      options.onCorrectAnswer();
    });
  };

  const portraitAnswerWidth = (panelWidth - panelPadding * 2 - gap) / 2;
  const answersY = byOrientation(
    panelCenterY + 30,
    portraitPanelBottom - panelPadding - primaryButtonHeight / 2,
  );
  {
    keep(
      scene.add
        .text(
          centerX,
          answersY - byOrientation(60, primaryButtonHeight / 2 + 36),
          translate('question.prompt'),
          {
            fontFamily,
            fontSize: `${byOrientation(16, portraitFontSizes.caption)}px`,
            fontStyle: '800',
            color: themeColors.textMuted,
          },
        )
        .setOrigin(0.5),
    );
  }
  const answerOffsetX = byOrientation(150, (portraitAnswerWidth + gap) / 2);
  const answerSizing = isPortrait
    ? {
        fontSize: portraitFontSizes.body,
        minWidth: portraitAnswerWidth,
        minHeight: primaryButtonHeight,
      }
    : { fontSize: 26, minWidth: 280, minHeight: 72 };
  const answerButtons: Button[] = [
    createButton(scene, centerX - answerOffsetX, answersY, {
      label: translate('question.loses'),
      variant: 'secondary',
      ...answerSizing,
      onClick: () => answer(true),
    }),
    createButton(scene, centerX + answerOffsetX, answersY, {
      label: translate('question.gains'),
      variant: 'secondary',
      ...answerSizing,
      onClick: () => answer(false),
    }),
  ];
  answerButtons.forEach(keep);
}
