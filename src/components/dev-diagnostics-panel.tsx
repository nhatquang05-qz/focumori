import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
import type { ThemeColors } from '@/theme/palette';

interface DevDiagnosticsPanelProps {
  colors: ThemeColors;
}

export function DevDiagnosticsPanel({ colors }: DevDiagnosticsPanelProps) {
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
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!__DEV__) {
    return null;
  }

  const handleAddLeaf = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await addLeaf(10, 'dev_diagnostics_add_leaf');
      setFeedback(`Added 10 Leaf (balance: ${updated.leafBalance}).`);
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Unable to add Leaf.',
      );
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
      setFeedback(`Spent 5 Leaf (balance: ${updated.leafBalance}).`);
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Unable to spend Leaf.',
      );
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
      setFeedback('Reloaded persisted SQLite data.');
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Unable to reload data.',
      );
    } finally {
      setBusy(false);
    }
  };

  const rows: { label: string; value: string }[] = [
    { label: 'Database', value: dbInitialized ? 'Initialized' : 'Not Ready' },
    { label: 'Schema Version', value: `v${schemaVersion}` },
    { label: 'App Readiness', value: appStatus },
    { label: 'User Level', value: String(userLevel) },
    { label: 'User Experience', value: `${userExperience} XP` },
    { label: 'Leaf Balance', value: String(leafBalance) },
    { label: 'Dew Balance', value: String(dewBalance) },
    { label: 'Plant Catalog', value: `${plantCatalogCount} entries` },
    { label: 'Focus Sessions', value: String(focusSessionCount) },
  ];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.heading, { color: colors.textPrimary }]}>
        Dev Diagnostics
      </Text>

      <View style={styles.rows}>
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {row.label}
            </Text>
            <Text style={[styles.value, { color: colors.textPrimary }]}>
              {row.value}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={handleAddLeaf}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.accent,
              opacity: busy ? 0.5 : pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[styles.buttonText, { color: colors.background }]}>
            +10 Leaf
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={handleSpendLeaf}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.soil,
              opacity: busy ? 0.5 : pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[styles.buttonText, { color: colors.background }]}>
            -5 Leaf
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={handleReload}
          style={({ pressed }) => [
            styles.button,
            styles.outlineButton,
            {
              borderColor: colors.border,
              opacity: busy ? 0.5 : pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[styles.buttonText, { color: colors.textPrimary }]}>
            Reload Data
          </Text>
        </Pressable>
      </View>

      {feedback ? (
        <Text style={[styles.feedback, { color: colors.textSecondary }]}>
          {feedback}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  heading: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  rows: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
  },
  value: {
    fontSize: 13,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  button: {
    flexGrow: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  outlineButton: {
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  feedback: {
    fontSize: 12,
    lineHeight: 18,
  },
});
