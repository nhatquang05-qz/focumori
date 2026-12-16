import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, StatusBadge, Text } from '@/components/ui';
import { useTranslation } from '@/locales';
import { selectSettings, useSettingsStore } from '@/stores';
import { useAppTheme } from '@/theme';

import { usePopupStore, type PopupTone } from './popup-store';

const TONE_ICONS: Record<PopupTone, string> = {
  success: '✓',
  error: '!',
  warning: '▲',
  info: 'i',
};

/**
 * Root-level overlay provider for floating popups, custom confirmation dialogs,
 * and centered celebration modals. Never shifts underlying screen layout.
 */
export function PopupProvider() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const settings = useSettingsStore(selectSettings);

  const activePopup = usePopupStore((s) => s.activePopup);
  const dismissPopup = usePopupStore((s) => s.dismissPopup);
  const confirmDialog = usePopupStore((s) => s.confirmDialog);
  const closeConfirm = usePopupStore((s) => s.closeConfirm);
  const celebrationModal = usePopupStore((s) => s.celebrationModal);
  const closeCelebration = usePopupStore((s) => s.closeCelebration);

  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    if (!activePopup) {
      return;
    }
    const timer = setTimeout(() => {
      dismissPopup();
    }, activePopup.durationMs);
    return () => clearTimeout(timer);
  }, [activePopup, dismissPopup]);

  const reduceMotion = settings?.reduceMotionEnabled ?? false;

  const getToneColors = (tone: PopupTone) => {
    switch (tone) {
      case 'success':
        return {
          bg: theme.colors.successSurface,
          border: theme.colors.success,
          accent: theme.colors.success,
          text: 'success' as const,
        };
      case 'error':
        return {
          bg: theme.colors.errorSurface,
          border: theme.colors.error,
          accent: theme.colors.error,
          text: 'error' as const,
        };
      case 'warning':
        return {
          bg: theme.colors.warningSurface,
          border: theme.colors.warning,
          accent: theme.colors.warning,
          text: 'warning' as const,
        };
      case 'info':
        return {
          bg: theme.colors.infoSurface,
          border: theme.colors.info,
          accent: theme.colors.info,
          text: 'info' as const,
        };
    }
  };

  const handleConfirmPress = async () => {
    if (!confirmDialog || confirmBusy) return;
    setConfirmBusy(true);
    try {
      await confirmDialog.onConfirm();
    } finally {
      setConfirmBusy(false);
      closeConfirm();
    }
  };

  return (
    <>
      {/* Floating non-layout-shifting popup banner */}
      {activePopup ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.floatingHost,
            {
              top: insets.top + 10,
              paddingHorizontal: theme.spacing.md,
            },
          ]}
        >
          {(() => {
            const palette = getToneColors(activePopup.tone);
            return (
              <Pressable
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                accessibilityLabel={activePopup.message}
                onPress={dismissPopup}
                style={[
                  styles.floatingBanner,
                  theme.shadows.md,
                  {
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    borderRadius: theme.radii.lg,
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.sm,
                    gap: theme.spacing.sm,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: palette.accent },
                  ]}
                >
                  <Text variant="label" color="textOnPrimary">
                    {TONE_ICONS[activePopup.tone]}
                  </Text>
                </View>
                <Text
                  variant="bodyStrong"
                  color={palette.text}
                  style={styles.bannerMessage}
                  numberOfLines={3}
                >
                  {activePopup.message}
                </Text>
                <Text variant="label" color={palette.text}>
                  ✕
                </Text>
              </Pressable>
            );
          })()}
        </View>
      ) : null}

      {/* Centered Custom Confirmation Dialog */}
      <Modal
        visible={confirmDialog !== null}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        statusBarTranslucent
        onRequestClose={closeConfirm}
      >
        <View
          style={[styles.dialogBackdrop, { backgroundColor: theme.colors.overlay }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            style={StyleSheet.absoluteFill}
            onPress={closeConfirm}
          />
          {confirmDialog ? (
            <View
              style={[
                styles.dialogCard,
                theme.shadows.lg,
                {
                  backgroundColor: theme.colors.surfaceElevated,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.xl,
                  padding: theme.spacing.lg,
                  gap: theme.spacing.md,
                },
              ]}
            >
              <Text variant="heading">{confirmDialog.title}</Text>
              <Text variant="body" color="textSecondary">
                {confirmDialog.message}
              </Text>
              <View style={[styles.dialogActions, { gap: theme.spacing.sm }]}>
                <Button
                  label={confirmDialog.cancelLabel ?? t('common.cancel')}
                  variant="outline"
                  disabled={confirmBusy}
                  onPress={closeConfirm}
                  style={styles.dialogButton}
                />
                <Button
                  label={confirmDialog.confirmLabel}
                  variant={confirmDialog.destructive ? 'danger' : 'primary'}
                  loading={confirmBusy}
                  onPress={() => {
                    void handleConfirmPress();
                  }}
                  style={styles.dialogButton}
                />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Centered Celebration Modal (Reward / Level-Up / Plant Unlock) */}
      <Modal
        visible={celebrationModal !== null}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        statusBarTranslucent
        onRequestClose={closeCelebration}
      >
        <View
          style={[styles.dialogBackdrop, { backgroundColor: theme.colors.overlay }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            style={StyleSheet.absoluteFill}
            onPress={closeCelebration}
          />
          {celebrationModal ? (
            <View
              style={[
                styles.dialogCard,
                styles.celebrationCard,
                theme.shadows.lg,
                {
                  backgroundColor: theme.colors.surfaceElevated,
                  borderColor: theme.colors.borderStrong,
                  borderRadius: theme.radii.xl,
                  padding: theme.spacing.xl,
                  gap: theme.spacing.sm,
                },
              ]}
            >
              {celebrationModal.badgeText ? (
                <StatusBadge
                  label={celebrationModal.badgeText}
                  tone="success"
                />
              ) : null}
              {celebrationModal.imageSource ? (
                <Image
                  source={celebrationModal.imageSource}
                  resizeMode="contain"
                  style={styles.celebrationImage}
                />
              ) : null}
              <Text variant="title" align="center">
                {celebrationModal.title}
              </Text>
              <Text variant="body" color="textSecondary" align="center">
                {celebrationModal.subtitle}
              </Text>
              <View style={{ width: '100%', marginTop: theme.spacing.xs }}>
                <Button
                  label={celebrationModal.actionLabel ?? t('common.close')}
                  fullWidth
                  onPress={closeCelebration}
                />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  floatingHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 1000,
    alignItems: 'center',
  },
  floatingBanner: {
    width: '100%',
    maxWidth: 440,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerMessage: {
    flex: 1,
  },
  dialogBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
  },
  celebrationCard: {
    alignItems: 'center',
  },
  celebrationImage: {
    width: 96,
    height: 96,
  },
  dialogActions: {
    flexDirection: 'row',
  },
  dialogButton: {
    flex: 1,
  },
});
