/** Paleta neon sobre fundo escuro: identidade visual do Quimicando. */
export const themeColors = {
  background: '#0b0f1f',
  surface: '#141a33',
  border: '#2a3463',
  shadow: '#000000',
  primary: '#00f0ff',
  primaryDark: '#0094a8',
  accent: '#ff2bd6',
  accentDark: '#a3168a',
  success: '#b6ff3b',
  successDark: '#6f9e1f',
  highlight: '#ffd23f',
  danger: '#ff4d6d',
  textPrimary: '#e8f1ff',
  textMuted: '#8a97b8',
  proton: '#ff4d6d',
  neutron: '#9aa7c7',
  electron: '#00f0ff',
  mascotBody: '#ff8a4c',
  mascotBodyLight: '#ffb27f',
} as const;

export const fontFamily = '"Nunito Variable", system-ui, "Segoe UI", Roboto, sans-serif';

/** Converte '#rrggbb' para o número usado pela API gráfica do Phaser. */
export function toColorNumber(hexColor: string): number {
  return Number.parseInt(hexColor.slice(1), 16);
}

/**
 * Tamanhos de texto do celular em pé, em unidades de design. Na escala do retrato
 * (cerca de 0,5), 2 unidades viram 1 pt na tela: body 30 ≈ 15 pt.
 */
export const portraitFontSizes = {
  /** Só texto que não é essencial: números de fase, legendas. */
  caption: 24,
  /** Mínimo de todo texto que o jogador precisa ler. */
  body: 30,
  emphasis: 36,
  title: 48,
  display: 80,
} as const;

/** Medidas de toque e espaçamento do retrato, em unidades de design. */
export const portraitMetrics = {
  /** ≈ 48 pt na tela: alvo mínimo para o dedo. */
  touchTargetMinimum: 96,
  primaryButtonHeight: 112,
  sideMargin: 32,
  contentWidth: 656,
  gap: 16,
  wideGap: 24,
  topBarHeight: 112,
} as const;

export const textureKeys = {
  spark: 'spark',
} as const;
