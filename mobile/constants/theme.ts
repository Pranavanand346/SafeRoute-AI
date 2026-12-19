/**
 * ApexRoute / SafeRoute AI — Smoked Titanium Dark Cockpit Design System
 */
export const BrandColors = {
  midnightTeal: '#0D0F12',      // Smoked Titanium base
  deepTeal: '#14181D',          // Cockpit surface
  surfaceDark: '#14181D',
  surfaceCard: '#1C2128',       // Elevated titanium panel
  electricLime: '#38BDF8',      // Glacier Blue primary guidance
  brightCyan: '#38BDF8',        // Glacier Blue
  icyBlue: '#E2E8F0',           // Crisp titanium text
  softLavender: '#F97316',      // Vermilion slowdown accent
  warmOffWhite: '#F8FAFC',
  white: '#FFFFFF',
  borderGlow: 'rgba(148, 163, 184, 0.18)',
  textLight: '#F8FAFC',
  textMuted: '#94A3B8',
};

export const RiskColors: Record<'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN', string> = {
  LOW: '#38BDF8',      // Glacier Blue
  MEDIUM: '#F59E0B',   // Warm Amber (rough/bad roads)
  HIGH: '#E11D48',     // Crimson (dangerous curves/hazards)
  UNKNOWN: '#64748B',  // Neutral Titanium Grey
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const Radii = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
};

export const Card3DShadow = {
  borderWidth: 1,
  borderColor: 'rgba(148, 163, 184, 0.18)',
};
