import Phaser from 'phaser';
import { campaignLevels, elementDefinitions } from '../content/contentRepository';
import { SceneKeys, type AtomBuilderSceneData } from '../config/sceneKeys';
import { fontFamily, portraitFontSizes, portraitMetrics, themeColors } from '../config/theme';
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
import {
  byOrientation,
  getDesignCenter,
  getDesignSize,
  getVisibleBounds,
  isPortraitLayout,
} from '../ui/layout';
import { Mascot } from '../ui/mascot/Mascot';
import { translateSkinName } from '../ui/mascot/skinNames';
import { drawSceneBackground } from '../ui/SceneBackground';
import { createTopBar, getTopBarBottom } from '../ui/TopBar';
import { startCampaignLevel } from './campaignNavigation';

const mascotPixelScale = 5;
const portraitMascotPixelScale = 7;
const borisHitAreaGrid = { width: 35, height: 23 };
const portraitSecondaryButtonWidth = (portraitMetrics.contentWidth - portraitMetrics.gap * 2) / 3;

/** Desafio, Fases e Álbum: em pé, três colunas iguais e altas. */
const landscapeSecondaryButtonWidth = 240;

function secondaryButtonSize(): { fontSize: number; minWidth: number; minHeight: number } {
  return {
    fontSize: byOrientation(28, portraitFontSizes.body),
    minWidth: byOrientation(landscapeSecondaryButtonWidth, portraitSecondaryButtonWidth),
    minHeight: byOrientation(0, 120),
  };
}

export class MenuScene extends Phaser.Scene {
  private mascot!: Mascot;

  constructor() {
    super(SceneKeys.Menu);
  }

  create(): void {
    const { x: centerX, y: centerY } = getDesignCenter();

    drawSceneBackground(this);
    if (isPortraitLayout()) {
      this.createPortraitMenu();
      return;
    }
    this.createTopButtons();
    this.createMascot(centerX - 210, 115);
    this.createTitle(centerX, centerY - 110);
    this.createSubtitle(centerX, centerY - 40);
    this.createProgressSummary(centerX, centerY + 10);
    this.createPlayButton(centerX, centerY + 100);
    this.createSecondaryButtons(centerX, centerY + 220);
  }

  /**
   * Celular em pé: Bóris em cima, título no meio e os botões no terço de baixo,
   * perto do polegar. Jogar é o maior e fica na base.
   */
  private createPortraitMenu(): void {
    const centerX = getDesignCenter().x;
    const { bottom } = getVisibleBounds();
    const contentTop = getTopBarBottom();
    createTopBar(this, {
      title: '',
      optionItems: [
        {
          label: translate('menu.howToPlay'),
          onSelect: () => this.scene.start(SceneKeys.ParticleIntro, {}),
        },
      ],
    });
    const playButtonY =
      bottom - portraitMetrics.sideMargin - portraitMetrics.primaryButtonHeight / 2;
    const secondaryRowY =
      playButtonY - portraitMetrics.primaryButtonHeight / 2 - portraitMetrics.wideGap - 60;
    this.createPlayButton(centerX, playButtonY);
    this.createSecondaryButtonRow(centerX, secondaryRowY);
    const dailyStatusY = secondaryRowY - 60 - portraitMetrics.wideGap;
    this.createDailyStatus(centerX, dailyStatusY);

    // A marca abre a tela; o Bóris vem logo abaixo, falando. O espaço que sobra
    // fica num vão só, entre o balão e os botões.
    const titleY = contentTop + 90;
    this.createTitle(centerX, titleY);
    this.createSubtitle(centerX, titleY + 85);
    this.createProgressSummary(centerX, titleY + 140);
    const mascotY = Math.min(titleY + 330, dailyStatusY - 330);
    this.createMascot(centerX, mascotY, {
      pixelScale: portraitMascotPixelScale,
      bubblePlacement: 'below',
      bubbleMaximumWidth: portraitMetrics.contentWidth - 40,
    });
  }

  private createTopButtons(): void {
    const rightEdge = getDesignSize().width;
    const soundButton = createButton(this, rightEdge - byOrientation(270, 290), 40, {
      label: translate(soundService.isMuted() ? 'sound.off' : 'sound.on'),
      variant: 'secondary',
      fontSize: 20,
      onClick: () => {
        const isMuted = toggleSoundMuted();
        soundButton.setLabel(translate(isMuted ? 'sound.off' : 'sound.on'));
      },
    });
    createButton(this, rightEdge - byOrientation(110, 115), 40, {
      label: translate('menu.howToPlay'),
      variant: 'secondary',
      fontSize: 20,
      onClick: () => this.scene.start(SceneKeys.ParticleIntro, {}),
    });
  }

  /** Bóris: tocar nele troca o visual (liberado com estrelas). */
  private createMascot(
    positionX: number,
    positionY: number,
    placement: {
      readonly pixelScale: number;
      readonly bubblePlacement: 'right' | 'below';
      readonly bubbleMaximumWidth: number;
    } = { pixelScale: mascotPixelScale, bubblePlacement: 'right', bubbleMaximumWidth: 420 },
  ): void {
    this.mascot = new Mascot(this, positionX, positionY, placement);
    this.mascot.say(
      `${translate('mascot.menuGreeting')} ${this.describeSkinHint(countTotalStars(saveService.loadProgress()))}`,
      'happy',
    );
    this.add
      .zone(
        positionX,
        positionY,
        borisHitAreaGrid.width * placement.pixelScale,
        borisHitAreaGrid.height * placement.pixelScale,
      )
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
        fontSize: `${byOrientation(28, portraitFontSizes.body)}px`,
        color: themeColors.textMuted,
        align: 'center',
        wordWrap: { width: byOrientation(1100, 620) },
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
        {
          fontFamily,
          fontSize: `${byOrientation(24, portraitFontSizes.body)}px`,
          color: themeColors.highlight,
        },
      )
      .setOrigin(0.5);
  }

  private createPlayButton(positionX: number, positionY: number): void {
    const playButton = createButton(this, positionX, positionY, {
      label: translate('menu.play'),
      variant: 'accent',
      fontSize: byOrientation(44, portraitFontSizes.title),
      minWidth: byOrientation(340, portraitMetrics.contentWidth),
      minHeight: byOrientation(92, portraitMetrics.primaryButtonHeight),
      onClick: () => this.startNextLevel(),
    });

    this.tweens.add({
      targets: playButton,
      // Em pé o botão ocupa a largura toda: pulsa menos para não sair da tela.
      scale: byOrientation(1.08, 1.04),
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createSecondaryButtons(centerX: number, positionY: number): void {
    // Três botões da mesma largura, com vãos iguais.
    const buttonSpacing = landscapeSecondaryButtonWidth + 24;
    this.createLevelsButton(centerX - buttonSpacing, positionY);
    this.createDailyButton(centerX, positionY);
    this.createAlbumButton(centerX + buttonSpacing, positionY);
    this.createDailyStatus(centerX, positionY + 60);
  }

  /** Retrato: desafio, fases e álbum lado a lado, em três colunas iguais. */
  private createSecondaryButtonRow(centerX: number, positionY: number): void {
    const columnSpacing = portraitSecondaryButtonWidth + portraitMetrics.gap;
    this.createDailyButton(centerX - columnSpacing, positionY);
    this.createLevelsButton(centerX, positionY);
    this.createAlbumButton(centerX + columnSpacing, positionY);
  }

  private createLevelsButton(positionX: number, positionY: number): void {
    createButton(this, positionX, positionY, {
      label: translate('menu.levels'),
      variant: 'secondary',
      ...secondaryButtonSize(),
      onClick: () => this.scene.start(SceneKeys.LevelSelect),
    });
  }

  private createDailyButton(positionX: number, positionY: number): void {
    createButton(this, positionX, positionY, {
      label: byOrientation(translate('menu.daily'), translate('menu.dailyShort')),
      variant: 'reward',
      ...secondaryButtonSize(),
      onClick: () => {
        const sceneData: AtomBuilderSceneData = { mode: 'daily' };
        this.scene.start(SceneKeys.AtomBuilder, sceneData);
      },
    });
  }

  private createAlbumButton(positionX: number, positionY: number): void {
    createButton(this, positionX, positionY, {
      label: translate('menu.album'),
      variant: 'secondary',
      ...secondaryButtonSize(),
      onClick: () => this.scene.start(SceneKeys.Album),
    });
  }

  private createDailyStatus(positionX: number, positionY: number): void {
    this.add
      .text(positionX, positionY, this.describeDailyStatus(), {
        fontFamily,
        fontSize: `${byOrientation(18, portraitFontSizes.caption)}px`,
        fontStyle: 'bold',
        color: themeColors.highlight,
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
    const levelIds = campaignLevels.map((level) => level.id);
    startCampaignLevel(this, findNextLevelIndex(levelIds, saveService.loadProgress()));
  }
}
