import Phaser from 'phaser';
import { fontFamily, themeColors, toColorNumber } from '../../config/theme';
import { getElementBySymbol } from '../../content/contentRepository';
import type { ParticleCountKey } from '../../domain/level/guideSteps';
import type { LessonId } from '../../domain/level/LevelDefinition';
import { localize, translate, type TranslationKey } from '../../services/i18n/i18n';
import { createElementTile } from '../ElementTile';
import { formatCharge } from '../formatCharge';
import { formatIonSymbol } from '../ionText';
import { createIsotopeNotation } from '../IsotopeNotation';
import { designCenter } from '../layout';
import type { MascotMood } from '../mascot/Mascot';
import { createParticleIcon } from '../ParticleIcon';
import { particleAppearances } from '../particleAppearance';

type ConceptIllustration =
  | 'atom'
  | 'atomicNumber'
  | 'massNumber'
  | 'neutralAtom'
  | 'lithiumIon'
  | 'sodiumIon'
  | 'fluorideIon'
  | 'octet'
  | 'isoelectronic';

type RecipeVariant = 'atom' | 'ion';

interface CardSpeech {
  readonly mascotKey: TranslationKey;
  readonly mascotMood: MascotMood;
}

interface ParticleCard extends CardSpeech {
  readonly kind: 'particle';
  readonly particleKey: ParticleCountKey;
  readonly chargeKey: TranslationKey;
  readonly locationKey: TranslationKey;
  readonly roleKey: TranslationKey;
}

interface ConceptCard extends CardSpeech {
  readonly kind: 'concept';
  readonly illustration: ConceptIllustration;
  readonly titleKey: TranslationKey;
  readonly paragraphKeys: readonly TranslationKey[];
}

interface RecipeCard extends CardSpeech {
  readonly kind: 'recipe';
  readonly variant: RecipeVariant;
}

export type LessonCard = ParticleCard | ConceptCard | RecipeCard;

export type LessonCardId = LessonId;

export const lessonCards: Readonly<Record<LessonCardId, LessonCard>> = {
  atom: {
    kind: 'concept',
    illustration: 'atom',
    titleKey: 'intro.atom.title',
    paragraphKeys: ['intro.atom.everything', 'intro.atom.parts'],
    mascotKey: 'mascot.intro.atom',
    mascotMood: 'happy',
  },
  proton: {
    kind: 'particle',
    particleKey: 'protonCount',
    chargeKey: 'intro.proton.charge',
    locationKey: 'intro.proton.location',
    roleKey: 'intro.proton.role',
    mascotKey: 'mascot.intro.proton',
    mascotMood: 'curious',
  },
  neutron: {
    kind: 'particle',
    particleKey: 'neutronCount',
    chargeKey: 'intro.neutron.charge',
    locationKey: 'intro.neutron.location',
    roleKey: 'intro.neutron.role',
    mascotKey: 'mascot.intro.neutron',
    mascotMood: 'curious',
  },
  electron: {
    kind: 'particle',
    particleKey: 'electronCount',
    chargeKey: 'intro.electron.charge',
    locationKey: 'intro.electron.location',
    roleKey: 'intro.electron.role',
    mascotKey: 'mascot.intro.electron',
    mascotMood: 'happy',
  },
  atomicNumber: {
    kind: 'concept',
    illustration: 'atomicNumber',
    titleKey: 'intro.atomicNumber.title',
    paragraphKeys: ['intro.atomicNumber.definition', 'intro.atomicNumber.table'],
    mascotKey: 'mascot.intro.atomicNumber',
    mascotMood: 'happy',
  },
  massNumber: {
    kind: 'concept',
    illustration: 'massNumber',
    titleKey: 'intro.massNumber.title',
    paragraphKeys: [
      'intro.massNumber.definition',
      'intro.massNumber.isotopes',
      'intro.massNumber.notTableMass',
    ],
    mascotKey: 'mascot.intro.massNumber',
    mascotMood: 'curious',
  },
  neutralAtom: {
    kind: 'concept',
    illustration: 'neutralAtom',
    titleKey: 'intro.neutralAtom.title',
    paragraphKeys: ['intro.neutralAtom.cancel', 'intro.neutralAtom.rule'],
    mascotKey: 'mascot.intro.neutralAtom',
    mascotMood: 'happy',
  },
  recipe: {
    kind: 'recipe',
    variant: 'atom',
    mascotKey: 'mascot.intro.recipe',
    mascotMood: 'celebrating',
  },
  ion: {
    kind: 'concept',
    illustration: 'lithiumIon',
    titleKey: 'lesson.ion.title',
    paragraphKeys: ['lesson.ion.definition', 'lesson.ion.charge'],
    mascotKey: 'mascot.lesson.ion',
    mascotMood: 'happy',
  },
  cation: {
    kind: 'concept',
    illustration: 'sodiumIon',
    titleKey: 'lesson.cation.title',
    paragraphKeys: ['lesson.cation.definition', 'lesson.cation.examples'],
    mascotKey: 'mascot.lesson.cation',
    mascotMood: 'curious',
  },
  anion: {
    kind: 'concept',
    illustration: 'fluorideIon',
    titleKey: 'lesson.anion.title',
    paragraphKeys: ['lesson.anion.definition', 'lesson.anion.examples', 'lesson.anion.tip'],
    mascotKey: 'mascot.lesson.anion',
    mascotMood: 'curious',
  },
  octet: {
    kind: 'concept',
    illustration: 'octet',
    titleKey: 'lesson.octet.title',
    paragraphKeys: ['lesson.octet.rule', 'lesson.octet.example'],
    mascotKey: 'mascot.lesson.octet',
    mascotMood: 'happy',
  },
  ionRecipe: {
    kind: 'recipe',
    variant: 'ion',
    mascotKey: 'mascot.lesson.ionRecipe',
    mascotMood: 'celebrating',
  },
  isoelectronic: {
    kind: 'concept',
    illustration: 'isoelectronic',
    titleKey: 'lesson.isoelectronic.title',
    paragraphKeys: ['lesson.isoelectronic.definition', 'lesson.isoelectronic.exam'],
    mascotKey: 'mascot.lesson.isoelectronic',
    mascotMood: 'happy',
  },
};

/** O wizard completo, do zero: átomo, partículas, Z, A, átomo neutro e a receita. */
export const fullLessonOrder: readonly LessonCardId[] = [
  'atom',
  'proton',
  'neutron',
  'electron',
  'atomicNumber',
  'massNumber',
  'neutralAtom',
  'recipe',
];

export const lessonCardWidth = 860;
export const lessonCardHeight = 450;
export const lessonCardCenterY = 345;
const cardLeft = designCenter.x - lessonCardWidth / 2;
const illustrationX = cardLeft + 175;
const textLeft = cardLeft + 330;
const textWidth = 500;

const recipeTextKeysByVariant: Readonly<
  Record<
    RecipeVariant,
    {
      readonly title: TranslationKey;
      readonly electrons: TranslationKey;
      readonly example: TranslationKey;
      readonly confirm: TranslationKey;
    }
  >
> = {
  atom: {
    title: 'intro.recipe.title',
    electrons: 'intro.recipe.electrons',
    example: 'intro.recipe.example',
    confirm: 'intro.recipe.confirm',
  },
  ion: {
    title: 'lesson.ionRecipe.title',
    electrons: 'lesson.ionRecipe.electrons',
    example: 'lesson.ionRecipe.example',
    confirm: 'lesson.ionRecipe.confirm',
  },
};

/** Desenha o conteúdo de um cartão de lição dentro da moldura padrão. */
export class LessonCardRenderer {
  constructor(private readonly scene: Phaser.Scene) {}

  create(card: LessonCard): Phaser.GameObjects.Container {
    switch (card.kind) {
      case 'particle':
        return this.createParticleCard(card);
      case 'concept':
        return this.createConceptCard(card);
      case 'recipe':
        return this.createRecipeCard(card.variant);
    }
  }

  private createParticleCard(card: ParticleCard): Phaser.GameObjects.Container {
    const appearance = particleAppearances[card.particleKey];
    const glow = this.scene.add.circle(
      illustrationX,
      lessonCardCenterY,
      95,
      toColorNumber(appearance.color),
      0.15,
    );
    this.pulse(glow);
    const particle = createParticleIcon(
      this.scene,
      illustrationX,
      lessonCardCenterY,
      72,
      card.particleKey,
    );

    const title = this.scene.add.text(
      textLeft,
      lessonCardCenterY - 185,
      translate(appearance.nameKey),
      {
        fontFamily,
        fontSize: '48px',
        fontStyle: 'bold',
        color: appearance.color,
      },
    );

    const factRows = [
      { labelKey: 'intro.chargeLabel', valueKey: card.chargeKey },
      { labelKey: 'intro.locationLabel', valueKey: card.locationKey },
      { labelKey: 'intro.roleLabel', valueKey: card.roleKey },
    ] as const;

    const factTexts = factRows.flatMap((factRow, rowIndex) => {
      const rowY = lessonCardCenterY - 95 + rowIndex * 92;
      return [
        this.scene.add.text(textLeft, rowY, translate(factRow.labelKey).toUpperCase(), {
          fontFamily,
          fontSize: '16px',
          fontStyle: 'bold',
          color: themeColors.textMuted,
        }),
        this.scene.add.text(textLeft, rowY + 22, translate(factRow.valueKey), {
          fontFamily,
          fontSize: '21px',
          color: themeColors.textPrimary,
          wordWrap: { width: textWidth },
        }),
      ];
    });

    return this.scene.add.container(0, 0, [glow, particle, title, ...factTexts]);
  }

  private createConceptCard(card: ConceptCard): Phaser.GameObjects.Container {
    const title = this.scene.add.text(textLeft, lessonCardCenterY - 185, translate(card.titleKey), {
      fontFamily,
      fontSize: '40px',
      fontStyle: 'bold',
      color: themeColors.primary,
    });

    let paragraphTop = title.y + title.height + 18;
    const paragraphs = card.paragraphKeys.map((paragraphKey) => {
      const paragraph = this.scene.add.text(textLeft, paragraphTop, translate(paragraphKey), {
        fontFamily,
        fontSize: '21px',
        color: themeColors.textPrimary,
        lineSpacing: 4,
        wordWrap: { width: textWidth },
      });
      paragraphTop += paragraph.height + 16;
      return paragraph;
    });

    const illustration = this.createIllustration(card.illustration);
    return this.scene.add.container(0, 0, [...illustration, title, ...paragraphs]);
  }

  private createIllustration(illustration: ConceptIllustration): Phaser.GameObjects.GameObject[] {
    switch (illustration) {
      case 'atom':
        return this.createAtomIllustration();
      case 'atomicNumber':
        return this.createAtomicNumberIllustration();
      case 'massNumber':
        return this.createMassNumberIllustration();
      case 'neutralAtom':
        return this.createNeutralAtomIllustration();
      case 'lithiumIon':
        return this.createChargeSumIllustration('Li', 1);
      case 'sodiumIon':
        return this.createChargeSumIllustration('Na', 1);
      case 'fluorideIon':
        return this.createChargeSumIllustration('F', -1);
      case 'octet':
        return this.createOctetIllustration();
      case 'isoelectronic':
        return this.createIsoelectronicIllustration();
    }
  }

  /** Íon e a conta da carga: prótons (+) menos elétrons (−). */
  private createChargeSumIllustration(
    symbol: string,
    charge: number,
  ): Phaser.GameObjects.GameObject[] {
    const element = getElementBySymbol(symbol);
    const electronCount = element.atomicNumber - charge;
    const ionSymbol = this.scene.add
      .text(illustrationX, lessonCardCenterY - 100, formatIonSymbol(symbol, charge), {
        fontFamily,
        fontSize: '84px',
        fontStyle: 'bold',
        color: themeColors.primary,
      })
      .setOrigin(0.5);
    const sumRows = [
      {
        text: translate('lesson.chargeSum.protons', { count: element.atomicNumber }),
        color: themeColors.proton,
      },
      {
        text: translate('lesson.chargeSum.electrons', { count: electronCount }),
        color: themeColors.electron,
      },
      {
        text: translate('lesson.chargeSum.total', { charge: formatCharge(charge) }),
        color: themeColors.highlight,
      },
    ];
    const sumTexts = sumRows.map((sumRow, rowIndex) =>
      this.scene.add
        .text(illustrationX, lessonCardCenterY + 10 + rowIndex * 44, sumRow.text, {
          fontFamily,
          fontSize: '25px',
          fontStyle: 'bold',
          color: sumRow.color,
        })
        .setOrigin(0.5),
    );
    const divider = this.scene.add
      .rectangle(
        illustrationX,
        lessonCardCenterY + 76,
        220,
        3,
        toColorNumber(themeColors.textMuted),
      )
      .setOrigin(0.5);
    return [ionSymbol, ...sumTexts, divider];
  }

  /** Sódio perde o elétron da camada M e fica com a última camada cheia, como o neônio. */
  private createOctetIllustration(): Phaser.GameObjects.GameObject[] {
    const shellRows = [
      { text: translate('lesson.octet.sodiumShells'), color: themeColors.textPrimary },
      { text: '↓', color: themeColors.textMuted },
      { text: translate('lesson.octet.sodiumIonShells'), color: themeColors.accent },
      { text: translate('lesson.octet.likeNeon'), color: themeColors.success },
    ];
    return shellRows.map((shellRow, rowIndex) =>
      this.scene.add
        .text(illustrationX, lessonCardCenterY - 105 + rowIndex * 62, shellRow.text, {
          fontFamily,
          fontSize: rowIndex === 1 ? '34px' : '26px',
          fontStyle: 'bold',
          color: shellRow.color,
          align: 'center',
        })
        .setOrigin(0.5),
    );
  }

  /** Sete espécies diferentes, todas com 10 elétrons. */
  private createIsoelectronicIllustration(): Phaser.GameObjects.GameObject[] {
    const species = [
      ['N', -3],
      ['O', -2],
      ['F', -1],
      ['Ne', 0],
      ['Na', 1],
      ['Mg', 2],
      ['Al', 3],
    ] as const;
    const columnSpacing = 86;
    const speciesTexts = species.map(([symbol, charge], speciesIndex) => {
      const column = speciesIndex % 3;
      const row = Math.floor(speciesIndex / 3);
      return this.scene.add
        .text(
          illustrationX + (column - 1) * columnSpacing,
          lessonCardCenterY - 120 + row * 70,
          formatIonSymbol(symbol, charge),
          {
            fontFamily,
            fontSize: '34px',
            fontStyle: 'bold',
            color: charge === 0 ? themeColors.success : themeColors.primary,
          },
        )
        .setOrigin(0.5);
    });
    const electronCountLabel = this.scene.add
      .text(illustrationX, lessonCardCenterY + 120, translate('lesson.isoelectronic.count'), {
        fontFamily,
        fontSize: '24px',
        fontStyle: 'bold',
        color: themeColors.electron,
      })
      .setOrigin(0.5);
    return [...speciesTexts, electronCountLabel];
  }

  /** Núcleo com prótons e nêutrons, e elétrons girando numa camada. */
  private createAtomIllustration(): Phaser.GameObjects.GameObject[] {
    const nucleusOffsets = [
      [-11, -9, 'protonCount'],
      [11, -9, 'neutronCount'],
      [0, 10, 'protonCount'],
      [-14, 12, 'neutronCount'],
      [14, 12, 'neutronCount'],
      [0, -20, 'protonCount'],
    ] as const;
    const nucleus = nucleusOffsets.map(([offsetX, offsetY, particleKey]) =>
      createParticleIcon(
        this.scene,
        illustrationX + offsetX,
        lessonCardCenterY + offsetY,
        13,
        particleKey,
      ),
    );

    const shellRadius = 120;
    const shell = this.scene.add
      .circle(illustrationX, lessonCardCenterY, shellRadius)
      .setStrokeStyle(2, toColorNumber(themeColors.electron), 0.45);
    const electronAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
    const electrons = electronAngles.map((angle) =>
      createParticleIcon(
        this.scene,
        Math.cos(angle) * shellRadius,
        Math.sin(angle) * shellRadius,
        12,
        'electronCount',
      ),
    );
    const electronRing = this.scene.add.container(illustrationX, lessonCardCenterY, electrons);
    this.scene.tweens.add({ targets: electronRing, angle: 360, duration: 6000, repeat: -1 });

    const nucleusLabel = this.createCaption(
      illustrationX,
      lessonCardCenterY + 42,
      translate('intro.atom.nucleusLabel'),
    );
    const shellLabel = this.createCaption(
      illustrationX,
      lessonCardCenterY + shellRadius + 26,
      translate('intro.atom.shellLabel'),
    );
    return [shell, ...nucleus, electronRing, nucleusLabel, shellLabel];
  }

  /** Quadradinho do carbono, como na tabela periódica, com o Z em destaque. */
  private createAtomicNumberIllustration(): Phaser.GameObjects.GameObject[] {
    const carbon = getElementBySymbol('C');
    const tile = createElementTile(this.scene, illustrationX, lessonCardCenterY - 20, {
      size: 190,
      symbol: carbon.symbol,
      atomicNumber: carbon.atomicNumber,
      name: localize(carbon.name),
      accentColor: themeColors.primary,
    });
    const atomicNumberLabel = this.scene.add
      .text(
        illustrationX,
        lessonCardCenterY + 115,
        translate('intro.atomicNumber.example', { atomicNumber: carbon.atomicNumber }),
        { fontFamily, fontSize: '26px', fontStyle: 'bold', color: themeColors.success },
      )
      .setOrigin(0.5);
    return [tile, atomicNumberLabel];
  }

  /** Carbono-14: notação e a conta A = prótons + nêutrons. */
  private createMassNumberIllustration(): Phaser.GameObjects.GameObject[] {
    const carbon = getElementBySymbol('C');
    const massNumber = 14;
    const neutronCount = massNumber - carbon.atomicNumber;
    const notation = createIsotopeNotation(this.scene, illustrationX, lessonCardCenterY - 95, {
      symbol: carbon.symbol,
      massNumber,
      atomicNumber: carbon.atomicNumber,
      fontSize: 90,
    });

    const sumRows = [
      {
        text: translate('intro.massNumber.protonsLine', { count: carbon.atomicNumber }),
        color: themeColors.proton,
      },
      {
        text: translate('intro.massNumber.neutronsLine', { count: neutronCount }),
        color: themeColors.neutron,
      },
      {
        text: translate('intro.massNumber.totalLine', { massNumber }),
        color: themeColors.highlight,
      },
    ];
    const sumTexts = sumRows.map((sumRow, rowIndex) =>
      this.scene.add
        .text(illustrationX, lessonCardCenterY + 15 + rowIndex * 42, sumRow.text, {
          fontFamily,
          fontSize: '26px',
          fontStyle: 'bold',
          color: sumRow.color,
        })
        .setOrigin(0.5),
    );
    const divider = this.scene.add
      .rectangle(
        illustrationX,
        lessonCardCenterY + 78,
        190,
        3,
        toColorNumber(themeColors.textMuted),
      )
      .setOrigin(0.5);
    return [notation, ...sumTexts, divider];
  }

  /** Três + em cima, três − embaixo: cada par se anula e a carga total é zero. */
  private createNeutralAtomIllustration(): Phaser.GameObjects.GameObject[] {
    const columnOffsets = [-70, 0, 70];
    const pairs = columnOffsets.flatMap((offsetX) => {
      const columnX = illustrationX + offsetX;
      return [
        createParticleIcon(this.scene, columnX, lessonCardCenterY - 80, 26, 'protonCount'),
        this.scene.add
          .rectangle(columnX, lessonCardCenterY - 30, 3, 40, toColorNumber(themeColors.textMuted))
          .setOrigin(0.5),
        createParticleIcon(this.scene, columnX, lessonCardCenterY + 20, 26, 'electronCount'),
      ];
    });
    const totalCharge = this.scene.add
      .text(illustrationX, lessonCardCenterY + 105, translate('intro.neutralAtom.total'), {
        fontFamily,
        fontSize: '30px',
        fontStyle: 'bold',
        color: themeColors.highlight,
      })
      .setOrigin(0.5);
    return [...pairs, totalCharge];
  }

  private createRecipeCard(variant: RecipeVariant): Phaser.GameObjects.Container {
    const recipeTexts = recipeTextKeysByVariant[variant];
    const centerX = designCenter.x;
    const title = this.scene.add
      .text(centerX, lessonCardCenterY - 175, translate(recipeTexts.title), {
        fontFamily,
        fontSize: '40px',
        fontStyle: 'bold',
        color: themeColors.success,
      })
      .setOrigin(0.5);

    const recipeSteps = [
      { particleKey: 'protonCount', textKey: 'intro.recipe.protons' },
      { particleKey: 'neutronCount', textKey: 'intro.recipe.neutrons' },
      { particleKey: 'electronCount', textKey: recipeTexts.electrons },
    ] as const;
    const stepRows = recipeSteps.flatMap((recipeStep, stepIndex) => {
      const rowY = lessonCardCenterY - 100 + stepIndex * 58;
      return [
        createParticleIcon(this.scene, centerX - 190, rowY, 20, recipeStep.particleKey),
        this.scene.add
          .text(centerX - 155, rowY, translate(recipeStep.textKey), {
            fontFamily,
            fontSize: '28px',
            fontStyle: 'bold',
            color: particleAppearances[recipeStep.particleKey].color,
          })
          .setOrigin(0, 0.5),
      ];
    });

    const example = this.scene.add
      .text(centerX, lessonCardCenterY + 95, translate(recipeTexts.example), {
        fontFamily,
        fontSize: '21px',
        color: themeColors.textPrimary,
        align: 'center',
        lineSpacing: 4,
        wordWrap: { width: 720 },
      })
      .setOrigin(0.5);
    const confirmHint = this.scene.add
      .text(centerX, lessonCardCenterY + 172, translate(recipeTexts.confirm), {
        fontFamily,
        fontSize: '22px',
        fontStyle: 'bold',
        color: themeColors.highlight,
        align: 'center',
      })
      .setOrigin(0.5);

    return this.scene.add.container(0, 0, [title, ...stepRows, example, confirmHint]);
  }

  private createCaption(
    positionX: number,
    positionY: number,
    caption: string,
  ): Phaser.GameObjects.Text {
    return this.scene.add
      .text(positionX, positionY, caption, {
        fontFamily,
        fontSize: '15px',
        fontStyle: 'bold',
        color: themeColors.textMuted,
      })
      .setOrigin(0.5);
  }

  private pulse(target: Phaser.GameObjects.GameObject): void {
    this.scene.tweens.add({
      targets: target,
      scale: 1.15,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
