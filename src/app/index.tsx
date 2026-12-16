import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { ErrorState, Screen, Text } from '@/components/ui';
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

const MIN_SPLASH_DURATION_MS = 3000;

export default function StartupGateScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();

  const appStatus = useAppStore(selectAppStatus);
  const onboardingCompleted = useAppStore(selectOnboardingCompleted);
  const errorMessage = useAppStore(selectAppError);

  const [minDurationElapsed, setMinDurationElapsed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinDurationElapsed(true);
    }, MIN_SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  const initialRoute = resolveInitialRoute(appStatus, onboardingCompleted);
  if (initialRoute && minDurationElapsed) {
    return <Redirect href={initialRoute} />;
  }

  const isError = appStatus === 'error';
  const safeWidth = width > 0 ? width : 360;
  const logoWidth = Math.min(Math.max(Math.round(safeWidth * 0.52), 160), 210);
  const logoHeight = Math.round(logoWidth / 2);

  return (
    <Screen scrollable={false} contentContainerStyle={styles.screenContent}>
      <View style={[styles.content, { gap: theme.spacing.md }]}>
        <View
          style={[
            styles.logoFrame,
            { width: logoWidth, height: logoHeight },
          ]}
        >
          <Image
            source={focumoriAssets.branding_logo_horizontal}
            resizeMode="contain"
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('app.logoAlt')}
            style={{ width: logoWidth, height: logoHeight }}
          />
        </View>

        <View style={[styles.textBlock, { gap: theme.spacing.xxs }]}>
          <Text variant="subheading" color="primary" align="center">
            {t('app.slogan')}
          </Text>
          <Text variant="caption" color="textSecondary" align="center">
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
          <View style={[styles.loadingRow, { gap: theme.spacing.xs }]}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text variant="caption" color="textSecondary">
              {t('app.preparingGarden')}
            </Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: 340,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  textBlock: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
  },
});
