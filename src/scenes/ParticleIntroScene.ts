import Phaser from 'phaser';
import {
  SceneKeys,
  type AtomBuilderSceneData,
  type ParticleIntroSceneData,
} from '../config/sceneKeys';
import { fullLessonOrder } from '../ui/lessons/lessonCards';
import { LessonSequence } from '../ui/lessons/LessonSequence';
import { drawSceneBackground } from '../ui/SceneBackground';

/** "Como jogar": explica o átomo do zero, em todos os cartões de lição. */
export class ParticleIntroScene extends Phaser.Scene {
  private levelIndexAfterIntro?: number;

  constructor() {
    super(SceneKeys.ParticleIntro);
  }

  init(sceneData: ParticleIntroSceneData): void {
    this.levelIndexAfterIntro = sceneData.levelIndexAfterIntro;
  }

  create(): void {
    drawSceneBackground(this);
    new LessonSequence(this, {
      cardIds: fullLessonOrder,
      finishLabelKey: 'intro.start',
      canSkip: true,
      isOverlay: false,
      onFinish: () => this.leave(),
    });
  }

  private leave(): void {
    if (this.levelIndexAfterIntro === undefined) {
      this.scene.start(SceneKeys.Menu);
      return;
    }
    const sceneData: AtomBuilderSceneData = {
      mode: 'campaign',
      levelIndex: this.levelIndexAfterIntro,
    };
    this.scene.start(SceneKeys.AtomBuilder, sceneData);
  }
}
