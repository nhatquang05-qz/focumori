import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { gardenArt } from '@/assets/focumori';
import { Text } from '@/components/ui/app-text';
import { useAppTheme } from '@/theme';

export type GameButtonVariant = 'primary' | 'gold' | 'wood' | 'parchment' | 'danger';

export interface GameButtonProps {
  label: string;
  onPress: () => void;
  variant?: GameButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const BUTTON_SKIN_MAP: Record<
  GameButtonVariant,
  {
    source: ImageSourcePropType;
    textColor: 'textOnPrimary' | 'textPrimary' | 'textOnAccent';
    spinner: string;
  }
> = {
  primary: {
    source: gardenArt.ui_controls_green,
    textColor: 'textOnPrimary',
    spinner: '#FFFFFF',
  },
  gold: {
    source: gardenArt.ui_controls_gold,
    textColor: 'textOnAccent',
    spinner: '#243D2B',
  },
  wood: {
    source: gardenArt.ui_controls_wood,
    textColor: 'textOnPrimary',
    spinner: '#FFFFFF',
  },
  parchment: {
    source: gardenArt.ui_controls_cream,
    textColor: 'textPrimary',
    spinner: '#355E3B',
  },
  danger: {
    source: gardenArt.ui_controls_wood,
    textColor: 'textOnPrimary',
    spinner: '#FFFFFF',
  },
};

const BUTTON_CAP_INSETS = { top: 24, right: 32, bottom: 24, left: 32 };

/**
 * Illustrated game button backed by artboard green/gold/cream/wood button PNGs
 * with nine-slice capInsets, tactile press shift, and localized real Text.
 */
export function GameButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  fullWidth = false,
  icon,
  accessibilityLabel,
  style,
}: GameButtonProps) {
  const theme = useAppTheme();
  const isDisabled = disabled || loading;
  const skin = BUTTON_SKIN_MAP[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        fullWidth ? styles.fullWidth : undefined,
        {
          opacity: isDisabled ? 0.52 : pressed ? 0.92 : 1,
          transform: [{ translateY: pressed ? 2 : 0 }],
        },
        style,
      ]}
    >
      <Image
        source={skin.source}
        capInsets={BUTTON_CAP_INSETS}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
        style={styles.skinImage}
      />
      {variant === 'danger' ? (
        <View pointerEvents="none" style={styles.dangerTint} />
      ) : null}
      <View style={[styles.inner, { gap: theme.spacing.xs }]}>
        {loading ? (
          <ActivityIndicator size="small" color={skin.spinner} />
        ) : (
          <>
            {icon}
            <Text
              variant="bodyStrong"
              color={skin.textColor}
              numberOfLines={1}
              style={
                variant === 'parchment'
                  ? styles.parchmentText
                  : undefined
              }
            >
              {label}
            </Text>
          </>
        )}
      </View>
    </Pressable>
  );
}

export interface GameIconButtonProps {
  accessibilityLabel: string;
  onPress: () => void;
  iconSource?: ImageSourcePropType;
  variant?: GameButtonVariant;
  disabled?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function GameIconButton({
  accessibilityLabel,
  onPress,
  iconSource,
  variant = 'parchment',
  disabled = false,
  children,
  style,
}: GameIconButtonProps) {
  const skin = BUTTON_SKIN_MAP[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
          transform: [{ translateY: pressed ? 1.5 : 0 }],
        },
        style,
      ]}
    >
      {iconSource ? (
        <Image
          source={iconSource}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.fullIconArt}
        />
      ) : (
        <>
          <Image
            source={skin.source}
            capInsets={BUTTON_CAP_INSETS}
            resizeMode="stretch"
            accessibilityIgnoresInvertColors
            style={styles.skinImage}
          />
          <View style={styles.iconCenter}>{children}</View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    minWidth: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 16,
  },
  fullWidth: {
    width: '100%',
  },
  skinImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  dangerTint: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: 3,
    bottom: 4,
    borderRadius: 13,
    backgroundColor: 'rgba(176, 48, 42, 0.55)',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  parchmentText: {
    color: '#243D2B',
  },
  iconBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  fullIconArt: {
    width: 44,
    height: 44,
  },
  iconCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
