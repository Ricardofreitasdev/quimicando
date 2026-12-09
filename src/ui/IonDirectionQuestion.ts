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
import { Mascot } from './mascot/Mascot';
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
  // Em pé: pergunta no meio, respostas grandes na base, perto do polegar.
  const panelCenterY = byOrientation(345, getDesignCenter().y - 40);
  const questionObjects: QuestionObject[] = [];
  const keep = <Kept extends QuestionObject>(questionObject: Kept): Kept => {
    questionObject.setDepth(overlayDepth);
    questionObjects.push(questionObject);
    return questionObject;
  };

  keep(addScreenBackdrop(scene, 0x05070f, 0.88));
  keep(
    createPanel(scene, centerX, panelCenterY, 620, byOrientation(330, 240), {
      borderColor: themeColors.accent,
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
  keep(
    scene.add
      .text(centerX, panelCenterY + byOrientation(-60, 0), options.ionSymbol, {
        fontFamily,
        fontSize: '110px',
        fontStyle: 'bold',
        color: themeColors.primary,
        padding: { x: 24, y: 24 },
      })
      .setOrigin(0.5)
      .setShadow(0, 0, themeColors.primary, 14, true, true),
  );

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
      options.onCorrectAnswer();
    });
  };

  const { contentWidth, gap, primaryButtonHeight, wideGap } = portraitMetrics;
  const portraitAnswerWidth = (contentWidth - gap) / 2;
  const answersY = byOrientation(panelCenterY + 95, bottom - wideGap - primaryButtonHeight / 2);
  const answerOffsetX = byOrientation(145, (portraitAnswerWidth + gap) / 2);
  const answerSizing = isPortrait
    ? {
        fontSize: portraitFontSizes.body,
        minWidth: portraitAnswerWidth,
        minHeight: primaryButtonHeight,
      }
    : { fontSize: 26 };
  const answerButtons: Button[] = [
    createButton(scene, centerX - answerOffsetX, answersY, {
      label: translate('question.loses'),
      variant: 'primary',
      ...answerSizing,
      onClick: () => answer(true),
    }),
    createButton(scene, centerX + answerOffsetX, answersY, {
      label: translate('question.gains'),
      variant: 'accent',
      ...answerSizing,
      onClick: () => answer(false),
    }),
  ];
  answerButtons.forEach(keep);
}
