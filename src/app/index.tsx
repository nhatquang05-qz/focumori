import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { GameProgressBar, GameScreen } from '@/components/game-ui';
import { ErrorState, Text } from '@/components/ui';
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
  const [loadProgress, setLoadProgress] = useState(0.18);

  useEffect(() => {
    const start = Date.now();
    const tick = setInterval(() => {
      const elapsed = Date.now() - start;
      setLoadProgress(Math.min(1, 0.18 + (elapsed / MIN_SPLASH_DURATION_MS) * 0.82));
    }, 120);
    const timer = setTimeout(() => {
      setLoadProgress(1);
      setMinDurationElapsed(true);
    }, MIN_SPLASH_DURATION_MS);

    return () => {
      clearInterval(tick);
      clearTimeout(timer);
    };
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
    <GameScreen
      scene="meadow"
      scrollable={false}
      contentContainerStyle={styles.screenContent}
    >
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

        <Image
          source={focumoriAssets.mascot_welcome}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          style={styles.moriHero}
        />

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
          <View style={styles.loadingBlock}>
            <GameProgressBar
              progress={loadProgress}
              height={14}
              tone="leaf"
              accessibilityLabel={t('app.preparingGarden')}
            />
            <Text variant="caption" color="textSecondary" align="center">
              {t('app.preparingGarden')}
            </Text>
          </View>
        )}
      </View>
    </GameScreen>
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
    maxWidth: 320,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  moriHero: {
    width: 112,
    height: 112,
  },
  textBlock: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  loadingBlock: {
    width: '82%',
    gap: 8,
    paddingTop: 8,
  },
});
