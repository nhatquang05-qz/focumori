import type { ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme';

import {
  IllustratedBackground,
  type BackgroundSceneVariant,
} from './illustrated-background';

export interface GameScreenProps {
  children: ReactNode;
  scene?: BackgroundSceneVariant;
  scrollable?: boolean;
  edges?: Edge[];
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
}

/**
 * Illustrated cozy game screen container replacing plain solid-color Screen views.
 */
export function GameScreen({
  children,
  scene = 'meadow',
  scrollable = true,
  edges = ['top', 'right', 'bottom', 'left'],
  contentContainerStyle,
  style,
}: GameScreenProps) {
  const theme = useAppTheme();

  return (
    <IllustratedBackground variant={scene}>
      <SafeAreaView edges={edges} style={[styles.safeArea, style]}>
        {scrollable ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.md,
              },
              contentContainerStyle,
            ]}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.staticContent,
              {
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.md,
              },
              contentContainerStyle,
            ]}
          >
            {children}
          </View>
        )}
      </SafeAreaView>
    </IllustratedBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  staticContent: {
    flex: 1,
    width: '100%',
  },
});
