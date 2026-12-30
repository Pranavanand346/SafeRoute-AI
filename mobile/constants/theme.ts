/**
 * SafeRoute AI — Editorial Brutalist Design System
 * Ivory #EFEADC, Ink #14130F, Orange #F05A14, Light Blue #9CCFE3.
 * Square corners, 1.5px ink dividers, zero shadows or gradients.
 */
export const BrandColors = {
  background: '#EFEADC',
  surface: '#EFEADC',
  surfaceElevated: '#EFEADC',
  primary: '#F05A14',
  primaryDark: '#14130F',
  accent: '#9CCFE3',
  ink: '#14130F',
  secondary: '#14130F',
  danger: '#DC2626',
  success: '#14130F',
  border: '#14130F',
  topHighlight: '#14130F',
  white: '#EFEADC',

  // Compatibility aliases
  midnightTeal: '#EFEADC',
  deepTeal: '#14130F',
  electricLime: '#F05A14',
  brightCyan: '#9CCFE3',
  icyBlue: '#14130F',
  softLavender: '#9CCFE3',
  warmOffWhite: '#EFEADC',
  surfaceDark: '#EFEADC',
  surfaceCard: '#EFEADC',
  borderGlow: '#14130F',
  textLight: '#14130F',
  textMuted: '#14130F',
};

export const RiskColors: Record<'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN', string> = {
  LOW: '#9CCFE3',
  MEDIUM: '#EAB308',
  HIGH: '#DC2626',
  UNKNOWN: '#6B7280',
};

export const Fonts = {
  display: 'Anton_400Regular',
  mono: 'IBMPlexMono_500Medium',
  body: 'Manrope_500Medium',
  bodyBold: 'Manrope_700Bold',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const Radii = {
  sm: 0,
  md: 0,
  lg: 0,
  pill: 0,
};

export const Elevation = {
  card: { borderWidth: 1.5, borderColor: '#14130F' },
  floating: { borderWidth: 1.5, borderColor: '#14130F' },
};

export const Card3DShadow = Elevation.card;

export const Typography = {
  h1: { fontFamily: 'Anton_400Regular', fontSize: 32, color: '#14130F' },
  h2: { fontFamily: 'Anton_400Regular', fontSize: 22, color: '#14130F' },
  body: { fontFamily: 'Manrope_500Medium', fontSize: 14, color: '#14130F' },
  caption: { fontFamily: 'IBMPlexMono_500Medium', fontSize: 11, color: '#14130F' },
  tabular: { fontVariant: ['tabular-nums'] as const },
};
