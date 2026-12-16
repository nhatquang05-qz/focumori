import type { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

import { Text } from './app-text';
import { IconButton } from './icon-button';

export interface ModalSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}

export function ModalSheet({
  visible,
  title,
  onClose,
  children,
  contentStyle,
}: ModalSheetProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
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
        <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.sheetWrapper}>
          <View
            style={[
              styles.sheet,
              theme.shadows.lg,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.border,
                borderTopLeftRadius: theme.radii.xl,
                borderTopRightRadius: theme.radii.xl,
                padding: theme.spacing.lg,
                gap: theme.spacing.md,
              },
              contentStyle,
            ]}
          >
            <View style={styles.header}>
              <Text variant="heading" style={styles.title}>
                {title}
              </Text>
              <IconButton
                accessibilityLabel={t('common.close')}
                variant="subtle"
                onPress={onClose}
              >
                <Text variant="bodyStrong">✕</Text>
              </IconButton>
            </View>
            {children}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetWrapper: {
    width: '100%',
  },
  sheet: {
    width: '100%',
    borderTopWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
  },
});
