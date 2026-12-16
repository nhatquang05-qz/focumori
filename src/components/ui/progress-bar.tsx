import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme';

export type ProgressTone = 'primary' | 'focus' | 'success' | 'warning';

export interface ProgressBarProps {
  progress: number;
  tone?: ProgressTone;
  height?: number;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({
  progress,
  tone = 'primary',
  height = 8,
  accessibilityLabel,
  style,
}: ProgressBarProps) {
  const theme = useAppTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const percent = Math.round(clamped * 100);

  const fillColor =
    tone === 'focus'
      ? theme.colors.focusActive
      : tone === 'success'
        ? theme.colors.success
        : tone === 'warning'
          ? theme.colors.warning
          : theme.colors.primary;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[
        styles.track,
        {
          height,
          borderRadius: theme.radii.full,
          backgroundColor: theme.colors.focusTrack,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${percent}%`,
            borderRadius: theme.radii.full,
            backgroundColor: fillColor,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
