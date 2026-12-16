import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DevDiagnosticsPanel } from '@/components/dev-diagnostics-panel';
import { APP_META } from '@/constants/app';
import { bootstrapApplication } from '@/services/app-bootstrap';
import {
  selectAppError,
  selectAppStatus,
  useAppStore,
} from '@/stores';
import { getThemeColors, type ThemeColors } from '@/theme/palette';

function SproutEmblem({ colors }: { colors: ThemeColors }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Minimal nature sprout emblem"
      style={[
        styles.emblemFrame,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={[styles.sunOrb, { backgroundColor: colors.highlight }]} />
      <View style={styles.sproutGroup}>
        <View style={styles.leafRow}>
          <View
            style={[
              styles.leafLeft,
              { backgroundColor: colors.leafSecondary },
            ]}
          />
          <View
            style={[
              styles.leafRight,
              { backgroundColor: colors.leafPrimary },
            ]}
          />
        </View>
        <View style={[styles.stem, { backgroundColor: colors.leafPrimary }]} />
        <View style={[styles.soilMound, { backgroundColor: colors.soil }]} />
      </View>
    </View>
  );
}

export default function WelcomeScreen() {
  const colorScheme = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const appStatus = useAppStore(selectAppStatus);
  const errorMessage = useAppStore(selectAppError);

  const isLoading = appStatus === 'idle' || appStatus === 'initializing';
  const isError = appStatus === 'error';

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'right', 'bottom', 'left']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <SproutEmblem colors={colors} />

          <View style={styles.textBlock}>
            <Text style={[styles.appName, { color: colors.textPrimary }]}>
              {APP_META.name}
            </Text>
            <Text style={[styles.slogan, { color: colors.accent }]}>
              {APP_META.slogan}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {APP_META.subtitle}
            </Text>
          </View>

          {isLoading ? (
            <View style={styles.statusContainer}>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text
                style={[styles.statusMessage, { color: colors.textSecondary }]}
              >
                Preparing your garden...
              </Text>
            </View>
          ) : null}

          {isError ? (
            <View
              style={[
                styles.errorCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.soil,
                },
              ]}
            >
              <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>
                Unable to load local garden data
              </Text>
              <Text
                style={[styles.errorDetail, { color: colors.textSecondary }]}
              >
                {errorMessage ?? 'An unexpected storage error occurred.'}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void bootstrapApplication();
                }}
                style={({ pressed }) => [
                  styles.retryButton,
                  {
                    backgroundColor: colors.accent,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.retryButtonText, { color: colors.background }]}
                >
                  Retry
                </Text>
              </Pressable>
            </View>
          ) : null}

          {__DEV__ && appStatus === 'ready' ? (
            <DevDiagnosticsPanel colors={colors} />
          ) : null}
        </View>

        <View
          style={[
            styles.versionBadge,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.versionText, { color: colors.textSecondary }]}>
            Version {APP_META.version}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 420,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  emblemFrame: {
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  sunOrb: {
    position: 'absolute',
    top: 22,
    right: 26,
    width: 28,
    height: 28,
    borderRadius: 14,
    opacity: 0.9,
  },
  sproutGroup: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 18,
  },
  leafRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  leafLeft: {
    width: 28,
    height: 20,
    borderTopLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    transform: [{ rotate: '-18deg' }],
  },
  leafRight: {
    width: 30,
    height: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 22,
    borderTopLeftRadius: 4,
    borderBottomRightRadius: 4,
    transform: [{ rotate: '18deg' }],
  },
  stem: {
    width: 4,
    height: 26,
    borderRadius: 2,
    marginTop: -4,
  },
  soilMound: {
    width: 68,
    height: 16,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    marginTop: -2,
  },
  textBlock: {
    alignItems: 'center',
    gap: 10,
  },
  appName: {
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  slogan: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 4,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  statusMessage: {
    fontSize: 14,
  },
  errorCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorDetail: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  retryButton: {
    marginTop: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  versionBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 24,
  },
  versionText: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.4,
  },
});
