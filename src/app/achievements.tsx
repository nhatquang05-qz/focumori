import { Image, StyleSheet, View } from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import { AppHeader, Card, Chip, Screen, Text } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/locales';
import { useAppTheme } from '@/theme';

const ACHIEVEMENT_PREVIEWS: readonly {
  id: string;
  titleKey: TranslationKey;
  descKey: TranslationKey;
}[] = [
  {
    id: 'first-sprout',
    titleKey: 'achievements.firstSproutTitle',
    descKey: 'achievements.firstSproutDesc',
  },
  {
    id: 'steady-week',
    titleKey: 'achievements.steadyWeekTitle',
    descKey: 'achievements.steadyWeekDesc',
  },
  {
    id: 'botanical-collector',
    titleKey: 'achievements.botanicalCollectorTitle',
    descKey: 'achievements.botanicalCollectorDesc',
  },
];

export default function AchievementsScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader title={t('achievements.title')} showBack />

      <Card variant="muted">
        <Text variant="caption" color="textSecondary">
          {t('achievements.emptyHint')}
        </Text>
      </Card>

      <View style={[styles.list, { gap: theme.spacing.sm }]}>
        {ACHIEVEMENT_PREVIEWS.map((item) => (
          <Card key={item.id} padding="md">
            <View style={[styles.row, { gap: theme.spacing.sm }]}>
              <Image
                source={focumoriAssets.ui_icons_trophy}
                resizeMode="contain"
                style={styles.icon}
              />
              <View style={styles.textBlock}>
                <Text variant="bodyStrong">{t(item.titleKey)}</Text>
                <Text variant="caption" color="textSecondary">
                  {t(item.descKey)}
                </Text>
              </View>
              <Chip label={t('achievements.lockedBadge')} tone="neutral" />
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingBottom: 24,
  },
  list: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 32,
    height: 32,
    opacity: 0.6,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
});
