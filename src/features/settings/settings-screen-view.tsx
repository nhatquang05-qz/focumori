import { useState } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  Chip,
  Screen,
  SectionHeader,
  SettingsRow,
  Text,
  Toast,
} from '@/components/ui';
import { secondsToWholeMinutes } from '@/features/focus/duration-utils';
import { resolveSupportedLocale, useTranslation } from '@/locales';
import {
  selectSettings,
  selectUserProfile,
  useSettingsStore,
  useUserStore,
} from '@/stores';
import { useAppTheme } from '@/theme';
import type { ThemePreference } from '@/types';

function parsePositiveMinutes(raw: string): number | null {
  const num = Number(raw.trim());
  if (!Number.isInteger(num) || num <= 0 || num > 600) {
    return null;
  }
  return num;
}

export function SettingsScreenView() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const updateProfile = useUserStore((state) => state.updateProfile);
  const settings = useSettingsStore(selectSettings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);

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

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);

  const currentLanguage = resolveSupportedLocale(settings?.language);
  const currentTheme: ThemePreference = settings?.theme ?? 'system';

  const handleLanguageChange = async (language: 'en' | 'vi') => {
    try {
      await updateSettings({ language });
      setToast({ message: t('settings.savedToast'), tone: 'success' });
    } catch {
      setToast({ message: t('settings.saveErrorToast'), tone: 'error' });
    }
  };

  const handleThemeChange = async (nextTheme: ThemePreference) => {
    try {
      await updateSettings({ theme: nextTheme });
      setToast({ message: t('settings.savedToast'), tone: 'success' });
    } catch {
      setToast({ message: t('settings.saveErrorToast'), tone: 'error' });
    }
  };

  const handleSaveProfileAndDurations = async () => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setToast({ message: t('settings.displayNameError'), tone: 'error' });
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
      setToast({
        message: t('settings.durationValidationError'),
        tone: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ displayName: trimmedName });
      await updateSettings({
        focusDurationSeconds: focusVal * 60,
        shortBreakSeconds: shortVal * 60,
        longBreakSeconds: longVal * 60,
        dailyFocusGoalSeconds: goalVal * 60,
      });
      setToast({ message: t('settings.savedToast'), tone: 'success' });
    } catch {
      setToast({ message: t('settings.saveErrorToast'), tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSound = async (value: boolean) => {
    try {
      await updateSettings({ soundEnabled: value });
    } catch {
      setToast({ message: t('settings.saveErrorToast'), tone: 'error' });
    }
  };

  const handleToggleHaptics = async (value: boolean) => {
    try {
      await updateSettings({ hapticsEnabled: value });
    } catch {
      setToast({ message: t('settings.saveErrorToast'), tone: 'error' });
    }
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

      {toast ? (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onDismiss={() => setToast(null)}
        />
      ) : null}

      <Card style={{ gap: theme.spacing.sm }}>
        <SectionHeader title={t('settings.sectionAppearance')} />

        <View style={{ gap: theme.spacing.xs }}>
          <Text variant="label" color="textSecondary">
            {t('settings.languageLabel')}
          </Text>
          <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
            <Chip
              label={t('settings.languageEn')}
              selected={currentLanguage === 'en'}
              onPress={() => {
                void handleLanguageChange('en');
              }}
            />
            <Chip
              label={t('settings.languageVi')}
              selected={currentLanguage === 'vi'}
              onPress={() => {
                void handleLanguageChange('vi');
              }}
            />
          </View>
        </View>

        <View style={{ gap: theme.spacing.xs }}>
          <Text variant="label" color="textSecondary">
            {t('settings.themeLabel')}
          </Text>
          <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
            <Chip
              label={t('settings.themeSystem')}
              selected={currentTheme === 'system'}
              onPress={() => {
                void handleThemeChange('system');
              }}
            />
            <Chip
              label={t('settings.themeLight')}
              selected={currentTheme === 'light'}
              onPress={() => {
                void handleThemeChange('light');
              }}
            />
            <Chip
              label={t('settings.themeDark')}
              selected={currentTheme === 'dark'}
              onPress={() => {
                void handleThemeChange('dark');
              }}
            />
          </View>
        </View>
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
            accessibilityLabel={t('settings.displayNameLabel')}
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
              accessibilityLabel={t('settings.focusDurationLabel')}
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
              accessibilityLabel={t('settings.dailyGoalLabel')}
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
              accessibilityLabel={t('settings.shortBreakLabel')}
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
              accessibilityLabel={t('settings.longBreakLabel')}
              style={inputStyle}
            />
          </View>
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
                void handleToggleSound(val);
              }}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
              accessibilityLabel={t('settings.soundLabel')}
            />
          }
        />

        <SettingsRow
          title={t('settings.hapticsLabel')}
          subtitle={t('settings.hapticsSubtitle')}
          rightSlot={
            <Switch
              value={settings?.hapticsEnabled ?? true}
              onValueChange={(val) => {
                void handleToggleHaptics(val);
              }}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
              accessibilityLabel={t('settings.hapticsLabel')}
            />
          }
        />

        <SettingsRow
          title={t('settings.notificationsLabel')}
          subtitle={t('settings.notificationsSubtitle')}
          rightSlot={<Chip label={t('common.comingSoon')} tone="neutral" />}
        />
      </View>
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
});
