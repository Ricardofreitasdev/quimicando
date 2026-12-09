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
import { getDesignCenter, getVisibleBounds, isPortraitLayout } from '../layout';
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
  | 'isoelectronic'
  | 'valenceDots'
  | 'ionicTransfer'
  | 'ionicFormula'
  | 'sharedPair'
  | 'covalentValence'
  | 'multipleBonds'
  | 'methaneStructure'
  | 'condensedChains'
  | 'prefixTable'
  | 'etheneFormula'
  | 'ethyneFormula'
  | 'buteneIsomers'
  | 'methylpropane';

interface IllustrationRow {
  readonly text: string;
  readonly color: string;
  readonly fontSize: number;
}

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
  valenceElectrons: {
    kind: 'concept',
    illustration: 'valenceDots',
    titleKey: 'lesson.valenceElectrons.title',
    paragraphKeys: ['lesson.valenceElectrons.definition', 'lesson.valenceElectrons.dots'],
    mascotKey: 'mascot.lesson.valenceElectrons',
    mascotMood: 'happy',
  },
  ionicBond: {
    kind: 'concept',
    illustration: 'ionicTransfer',
    titleKey: 'lesson.ionicBond.title',
    paragraphKeys: ['lesson.ionicBond.definition', 'lesson.ionicBond.attraction'],
    mascotKey: 'mascot.lesson.ionicBond',
    mascotMood: 'curious',
  },
  ionicFormula: {
    kind: 'concept',
    illustration: 'ionicFormula',
    titleKey: 'lesson.ionicFormula.title',
    paragraphKeys: ['lesson.ionicFormula.rule', 'lesson.ionicFormula.example'],
    mascotKey: 'mascot.lesson.ionicFormula',
    mascotMood: 'happy',
  },
  covalentBond: {
    kind: 'concept',
    illustration: 'sharedPair',
    titleKey: 'lesson.covalentBond.title',
    paragraphKeys: ['lesson.covalentBond.definition', 'lesson.covalentBond.line'],
    mascotKey: 'mascot.lesson.covalentBond',
    mascotMood: 'curious',
  },
  covalentValence: {
    kind: 'concept',
    illustration: 'covalentValence',
    titleKey: 'lesson.covalentValence.title',
    paragraphKeys: ['lesson.covalentValence.rule', 'lesson.covalentValence.exam'],
    mascotKey: 'mascot.lesson.covalentValence',
    mascotMood: 'happy',
  },
  multipleBond: {
    kind: 'concept',
    illustration: 'multipleBonds',
    titleKey: 'lesson.multipleBond.title',
    paragraphKeys: ['lesson.multipleBond.definition', 'lesson.multipleBond.tip'],
    mascotKey: 'mascot.lesson.multipleBond',
    mascotMood: 'celebrating',
  },
  carbonTetravalence: {
    kind: 'concept',
    illustration: 'methaneStructure',
    titleKey: 'lesson.carbonTetravalence.title',
    paragraphKeys: ['lesson.carbonTetravalence.definition', 'lesson.carbonTetravalence.chain'],
    mascotKey: 'mascot.lesson.carbonTetravalence',
    mascotMood: 'happy',
  },
  hydrocarbon: {
    kind: 'concept',
    illustration: 'condensedChains',
    titleKey: 'lesson.hydrocarbon.title',
    paragraphKeys: ['lesson.hydrocarbon.definition', 'lesson.hydrocarbon.condensed'],
    mascotKey: 'mascot.lesson.hydrocarbon',
    mascotMood: 'curious',
  },
  nomenclature: {
    kind: 'concept',
    illustration: 'prefixTable',
    titleKey: 'lesson.nomenclature.title',
    paragraphKeys: ['lesson.nomenclature.rule', 'lesson.nomenclature.infix'],
    mascotKey: 'mascot.lesson.nomenclature',
    mascotMood: 'happy',
  },
  alkene: {
    kind: 'concept',
    illustration: 'etheneFormula',
    titleKey: 'lesson.alkene.title',
    paragraphKeys: ['lesson.alkene.definition', 'lesson.alkene.hydrogen'],
    mascotKey: 'mascot.lesson.alkene',
    mascotMood: 'happy',
  },
  alkyne: {
    kind: 'concept',
    illustration: 'ethyneFormula',
    titleKey: 'lesson.alkyne.title',
    paragraphKeys: ['lesson.alkyne.definition', 'lesson.alkyne.hydrogen'],
    mascotKey: 'mascot.lesson.alkyne',
    mascotMood: 'celebrating',
  },
  unsaturationPosition: {
    kind: 'concept',
    illustration: 'buteneIsomers',
    titleKey: 'lesson.unsaturationPosition.title',
    paragraphKeys: ['lesson.unsaturationPosition.rule', 'lesson.unsaturationPosition.lowest'],
    mascotKey: 'mascot.lesson.unsaturationPosition',
    mascotMood: 'curious',
  },
  branchedChain: {
    kind: 'concept',
    illustration: 'methylpropane',
    titleKey: 'lesson.branchedChain.title',
    paragraphKeys: ['lesson.branchedChain.rule', 'lesson.branchedChain.naming'],
    mascotKey: 'mascot.lesson.branchedChain',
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

/**
 * Onde cada parte do cartão fica. Paisagem: ilustração à esquerda e texto à direita.
 * Retrato: ilustração em cima e texto embaixo.
 */
export interface LessonCardGeometry {
  readonly centerX: number;
  readonly centerY: number;
  readonly width: number;
  readonly height: number;
  readonly illustrationX: number;
  readonly illustrationY: number;
  readonly textLeft: number;
  readonly textTop: number;
  readonly textWidth: number;
  readonly progressDotsY: number;
  readonly buttonsY: number;
  readonly mascotX: number;
  readonly mascotY: number;
  readonly mascotBubbleWidth: number;
  readonly bodyFontSize: number;
  /** Rótulos pequenos dos fatos ("CARGA", "ONDE FICA"). */
  readonly labelFontSize: number;
  /** Distância entre as linhas de fatos do cartão de partícula. */
  readonly factRowSpacing: number;
}

/** Altura mínima do cartão em pé (tela baixa); o que sobrar vira espaço extra. */
const portraitCompactCardHeight = 740;
/** Teto do cartão em pé: acima disso o texto não ocupa e sobra vazio dentro. */
const portraitMaximumCardHeight = 820;

export function getLessonCardGeometry(): LessonCardGeometry {
  const centerX = getDesignCenter().x;
  if (isPortraitLayout()) {
    // Em pé: Bóris em cima, cartão no meio e o botão na base, perto do polegar.
    const { top, bottom } = getVisibleBounds();
    const width = 680;
    const availableTop = top + 150;
    const buttonsY = bottom - 24 - 56;
    const progressDotsY = buttonsY - 56 - 28;
    const availableBottom = progressDotsY - 22;
    const availableHeight = availableBottom - availableTop;
    // O cartão abraça o conteúdo (até um teto) e fica centrado no espaço livre:
    // a sobra vira respiro em volta, não um vazio dentro do cartão.
    const height = Math.min(availableHeight, portraitMaximumCardHeight);
    const cardTop = availableTop + (availableHeight - height) / 2;
    const extraHeight = Math.max(0, height - portraitCompactCardHeight);
    const cardLeft = centerX - width / 2;
    return {
      centerX,
      centerY: cardTop + height / 2,
      width,
      height,
      illustrationX: centerX,
      illustrationY: cardTop + 150 + extraHeight * 0.4,
      textLeft: cardLeft + 30,
      textTop: cardTop + 340 + extraHeight * 0.5,
      textWidth: width - 60,
      progressDotsY,
      buttonsY,
      mascotX: 60,
      mascotY: top + 75,
      mascotBubbleWidth: 580,
      bodyFontSize: 28,
      labelFontSize: 22,
      factRowSpacing: 104,
    };
  }
  const width = 860;
  const centerY = 345;
  const cardLeft = centerX - width / 2;
  return {
    centerX,
    centerY,
    width,
    height: 450,
    illustrationX: cardLeft + 175,
    illustrationY: centerY,
    textLeft: cardLeft + 330,
    textTop: centerY - 185,
    textWidth: 500,
    progressDotsY: 602,
    buttonsY: 665,
    mascotX: centerX - 370,
    mascotY: 62,
    mascotBubbleWidth: 700,
    bodyFontSize: 21,
    labelFontSize: 16,
    factRowSpacing: 92,
  };
}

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
  private readonly geometry = getLessonCardGeometry();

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
      this.geometry.illustrationX,
      this.geometry.illustrationY,
      95,
      toColorNumber(appearance.color),
      0.15,
    );
    this.pulse(glow);
    const particle = createParticleIcon(
      this.scene,
      this.geometry.illustrationX,
      this.geometry.illustrationY,
      72,
      card.particleKey,
    );

    const title = this.scene.add.text(
      this.geometry.textLeft,
      this.geometry.textTop,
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
      const rowY = this.geometry.textTop + 80 + rowIndex * this.geometry.factRowSpacing;
      return [
        this.scene.add.text(
          this.geometry.textLeft,
          rowY,
          translate(factRow.labelKey).toUpperCase(),
          {
            fontFamily,
            fontSize: `${this.geometry.labelFontSize}px`,
            fontStyle: 'bold',
            color: themeColors.textMuted,
          },
        ),
        this.scene.add.text(
          this.geometry.textLeft,
          rowY + this.geometry.labelFontSize + 6,
          translate(factRow.valueKey),
          {
            fontFamily,
            fontSize: `${this.geometry.bodyFontSize}px`,
            color: themeColors.textPrimary,
            wordWrap: { width: this.geometry.textWidth },
          },
        ),
      ];
    });

    return this.scene.add.container(0, 0, [glow, particle, title, ...factTexts]);
  }

  private createConceptCard(card: ConceptCard): Phaser.GameObjects.Container {
    const title = this.scene.add.text(
      this.geometry.textLeft,
      this.geometry.textTop,
      translate(card.titleKey),
      {
        fontFamily,
        fontSize: '40px',
        fontStyle: 'bold',
        color: themeColors.primary,
      },
    );

    let paragraphTop = title.y + title.height + 18;
    const paragraphs = card.paragraphKeys.map((paragraphKey) => {
      const paragraph = this.scene.add.text(
        this.geometry.textLeft,
        paragraphTop,
        translate(paragraphKey),
        {
          fontFamily,
          fontSize: `${this.geometry.bodyFontSize}px`,
          color: themeColors.textPrimary,
          lineSpacing: 4,
          wordWrap: { width: this.geometry.textWidth },
        },
      );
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
      case 'valenceDots':
        return this.createValenceDotsIllustration();
      case 'ionicTransfer':
        return this.createTextRows([
          { text: 'Na  →  Cl', color: themeColors.textPrimary, fontSize: 40 },
          {
            text: translate('lesson.ionicBond.oneElectron'),
            color: themeColors.electron,
            fontSize: 22,
          },
          { text: 'Na⁺   Cl⁻', color: themeColors.accent, fontSize: 44 },
          {
            text: translate('lesson.ionicBond.opposites'),
            color: themeColors.success,
            fontSize: 22,
          },
        ]);
      case 'ionicFormula':
        return this.createTextRows([
          { text: 'Mg²⁺', color: themeColors.highlight, fontSize: 40 },
          { text: 'Cl⁻   Cl⁻', color: themeColors.accent, fontSize: 36 },
          { text: '(+2) + 2 × (−1) = 0', color: themeColors.textPrimary, fontSize: 24 },
          { text: 'MgCl₂', color: themeColors.success, fontSize: 44 },
        ]);
      case 'sharedPair':
        return this.createTextRows([
          { text: 'H·  +  ·H', color: themeColors.textPrimary, fontSize: 40 },
          { text: '↓', color: themeColors.textMuted, fontSize: 32 },
          { text: 'H:H   =   H–H', color: themeColors.primary, fontSize: 40 },
          {
            text: translate('lesson.covalentBond.sharedPair'),
            color: themeColors.success,
            fontSize: 22,
          },
        ]);
      case 'covalentValence':
        return this.createTextRows([
          {
            text: translate('lesson.covalentValence.hydrogen'),
            color: themeColors.textPrimary,
            fontSize: 28,
          },
          {
            text: translate('lesson.covalentValence.oxygen'),
            color: themeColors.danger,
            fontSize: 28,
          },
          {
            text: translate('lesson.covalentValence.nitrogen'),
            color: themeColors.primary,
            fontSize: 28,
          },
          {
            text: translate('lesson.covalentValence.carbon'),
            color: themeColors.highlight,
            fontSize: 28,
          },
        ]);
      case 'multipleBonds':
        return this.createTextRows([
          { text: 'O=O', color: themeColors.danger, fontSize: 56 },
          {
            text: translate('lesson.multipleBond.double'),
            color: themeColors.textMuted,
            fontSize: 20,
          },
          { text: 'N≡N', color: themeColors.primary, fontSize: 56 },
          {
            text: translate('lesson.multipleBond.triple'),
            color: themeColors.textMuted,
            fontSize: 20,
          },
        ]);
      case 'methaneStructure':
        return this.createStackedFormula(
          'H\n|\nH — C — H\n|\nH',
          translate('lesson.carbonTetravalence.caption'),
        );
      case 'condensedChains':
        return this.createTextRows([
          { text: 'CH₄', color: themeColors.highlight, fontSize: 40 },
          { text: 'CH₃–CH₃', color: themeColors.primary, fontSize: 34 },
          { text: 'CH₃–CH₂–CH₃', color: themeColors.primary, fontSize: 30 },
          {
            text: translate('lesson.hydrocarbon.caption'),
            color: themeColors.success,
            fontSize: 22,
          },
        ]);
      case 'prefixTable':
        return this.createTextRows([
          {
            text: translate('lesson.nomenclature.rowOne'),
            color: themeColors.primary,
            fontSize: 28,
          },
          {
            text: translate('lesson.nomenclature.rowTwo'),
            color: themeColors.primary,
            fontSize: 28,
          },
          {
            text: translate('lesson.nomenclature.rowThree'),
            color: themeColors.primary,
            fontSize: 28,
          },
          {
            text: translate('lesson.nomenclature.example'),
            color: themeColors.success,
            fontSize: 28,
          },
        ]);
      case 'etheneFormula':
        return this.createTextRows([
          { text: 'CH₂=CH₂', color: themeColors.highlight, fontSize: 46 },
          { text: translate('lesson.alkene.example'), color: themeColors.primary, fontSize: 32 },
          { text: translate('lesson.alkene.caption'), color: themeColors.success, fontSize: 24 },
        ]);
      case 'ethyneFormula':
        return this.createTextRows([
          { text: 'CH≡CH', color: themeColors.highlight, fontSize: 46 },
          { text: translate('lesson.alkyne.example'), color: themeColors.primary, fontSize: 32 },
          { text: translate('lesson.alkyne.caption'), color: themeColors.success, fontSize: 24 },
        ]);
      case 'buteneIsomers':
        return this.createTextRows([
          { text: '¹CH₂=²CH–³CH₂–⁴CH₃', color: themeColors.highlight, fontSize: 26 },
          {
            text: translate('lesson.unsaturationPosition.firstName'),
            color: themeColors.success,
            fontSize: 26,
          },
          { text: '¹CH₃–²CH=³CH–⁴CH₃', color: themeColors.highlight, fontSize: 26 },
          {
            text: translate('lesson.unsaturationPosition.secondName'),
            color: themeColors.success,
            fontSize: 26,
          },
        ]);
      case 'methylpropane':
        return this.createStackedFormula(
          'CH₃\n|\nCH₃–CH–CH₃',
          translate('lesson.branchedChain.caption'),
        );
    }
  }

  /** Fórmula estrutural em várias linhas (ligações verticais com |) e uma legenda embaixo. */
  private createStackedFormula(formula: string, caption: string): Phaser.GameObjects.GameObject[] {
    const { illustrationX, illustrationY } = this.geometry;
    return [
      this.scene.add
        .text(illustrationX, illustrationY - 30, formula, {
          fontFamily,
          fontSize: '34px',
          fontStyle: 'bold',
          color: themeColors.highlight,
          align: 'center',
          lineSpacing: -4,
        })
        .setOrigin(0.5),
      this.scene.add
        .text(illustrationX, illustrationY + 125, caption, {
          fontFamily,
          fontSize: '24px',
          fontStyle: 'bold',
          color: themeColors.success,
        })
        .setOrigin(0.5),
    ];
  }

  /** Linhas de texto centradas na área da ilustração, de cima para baixo. */
  private createTextRows(rows: readonly IllustrationRow[]): Phaser.GameObjects.GameObject[] {
    const rowSpacing = 64;
    const firstRowY = this.geometry.illustrationY - ((rows.length - 1) * rowSpacing) / 2;
    return rows.map((row, rowIndex) =>
      this.scene.add
        .text(this.geometry.illustrationX, firstRowY + rowIndex * rowSpacing, row.text, {
          fontFamily,
          fontSize: `${row.fontSize}px`,
          fontStyle: 'bold',
          color: row.color,
          align: 'center',
        })
        .setOrigin(0.5),
    );
  }

  /** Notação de Lewis: Na com 1 elétron de valência e Cl com 7. */
  private createValenceDotsIllustration(): Phaser.GameObjects.GameObject[] {
    const sodiumY = this.geometry.illustrationY - 70;
    const chlorineY = this.geometry.illustrationY + 70;
    return [
      ...this.createLewisSymbol(this.geometry.illustrationX, sodiumY, 'Na', [0, 1, 0, 0]),
      ...this.createLewisSymbol(this.geometry.illustrationX, chlorineY, 'Cl', [2, 2, 2, 1]),
    ];
  }

  /** Símbolo com pontinhos nos quatro lados: cima, direita, baixo, esquerda. */
  private createLewisSymbol(
    centerX: number,
    centerY: number,
    symbol: string,
    dotsPerSide: readonly [number, number, number, number],
  ): Phaser.GameObjects.GameObject[] {
    const sideDistance = 46;
    const pairSpacing = 14;
    const sideDirections = [
      { x: 0, y: -1 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: -1, y: 0 },
    ] as const;
    const symbolText = this.scene.add
      .text(centerX, centerY, symbol, {
        fontFamily,
        fontSize: '52px',
        fontStyle: 'bold',
        color: themeColors.textPrimary,
      })
      .setOrigin(0.5);
    const dots = sideDirections.flatMap((direction, sideIndex) => {
      const dotCount = dotsPerSide[sideIndex] ?? 0;
      return Array.from({ length: dotCount }, (_, dotIndex) => {
        const spread = dotCount === 2 ? (dotIndex - 0.5) * pairSpacing : 0;
        return this.scene.add.circle(
          centerX + direction.x * sideDistance + direction.y * spread,
          centerY + direction.y * sideDistance + direction.x * spread,
          6,
          toColorNumber(themeColors.electron),
        );
      });
    });
    return [symbolText, ...dots];
  }

  /** Íon e a conta da carga: prótons (+) menos elétrons (−). */
  private createChargeSumIllustration(
    symbol: string,
    charge: number,
  ): Phaser.GameObjects.GameObject[] {
    const element = getElementBySymbol(symbol);
    const electronCount = element.atomicNumber - charge;
    const ionSymbol = this.scene.add
      .text(
        this.geometry.illustrationX,
        this.geometry.illustrationY - 100,
        formatIonSymbol(symbol, charge),
        {
          fontFamily,
          fontSize: '84px',
          fontStyle: 'bold',
          color: themeColors.primary,
        },
      )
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
        .text(
          this.geometry.illustrationX,
          this.geometry.illustrationY + 10 + rowIndex * 44,
          sumRow.text,
          {
            fontFamily,
            fontSize: '25px',
            fontStyle: 'bold',
            color: sumRow.color,
          },
        )
        .setOrigin(0.5),
    );
    const divider = this.scene.add
      .rectangle(
        this.geometry.illustrationX,
        this.geometry.illustrationY + 76,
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
        .text(
          this.geometry.illustrationX,
          this.geometry.illustrationY - 105 + rowIndex * 62,
          shellRow.text,
          {
            fontFamily,
            fontSize: rowIndex === 1 ? '34px' : '26px',
            fontStyle: 'bold',
            color: shellRow.color,
            align: 'center',
          },
        )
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
          this.geometry.illustrationX + (column - 1) * columnSpacing,
          this.geometry.illustrationY - 120 + row * 70,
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
      .text(
        this.geometry.illustrationX,
        this.geometry.illustrationY + 120,
        translate('lesson.isoelectronic.count'),
        {
          fontFamily,
          fontSize: '24px',
          fontStyle: 'bold',
          color: themeColors.electron,
        },
      )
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
        this.geometry.illustrationX + offsetX,
        this.geometry.illustrationY + offsetY,
        13,
        particleKey,
      ),
    );

    const shellRadius = 120;
    const shell = this.scene.add
      .circle(this.geometry.illustrationX, this.geometry.illustrationY, shellRadius)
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
    const electronRing = this.scene.add.container(
      this.geometry.illustrationX,
      this.geometry.illustrationY,
      electrons,
    );
    // O anel gira, mas cada elétron fica de pé: o sinal "−" não inclina.
    this.scene.tweens.add({
      targets: electronRing,
      angle: 360,
      duration: 6000,
      repeat: -1,
      onUpdate: () => {
        for (const electron of electrons) {
          electron.setAngle(-electronRing.angle);
        }
      },
    });

    const nucleusLabel = this.createCaption(
      this.geometry.illustrationX,
      this.geometry.illustrationY + 42,
      translate('intro.atom.nucleusLabel'),
    );
    const shellLabel = this.createCaption(
      this.geometry.illustrationX,
      this.geometry.illustrationY + shellRadius + 26,
      translate('intro.atom.shellLabel'),
    );
    return [shell, ...nucleus, electronRing, nucleusLabel, shellLabel];
  }

  /** Quadradinho do carbono, como na tabela periódica, com o Z em destaque. */
  private createAtomicNumberIllustration(): Phaser.GameObjects.GameObject[] {
    const carbon = getElementBySymbol('C');
    const tile = createElementTile(
      this.scene,
      this.geometry.illustrationX,
      this.geometry.illustrationY - 20,
      {
        size: 190,
        symbol: carbon.symbol,
        atomicNumber: carbon.atomicNumber,
        name: localize(carbon.name),
        accentColor: themeColors.primary,
      },
    );
    const atomicNumberLabel = this.scene.add
      .text(
        this.geometry.illustrationX,
        this.geometry.illustrationY + 115,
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
    const notation = createIsotopeNotation(
      this.scene,
      this.geometry.illustrationX,
      this.geometry.illustrationY - 95,
      {
        symbol: carbon.symbol,
        massNumber,
        atomicNumber: carbon.atomicNumber,
        fontSize: 90,
      },
    );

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
        .text(
          this.geometry.illustrationX,
          this.geometry.illustrationY + 15 + rowIndex * 42,
          sumRow.text,
          {
            fontFamily,
            fontSize: '26px',
            fontStyle: 'bold',
            color: sumRow.color,
          },
        )
        .setOrigin(0.5),
    );
    const divider = this.scene.add
      .rectangle(
        this.geometry.illustrationX,
        this.geometry.illustrationY + 78,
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
      const columnX = this.geometry.illustrationX + offsetX;
      return [
        createParticleIcon(
          this.scene,
          columnX,
          this.geometry.illustrationY - 80,
          26,
          'protonCount',
        ),
        this.scene.add
          .rectangle(
            columnX,
            this.geometry.illustrationY - 30,
            3,
            40,
            toColorNumber(themeColors.textMuted),
          )
          .setOrigin(0.5),
        createParticleIcon(
          this.scene,
          columnX,
          this.geometry.illustrationY + 20,
          26,
          'electronCount',
        ),
      ];
    });
    const totalCharge = this.scene.add
      .text(
        this.geometry.illustrationX,
        this.geometry.illustrationY + 105,
        translate('intro.neutralAtom.total'),
        {
          fontFamily,
          fontSize: '30px',
          fontStyle: 'bold',
          color: themeColors.highlight,
        },
      )
      .setOrigin(0.5);
    return [...pairs, totalCharge];
  }

  private createRecipeCard(variant: RecipeVariant): Phaser.GameObjects.Container {
    const recipeTexts = recipeTextKeysByVariant[variant];
    const centerX = this.geometry.centerX;
    const title = this.scene.add
      .text(centerX, this.geometry.centerY - 175, translate(recipeTexts.title), {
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
      const rowY = this.geometry.centerY - 100 + stepIndex * 58;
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
      .text(centerX, this.geometry.centerY + 95, translate(recipeTexts.example), {
        fontFamily,
        fontSize: `${this.geometry.bodyFontSize}px`,
        color: themeColors.textPrimary,
        align: 'center',
        lineSpacing: 4,
        wordWrap: { width: this.geometry.width - 100 },
      })
      .setOrigin(0.5);
    const confirmHint = this.scene.add
      .text(centerX, this.geometry.centerY + 172, translate(recipeTexts.confirm), {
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
