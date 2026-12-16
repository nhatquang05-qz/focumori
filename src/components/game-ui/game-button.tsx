import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/app-text';
import { useAppTheme } from '@/theme';

export type GameButtonVariant = 'primary' | 'wood' | 'parchment' | 'danger';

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

/**
 * Tactile illustrated 2D game button with soft brown ink outline, sunlit top
 * highlight, carved bottom depth lip, and physical press depression.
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
  const isDark = theme.mode === 'dark';
  const [size, setSize] = useState({ width: 0, height: 0 });
  const isDisabled = disabled || loading;

  const palette = (() => {
    switch (variant) {
      case 'wood':
        return isDark
          ? {
              fill: '#8E623C',
              lip: '#5C3B1F',
              highlight: '#B48458',
              stroke: '#3A2311',
              text: 'textPrimary' as const,
              spinner: '#F8F5E9',
            }
          : {
              fill: '#C78E58',
              lip: '#8F5E32',
              highlight: '#E1AE7C',
              stroke: '#5B3A1E',
              text: 'textOnPrimary' as const,
              spinner: '#FFFFFF',
            };
      case 'parchment':
        return isDark
          ? {
              fill: '#2B4459',
              lip: '#1B2E3E',
              highlight: '#3D5C75',
              stroke: '#5E7C94',
              text: 'textPrimary' as const,
              spinner: '#F8F5E9',
            }
          : {
              fill: '#FAF3DF',
              lip: '#D6C69F',
              highlight: '#FFFFFF',
              stroke: '#8C6B4F',
              text: 'textPrimary' as const,
              spinner: '#355E3B',
            };
      case 'danger':
        return {
          fill: '#C4554A',
          lip: '#8E352D',
          highlight: '#DE7B71',
          stroke: '#5A1F1A',
          text: 'textOnPrimary' as const,
          spinner: '#FFFFFF',
        };
      case 'primary':
      default:
        return isDark
          ? {
              fill: '#4C8555',
              lip: '#2D5535',
              highlight: '#6FA978',
              stroke: '#1E3B24',
              text: 'textPrimary' as const,
              spinner: '#F8F5E9',
            }
          : {
              fill: '#4D8453',
              lip: '#2E5734',
              highlight: '#73AC79',
              stroke: '#27482C',
              text: 'textOnPrimary' as const,
              spinner: '#FFFFFF',
            };
    }
  })();

  const w = Math.max(48, size.width);
  const h = Math.max(48, size.height);
  const r = 16;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        const nextH = Math.round(e.nativeEvent.layout.height);
        if (nextW !== size.width || nextH !== size.height) {
          setSize({ width: nextW, height: nextH });
        }
      }}
      style={({ pressed }) => [
        styles.base,
        fullWidth ? styles.fullWidth : undefined,
        {
          opacity: isDisabled ? 0.52 : 1,
          transform: [{ translateY: pressed ? 2 : 0 }],
        },
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          {size.width > 0 && size.height > 0 ? (
            <Svg
              width={w}
              height={h}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              {/* Bottom 3D lip */}
              <Rect
                x={1.5}
                y={pressed ? 2 : 4}
                width={w - 3}
                height={h - (pressed ? 3 : 5)}
                rx={r}
                fill={palette.lip}
                stroke={palette.stroke}
                strokeWidth={1.8}
              />
              {/* Top face */}
              <Rect
                x={1.5}
                y={1.5}
                width={w - 3}
                height={h - (pressed ? 4 : 7)}
                rx={r}
                fill={palette.fill}
                stroke={palette.stroke}
                strokeWidth={1.8}
              />
              {/* Glossy cozy top edge highlight */}
              <Line
                x1={r}
                y1={5}
                x2={w - r}
                y2={5}
                stroke={palette.highlight}
                strokeWidth={2.2}
                strokeLinecap="round"
                opacity={0.75}
              />
            </Svg>
          ) : null}

          <View style={[styles.inner, { gap: theme.spacing.xs }]}>
            {loading ? (
              <ActivityIndicator size="small" color={palette.spinner} />
            ) : (
              <>
                {icon}
                <Text variant="bodyStrong" color={palette.text} numberOfLines={1}>
                  {label}
                </Text>
              </>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}

export interface GameIconButtonProps {
  accessibilityLabel: string;
  onPress: () => void;
  variant?: GameButtonVariant;
  disabled?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function GameIconButton({
  accessibilityLabel,
  onPress,
  variant = 'parchment',
  disabled = false,
  children,
  style,
}: GameIconButtonProps) {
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
          opacity: disabled ? 0.5 : 1,
          transform: [{ translateY: pressed ? 1.5 : 0 }],
        },
        style,
      ]}
    >
      <Svg width={48} height={48} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Rect
          x={2}
          y={4}
          width={44}
          height={42}
          rx={14}
          fill={variant === 'primary' ? '#2E5734' : '#C8B58F'}
          stroke="#5B3A1E"
          strokeWidth={1.6}
        />
        <Rect
          x={2}
          y={2}
          width={44}
          height={40}
          rx={14}
          fill={variant === 'primary' ? '#4D8453' : '#FAF3DF'}
          stroke="#5B3A1E"
          strokeWidth={1.6}
        />
      </Svg>
      <View style={styles.iconCenter}>{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    minWidth: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  fullWidth: {
    width: '100%',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 2,
  },
  iconBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 2,
  },
});
