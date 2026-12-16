import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Text, Toast, WalletBadge } from '@/components/ui';
import { useTranslation } from '@/locales';
import { reloadPersistedData } from '@/services/app-bootstrap';
import {
  selectAppStatus,
  selectDbInitialized,
  selectDewBalance,
  selectFocusSessionCount,
  selectLeafBalance,
  selectPlantCatalogCount,
  selectSchemaVersion,
  selectUserExperience,
  selectUserLevel,
  useAppStore,
  useFocusStore,
  useGardenStore,
  useUserStore,
  useWalletStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

export function DevDiagnosticsPanel() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const appStatus = useAppStore(selectAppStatus);
  const dbInitialized = useAppStore(selectDbInitialized);
  const schemaVersion = useAppStore(selectSchemaVersion);
  const userLevel = useUserStore(selectUserLevel);
  const userExperience = useUserStore(selectUserExperience);
  const leafBalance = useWalletStore(selectLeafBalance);
  const dewBalance = useWalletStore(selectDewBalance);
  const addLeaf = useWalletStore((state) => state.addLeaf);
  const spendLeaf = useWalletStore((state) => state.spendLeaf);
  const plantCatalogCount = useGardenStore(selectPlantCatalogCount);
  const focusSessionCount = useFocusStore(selectFocusSessionCount);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: 'info' | 'success' | 'error';
  } | null>(null);

  if (!__DEV__) {
    return null;
  }

  const handleAddLeaf = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await addLeaf(10, 'dev_diagnostics_add_leaf');
      setFeedback({
        message: t('diagnostics.addedLeafFeedback', {
          balance: updated.leafBalance,
        }),
        tone: 'success',
      });
    } catch (error) {
      setFeedback({
        message:
          error instanceof Error ? error.message : t('diagnostics.addLeafError'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSpendLeaf = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await spendLeaf(5, 'dev_diagnostics_spend_leaf');
      setFeedback({
        message: t('diagnostics.spentLeafFeedback', {
          balance: updated.leafBalance,
        }),
        tone: 'info',
      });
    } catch (error) {
      setFeedback({
        message:
          error instanceof Error
            ? error.message
            : t('diagnostics.spendLeafError'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleReload = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await reloadPersistedData();
      setFeedback({
        message: t('diagnostics.reloadedFeedback'),
        tone: 'success',
      });
    } catch (error) {
      setFeedback({
        message:
          error instanceof Error ? error.message : t('diagnostics.reloadError'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const rows: { label: string; value: string }[] = [
    {
      label: t('diagnostics.database'),
      value: dbInitialized
        ? t('diagnostics.databaseInitialized')
        : t('diagnostics.databaseNotReady'),
    },
    { label: t('diagnostics.schemaVersion'), value: `v${schemaVersion}` },
    { label: t('diagnostics.appReadiness'), value: appStatus },
    { label: t('diagnostics.userLevel'), value: String(userLevel) },
    { label: t('diagnostics.userExperience'), value: `${userExperience} XP` },
    { label: t('diagnostics.leafBalance'), value: String(leafBalance) },
    { label: t('diagnostics.dewBalance'), value: String(dewBalance) },
    {
      label: t('diagnostics.plantCatalog'),
      value: t('diagnostics.plantCatalogCount', { count: plantCatalogCount }),
    },
    {
      label: t('diagnostics.focusSessions'),
      value: String(focusSessionCount),
    },
  ];

  return (
    <Card variant="muted" style={[styles.card, { gap: theme.spacing.sm }]}>
      <View style={styles.headerRow}>
        <Text variant="label" color="textPrimary" style={styles.heading}>
          {t('diagnostics.heading')}
        </Text>
        <View style={[styles.badges, { gap: theme.spacing.xs }]}>
          <WalletBadge currency="leaf" amount={leafBalance} />
          <WalletBadge currency="dew" amount={dewBalance} />
        </View>
      </View>

      <View style={styles.rows}>
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text variant="caption" color="textSecondary">
              {row.label}
            </Text>
            <Text variant="mono" color="textPrimary">
              {row.value}
            </Text>
          </View>
        ))}
      </View>

      <View style={[styles.actions, { gap: theme.spacing.xs }]}>
        <Button
          label={t('diagnostics.addLeaf')}
          variant="primary"
          disabled={busy}
          onPress={handleAddLeaf}
          style={styles.actionButton}
        />
        <Button
          label={t('diagnostics.spendLeaf')}
          variant="secondary"
          disabled={busy}
          onPress={handleSpendLeaf}
          style={styles.actionButton}
        />
        <Button
          label={t('diagnostics.reloadData')}
          variant="outline"
          disabled={busy}
          onPress={handleReload}
          style={styles.actionButton}
        />
      </View>

      <Button
        label={t('diagnostics.openAssetReview')}
        variant="ghost"
        fullWidth
        onPress={() => {
          router.push('/dev-asset-review');
        }}
      />

      {feedback ? (
        <Toast
          message={feedback.message}
          tone={feedback.tone}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    maxWidth: 420,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  heading: {
    textTransform: 'uppercase',
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rows: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  actionButton: {
    flexGrow: 1,
  },
});
