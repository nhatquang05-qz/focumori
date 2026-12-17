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

import { focumoriAssets, gardenArt } from '@/assets/focumori';

export type MoriAnimationMode =
  | 'idle'
  | 'welcome'
  | 'running'
  | 'growing'
  | 'success'
  | 'paused'
  | 'sleep'
  | 'reward'
  | 'cancelled'
  | 'completed'
  | 'portrait'
  | 'walk';

/**
 * Artboard walk cycle following the 1-2-3-2 frame order with consistent line style.
 */
const WALK_FRAMES: readonly ImageSourcePropType[] = [
  gardenArt.mascot_walk_01,
  gardenArt.mascot_walk_02,
  gardenArt.mascot_walk_03,
  gardenArt.mascot_walk_02,
];

const STATIC_POSE_MAP: Record<Exclude<MoriAnimationMode, 'walk'>, ImageSourcePropType> = {
  idle: gardenArt.mascot_idle,
  welcome: gardenArt.mascot_welcome,
  running: gardenArt.mascot_focus,
  growing: gardenArt.mascot_growing,
  success: gardenArt.mascot_success,
  paused: gardenArt.mascot_break,
  sleep: gardenArt.mascot_sleep,
  reward: focumoriAssets.mascot_reward,
  cancelled: focumoriAssets.mascot_sad,
  completed: gardenArt.mascot_celebrate,
  portrait: gardenArt.mascot_portrait,
};

export interface MoriAnimatorProps {
  mode: MoriAnimationMode;
  size?: number;
  active?: boolean;
  accessibilityLabel?: string;
}

/**
 * Frame-based Mori mascot renderer using artboard poses and 1-2-3-2 walk cycle.
 * Never stretches Mori, keeps consistent line style within a cycle, and pauses
 * automatically in background or when reduced motion is enabled.
 */
export function MoriAnimator({
  mode,
  size = 84,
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

  const shouldAnimate =
    mode === 'walk' && active && isForeground && !reduceMotion;

  useEffect(() => {
    if (!shouldAnimate) {
      return;
    }

    const interval = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % WALK_FRAMES.length);
    }, 240);

    return () => {
      clearInterval(interval);
    };
  }, [shouldAnimate]);

  if (mode === 'walk') {
    const activeIdx = reduceMotion ? 0 : frameIndex % WALK_FRAMES.length;
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={[styles.stack, { width: size, height: size }]}
      >
        {WALK_FRAMES.map((source, idx) => (
          <Image
            key={`walk-${idx}`}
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

  const staticSource = STATIC_POSE_MAP[mode];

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
