import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

import { Button } from './button';
import { ModalSheet } from './modal-sheet';

export interface FilterSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onReset?: () => void;
  canReset?: boolean;
  children: ReactNode;
}

/**
 * Standardized bottom sheet for secondary filters and sort controls, keeping
 * main browsing screens uncluttered.
 */
export function FilterSheet({
  visible,
  title,
  onClose,
  onReset,
  canReset = false,
  children,
}: FilterSheetProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <ModalSheet visible={visible} title={title} onClose={onClose}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ gap: theme.spacing.md }}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      <View
        style={[
          styles.footer,
          {
            gap: theme.spacing.sm,
            paddingTop: theme.spacing.sm,
            borderTopColor: theme.colors.divider,
          },
        ]}
      >
        {onReset ? (
          <Button
            label={t('common.reset')}
            variant="outline"
            disabled={!canReset}
            onPress={onReset}
            style={styles.footerButton}
          />
        ) : null}
        <Button
          label={t('common.done')}
          onPress={onClose}
          style={styles.footerButton}
        />
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 380,
  },
  footer: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  footerButton: {
    flex: 1,
  },
});
