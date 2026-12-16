import {
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { Text } from '@/components/ui';
import type { PlantStageAsset } from '@/features/collection/plant-assets';
import { useAppTheme } from '@/theme';

import { formatCountdown } from './focus-timer-calculator';
import type { PlantGrowthStage } from './focus-timer-types';

export interface TimerRingProps {
  remainingSeconds: number;
  progress: number;
  plantStages?: readonly PlantStageAsset[];
  growthStage?: PlantGrowthStage;
  fallbackImageSource?: ImageSourcePropType;
  subtitle: string;
  stageLabel?: string;
  tone?: 'focus' | 'paused' | 'break';
}

/**
 * Circular radial progress ring using two clipped half-circle arcs (0–100%).
 * Preloads only the 4 stage sprites of the selected plant in an opacity stack
 * for zero-flicker growth transitions without extra SVG dependencies.
 */
export function TimerRing({
  remainingSeconds,
  progress,
  plantStages,
  growthStage = 1,
  fallbackImageSource,
  subtitle,
  stageLabel,
  tone = 'focus',
}: TimerRingProps) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();

  const ringSize = Math.min(Math.max(width - 96, 224), 264);
  const strokeWidth = 10;
  const half = ringSize / 2;
  const innerSize = ringSize - strokeWidth * 2;

  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const degrees = clamped * 360;
  const rightRotation = Math.min(degrees, 180) - 180;
  const leftRotation = degrees > 180 ? degrees - 360 : -180;

  const activeColor =
    tone === 'break'
      ? theme.colors.focusBreak
      : tone === 'paused'
        ? theme.colors.focusPaused
        : theme.colors.focusActive;

  const formattedTime = formatCountdown(remainingSeconds);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${formattedTime}, ${subtitle}`}
      style={[
        styles.outer,
        {
          width: ringSize,
          height: ringSize,
          borderRadius: half,
          backgroundColor: theme.colors.focusTrack,
        },
      ]}
    >
      {/* Right half arc (0% to 50%) */}
      <View
        style={[
          styles.halfClip,
          {
            width: half,
            height: ringSize,
            left: half,
          },
        ]}
      >
        <View
          style={[
            styles.halfArc,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: half,
              borderWidth: strokeWidth,
              borderColor: activeColor,
              left: -half,
              borderLeftColor: 'transparent',
              borderBottomColor: 'transparent',
              transform: [{ rotate: `${rightRotation + 45}deg` }],
            },
          ]}
        />
      </View>

      {/* Left half arc (50% to 100%) */}
      {degrees > 180 ? (
        <View
          style={[
            styles.halfClip,
            {
              width: half,
              height: ringSize,
              left: 0,
            },
          ]}
        >
          <View
            style={[
              styles.halfArc,
              {
                width: ringSize,
                height: ringSize,
                borderRadius: half,
                borderWidth: strokeWidth,
                borderColor: activeColor,
                left: 0,
                borderRightColor: 'transparent',
                borderTopColor: 'transparent',
                transform: [{ rotate: `${leftRotation + 45}deg` }],
              },
            ]}
          />
        </View>
      ) : null}

      {/* Inner surface */}
      <View
        style={[
          styles.innerCircle,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            backgroundColor: theme.colors.surfaceElevated,
            borderColor: theme.colors.border,
            gap: theme.spacing.xxs,
          },
        ]}
      >
        <View style={styles.plantSlot}>
          {plantStages ? (
            plantStages.map((stageAsset) => (
              <Image
                key={stageAsset.stage}
                source={stageAsset.source}
                resizeMode="contain"
                fadeDuration={0}
                accessibilityIgnoresInvertColors
                style={[
                  styles.plantStageImage,
                  { opacity: stageAsset.stage === growthStage ? 1 : 0 },
                ]}
              />
            ))
          ) : fallbackImageSource ? (
            <Image
              source={fallbackImageSource}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
              style={styles.plantStageImage}
            />
          ) : null}
        </View>

        <Text variant="display" style={styles.timeText}>
          {formattedTime}
        </Text>

        <Text
          variant="caption"
          color="textSecondary"
          align="center"
          numberOfLines={1}
        >
          {subtitle}
        </Text>

        {stageLabel ? (
          <Text variant="label" color="primary" numberOfLines={1}>
            {stageLabel}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  halfClip: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
  },
  halfArc: {
    position: 'absolute',
    top: 0,
  },
  innerCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  plantSlot: {
    width: 72,
    height: 72,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantStageImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 72,
    height: 72,
  },
  timeText: {
    fontVariant: ['tabular-nums'],
  },
});
