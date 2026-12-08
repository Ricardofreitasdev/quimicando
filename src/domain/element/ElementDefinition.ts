import type { LocalizedText } from '../../config/locales';

export interface ElementDefinition {
  readonly atomicNumber: number;
  readonly symbol: string;
  readonly name: LocalizedText;
  readonly standardAtomicMass: number;
  readonly group: number;
  readonly period: number;
  readonly curiosity: LocalizedText;
}
