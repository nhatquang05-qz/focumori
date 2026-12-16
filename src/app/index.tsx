import {
  ActivityIndicator,
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { DevDiagnosticsPanel } from '@/components/dev-diagnostics-panel';
import { Chip, ErrorState, Screen, Text } from '@/components/ui';
import { APP_META } from '@/constants/app';
import { useTranslation } from '@/locales';
import { bootstrapApplication } from '@/services/app-bootstrap';
import { selectAppError, selectAppStatus, useAppStore } from '@/stores';
import { useAppTheme } from '@/theme';

export default function WelcomeScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();

  const appStatus = useAppStore(selectAppStatus);
  const errorMessage = useAppStore(selectAppError);

  const isLoading = appStatus === 'idle' || appStatus === 'initializing';
  const isError = appStatus === 'error';

  const logoWidth = Math.min(Math.max(width - theme.spacing.xxl * 2, 200), 320);

  return (
    <Screen contentContainerStyle={styles.scrollContent}>
      <View style={[styles.content, { gap: theme.spacing.lg }]}>
        <View style={styles.logoContainer}>
          <Image
            source={focumoriAssets.branding_logo_horizontal}
            resizeMode="contain"
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('app.logoAlt')}
            style={[styles.logo, { width: logoWidth }]}
          />
        </View>

        <View style={[styles.textBlock, { gap: theme.spacing.xs }]}>
          <Text variant="display" align="center">
            {t('app.name')}
          </Text>
          <Text variant="subheading" color="primary" align="center">
            {t('app.slogan')}
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            {t('app.subtitle')}
          </Text>
        </View>

        {isLoading ? (
          <View style={[styles.statusContainer, { gap: theme.spacing.sm }]}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text variant="caption" color="textSecondary">
              {t('app.preparingGarden')}
            </Text>
          </View>
        ) : null}

        {isError ? (
          <ErrorState
            title={t('app.initErrorTitle')}
            message={errorMessage ?? t('app.initErrorFallback')}
            onRetry={() => {
              void bootstrapApplication();
            }}
          />
        ) : null}

        {__DEV__ && appStatus === 'ready' ? <DevDiagnosticsPanel /> : null}
      </View>

      <View style={{ marginTop: theme.spacing.lg }}>
        <Chip
          label={t('app.versionLabel', { version: APP_META.version })}
          tone="neutral"
        />
      </View>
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
  logoContainer: {
    width: '100%',
    alignItems: 'center',
  },
  logo: {
    aspectRatio: 2,
  },
  textBlock: {
    alignItems: 'center',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
});
