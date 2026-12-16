import { useEffect, useState } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';

import { mapErrorToFriendlyMessage, popupApi } from '@/components/popup';
import {
  AppHeader,
  Button,
  Card,
  Screen,
  SectionHeader,
  SegmentedControl,
  SettingsRow,
  Text,
} from '@/components/ui';
import {
  createFocusCategory,
  getDatabase,
  getFocusCategories,
  setFocusCategoryArchived,
} from '@/database';
import { secondsToWholeMinutes } from '@/features/focus/duration-utils';
import { resolveSupportedLocale, useTranslation } from '@/locales';
import { reloadPersistedData } from '@/services/app-bootstrap';
import { setAmbientVolume } from '@/services/audio-service';
import {
  exportBackupToDeviceFile,
  pickAndRestoreBackupFile,
  resetAllApplicationData,
} from '@/services/backup-service';
import { configureDailyReminder } from '@/services/notifications-service';
import {
  selectSettings,
  selectUserProfile,
  useFocusStore,
  useSettingsStore,
  useUserStore,
} from '@/stores';
import { useAppTheme } from '@/theme';
import type { FocusCategory, ThemePreference } from '@/types';

function parsePositiveMinutes(raw: string): number | null {
  const num = Number(raw.trim());
  if (!Number.isInteger(num) || num <= 0 || num > 600) {
    return null;
  }
  return num;
}

export function SettingsScreenView() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const updateProfile = useUserStore((state) => state.updateProfile);
  const settings = useSettingsStore(selectSettings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const reloadFocus = useFocusStore((state) => state.reloadFocus);

  const [displayName, setDisplayName] = useState(
    profile?.displayName ?? 'Gardener',
  );
  const [focusMinutes, setFocusMinutes] = useState(
    String(secondsToWholeMinutes(settings?.focusDurationSeconds ?? 1500)),
  );
  const [shortBreakMinutes, setShortBreakMinutes] = useState(
    String(secondsToWholeMinutes(settings?.shortBreakSeconds ?? 300)),
  );
  const [longBreakMinutes, setLongBreakMinutes] = useState(
    String(secondsToWholeMinutes(settings?.longBreakSeconds ?? 900)),
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(
    String(secondsToWholeMinutes(settings?.dailyFocusGoalSeconds ?? 3600)),
  );
  const [reminderTime, setReminderTime] = useState(
    settings?.dailyReminderTime ?? '',
  );
  const [newCategoryName, setNewCategoryName] = useState('');
  const [allCategories, setAllCategories] = useState<FocusCategory[]>([]);

  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    const list = await getFocusCategories(getDatabase(), true);
    setAllCategories(list);
  };

  useEffect(() => {
    let active = true;
    void getFocusCategories(getDatabase(), true).then((list) => {
      if (active) setAllCategories(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const currentLanguage = resolveSupportedLocale(settings?.language);
  const currentTheme: ThemePreference = settings?.theme ?? 'system';
  const ambientVolumePercent = Math.round((settings?.ambientVolume ?? 0.5) * 100);

  const handleSimpleUpdate = async (
    patch: Parameters<typeof updateSettings>[0],
  ) => {
    try {
      await updateSettings(patch);
      popupApi.success(t('settings.savedToast'));
    } catch {
      popupApi.error(t('settings.saveErrorToast'));
    }
  };

  const handleSaveProfileAndDurations = async () => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      popupApi.error(t('settings.displayNameError'));
      return;
    }

    const focusVal = parsePositiveMinutes(focusMinutes);
    const shortVal = parsePositiveMinutes(shortBreakMinutes);
    const longVal = parsePositiveMinutes(longBreakMinutes);
    const goalVal = parsePositiveMinutes(dailyGoalMinutes);

    if (
      focusVal === null ||
      shortVal === null ||
      longVal === null ||
      goalVal === null
    ) {
      popupApi.error(t('settings.durationValidationError'));
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ displayName: trimmedName });
      const cleanReminder = reminderTime.trim() || null;
      await updateSettings({
        focusDurationSeconds: focusVal * 60,
        shortBreakSeconds: shortVal * 60,
        longBreakSeconds: longVal * 60,
        dailyFocusGoalSeconds: goalVal * 60,
        dailyReminderTime: cleanReminder,
      });
      await configureDailyReminder({
        timeHHMM: cleanReminder,
        title: t('app.name'),
        body: t('app.slogan'),
        enabled: settings?.notificationsEnabled ?? true,
      });
      popupApi.success(t('settings.savedToast'));
    } catch {
      popupApi.error(t('settings.saveErrorToast'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    try {
      await createFocusCategory(getDatabase(), { name: trimmed });
      setNewCategoryName('');
      await Promise.all([loadCategories(), reloadFocus()]);
      popupApi.success(t('settings.savedToast'));
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
    }
  };

  const handleToggleArchiveCategory = async (cat: FocusCategory) => {
    try {
      await setFocusCategoryArchived(getDatabase(), cat.id, !cat.isArchived);
      await Promise.all([loadCategories(), reloadFocus()]);
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
    }
  };

  const handleExportBackup = async () => {
    try {
      await exportBackupToDeviceFile();
      popupApi.success(t('settings.exportSuccess'));
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
    }
  };

  const handleRestoreBackup = async () => {
    try {
      const result = await pickAndRestoreBackupFile();
      if (result.cancelled) return;
      await reloadPersistedData();
      await loadCategories();
      popupApi.success(t('settings.restoreSuccess'));
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
    }
  };

  const handlePromptReset = () => {
    popupApi.confirm({
      title: t('settings.resetConfirmTitle'),
      message: t('settings.resetConfirmBody'),
      confirmLabel: t('settings.resetConfirmAction'),
      destructive: true,
      onConfirm: async () => {
        try {
          await resetAllApplicationData();
          await reloadPersistedData();
          await loadCategories();
          setDisplayName('Gardener');
          popupApi.success(t('settings.resetSuccess'));
        } catch (error) {
          popupApi.error(mapErrorToFriendlyMessage(error, locale));
        }
      },
    });
  };

  const inputStyle = [
    styles.input,
    theme.typography.body,
    {
      minHeight: theme.touchTarget.minHeight,
      borderRadius: theme.radii.md,
      borderColor: theme.colors.borderStrong,
      backgroundColor: theme.colors.surfaceElevated,
      color: theme.colors.textPrimary,
      paddingHorizontal: theme.spacing.md,
    },
  ];

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader title={t('settings.title')} showBack />

      <Card style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('settings.sectionAppearance')} />

        <View style={{ gap: theme.spacing.xs }}>
          <Text variant="label" color="textSecondary">
            {t('settings.languageLabel')}
          </Text>
          <SegmentedControl
            value={currentLanguage}
            onChange={(val) => {
              void handleSimpleUpdate({ language: val });
            }}
            options={[
              { value: 'en', label: t('settings.languageEn') },
              { value: 'vi', label: t('settings.languageVi') },
            ]}
          />
        </View>

        <View style={{ gap: theme.spacing.xs }}>
          <Text variant="label" color="textSecondary">
            {t('settings.themeLabel')}
          </Text>
          <SegmentedControl
            value={currentTheme}
            onChange={(val) => {
              void handleSimpleUpdate({ theme: val });
            }}
            options={[
              { value: 'system', label: t('settings.themeSystem') },
              { value: 'light', label: t('settings.themeLight') },
              { value: 'dark', label: t('settings.themeDark') },
            ]}
          />
        </View>

        <SettingsRow
          title={t('settings.reduceMotionLabel')}
          subtitle={t('settings.reduceMotionSubtitle')}
          rightSlot={
            <Switch
              value={settings?.reduceMotionEnabled ?? false}
              onValueChange={(val) => {
                void handleSimpleUpdate({ reduceMotionEnabled: val });
              }}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
            />
          }
        />
      </Card>

      <Card style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('settings.sectionProfile')} />
        <View style={{ gap: theme.spacing.xxs }}>
          <Text variant="label" color="textSecondary">
            {t('settings.displayNameLabel')}
          </Text>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            placeholder={t('settings.displayNamePlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            maxLength={32}
            style={inputStyle}
          />
        </View>

        <SectionHeader title={t('settings.sectionTimer')} />

        <View style={[styles.durationGrid, { gap: theme.spacing.sm }]}>
          <View style={styles.durationField}>
            <Text variant="label" color="textSecondary">
              {t('settings.focusDurationLabel')}
            </Text>
            <TextInput
              value={focusMinutes}
              onChangeText={setFocusMinutes}
              keyboardType="number-pad"
              maxLength={3}
              style={inputStyle}
            />
          </View>

          <View style={styles.durationField}>
            <Text variant="label" color="textSecondary">
              {t('settings.dailyGoalLabel')}
            </Text>
            <TextInput
              value={dailyGoalMinutes}
              onChangeText={setDailyGoalMinutes}
              keyboardType="number-pad"
              maxLength={3}
              style={inputStyle}
            />
          </View>

          <View style={styles.durationField}>
            <Text variant="label" color="textSecondary">
              {t('settings.shortBreakLabel')}
            </Text>
            <TextInput
              value={shortBreakMinutes}
              onChangeText={setShortBreakMinutes}
              keyboardType="number-pad"
              maxLength={3}
              style={inputStyle}
            />
          </View>

          <View style={styles.durationField}>
            <Text variant="label" color="textSecondary">
              {t('settings.longBreakLabel')}
            </Text>
            <TextInput
              value={longBreakMinutes}
              onChangeText={setLongBreakMinutes}
              keyboardType="number-pad"
              maxLength={3}
              style={inputStyle}
            />
          </View>
        </View>

        <View style={{ gap: theme.spacing.xxs }}>
          <Text variant="label" color="textSecondary">
            {t('settings.dailyReminderLabel')}
          </Text>
          <TextInput
            value={reminderTime}
            onChangeText={setReminderTime}
            placeholder={t('settings.dailyReminderPlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            maxLength={5}
            style={inputStyle}
          />
        </View>

        <Button
          label={t('common.save')}
          loading={saving}
          fullWidth
          onPress={() => {
            void handleSaveProfileAndDurations();
          }}
        />
      </Card>

      <View style={[styles.deviceSection, { gap: theme.spacing.xs }]}>
        <SectionHeader title={t('settings.sectionDevice')} />

        <SettingsRow
          title={t('settings.soundLabel')}
          subtitle={t('settings.soundSubtitle')}
          rightSlot={
            <Switch
              value={settings?.soundEnabled ?? true}
              onValueChange={(val) => {
                void handleSimpleUpdate({ soundEnabled: val });
              }}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
            />
          }
        />

        <Card padding="sm" style={{ gap: theme.spacing.xs }}>
          <Text variant="label" color="textSecondary">
            {t('settings.ambientVolumeLabel', { percent: ambientVolumePercent })}
          </Text>
          <SegmentedControl
            value={String(
              [0.25, 0.5, 0.75, 1].reduce((best, curr) =>
                Math.abs(curr - (settings?.ambientVolume ?? 0.5)) <
                Math.abs(best - (settings?.ambientVolume ?? 0.5))
                  ? curr
                  : best,
              ),
            )}
            onChange={(raw) => {
              const vol = Number(raw);
              setAmbientVolume(vol);
              void handleSimpleUpdate({ ambientVolume: vol });
            }}
            options={[
              { value: '0.25', label: '25%' },
              { value: '0.5', label: '50%' },
              { value: '0.75', label: '75%' },
              { value: '1', label: '100%' },
            ]}
          />
        </Card>

        <SettingsRow
          title={t('settings.hapticsLabel')}
          subtitle={t('settings.hapticsSubtitle')}
          rightSlot={
            <Switch
              value={settings?.hapticsEnabled ?? true}
              onValueChange={(val) => {
                void handleSimpleUpdate({ hapticsEnabled: val });
              }}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
            />
          }
        />

        <SettingsRow
          title={t('settings.keepAwakeLabel')}
          subtitle={t('settings.keepAwakeSubtitle')}
          rightSlot={
            <Switch
              value={settings?.keepAwakeEnabled ?? false}
              onValueChange={(val) => {
                void handleSimpleUpdate({ keepAwakeEnabled: val });
              }}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
            />
          }
        />

        <SettingsRow
          title={t('settings.notificationsLabel')}
          subtitle={t('settings.notificationsSubtitle')}
          rightSlot={
            <Switch
              value={settings?.notificationsEnabled ?? true}
              onValueChange={(val) => {
                void handleSimpleUpdate({ notificationsEnabled: val });
              }}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
            />
          }
        />
      </View>

      {/* Custom Focus Categories */}
      <Card style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('categories.manageTitle')} />
        <View style={[styles.inlineRow, { gap: theme.spacing.xs }]}>
          <TextInput
            value={newCategoryName}
            onChangeText={setNewCategoryName}
            placeholder={t('categories.newCategoryPlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            maxLength={24}
            style={[inputStyle, { flex: 1 }]}
          />
          <Button
            label={t('categories.addCategory')}
            onPress={() => {
              void handleAddCategory();
            }}
          />
        </View>
        {allCategories
          .filter((c) => !c.isDefault)
          .map((cat) => (
            <View key={cat.id} style={styles.inlineRow}>
              <Text variant="body" style={{ flex: 1 }}>
                {cat.labelKey}
              </Text>
              <Button
                label={
                  cat.isArchived
                    ? t('categories.restore')
                    : t('categories.archive')
                }
                variant="outline"
                onPress={() => {
                  void handleToggleArchiveCategory(cat);
                }}
              />
            </View>
          ))}
      </Card>

      {/* Backup, Restore & Explicit Reset */}
      <Card style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('settings.sectionBackup')} />
        <Button
          label={t('settings.exportBackup')}
          variant="primary"
          fullWidth
          onPress={() => {
            void handleExportBackup();
          }}
        />
        <Button
          label={t('settings.restoreBackup')}
          variant="outline"
          fullWidth
          onPress={() => {
            void handleRestoreBackup();
          }}
        />
        <Button
          label={t('settings.resetData')}
          variant="danger"
          fullWidth
          onPress={handlePromptReset}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingBottom: 32,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  input: {
    width: '100%',
    borderWidth: 1,
  },
  durationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  durationField: {
    flex: 1,
    minWidth: 140,
    gap: 4,
  },
  deviceSection: {
    width: '100%',
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
