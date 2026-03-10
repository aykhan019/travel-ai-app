/**
 * Centralized theme — every color, spacing, and radius lives here.
 * Import `Theme` everywhere; never hard-code hex values in components.
 */

export const Theme = {
  /* ─── Brand ─── */
  primary: '#57C785',
  primaryDark: '#3EA96A',
  primaryLight: '#A2E4BF',
  secondary: '#EDDD53',
  secondaryDark: '#D4C43E',
  secondaryLight: '#F5EDA0',
  gradient: {start: '#57C785', end: '#3EA96A'} as const,

  /* ─── Surfaces ─── */
  bg: '#FFFFFF',
  bgDark: '#0F1117',
  card: '#F7F8FA',
  cardDark: '#1A1D26',
  sheet: '#FFFFFF',
  sheetDark: '#1A1D26',

  /* ─── Text ─── */
  text: '#1C1C1E',
  textDark: '#F5F5F7',
  textSecondary: '#6C6C70',
  textSecondaryDark: '#A0A0A8',
  textMuted: '#AEAEB2',

  /* ─── Semantic ─── */
  success: '#34C759',
  warning: '#FF9500',
  error: '#FF3B30',
  info: '#007AFF',

  /* ─── Map-specific ─── */
  routeWalk: '#57C785',
  routeCycle: '#10B981',
  // Bright, modern route colors (avoid yellow for legibility).
  routeDrive: '#2563EB',
  routeTransit: '#8B5CF6',
  markerDefault: '#57C785',
  markerActive: '#FF3B30',

  /* ─── Border / Divider ─── */
  border: '#E5E7EB',
  borderDark: '#2C2F38',
  divider: '#F0F0F0',
  dividerDark: '#232630',

  /* ─── Spacing ─── */
  space: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  /* ─── Radii ─── */
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 999,
  },

  /* ─── Font sizes ─── */
  font: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 22,
    xxl: 28,
    title: 34,
  },
} as const;

export type ThemeType = typeof Theme;

/**
 * Dynamic color tokens — swap between light and dark at runtime.
 * Components should consume this via useAppColors(), NOT the static Theme object.
 */
export interface AppColors {
  /* Surfaces */
  bg: string;
  card: string;
  sheet: string;
  /* Text */
  text: string;
  textSecondary: string;
  textMuted: string;
  /* Border / Divider */
  border: string;
  divider: string;
  /* Brand (static — same in both modes) */
  primary: string;
  primaryDark: string;
  success: string;
  error: string;
  warning: string;
}

export const LightColors: AppColors = {
  bg:            '#FFFFFF',
  card:          '#F7F8FA',
  sheet:         '#FFFFFF',
  text:          '#1C1C1E',
  textSecondary: '#6C6C70',
  textMuted:     '#AEAEB2',
  border:        '#E5E7EB',
  divider:       '#F0F0F0',
  primary:       Theme.primary,
  primaryDark:   Theme.primaryDark,
  success:       Theme.success,
  error:         Theme.error,
  warning:       Theme.warning,
};

export const DarkColors: AppColors = {
  bg:            '#12141C',
  card:          '#1A1D26',
  sheet:         '#181B25',
  text:          '#F2F4F8',
  textSecondary: '#8A8FA8',
  textMuted:     '#555A72',
  border:        '#252836',
  divider:       '#1E2230',
  primary:       Theme.primary,
  primaryDark:   Theme.primaryDark,
  success:       Theme.success,
  error:         Theme.error,
  warning:       Theme.warning,
};
