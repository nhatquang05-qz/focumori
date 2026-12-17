import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { gardenArt } from '@/assets/focumori';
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

const SIZE = 264;
const STROKE_WIDTH = 9;
const RADIUS = 104;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// Plants share a 336×304 bottom-aligned canvas so seedlings stay naturally smaller than mature plants.
const PLANT_CANVAS_WIDTH = 96;
const PLANT_CANVAS_HEIGHT = Math.round((PLANT_CANVAS_WIDTH * 304) / 336);

/**
 * Illustrated wooden/botanical focus timer framed by gardenArt.ui_controls_timer
 * with a clean radial progress ring, consistent 336×304 plant growth stack,
 * and crisp dynamic tabular countdown digits.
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
        <Image
          source={gardenArt.ui_controls_timer}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.timerFrameArt}
        />

        <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="rgba(122, 92, 62, 0.2)"
            strokeWidth={STROKE_WIDTH}
          />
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
        </Svg>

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

          <Text variant="display" style={styles.timerDigits}>
            {formatTimerSeconds(remainingSeconds)}
          </Text>

          {subtitle ? (
            <Text variant="caption" style={styles.subtitleText} numberOfLines={1}>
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
  timerFrameArt: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 2,
  },
  plantStageBox: {
    width: PLANT_CANVAS_WIDTH,
    height: PLANT_CANVAS_HEIGHT,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantImage: {
    position: 'absolute',
    width: PLANT_CANVAS_WIDTH,
    height: PLANT_CANVAS_HEIGHT,
  },
  timerDigits: {
    fontSize: 34,
    lineHeight: 40,
    color: '#243D2B',
    fontVariant: ['tabular-nums'],
  },
  subtitleText: {
    color: '#4E5D4F',
  },
});
