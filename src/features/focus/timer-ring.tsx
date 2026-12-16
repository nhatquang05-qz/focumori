import {
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { formatTimerSeconds } from './duration-utils';

export interface TimerRingProps {
  durationSeconds: number;
  plantImageSource: ImageSourcePropType;
  plantName: string;
  categoryLabel: string;
}

export function TimerRing({
  durationSeconds,
  plantImageSource,
  plantName,
  categoryLabel,
}: TimerRingProps) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const ringSize = Math.min(Math.max(width - 96, 210), 252);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${formatTimerSeconds(durationSeconds)} ${plantName} ${categoryLabel}`}
      style={[
        styles.outerRing,
        {
          width: ringSize,
          height: ringSize,
          borderRadius: ringSize / 2,
          borderColor: theme.colors.focusTrack,
          backgroundColor: theme.colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.innerRing,
          {
            width: ringSize - 20,
            height: ringSize - 20,
            borderRadius: (ringSize - 20) / 2,
            borderColor: theme.colors.focusActive,
            backgroundColor: theme.colors.surfaceElevated,
            gap: theme.spacing.xxs,
          },
        ]}
      >
        <Image
          source={plantImageSource}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.plantImage}
        />
        <Text variant="display" style={styles.timeText}>
          {formatTimerSeconds(durationSeconds)}
        </Text>
        <Text variant="caption" color="textSecondary" numberOfLines={1}>
          {plantName} · {categoryLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerRing: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
  },
  innerRing: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    paddingHorizontal: 16,
  },
  plantImage: {
    width: 68,
    height: 68,
  },
  timeText: {
    fontVariant: ['tabular-nums'],
  },
});
