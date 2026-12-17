import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { gardenArt } from '@/assets/focumori';
import { useAppTheme } from '@/theme';

export type BackgroundSceneVariant = 'meadow' | 'notebook' | 'shop' | 'garden' | 'sunset';

export interface IllustratedBackgroundProps {
  variant?: BackgroundSceneVariant;
  children?: ReactNode;
}

/**
 * Full-bleed illustrated backdrop using artboard day / sunset / night paintings
 * (508×1024) rendered with resizeMode="cover". Stays fixed independently of
 * garden camera pan/zoom transforms.
 */
export function IllustratedBackground({
  variant = 'meadow',
  children,
}: IllustratedBackgroundProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';

  const source = isDark
    ? gardenArt.backgrounds_night
    : variant === 'sunset' || variant === 'shop'
      ? gardenArt.backgrounds_sunset
      : gardenArt.backgrounds_day;

  const scrimColor = isDark
    ? 'rgba(15, 28, 40, 0.34)'
    : variant === 'notebook'
      ? 'rgba(248, 244, 232, 0.56)'
      : 'rgba(248, 245, 233, 0.16)';

  return (
    <View style={styles.root}>
      <Image
        source={source}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
        style={styles.backdropImage}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: scrimColor }]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  backdropImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
});
