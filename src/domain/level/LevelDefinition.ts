import type { LocalizedText } from '../../config/locales';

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
] as const;

export type LessonId = (typeof lessonIds)[number];

export interface LevelDefinition {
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
