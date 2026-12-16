import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/app-text';
import { useAppTheme } from '@/theme';

export interface GameCheckboxProps {
  label: string;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export function GameCheckbox({
  label,
  checked,
  onToggle,
  disabled = false,
}: GameCheckboxProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onToggle}
      style={[styles.controlRow, { opacity: disabled ? 0.5 : 1 }]}
    >
      <Svg width={24} height={24}>
        <Rect
          x={2}
          y={2}
          width={20}
          height={20}
          rx={6}
          fill={checked ? '#4D8453' : isDark ? '#24394B' : '#FAF3DF'}
          stroke={isDark ? '#708E7B' : '#7A5A3E'}
          strokeWidth={1.8}
        />
        {checked ? (
          <Path
            d="M7 12.5 L10.5 16 L17.5 8.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </Svg>
      <Text variant="body" color="textPrimary" style={styles.flexLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface GameRadioProps {
  label: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export function GameRadio({
  label,
  subtitle,
  selected,
  onPress,
  disabled = false,
}: GameRadioProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';
  const [size, setSize] = useState({ width: 0, height: 0 });

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={subtitle ? `${label}, ${subtitle}` : label}
      disabled={disabled}
      onPress={onPress}
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        const h = Math.round(e.nativeEvent.layout.height);
        if (w !== size.width || h !== size.height) setSize({ width: w, height: h });
      }}
      style={[styles.radioRow, { opacity: disabled ? 0.5 : 1 }]}
    >
      {size.width > 0 && size.height > 0 ? (
        <Svg
          width={size.width}
          height={size.height}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Rect
            x={1.5}
            y={1.5}
            width={size.width - 3}
            height={size.height - 3}
            rx={14}
            fill={
              selected
                ? isDark
                  ? '#254534'
                  : '#E2F0D8'
                : isDark
                  ? '#223647'
                  : '#FCF6E4'
            }
            stroke={selected ? '#4D8453' : isDark ? '#546E82' : '#9B7B5B'}
            strokeWidth={selected ? 2 : 1.4}
          />
        </Svg>
      ) : null}
      <Svg width={22} height={22}>
        <Circle
          cx={11}
          cy={11}
          r={9}
          fill={isDark ? '#1B2E3E' : '#FFFFFF'}
          stroke={selected ? '#4D8453' : '#8B6C4E'}
          strokeWidth={2}
        />
        {selected ? <Circle cx={11} cy={11} r={5} fill="#4D8453" /> : null}
      </Svg>
      <View style={styles.flexLabel}>
        <Text variant={selected ? 'bodyStrong' : 'body'} color={selected ? 'primary' : 'textPrimary'}>
          {label}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export interface GameSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
}

export function GameSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  disabled = false,
}: GameSwitchProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.switchWrap, { opacity: disabled ? 0.5 : 1 }]}
    >
      <Svg width={54} height={32}>
        <Rect
          x={2}
          y={4}
          width={50}
          height={24}
          rx={12}
          fill={value ? '#538D58' : '#C8B899'}
          stroke="#5E3E24"
          strokeWidth={1.6}
        />
        <Circle
          cx={value ? 39 : 15}
          cy={16}
          r={10}
          fill="#FCF7E8"
          stroke="#5E3E24"
          strokeWidth={1.6}
        />
      </Svg>
    </Pressable>
  );
}

export interface GameSliderProps {
  steps: readonly { value: number; label: string }[];
  value: number;
  onChange: (value: number) => void;
  accessibilityLabel: string;
}

export function GameSlider({
  steps,
  value,
  onChange,
  accessibilityLabel,
}: GameSliderProps) {
  return (
    <View accessibilityLabel={accessibilityLabel} style={styles.sliderRow}>
      {steps.map((step) => {
        const selected = Math.abs(step.value - value) < 0.05;
        return (
          <Pressable
            key={step.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(step.value)}
            style={styles.sliderStop}
          >
            <Svg width={20} height={20}>
              <Circle
                cx={10}
                cy={10}
                r={8}
                fill={selected ? '#4D8453' : '#EFE5CC'}
                stroke="#6D4E35"
                strokeWidth={1.6}
              />
            </Svg>
            <Text variant="label" color={selected ? 'primary' : 'textSecondary'}>
              {step.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface GameInventorySlotProps {
  imageSource: ImageSourcePropType;
  label: string;
  quantity?: number;
  selected?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Illustrated satchel slot for Garden Inventory items & grown plants.
 */
export function GameInventorySlot({
  imageSource,
  label,
  quantity,
  selected = false,
  onPress,
  style,
}: GameInventorySlotProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={quantity !== undefined ? `${label} (${quantity})` : label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.slotWrap,
        { opacity: pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Svg width={86} height={86} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Rect
          x={2}
          y={4}
          width={82}
          height={80}
          rx={16}
          fill={isDark ? '#182836' : '#D4C39E'}
          stroke={selected ? '#4D8453' : '#7D5C3F'}
          strokeWidth={selected ? 2.4 : 1.6}
        />
        <Rect
          x={2}
          y={2}
          width={82}
          height={78}
          rx={16}
          fill={
            selected
              ? isDark
                ? '#254634'
                : '#E4F1DA'
              : isDark
                ? '#23384A'
                : '#FCF6E4'
          }
          stroke={selected ? '#4D8453' : '#7D5C3F'}
          strokeWidth={selected ? 2.4 : 1.6}
        />
      </Svg>
      <Image source={imageSource} resizeMode="contain" style={styles.slotImage} />
      {quantity !== undefined ? (
        <View style={styles.slotQtyBadge}>
          <Text variant="label" color="textOnPrimary">
            ×{quantity}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export interface GameTabItemConfig {
  key: string;
  label: string;
  iconSource: ImageSourcePropType;
  focused: boolean;
  onPress: () => void;
}

export function GameTab({
  label,
  iconSource,
  focused,
  onPress,
}: Omit<GameTabItemConfig, 'key'>) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tabButton,
        {
          opacity: pressed ? 0.8 : 1,
          transform: [{ translateY: focused ? -3 : 0 }],
        },
      ]}
    >
      {focused ? (
        <Svg
          width={62}
          height={52}
          style={styles.tabActiveBg}
          pointerEvents="none"
        >
          <Rect
            x={2}
            y={2}
            width={58}
            height={48}
            rx={14}
            fill={isDark ? '#2B533E' : '#E7F3DC'}
            stroke={isDark ? '#8ED19E' : '#4D8453'}
            strokeWidth={1.8}
          />
        </Svg>
      ) : null}
      <Image
        source={iconSource}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        style={[styles.tabIcon, { opacity: focused ? 1 : 0.72 }]}
      />
      <Text
        variant="label"
        color={focused ? 'primary' : 'textSecondary'}
        numberOfLines={1}
        style={styles.tabLabel}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export interface GameTabBarProps {
  tabs: readonly GameTabItemConfig[];
}

/**
 * Custom illustrated wooden-plank game navigation bar replacing the default
 * flat React Navigation bottom tab bar.
 */
export function GameTabBar({ tabs }: GameTabBarProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const bottomPad = Math.max(insets.bottom, 8);
  const totalHeight = 66 + bottomPad;

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== width) setWidth(nextW);
      }}
      style={[
        styles.tabBarHost,
        { height: totalHeight, paddingBottom: bottomPad },
      ]}
    >
      {width > 0 ? (
        <Svg
          width={width}
          height={totalHeight}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          {/* Wooden plank body */}
          <Rect
            x={0}
            y={2}
            width={width}
            height={totalHeight - 2}
            fill={isDark ? '#223647' : '#F4E6C8'}
          />
          {/* Carved wooden top rail */}
          <Line
            x1={0}
            y1={2}
            x2={width}
            y2={2}
            stroke={isDark ? '#4F6C80' : '#8A6647'}
            strokeWidth={2.5}
          />
          <Line
            x1={0}
            y1={5}
            x2={width}
            y2={5}
            stroke={isDark ? '#2F485C' : '#FFF8E8'}
            strokeWidth={1.5}
          />
        </Svg>
      ) : null}

      <View style={styles.tabRow}>
        {tabs.map((tab) => (
          <GameTab
            key={tab.key}
            label={tab.label}
            iconSource={tab.iconSource}
            focused={tab.focused}
            onPress={tab.onPress}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controlRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flexLabel: {
    flex: 1,
    gap: 2,
  },
  radioRow: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    position: 'relative',
  },
  switchWrap: {
    minHeight: 48,
    minWidth: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  sliderStop: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  slotWrap: {
    width: 86,
    height: 86,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  slotImage: {
    width: 56,
    height: 56,
    marginBottom: 2,
  },
  slotQtyBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: '#355E3B',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  tabBarHost: {
    width: '100%',
    justifyContent: 'center',
    position: 'relative',
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
    paddingTop: 6,
  },
  tabButton: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    position: 'relative',
  },
  tabActiveBg: {
    position: 'absolute',
  },
  tabIcon: {
    width: 24,
    height: 24,
  },
  tabLabel: {
    fontSize: 11,
  },
});
