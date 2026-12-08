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

export const textureKeys = {
  spark: 'spark',
} as const;
