import type { LocalizedText } from '../../config/locales';
import type { CarbonChain } from '../carbon/carbonChain';

/**
 * tile: cartão da tabela periódica (Z, símbolo, nome) + A.
 * notation: apenas a notação A/Z X, nome oculto.
 */
export type TargetPresentation = 'tile' | 'notation';

/**
 * Quanto de ajuda o jogador recebe, do mais guiado ao mais livre:
 * step-by-step: tutorial interativo, um passo por vez, com demonstração animada.
 * show-targets: mostra quantas partículas de cada tipo são necessárias.
 * formulas: mostra só as fórmulas (= Z, = A − Z); o jogador calcula.
 * none: nenhuma ajuda além da contagem atual.
 */
export type LevelGuidance = 'step-by-step' | 'show-targets' | 'formulas' | 'none';

/** Cartões de lição (explicações do Bóris) que podem abrir antes de uma fase. */
export const lessonIds = [
  'atom',
  'proton',
  'neutron',
  'electron',
  'atomicNumber',
  'massNumber',
  'neutralAtom',
  'recipe',
  'ion',
  'cation',
  'anion',
  'octet',
  'ionRecipe',
  'isoelectronic',
  'valenceElectrons',
  'ionicBond',
  'ionicFormula',
  'covalentBond',
  'covalentValence',
  'multipleBond',
  'carbonTetravalence',
  'hydrocarbon',
  'nomenclature',
  'alkene',
  'alkyne',
  'unsaturationPosition',
  'branchedChain',
] as const;

export type LessonId = (typeof lessonIds)[number];

/** Fase de montar átomo ou íon (Mundos 1 e 2). */
export interface LevelDefinition {
  readonly kind?: 'atom';
  readonly id: string;
  readonly targetSymbol: string;
  readonly targetMassNumber: number;
  readonly presentation: TargetPresentation;
  readonly guidance: LevelGuidance;
  readonly showLiveReadout: boolean;
  /** Carga do alvo: 0 ou ausente = átomo neutro; positiva = cátion; negativa = ânion. */
  readonly targetCharge?: number;
  /** Pergunta "perde ou ganha elétrons?" antes de montar (só para íons). */
  readonly askDirection?: boolean;
  readonly intro?: LocalizedText;
  /** Lições mostradas antes da fase na primeira vez que ela é jogada. */
  readonly lessonIds?: readonly LessonId[];
}

export type BondType = 'ionic' | 'covalent';

/** Átomo de uma fase de ligação, com a posição relativa ao centro da molécula. */
export interface BondAtomPlacement {
  readonly symbol: string;
  readonly offsetX: number;
  readonly offsetY: number;
}

/** Fase de ligação (Mundo 3): transferir elétrons (iônica) ou compartilhar (covalente). */
export interface BondLevelDefinition {
  readonly kind: 'bond';
  readonly id: string;
  readonly bondType: BondType;
  /** Fórmula com índices em subscrito, ex.: H₂O. */
  readonly formula: string;
  readonly name: LocalizedText;
  readonly curiosity: LocalizedText;
  readonly atoms: readonly BondAtomPlacement[];
  /** Tutorial: o Bóris guia cada toque e os erros não custam estrela. */
  readonly isTutorial?: boolean;
  readonly intro?: LocalizedText;
  readonly lessonIds?: readonly LessonId[];
}

/**
 * build: o jogador recebe o nome e monta a cadeia.
 * name: o jogador vê a cadeia e monta o nome (prefixo, posição e infixo).
 */
export type CarbonTask = 'build' | 'name';

/** Fase de química do carbono (Mundo 4): hidrocarbonetos e nomenclatura. */
export interface CarbonLevelDefinition {
  readonly kind: 'carbon';
  readonly id: string;
  readonly task: CarbonTask;
  readonly name: LocalizedText;
  readonly curiosity: LocalizedText;
  /** A cadeia certa. Na tarefa name, é desenhada como está aqui na grade. */
  readonly structure: CarbonChain;
  readonly isTutorial?: boolean;
  readonly intro?: LocalizedText;
  readonly lessonIds?: readonly LessonId[];
}

export type CampaignLevel = LevelDefinition | BondLevelDefinition | CarbonLevelDefinition;

export function isBondLevel(level: CampaignLevel): level is BondLevelDefinition {
  return level.kind === 'bond';
}

export function isCarbonLevel(level: CampaignLevel): level is CarbonLevelDefinition {
  return level.kind === 'carbon';
}

export function isAtomLevel(level: CampaignLevel): level is LevelDefinition {
  return level.kind === undefined || level.kind === 'atom';
}
