/** Paleta neon sobre fundo escuro: identidade visual do Quimicando. */
export const themeColors = {
  background: '#0b0f1f',
  surface: '#141a33',
  /** Botões, chips e abas: separam do fundo pelo preenchimento, não pelo traço. */
  surfaceRaised: '#1c2447',
  /** Lacunas e trilhos (onde algo encaixa). */
  surfaceSunken: '#0f1428',
  /** Opção ativa de um grupo: surfaceRaised com 15% de ciano. */
  surfaceSelected: '#184363',
  border: '#2a3463',
  /** Contorno de peça interativa neutra. */
  borderStrong: '#3a4680',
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
  /** Rótulos de apoio (tarefa, fórmula, classe): 8,3:1 sobre surface. */
  textSecondary: '#a7b3d1',
  /** Texto bloqueado: sólido, sem transparência (3,2:1 sobre surface). */
  textDisabled: '#5d6a8f',
  /** Texto sobre botão preenchido de acento (5,96:1 sobre o magenta). */
  onAccent: '#0b0f1f',
  proton: '#ff4d6d',
  neutron: '#9aa7c7',
  electron: '#00f0ff',
  /** Elétron que passou de um átomo para outro (ligação iônica). */
  electronReceived: '#b48cff',
  /** Metal na ligação: prata, sem disputar com o amarelo da recompensa. */
  metal: '#c9d2e8',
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
