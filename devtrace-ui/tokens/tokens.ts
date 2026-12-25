import tokensJson from './tokens.json';

export type ThemeMode = 'light' | 'dark';
export type SemanticColorToken = keyof typeof tokensJson.semantic.color;
export type PrimitiveColorToken = keyof typeof tokensJson.primitive.color;
export type SpaceToken = keyof typeof tokensJson.primitive.space;
export type RadiusToken = keyof typeof tokensJson.primitive.radius;
export type FontSizeToken = keyof typeof tokensJson.primitive['font-size'];
export type ShadowToken = keyof typeof tokensJson.semantic.shadow;

export const tokens = tokensJson;

export function cssVar(name: string): string {
  return `var(--dt-${name})`;
}
