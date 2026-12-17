import { useState } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { focumoriAssets, gardenArt } from '@/assets/focumori';
import { Text } from '@/components/ui/app-text';
import { useTranslation } from '@/locales';
import { selectDewBalance, selectLeafBalance, useWalletStore } from '@/stores';
import { useAppTheme } from '@/theme';

function CurrencyPill({
  icon,
  amount,
  a11yLabel,
}: {
  icon: typeof focumoriAssets.ui_icons_leaf;
  amount: number;
  a11yLabel: string;
}) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';
  const [w, setW] = useState(0);

  return (
    <View
      accessible
      accessibilityLabel={a11yLabel}
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== w) setW(nextW);
      }}
      style={styles.hudPill}
    >
      {w > 0 ? (
        <Svg width={w} height={32} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Rect
            x={1}
            y={2}
            width={w - 2}
            height={29}
            rx={14}
            fill={isDark ? '#1A2C3B' : '#D9CBA9'}
            stroke={isDark ? '#587082' : '#7A5A3E'}
            strokeWidth={1.4}
          />
          <Rect
            x={1}
            y={1}
            width={w - 2}
            height={27}
            rx={14}
            fill={isDark ? '#273E52' : '#FCF6E4'}
            stroke={isDark ? '#587082' : '#7A5A3E'}
            strokeWidth={1.4}
          />
        </Svg>
      ) : null}
      <Image source={icon} resizeMode="contain" style={styles.hudIcon} />
      <Text variant="caption" color="textPrimary" style={styles.hudAmount}>
        {amount}
      </Text>
    </View>
  );
}

/**
 * Illustrated currency ribbon HUD showing Green Leaf and Morning Dew balances.
 */
export function GameCurrencyHUD({ style }: { style?: StyleProp<ViewStyle> }) {
  const { t } = useTranslation();
  const leafBalance = useWalletStore(selectLeafBalance);
  const dewBalance = useWalletStore(selectDewBalance);

  return (
    <View style={[styles.hudRow, style]}>
      <CurrencyPill
        icon={focumoriAssets.ui_icons_leaf}
        amount={leafBalance}
        a11yLabel={t('currency.leafBalanceA11y', { amount: leafBalance })}
      />
      <CurrencyPill
        icon={focumoriAssets.ui_icons_dew}
        amount={dewBalance}
        a11yLabel={t('currency.dewBalanceA11y', { amount: dewBalance })}
      />
    </View>
  );
}

export interface GameProgressBarProps {
  progress: number;
  height?: number;
  tone?: 'leaf' | 'dew' | 'sun';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Illustrated progress bar using artboard ui_controls_track and ui_controls_fill
 * clipped proportionally to progress (0..1).
 */
export function GameProgressBar({
  progress,
  height = 20,
  accessibilityLabel,
  style,
}: GameProgressBarProps) {
  const [width, setWidth] = useState(0);
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const innerWidth = Math.max(0, width - 10);
  const clippedWidth = Math.round(innerWidth * clamped);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamped * 100),
      }}
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== width) setWidth(nextW);
      }}
      style={[styles.progressTrack, { height }, style]}
    >
      <Image
        source={gardenArt.ui_controls_track}
        capInsets={{ top: 10, right: 20, bottom: 10, left: 20 }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
        style={styles.progressTrackImg}
      />
      {width > 0 && clippedWidth > 2 ? (
        <View
          style={[
            styles.progressFillClip,
            {
              width: clippedWidth,
              top: Math.max(3, Math.round(height * 0.18)),
              bottom: Math.max(3, Math.round(height * 0.18)),
            },
          ]}
        >
          <Image
            source={gardenArt.ui_controls_fill}
            capInsets={{ top: 8, right: 16, bottom: 8, left: 16 }}
            resizeMode="stretch"
            accessibilityIgnoresInvertColors
            style={{ width: innerWidth, height: '100%' }}
          />
        </View>
      ) : null}
    </View>
  );
}

export interface GamePriceTagProps {
  leaf?: number;
  dew?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Illustrated hanging parchment price tag for Garden Shop items.
 */
export function GamePriceTag({
  leaf = 0,
  dew = 0,
  label,
  style,
}: GamePriceTagProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';
  const [w, setW] = useState(0);

  return (
    <View
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== w) setW(nextW);
      }}
      style={[styles.priceTag, style]}
    >
      {w > 0 ? (
        <Svg width={w} height={30} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path
            d={`M10 2 L${w - 4} 2 Q${w - 1} 2 ${w - 1} 6 L${w - 1} 24 Q${w - 1} 28 ${w - 4} 28 L10 28 L2 15 Z`}
            fill={isDark ? '#2B4457' : '#FBF3DC'}
            stroke={isDark ? '#668196' : '#8B6849'}
            strokeWidth={1.4}
          />
          <Circle cx={10} cy={15} r={2.2} fill={isDark ? '#1A2C3B' : '#8B6849'} />
        </Svg>
      ) : null}
      <View style={styles.priceInner}>
        {label ? (
          <Text variant="label" color="textPrimary">
            {label}
          </Text>
        ) : (
          <>
            {leaf > 0 ? (
              <View style={styles.pricePart}>
                <Image
                  source={focumoriAssets.ui_icons_leaf}
                  resizeMode="contain"
                  style={styles.tinyIcon}
                />
                <Text variant="label" color="textPrimary">
                  {leaf}
                </Text>
              </View>
            ) : null}
            {dew > 0 ? (
              <View style={styles.pricePart}>
                <Image
                  source={focumoriAssets.ui_icons_dew}
                  resizeMode="contain"
                  style={styles.tinyIcon}
                />
                <Text variant="label" color="textPrimary">
                  {dew}
                </Text>
              </View>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

export interface IllustratedBadgeProps {
  label: string;
  tone?: 'leaf' | 'parchment' | 'wood' | 'dew';
  style?: StyleProp<ViewStyle>;
}

/**
 * Illustrated botanical category / status ribbon tag (used for natural
 * botanical groups like Flowers, Herbs, Trees — never RPG rarity).
 */
export function IllustratedBadge({
  label,
  tone = 'leaf',
  style,
}: IllustratedBadgeProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';
  const [w, setW] = useState(0);

  const palette = (() => {
    switch (tone) {
      case 'wood':
        return {
          fill: isDark ? '#6B482D' : '#E7CBA5',
          stroke: isDark ? '#9E734E' : '#8B623D',
          text: 'textPrimary' as const,
        };
      case 'dew':
        return {
          fill: isDark ? '#1F3E52' : '#DDF0F8',
          stroke: isDark ? '#5A9BB8' : '#5E98B3',
          text: 'info' as const,
        };
      case 'parchment':
        return {
          fill: isDark ? '#2A4052' : '#F6ECD4',
          stroke: isDark ? '#587185' : '#967658',
          text: 'textSecondary' as const,
        };
      case 'leaf':
      default:
        return {
          fill: isDark ? '#214231' : '#DFEDD5',
          stroke: isDark ? '#5E946C' : '#65905A',
          text: 'primary' as const,
        };
    }
  })();

  return (
    <View
      accessible
      accessibilityLabel={label}
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== w) setW(nextW);
      }}
      style={[styles.badgeWrap, style]}
    >
      {w > 0 ? (
        <Svg width={w} height={24} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Rect
            x={1}
            y={1}
            width={w - 2}
            height={22}
            rx={11}
            fill={palette.fill}
            stroke={palette.stroke}
            strokeWidth={1.2}
          />
        </Svg>
      ) : null}
      <Text variant="label" color={palette.text} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hudPill: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 5,
    position: 'relative',
  },
  hudIcon: {
    width: 18,
    height: 18,
  },
  hudAmount: {
    fontWeight: '700',
  },
  progressTrack: {
    width: '100%',
    position: 'relative',
    justifyContent: 'center',
  },
  progressTrackImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  progressFillClip: {
    position: 'absolute',
    left: 5,
    overflow: 'hidden',
    borderRadius: 999,
  },
  priceTag: {
    height: 30,
    paddingLeft: 18,
    paddingRight: 10,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    position: 'relative',
  },
  priceInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pricePart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  tinyIcon: {
    width: 15,
    height: 15,
  },
  badgeWrap: {
    height: 24,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    position: 'relative',
  },
});
