import Phaser from 'phaser';
import { atomBuilderLevels, elementDefinitions } from '../content/contentRepository';
import { SceneKeys, type AtomBuilderSceneData } from '../config/sceneKeys';
import { fontFamily, themeColors } from '../config/theme';
import { toCalendarDay } from '../domain/daily/calendarDay';
import { getActiveStreak, isCompletedOn } from '../domain/daily/dailyStreak';
import {
  cycleUnlockedSkin,
  findNextLockedSkin,
  listUnlockedSkins,
  starsRequiredBySkin,
} from '../domain/progression/mascotSkins';
import { countTotalStars, findNextLevelIndex } from '../domain/progression/PlayerProgress';
import { translate } from '../services/i18n/i18n';
import { saveService, soundService, toggleSoundMuted } from '../services/serviceRegistry';
import { createButton } from '../ui/Button';
import { designCenter } from '../ui/layout';
import { Mascot } from '../ui/mascot/Mascot';
import { translateSkinName } from '../ui/mascot/skinNames';
import { drawSceneBackground } from '../ui/SceneBackground';

const mascotPixelScale = 5;
const mascotHitArea = { width: 35 * mascotPixelScale, height: 23 * mascotPixelScale };

export class MenuScene extends Phaser.Scene {
  private mascot!: Mascot;

  constructor() {
    super(SceneKeys.Menu);
  }

  create(): void {
    const centerX = designCenter.x;
    const centerY = designCenter.y;

    drawSceneBackground(this);
    this.createTopButtons();
    this.createMascot(centerX - 210, 115);
    this.createTitle(centerX, centerY - 110);
    this.createSubtitle(centerX, centerY - 40);
    this.createProgressSummary(centerX, centerY + 10);
    this.createPlayButton(centerX, centerY + 100);
    this.createSecondaryButtons(centerX, centerY + 220);
  }

  private createTopButtons(): void {
    const soundButton = createButton(this, 1010, 40, {
      label: translate(soundService.isMuted() ? 'sound.off' : 'sound.on'),
      variant: 'secondary',
      fontSize: 20,
      onClick: () => {
        const isMuted = toggleSoundMuted();
        soundButton.setLabel(translate(isMuted ? 'sound.off' : 'sound.on'));
      },
    });
    createButton(this, 1170, 40, {
      label: translate('menu.howToPlay'),
      variant: 'secondary',
      fontSize: 20,
      onClick: () => this.scene.start(SceneKeys.ParticleIntro, {}),
    });
  }

  /** Bóris: tocar nele troca o visual (liberado com estrelas). */
  private createMascot(positionX: number, positionY: number): void {
    this.mascot = new Mascot(this, positionX, positionY, {
      pixelScale: mascotPixelScale,
      bubbleMaximumWidth: 420,
    });
    this.mascot.say(
      `${translate('mascot.menuGreeting')} ${this.describeSkinHint(countTotalStars(saveService.loadProgress()))}`,
      'happy',
    );
    this.add
      .zone(positionX, positionY, mascotHitArea.width, mascotHitArea.height)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.changeMascotSkin());
  }

  private describeSkinHint(totalStars: number): string {
    if (listUnlockedSkins(totalStars).length > 1) {
      return translate('mascot.skin.tapToChange');
    }
    return this.describeNextSkinGoal(totalStars);
  }

  private describeNextSkinGoal(totalStars: number): string {
    const nextSkin = findNextLockedSkin(totalStars);
    if (nextSkin === undefined) {
      return '';
    }
    return translate('mascot.skin.goal', {
      stars: starsRequiredBySkin[nextSkin],
      skin: translateSkinName(nextSkin),
    });
  }

  private changeMascotSkin(): void {
    soundService.playClick();
    const totalStars = countTotalStars(saveService.loadProgress());
    const settings = saveService.loadSettings();
    const nextSkin = cycleUnlockedSkin(settings.mascotSkinId, totalStars);
    if (nextSkin === settings.mascotSkinId) {
      this.mascot.say(this.describeNextSkinGoal(totalStars), 'curious');
      return;
    }
    saveService.saveSettings({ ...settings, mascotSkinId: nextSkin });
    this.mascot.setSkin(nextSkin);
    this.mascot.say(
      translate('mascot.skin.changed', { skin: translateSkinName(nextSkin) }),
      'happy',
    );
  }

  private createTitle(positionX: number, positionY: number): void {
    this.add
      .text(positionX, positionY, translate('game.title'), {
        fontFamily,
        fontSize: '84px',
        fontStyle: '900',
        color: themeColors.primary,
        // Margem para o brilho não ser cortado em retângulo.
        padding: { x: 32, y: 32 },
      })
      .setOrigin(0.5)
      .setShadow(0, 0, themeColors.primary, 24, true, true);
  }

  private createSubtitle(positionX: number, positionY: number): void {
    this.add
      .text(positionX, positionY, translate('menu.subtitle'), {
        fontFamily,
        fontSize: '28px',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
  }

  private createProgressSummary(positionX: number, positionY: number): void {
    const progress = saveService.loadProgress();
    this.add
      .text(
        positionX,
        positionY,
        translate('menu.progress', {
          stars: countTotalStars(progress),
          discovered: progress.discoveredElementSymbols.length,
          total: elementDefinitions.length,
        }),
        { fontFamily, fontSize: '24px', color: themeColors.highlight },
      )
      .setOrigin(0.5);
  }

  private createPlayButton(positionX: number, positionY: number): void {
    const playButton = createButton(this, positionX, positionY, {
      label: translate('menu.play'),
      variant: 'accent',
      fontSize: 44,
      onClick: () => this.startNextLevel(),
    });

    this.tweens.add({
      targets: playButton,
      scale: 1.08,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createSecondaryButtons(centerX: number, positionY: number): void {
    const buttonSpacing = 270;
    createButton(this, centerX - buttonSpacing, positionY, {
      label: translate('menu.levels'),
      variant: 'primary',
      fontSize: 28,
      onClick: () => this.scene.start(SceneKeys.LevelSelect),
    });
    createButton(this, centerX, positionY, {
      label: translate('menu.daily'),
      variant: 'success',
      fontSize: 28,
      onClick: () => {
        const sceneData: AtomBuilderSceneData = { mode: 'daily' };
        this.scene.start(SceneKeys.AtomBuilder, sceneData);
      },
    });
    createButton(this, centerX + buttonSpacing, positionY, {
      label: translate('menu.album'),
      variant: 'primary',
      fontSize: 28,
      onClick: () => this.scene.start(SceneKeys.Album),
    });
    this.add
      .text(centerX, positionY + 55, this.describeDailyStatus(), {
        fontFamily,
        fontSize: '18px',
        fontStyle: 'bold',
        color: themeColors.success,
      })
      .setOrigin(0.5);
  }

  private describeDailyStatus(): string {
    const today = toCalendarDay(new Date());
    const streak = saveService.loadDailyStreak();
    const activeStreak = getActiveStreak(streak, today);
    let streakText = translate('menu.dailyStreak.none');
    if (activeStreak === 1) {
      streakText = translate('menu.dailyStreak.one');
    } else if (activeStreak > 1) {
      streakText = translate('menu.dailyStreak.other', { days: activeStreak });
    }
    return isCompletedOn(streak, today)
      ? translate('menu.dailyDone', { streak: streakText })
      : streakText;
  }

  /** Joga direto: as explicações do Bóris aparecem dentro das primeiras fases. */
  private startNextLevel(): void {
    const levelIds = atomBuilderLevels.map((level) => level.id);
    const sceneData: AtomBuilderSceneData = {
      mode: 'campaign',
      levelIndex: findNextLevelIndex(levelIds, saveService.loadProgress()),
    };
    this.scene.start(SceneKeys.AtomBuilder, sceneData);
  }
}
