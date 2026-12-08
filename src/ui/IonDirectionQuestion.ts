import Phaser from 'phaser';
import { fontFamily, themeColors } from '../config/theme';
import { classifyIon } from '../domain/ion/ionCharge';
import { translate } from '../services/i18n/i18n';
import { soundService } from '../services/serviceRegistry';
import { createButton, type Button } from './Button';
import { addScreenBackdrop, byOrientation, getDesignCenter } from './layout';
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
  const panelCenterY = byOrientation(345, 560);
  const questionObjects: QuestionObject[] = [];
  const keep = <Kept extends QuestionObject>(questionObject: Kept): Kept => {
    questionObject.setDepth(overlayDepth);
    questionObjects.push(questionObject);
    return questionObject;
  };

  keep(addScreenBackdrop(scene, 0x05070f, 0.88));
  keep(createPanel(scene, centerX, panelCenterY, 620, 330, { borderColor: themeColors.accent }));
  const mascot = keep(
    new Mascot(scene, byOrientation(centerX - 370, 70), byOrientation(62, 250), {
      pixelScale: 3,
      bubbleMaximumWidth: byOrientation(700, 560),
    }),
  );
  mascot.say(
    translate('question.direction', { element: options.elementName, ion: options.ionSymbol }),
    'curious',
  );
  keep(
    scene.add
      .text(centerX, panelCenterY - 60, options.ionSymbol, {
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

  const answerButtons: Button[] = [
    createButton(scene, centerX - 145, panelCenterY + 95, {
      label: translate('question.loses'),
      variant: 'primary',
      fontSize: 26,
      onClick: () => answer(true),
    }),
    createButton(scene, centerX + 145, panelCenterY + 95, {
      label: translate('question.gains'),
      variant: 'accent',
      fontSize: 26,
      onClick: () => answer(false),
    }),
  ];
  answerButtons.forEach(keep);
}
