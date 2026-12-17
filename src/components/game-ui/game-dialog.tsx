import type { ReactNode } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { Text } from '@/components/ui/app-text';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

import { GameButton } from './game-button';
import { IllustratedBadge } from './game-hud';
import { PaperPanel, WoodenPanel } from './nine-slice-panel';

export interface GameDialogProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  reduceMotion?: boolean;
  children: ReactNode;
}

/**
 * Illustrated game modal dialog with a carved wooden title sign over a
 * warm parchment paper body.
 */
export function GameDialog({
  visible,
  title,
  onClose,
  reduceMotion = false,
  children,
}: GameDialogProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={styles.dialogContainer}>
          <WoodenPanel padding="sm" style={styles.titlePlaque}>
            <Text variant="heading" color="textOnPrimary" align="center" numberOfLines={1}>
              {title}
            </Text>
          </WoodenPanel>
          <PaperPanel padding="lg" style={styles.bodyPanel}>
            <ScrollView
              style={styles.dialogScroll}
              contentContainerStyle={{ gap: theme.spacing.sm }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
          </PaperPanel>
        </View>
      </View>
    </Modal>
  );
}

export interface RewardDialogProps {
  visible: boolean;
  title: string;
  subtitle: string;
  badgeText?: string;
  imageSource?: ImageSourcePropType;
  actionLabel?: string;
  reduceMotion?: boolean;
  onClose: () => void;
}

export function RewardDialog({
  visible,
  title,
  subtitle,
  badgeText,
  imageSource,
  actionLabel,
  reduceMotion = false,
  onClose,
}: RewardDialogProps) {
  const { t } = useTranslation();

  return (
    <GameDialog
      visible={visible}
      title={badgeText ?? title}
      reduceMotion={reduceMotion}
      onClose={onClose}
    >
      <View style={styles.rewardBody}>
        {imageSource ? (
          <Image
            source={imageSource}
            resizeMode="contain"
            style={styles.rewardImage}
          />
        ) : null}
        {badgeText ? <IllustratedBadge label={badgeText} tone="leaf" /> : null}
        <Text variant="title" align="center">
          {title}
        </Text>
        <Text variant="body" color="textSecondary" align="center">
          {subtitle}
        </Text>
        <GameButton
          label={actionLabel ?? t('common.close')}
          fullWidth
          onPress={onClose}
        />
      </View>
    </GameDialog>
  );
}

export interface GameFilterSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onReset?: () => void;
  canReset?: boolean;
  children: ReactNode;
}

export function GameFilterSheet({
  visible,
  title,
  onClose,
  onReset,
  canReset = false,
  children,
}: GameFilterSheetProps) {
  const { t } = useTranslation();

  return (
    <GameDialog visible={visible} title={title} onClose={onClose}>
      <ScrollView
        style={styles.filterScroll}
        contentContainerStyle={{ gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      <View style={styles.footerRow}>
        {onReset ? (
          <GameButton
            label={t('common.reset')}
            variant="parchment"
            disabled={!canReset}
            onPress={onReset}
            style={styles.footerBtn}
          />
        ) : null}
        <GameButton
          label={t('common.done')}
          variant="primary"
          onPress={onClose}
          style={styles.footerBtn}
        />
      </View>
    </GameDialog>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  dialogContainer: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
  },
  titlePlaque: {
    width: '86%',
    zIndex: 2,
    marginBottom: -14,
  },
  bodyPanel: {
    width: '100%',
    paddingTop: 26,
    maxHeight: '80%',
  },
  dialogScroll: {
    maxHeight: 420,
  },
  rewardBody: {
    alignItems: 'center',
    gap: 10,
  },
  rewardImage: {
    width: 96,
    height: 96,
  },
  filterScroll: {
    maxHeight: 340,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  footerBtn: {
    flex: 1,
  },
});
