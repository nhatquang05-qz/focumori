import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { MoriAnimator, type MoriAnimationMode } from './mori-animator';

export interface MascotPanelProps {
  greeting: string;
  hint: string;
  mode?: MoriAnimationMode;
  active?: boolean;
}

export function MascotPanel({
  greeting,
  hint,
  mode = 'idle',
  active = true,
}: MascotPanelProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceMuted,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.sm,
          gap: theme.spacing.sm,
        },
      ]}
    >
      <MoriAnimator
        mode={mode}
        size={64}
        active={active}
        accessibilityLabel={greeting}
      />
      <View style={styles.textBlock}>
        <Text variant="subheading" numberOfLines={1}>
          {greeting}
        </Text>
        <Text variant="caption" color="textSecondary" numberOfLines={2}>
          {hint}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
});
