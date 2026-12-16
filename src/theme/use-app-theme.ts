import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { selectThemePreference, useSettingsStore } from '@/stores';

import { createTheme, type AppTheme } from './tokens';

export function useAppTheme(): AppTheme {
  const systemScheme = useColorScheme();
  const preference = useSettingsStore(selectThemePreference);

  const resolvedMode: 'light' | 'dark' =
    preference === 'light'
      ? 'light'
      : preference === 'dark'
        ? 'dark'
        : systemScheme === 'dark'
          ? 'dark'
          : 'light';

  return useMemo(() => createTheme(resolvedMode), [resolvedMode]);
}
