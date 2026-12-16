import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  CurrencyDisplay,
  ModalSheet,
  Screen,
  Text,
} from '@/components/ui';
import { useTranslation } from '@/locales';
import {
  selectGardenItems,
  selectInventoryItems,
  selectUserProfile,
  useGardenStore,
  useInventoryStore,
  useUserStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

import { GardenPreview } from './garden-preview';

export function GardenScreenView() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const gardenItems = useGardenStore(selectGardenItems);
  const inventoryItems = useInventoryStore(selectInventoryItems);

  const [infoSheet, setInfoSheet] = useState<'edit' | 'inventory' | null>(null);

  const gardenWidth = profile?.gardenWidth ?? 6;
  const gardenHeight = profile?.gardenHeight ?? 6;

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader
        title={t('garden.title')}
        subtitle={t('profile.levelLabel', { level: profile?.level ?? 1 })}
        rightSlot={<CurrencyDisplay />}
      />

      <GardenPreview gardenWidth={gardenWidth} gardenHeight={gardenHeight} />

      <View style={[styles.actionsRow, { gap: theme.spacing.xs }]}>
        <Button
          label={t('garden.editGarden')}
          variant="primary"
          onPress={() => setInfoSheet('edit')}
          style={styles.actionButton}
        />
        <Button
          label={t('garden.inventory')}
          variant="outline"
          onPress={() => setInfoSheet('inventory')}
          style={styles.actionButton}
        />
        <Button
          label={t('garden.shop')}
          variant="secondary"
          onPress={() => router.push('/shop')}
          style={styles.actionButton}
        />
      </View>

      {gardenItems.length === 0 ? (
        <Card variant="muted" style={{ gap: theme.spacing.xs }}>
          <Text variant="subheading">{t('garden.emptyTitle')}</Text>
          <Text variant="body" color="textSecondary">
            {t('garden.emptyBody', { placed: gardenItems.length })}
          </Text>
        </Card>
      ) : null}

      <ModalSheet
        visible={infoSheet !== null}
        title={
          infoSheet === 'edit' ? t('garden.editGarden') : t('garden.inventory')
        }
        onClose={() => setInfoSheet(null)}
      >
        <Text variant="body" color="textSecondary">
          {infoSheet === 'edit'
            ? t('garden.editPreviewMessage')
            : t('garden.inventoryEmptyMessage', {
                count: inventoryItems.length,
              })}
        </Text>
        <Button
          label={t('common.close')}
          fullWidth
          onPress={() => setInfoSheet(null)}
        />
      </ModalSheet>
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
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionButton: {
    flexGrow: 1,
  },
});
