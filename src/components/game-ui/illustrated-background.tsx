import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useAppTheme } from '@/theme';

export type BackgroundSceneVariant = 'meadow' | 'notebook' | 'shop' | 'garden';

export interface IllustratedBackgroundProps {
  variant?: BackgroundSceneVariant;
  children?: ReactNode;
}

/**
 * Layered Japanese cozy botanical SVG background scene (provisional vector skin
 * ready to accept approved PNG backdrops under assets/focumori/ui-skin/backgrounds/).
 * Supports both sunlit cream meadow (light) and starry woodland night (dark).
 */
export function IllustratedBackground({
  variant = 'meadow',
  children,
}: IllustratedBackgroundProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';

  const palette = isDark
    ? {
        skyTop: '#142433',
        skyBottom: '#1F3548',
        hillBack: '#1D3934',
        hillMid: '#24473A',
        hillFront: '#2B533F',
        sun: '#F4D58D',
        leafAccent: '#4B7A56',
      }
    : variant === 'notebook'
      ? {
          skyTop: '#F8F2DF',
          skyBottom: '#F2E9CF',
          hillBack: '#DCE7CF',
          hillMid: '#C7DBB8',
          hillFront: '#B3CD9F',
          sun: '#F9E5A8',
          leafAccent: '#8BB37B',
        }
      : {
          skyTop: '#FAF5E4',
          skyBottom: '#F1EBD4',
          hillBack: '#CFE0C2',
          hillMid: '#B7D1A7',
          hillFront: '#9AC08A',
          sun: '#FCE6A8',
          leafAccent: '#78A66B',
        };

  return (
    <View style={styles.root}>
      <Svg
        viewBox="0 0 360 800"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.skyTop} />
            <Stop offset="1" stopColor={palette.skyBottom} />
          </LinearGradient>
        </Defs>

        {/* Sky / parchment wash */}
        <Rect x="0" y="0" width="360" height="800" fill="url(#skyGrad)" />

        {/* Soft warm sun glow or crescent moon glow */}
        <Circle
          cx="296"
          cy="86"
          r="52"
          fill={palette.sun}
          opacity={isDark ? 0.16 : 0.42}
        />
        <Circle
          cx="296"
          cy="86"
          r="26"
          fill={palette.sun}
          opacity={isDark ? 0.35 : 0.72}
        />

        {/* Soft clouds (day) or stars (night) */}
        {isDark ? (
          <>
            <Circle cx="52" cy="70" r="2.2" fill="#F8F5E9" opacity={0.65} />
            <Circle cx="132" cy="48" r="1.8" fill="#F8F5E9" opacity={0.5} />
            <Circle cx="215" cy="96" r="2.4" fill="#F4D58D" opacity={0.7} />
            <Circle cx="84" cy="140" r="1.6" fill="#F8F5E9" opacity={0.45} />
          </>
        ) : (
          <>
            <Ellipse cx="78" cy="84" rx="34" ry="12" fill="#FFFFFF" opacity={0.48} />
            <Ellipse cx="102" cy="80" rx="22" ry="10" fill="#FFFFFF" opacity={0.55} />
            <Ellipse cx="218" cy="124" rx="28" ry="10" fill="#FFFFFF" opacity={0.4} />
          </>
        )}

        {/* Rolling cozy meadow hills along bottom horizon */}
        <Path
          d="M0 640 Q95 595 190 632 T360 620 L360 800 L0 800 Z"
          fill={palette.hillBack}
          opacity={0.72}
        />
        <Path
          d="M0 688 Q120 648 230 684 T360 676 L360 800 L0 800 Z"
          fill={palette.hillMid}
          opacity={0.8}
        />
        <Path
          d="M0 738 Q90 712 185 734 T360 726 L360 800 L0 800 Z"
          fill={palette.hillFront}
          opacity={0.85}
        />

        {/* Delicate corner botanical leaf sprigs */}
        <Path
          d="M-4 34 Q22 18 44 30 Q22 48 -4 34 Z"
          fill={palette.leafAccent}
          opacity={0.28}
        />
        <Path
          d="M364 46 Q336 28 314 42 Q338 60 364 46 Z"
          fill={palette.leafAccent}
          opacity={0.26}
        />
      </Svg>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
});
