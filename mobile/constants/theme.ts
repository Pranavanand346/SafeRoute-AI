/**
 * SafeRoute AI — "Kinetic Urban" Design System
 * Light, warm-stone automotive navigation theme.
 */
export const BrandColors = {
  background: '#ECE8DF',      // Warm stone
  surface: '#F8F6F0',         // Ivory
  surfaceElevated: '#FFFFFF', // Floating control highlight
  primary: '#0F5C63',         // Deep teal
  primaryDark: '#0A4247',     // Pressed / bottom edge
  accent: '#E8A13A',          // Amber (use dark ink text on it)
  ink: '#17232B',             // Primary text
  secondary: '#52606A',       // Secondary text
  danger: '#B93A32',          // Hazard / error
  success: '#2E7448',         // Verified / safe
  border: 'rgba(23, 35, 43, 0.12)',
  topHighlight: 'rgba(255, 255, 255, 0.75)',

  // Compatibility aliases for non-Phase-1 screens until Phase 2
  midnightTeal: '#ECE8DF',
  deepTeal: '#0F5C63',
  electricLime: '#E8A13A',
  brightCyan: '#0F5C63',
  icyBlue: '#52606A',
  softLavender: '#E8A13A',
  warmOffWhite: '#F8F6F0',
  white: '#FFFFFF',
  surfaceDark: '#ECE8DF',
  surfaceCard: '#F8F6F0',
  borderGlow: 'rgba(23, 35, 43, 0.12)',
  textLight: '#17232B',
  textMuted: '#52606A',
};

export const RiskColors: Record<'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN', string> = {
  LOW: '#2E7448',
  MEDIUM: '#E8A13A',
  HIGH: '#B93A32',
  UNKNOWN: '#52606A',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const Radii = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
};

export const Elevation = {
  card: {
    shadowColor: '#17232B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  floating: {
    shadowColor: '#17232B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 8,
  },
};

export const Card3DShadow = Elevation.card;

export const Typography = {
  h1: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.4, color: '#17232B' },
  h2: { fontSize: 18, fontWeight: '700' as const, letterSpacing: -0.2, color: '#17232B' },
  body: { fontSize: 14, fontWeight: '500' as const, color: '#17232B' },
  caption: { fontSize: 12, fontWeight: '600' as const, color: '#52606A' },
  tabular: { fontVariant: ['tabular-nums'] as const },
};
