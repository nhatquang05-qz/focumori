import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const Palette = {
  forestGreen: '#355E3B',
  sageGreen: '#A8C3A0',
  cream: '#F8F5E9',
  earthBrown: '#967259',
  softYellow: '#F4D58D',
  darkGreen: '#243D2B',
  nightBlue: '#192C3D',
} as const;

export const Spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 9999,
} as const;

export const TouchTarget = {
  minHeight: 48,
  minWidth: 48,
} as const;

const systemSans = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'system-ui',
});

const systemMono = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export type TypographyVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'label'
  | 'mono';

export const Typography: Record<TypographyVariant, TextStyle> = {
  display: {
    fontFamily: systemSans,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  title: {
    fontFamily: systemSans,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  heading: {
    fontFamily: systemSans,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700',
  },
  subheading: {
    fontFamily: systemSans,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  body: {
    fontFamily: systemSans,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
  },
  bodyStrong: {
    fontFamily: systemSans,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  caption: {
    fontFamily: systemSans,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  },
  label: {
    fontFamily: systemSans,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  mono: {
    fontFamily: systemMono,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
};

export interface ShadowTokens {
  sm: ViewStyle;
  md: ViewStyle;
  lg: ViewStyle;
}

export const Shadows: ShadowTokens = {
  sm: {
    shadowColor: '#192C3D',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#192C3D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#192C3D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
};

export interface SemanticColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  overlay: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  textOnPrimary: string;
  textOnAccent: string;
  primary: string;
  primaryPressed: string;
  secondary: string;
  accent: string;
  border: string;
  borderStrong: string;
  divider: string;
  focusActive: string;
  focusBreak: string;
  focusPaused: string;
  focusTrack: string;
  success: string;
  successSurface: string;
  warning: string;
  warningSurface: string;
  error: string;
  errorSurface: string;
  info: string;
  infoSurface: string;
  rarityCommon: string;
  rarityUncommon: string;
  rarityRare: string;
  rarityEpic: string;
  rarityLegendary: string;
  leaf: string;
  leafSurface: string;
  dew: string;
  dewSurface: string;
}

export const LightSemanticColors: SemanticColors = {
  background: Palette.cream,
  surface: '#FFFFFF',
  surfaceElevated: '#FDFCF6',
  surfaceMuted: '#EFECE0',
  overlay: 'rgba(25, 44, 61, 0.48)',
  textPrimary: Palette.darkGreen,
  textSecondary: '#4E5D4F',
  textMuted: '#68594C',
  textInverse: Palette.cream,
  textOnPrimary: '#FFFFFF',
  textOnAccent: Palette.darkGreen,
  primary: Palette.forestGreen,
  primaryPressed: Palette.darkGreen,
  secondary: Palette.earthBrown,
  accent: Palette.softYellow,
  border: '#CFDDC8',
  borderStrong: Palette.sageGreen,
  divider: '#E4E0D2',
  focusActive: Palette.forestGreen,
  focusBreak: '#2E6F7E',
  focusPaused: '#8C6239',
  focusTrack: '#DFEAD8',
  success: '#2A6B3F',
  successSurface: '#E4F3E8',
  warning: '#8A5A12',
  warningSurface: '#FDF1D4',
  error: '#A6342E',
  errorSurface: '#FCE8E6',
  info: '#24587A',
  infoSurface: '#E3F0F8',
  rarityCommon: '#526A56',
  rarityUncommon: '#2A7B4F',
  rarityRare: '#28649C',
  rarityEpic: '#6E4699',
  rarityLegendary: '#A66A14',
  leaf: Palette.forestGreen,
  leafSurface: '#E6F0E3',
  dew: '#1F5F8B',
  dewSurface: '#E1F0F8',
};

export const DarkSemanticColors: SemanticColors = {
  background: Palette.nightBlue,
  surface: '#21374A',
  surfaceElevated: '#284258',
  surfaceMuted: Palette.darkGreen,
  overlay: 'rgba(10, 18, 26, 0.72)',
  textPrimary: Palette.cream,
  textSecondary: '#C9D8C5',
  textMuted: '#9FB3A4',
  textInverse: Palette.nightBlue,
  textOnPrimary: Palette.darkGreen,
  textOnAccent: Palette.nightBlue,
  primary: Palette.sageGreen,
  primaryPressed: '#8EB086',
  secondary: '#C79F82',
  accent: Palette.softYellow,
  border: '#35536B',
  borderStrong: Palette.forestGreen,
  divider: '#2E485E',
  focusActive: Palette.sageGreen,
  focusBreak: '#7DC3D4',
  focusPaused: Palette.softYellow,
  focusTrack: '#2D483A',
  success: '#8ED19E',
  successSurface: '#1F3E2D',
  warning: Palette.softYellow,
  warningSurface: '#3E331D',
  error: '#F39B94',
  errorSurface: '#4A2527',
  info: '#8CC9F0',
  infoSurface: '#1D394E',
  rarityCommon: '#B9C9BC',
  rarityUncommon: '#8ED19E',
  rarityRare: '#8CC9F0',
  rarityEpic: '#C9A8F0',
  rarityLegendary: Palette.softYellow,
  leaf: Palette.sageGreen,
  leafSurface: '#23402D',
  dew: '#8CC9F0',
  dewSurface: '#1D3B52',
};

export interface AppTheme {
  mode: 'light' | 'dark';
  colors: SemanticColors;
  spacing: typeof Spacing;
  radii: typeof Radii;
  typography: typeof Typography;
  shadows: ShadowTokens;
  touchTarget: typeof TouchTarget;
}

export function createTheme(mode: 'light' | 'dark'): AppTheme {
  return {
    mode,
    colors: mode === 'dark' ? DarkSemanticColors : LightSemanticColors,
    spacing: Spacing,
    radii: Radii,
    typography: Typography,
    shadows: Shadows,
    touchTarget: TouchTarget,
  };
}
