import {
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

export interface OnboardingSlideProps {
  title: string;
  body: string;
  artworkSource: ImageSourcePropType;
  artworkLabel: string;
}

export function OnboardingSlide({
  title,
  body,
  artworkSource,
  artworkLabel,
}: OnboardingSlideProps) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const artworkSize = Math.min(Math.max(width * 0.56, 180), 260);

  return (
    <View style={[styles.container, { gap: theme.spacing.lg }]}>
      <View
        style={[
          styles.artBadge,
          {
            width: artworkSize + 24,
            height: artworkSize + 24,
            borderRadius: theme.radii.xl,
            backgroundColor: theme.colors.surfaceMuted,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Image
          source={artworkSource}
          resizeMode="contain"
          accessible
          accessibilityRole="image"
          accessibilityLabel={artworkLabel}
          style={{ width: artworkSize, height: artworkSize }}
        />
      </View>

      <View style={[styles.textBlock, { gap: theme.spacing.sm }]}>
        <Text variant="title" align="center">
          {title}
        </Text>
        <Text variant="body" color="textSecondary" align="center">
          {body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    padding: 12,
  },
  textBlock: {
    width: '100%',
    paddingHorizontal: 8,
  },
});
