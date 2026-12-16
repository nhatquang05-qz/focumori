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
 * Approved V2 4-frame walk sequence (normalized 256×256 canvas, anchor 0.5, 0.88).
 * Note: Legacy read/water/celebrate sequences were not regenerated in Artwork V2
 * and contain visible halo/blur defects, so those states use approved static poses
 * until clean replacement sequences are delivered.
 */
const WALK_FRAMES: readonly ImageSourcePropType[] = [
  focumoriAssets.mascot_animations_walk_01,
  focumoriAssets.mascot_animations_walk_02,
  focumoriAssets.mascot_animations_walk_03,
  focumoriAssets.mascot_animations_walk_04,
];

const STATIC_POSE_MAP: Record<Exclude<MoriAnimationMode, 'walk'>, ImageSourcePropType> = {
  idle: focumoriAssets.mascot_idle,
  welcome: focumoriAssets.mascot_welcome,
  running: focumoriAssets.mascot_focus,
  growing: focumoriAssets.mascot_growing,
  success: focumoriAssets.mascot_success,
  paused: focumoriAssets.mascot_break,
  sleep: focumoriAssets.mascot_sleep,
  reward: focumoriAssets.mascot_reward,
  cancelled: focumoriAssets.mascot_sad,
  completed: focumoriAssets.mascot_celebrate,
  portrait: focumoriAssets.mascot_portrait,
};

export interface MoriAnimatorProps {
  mode: MoriAnimationMode;
  size?: number;
  active?: boolean;
  accessibilityLabel?: string;
}

/**
 * Frame-based Mori mascot renderer.
 * - Uses preloaded opacity stacks for zero-flicker, zero-stretch walk animation.
 * - Uses crisp approved static V2 poses for focus/celebrate/idle/break/sad states
 *   rather than displaying defective legacy animation frames.
 * - Automatically pauses frame cycling when backgrounded or when reduced motion is enabled.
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
    mode === 'walk' ? WALK_FRAMES : null;

  const shouldAnimate =
    frames !== null && active && isForeground && !reduceMotion;

  useEffect(() => {
    if (!shouldAnimate || !frames) {
      return;
    }

    const interval = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 260);

    return () => {
      clearInterval(interval);
    };
  }, [shouldAnimate, frames]);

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
