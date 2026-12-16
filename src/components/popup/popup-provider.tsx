import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  GameButton,
  GameDialog,
  PaperPanel,
  RewardDialog,
} from '@/components/game-ui';
import { Text } from '@/components/ui';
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
 * Root-level overlay provider backed by illustrated GameDialog, RewardDialog,
 * and floating PaperPanel popups. Never shifts underlying screen layout.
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

  const getToneAccent = (tone: PopupTone) => {
    switch (tone) {
      case 'success':
        return theme.colors.success;
      case 'error':
        return theme.colors.error;
      case 'warning':
        return theme.colors.warning;
      case 'info':
      default:
        return theme.colors.info;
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
      {/* Floating illustrated non-layout-shifting popup banner */}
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
          <Pressable
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            accessibilityLabel={activePopup.message}
            onPress={dismissPopup}
            style={styles.floatingPress}
          >
            <PaperPanel padding="sm" selected={activePopup.tone === 'success'}>
              <View style={[styles.bannerRow, { gap: theme.spacing.sm }]}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: getToneAccent(activePopup.tone) },
                  ]}
                >
                  <Text variant="label" color="textOnPrimary">
                    {TONE_ICONS[activePopup.tone]}
                  </Text>
                </View>
                <Text
                  variant="bodyStrong"
                  color="textPrimary"
                  style={styles.bannerMessage}
                  numberOfLines={3}
                >
                  {activePopup.message}
                </Text>
                <Text variant="label" color="textMuted">
                  ✕
                </Text>
              </View>
            </PaperPanel>
          </Pressable>
        </View>
      ) : null}

      {/* Illustrated Game Confirmation Dialog */}
      <GameDialog
        visible={confirmDialog !== null}
        title={confirmDialog?.title ?? ''}
        reduceMotion={reduceMotion}
        onClose={closeConfirm}
      >
        {confirmDialog ? (
          <>
            <Text variant="body" color="textSecondary" align="center">
              {confirmDialog.message}
            </Text>
            <View style={[styles.dialogActions, { gap: theme.spacing.sm }]}>
              <GameButton
                label={confirmDialog.cancelLabel ?? t('common.cancel')}
                variant="parchment"
                disabled={confirmBusy}
                onPress={closeConfirm}
                style={styles.dialogButton}
              />
              <GameButton
                label={confirmDialog.confirmLabel}
                variant={confirmDialog.destructive ? 'danger' : 'primary'}
                loading={confirmBusy}
                onPress={() => {
                  void handleConfirmPress();
                }}
                style={styles.dialogButton}
              />
            </View>
          </>
        ) : null}
      </GameDialog>

      {/* Illustrated Reward / Plant Unlock / Milestone Dialog */}
      <RewardDialog
        visible={celebrationModal !== null}
        title={celebrationModal?.title ?? ''}
        subtitle={celebrationModal?.subtitle ?? ''}
        badgeText={celebrationModal?.badgeText}
        imageSource={celebrationModal?.imageSource}
        actionLabel={celebrationModal?.actionLabel}
        reduceMotion={reduceMotion}
        onClose={closeCelebration}
      />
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
  floatingPress: {
    width: '100%',
    maxWidth: 440,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  dialogActions: {
    flexDirection: 'row',
    paddingTop: 4,
  },
  dialogButton: {
    flex: 1,
  },
});
