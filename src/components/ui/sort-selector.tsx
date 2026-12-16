import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';

import { Text } from './app-text';
import { RadioOption } from './radio-option';

export interface SortOption<T extends string> {
  value: T;
  label: string;
}

export interface SortSelectorProps<T extends string> {
  title: string;
  options: readonly SortOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Radio-backed sort selector designed for FilterSheet and inventory sheets.
 */
export function SortSelector<T extends string>({
  title,
  options,
  value,
  onChange,
}: SortSelectorProps<T>) {
  const theme = useAppTheme();

  return (
    <View style={[styles.container, { gap: theme.spacing.xs }]}>
      <Text variant="label" color="textSecondary">
        {title.toUpperCase()}
      </Text>
      <View style={{ gap: theme.spacing.xs }}>
        {options.map((option) => (
          <RadioOption
            key={option.value}
            label={option.label}
            selected={option.value === value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
