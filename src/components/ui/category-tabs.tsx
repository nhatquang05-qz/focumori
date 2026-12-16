import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/theme';

import { Text } from './app-text';

export interface CategoryTabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface CategoryTabsProps<T extends string> {
  tabs: readonly CategoryTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  scrollable?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Underline primary category navigation bar. Visually distinct from segmented
 * sub-filters and action buttons.
 */
export function CategoryTabs<T extends string>({
  tabs,
  value,
  onChange,
  scrollable = false,
  style,
}: CategoryTabsProps<T>) {
  const theme = useAppTheme();

  const content = tabs.map((tab) => {
    const selected = tab.value === value;
    const displayLabel =
      tab.count !== undefined ? `${tab.label} (${tab.count})` : tab.label;

    return (
      <Pressable
        key={tab.value}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        accessibilityLabel={displayLabel}
        onPress={() => onChange(tab.value)}
        style={({ pressed }) => [
          styles.tab,
          !scrollable ? styles.tabFlex : styles.tabCompact,
          {
            borderBottomColor: selected ? theme.colors.primary : 'transparent',
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Text
          variant={selected ? 'bodyStrong' : 'body'}
          color={selected ? 'primary' : 'textSecondary'}
          numberOfLines={1}
        >
          {displayLabel}
        </Text>
      </Pressable>
    );
  });

  if (scrollable) {
    return (
      <View
        style={[
          styles.container,
          { borderBottomColor: theme.colors.divider },
          style,
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {content}
        </ScrollView>
      </View>
    );
  }

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.container,
        styles.row,
        { borderBottomColor: theme.colors.divider },
        style,
      ]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tab: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2.5,
    paddingHorizontal: 12,
  },
  tabFlex: {
    flex: 1,
  },
  tabCompact: {
    paddingHorizontal: 14,
  },
});
