import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Text } from '@/components/ui/app-text';
import type { PlantStageAsset } from '@/features/collection/plant-assets';
import { formatTimerSeconds } from '@/features/focus/duration-utils';
import { useAppTheme } from '@/theme';

import { IllustratedBadge } from './game-hud';

export interface BotanicalTimerProps {
  remainingSeconds: number;
  progress: number;
  plantStages?: readonly PlantStageAsset[];
  growthStage?: 1 | 2 | 3 | 4;
  fallbackImageSource?: ImageSourcePropType;
  subtitle?: string;
  stageLabel?: string;
  tone?: 'focus' | 'break' | 'paused';
}

const SIZE = 248;
const STROKE_WIDTH = 12;
const RADIUS = (SIZE - STROKE_WIDTH - 24) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Illustrated botanical wreath focus timer ring.
 * Displays an SVG parchment medallion, woven botanical ring, smooth radial
 * progress arc, preloaded 4-stage plant growth stack, and crisp countdown text.
 */
export function BotanicalTimer({
  remainingSeconds,
  progress,
  plantStages,
  growthStage = 4,
  fallbackImageSource,
  subtitle,
  stageLabel,
  tone = 'focus',
}: BotanicalTimerProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const strokeDashoffset = CIRCUMFERENCE * (1 - clamped);

  const arcColor =
    tone === 'break'
      ? theme.colors.focusBreak
      : tone === 'paused'
        ? theme.colors.focusPaused
        : '#4D8453';

  return (
    <View style={styles.wrapper}>
      <View style={styles.ringBox}>
        <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill} pointerEvents="none">
          {/* Outer parchment medallion */}
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS + 10}
            fill={isDark ? '#213648' : '#FCF7E8'}
            stroke={isDark ? '#54735D' : '#8E6D4E'}
            strokeWidth={2}
          />
          {/* Recessed progress track */}
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={isDark ? '#2E4A3E' : '#E3DBBE'}
            strokeWidth={STROKE_WIDTH}
          />
          {/* Active leafy progress arc */}
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={arcColor}
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            strokeDashoffset={strokeDashoffset}
            rotation={-90}
            origin={`${SIZE / 2}, ${SIZE / 2}`}
          />
          {/* Subtle top & bottom botanical leaf ornaments */}
          <Path
            d={`M${SIZE / 2 - 14} 10 Q${SIZE / 2} 0 ${SIZE / 2 + 14} 10 Q${SIZE / 2} 18 ${SIZE / 2 - 14} 10 Z`}
            fill="#6FA364"
            opacity={0.85}
          />
          <Path
            d={`M${SIZE / 2 - 12} ${SIZE - 10} Q${SIZE / 2} ${SIZE - 2} ${SIZE / 2 + 12} ${SIZE - 10} Q${SIZE / 2} ${SIZE - 18} ${SIZE / 2 - 12} ${SIZE - 10} Z`}
            fill="#6FA364"
            opacity={0.75}
          />
        </Svg>

        {/* Center plant artwork + live timer readout */}
        <View style={styles.centerContent}>
          <View style={styles.plantStageBox}>
            {plantStages && plantStages.length > 0 ? (
              plantStages.map((entry) => (
                <Image
                  key={entry.stage}
                  source={entry.source}
                  resizeMode="contain"
                  fadeDuration={0}
                  accessibilityIgnoresInvertColors
                  style={[
                    styles.plantImage,
                    { opacity: entry.stage === growthStage ? 1 : 0 },
                  ]}
                />
              ))
            ) : fallbackImageSource ? (
              <Image
                source={fallbackImageSource}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
                style={styles.plantImage}
              />
            ) : null}
          </View>

          <Text variant="display" color="textPrimary" style={styles.timerDigits}>
            {formatTimerSeconds(remainingSeconds)}
          </Text>

          {subtitle ? (
            <Text variant="caption" color="textSecondary" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {stageLabel ? <IllustratedBadge label={stageLabel} tone="leaf" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 8,
  },
  ringBox: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 2,
  },
  plantStageBox: {
    width: 78,
    height: 78,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantImage: {
    position: 'absolute',
    width: 78,
    height: 78,
  },
  timerDigits: {
    fontSize: 34,
    lineHeight: 40,
    fontVariant: ['tabular-nums'],
  },
});
