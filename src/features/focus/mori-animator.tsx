import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Image,
  StyleSheet,
  View,
  type AppStateStatus,
  type ImageSourcePropType,
} from 'react-native';

import { focumoriAssets } from '@/assets/focumori';

export type MoriAnimationMode =
  | 'idle'
  | 'running'
  | 'paused'
  | 'completed'
  | 'cancelled';

const READ_FRAMES: readonly ImageSourcePropType[] = [
  focumoriAssets.mascot_animations_read_01,
  focumoriAssets.mascot_animations_read_02,
  focumoriAssets.mascot_animations_read_03,
  focumoriAssets.mascot_animations_read_04,
];

const CELEBRATE_FRAMES: readonly ImageSourcePropType[] = [
  focumoriAssets.mascot_animations_celebrate_01,
  focumoriAssets.mascot_animations_celebrate_02,
  focumoriAssets.mascot_animations_celebrate_03,
  focumoriAssets.mascot_animations_celebrate_04,
];

export interface MoriAnimatorProps {
  mode: MoriAnimationMode;
  size?: number;
  active?: boolean;
  accessibilityLabel?: string;
}

/**
 * Frame-based Mori mascot animator.
 * - Uses preloaded opacity stacks for zero-flicker, zero-stretch animation.
 * - Automatically pauses when backgrounded or when reduced motion is enabled.
 */
export function MoriAnimator({
  mode,
  size = 72,
  active = true,
  accessibilityLabel = 'Mori mascot',
}: MoriAnimatorProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [isForeground, setIsForeground] = useState(
    AppState.currentState === 'active',
  );
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) {
        setReduceMotion(enabled);
      }
    });

    const motionSub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        setReduceMotion(enabled);
      },
    );

    const appStateSub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        setIsForeground(nextState === 'active');
      },
    );

    return () => {
      mounted = false;
      motionSub.remove();
      appStateSub.remove();
    };
  }, []);

  const frames: readonly ImageSourcePropType[] | null =
    mode === 'running'
      ? READ_FRAMES
      : mode === 'completed'
        ? CELEBRATE_FRAMES
        : null;

  const shouldAnimate =
    frames !== null && active && isForeground && !reduceMotion;

  useEffect(() => {
    if (!shouldAnimate || !frames) {
      return;
    }

    const frameDurationMs = mode === 'completed' ? 280 : 520;
    const interval = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, frameDurationMs);

    return () => {
      clearInterval(interval);
    };
  }, [shouldAnimate, frames, mode]);

  if (frames) {
    const activeIdx = reduceMotion ? 0 : frameIndex % frames.length;
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={[styles.stack, { width: size, height: size }]}
      >
        {frames.map((source, idx) => (
          <Image
            key={`${mode}-${idx}`}
            source={source}
            resizeMode="contain"
            fadeDuration={0}
            accessibilityIgnoresInvertColors
            style={[
              styles.frameImage,
              {
                width: size,
                height: size,
                opacity: idx === activeIdx ? 1 : 0,
              },
            ]}
          />
        ))}
      </View>
    );
  }

  const staticSource =
    mode === 'paused'
      ? focumoriAssets.mascot_break
      : mode === 'cancelled'
        ? focumoriAssets.mascot_sad
        : focumoriAssets.mascot_idle;

  return (
    <Image
      source={staticSource}
      resizeMode="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      accessibilityIgnoresInvertColors
      style={{ width: size, height: size }}
    />
  );
}

const styles = StyleSheet.create({
  stack: {
    position: 'relative',
  },
  frameImage: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
