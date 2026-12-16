import type { ColorSchemeName } from 'react-native';

export const Palette = {
  forestGreen: '#355E3B',
  sageGreen: '#A8C3A0',
  cream: '#F8F5E9',
  earthBrown: '#967259',
  softYellow: '#F4D58D',
  darkGreen: '#243D2B',
  nightBlue: '#192C3D',
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  highlight: string;
  soil: string;
  leafPrimary: string;
  leafSecondary: string;
  border: string;
}

const lightTheme: ThemeColors = {
  background: Palette.cream,
  surface: '#EFECE0',
  textPrimary: Palette.darkGreen,
  textSecondary: Palette.earthBrown,
  accent: Palette.forestGreen,
  highlight: Palette.softYellow,
  soil: Palette.earthBrown,
  leafPrimary: Palette.forestGreen,
  leafSecondary: Palette.sageGreen,
  border: Palette.sageGreen,
};

const darkTheme: ThemeColors = {
  background: Palette.nightBlue,
  surface: Palette.darkGreen,
  textPrimary: Palette.cream,
  textSecondary: Palette.sageGreen,
  accent: Palette.softYellow,
  highlight: Palette.softYellow,
  soil: Palette.earthBrown,
  leafPrimary: Palette.sageGreen,
  leafSecondary: Palette.forestGreen,
  border: Palette.forestGreen,
};

export function getThemeColors(
  scheme: ColorSchemeName | null | undefined,
): ThemeColors {
  return scheme === 'dark' ? darkTheme : lightTheme;
}
