import { Redirect } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { Chip, ErrorState, Screen, Text } from '@/components/ui';
import { APP_META } from '@/constants/app';
import { useTranslation } from '@/locales';
import {
  bootstrapApplication,
  resolveInitialRoute,
} from '@/services/app-bootstrap';
import {
  selectAppError,
  selectAppStatus,
  selectOnboardingCompleted,
  useAppStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

export default function StartupGateScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();

  const appStatus = useAppStore(selectAppStatus);
  const onboardingCompleted = useAppStore(selectOnboardingCompleted);
  const errorMessage = useAppStore(selectAppError);

  const initialRoute = resolveInitialRoute(appStatus, onboardingCompleted);
  if (initialRoute) {
    return <Redirect href={initialRoute} />;
  }

  const isError = appStatus === 'error';
  const logoWidth = Math.min(Math.max(width - theme.spacing.xxl * 2, 200), 300);

  return (
    <Screen contentContainerStyle={styles.scrollContent}>
      <View style={[styles.content, { gap: theme.spacing.lg }]}>
        <Image
          source={focumoriAssets.branding_logo_horizontal}
          resizeMode="contain"
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('app.logoAlt')}
          style={[styles.logo, { width: logoWidth }]}
        />

        <View style={[styles.textBlock, { gap: theme.spacing.xs }]}>
          <Text variant="subheading" color="primary" align="center">
            {t('app.slogan')}
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            {t('app.subtitle')}
          </Text>
        </View>

        {isError ? (
          <ErrorState
            title={t('app.initErrorTitle')}
            message={errorMessage ?? t('app.initErrorFallback')}
            onRetry={() => {
              void bootstrapApplication();
            }}
          />
        ) : (
          <View style={[styles.loadingRow, { gap: theme.spacing.sm }]}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text variant="caption" color="textSecondary">
              {t('app.preparingGarden')}
            </Text>
          </View>
        )}
      </View>

      <Chip
        label={t('app.versionLabel', { version: APP_META.version })}
        tone="neutral"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    justifyContent: 'space-between',
    paddingVertical: 32,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 420,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    aspectRatio: 2,
  },
  textBlock: {
    alignItems: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
});
