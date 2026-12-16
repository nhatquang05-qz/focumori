import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, Chip, ModalSheet, Text } from '@/components/ui';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

import {
  FOCUS_PRESET_MINUTES,
  validateCustomFocusMinutes,
} from './duration-utils';

export interface DurationSelectorProps {
  selectedMinutes: number;
  onSelectMinutes: (minutes: number) => void;
}

export function DurationSelector({
  selectedMinutes,
  onSelectMinutes,
}: DurationSelectorProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customInput, setCustomInput] = useState(String(selectedMinutes));
  const [errorText, setErrorText] = useState<string | null>(null);

  const isCustomSelected = !(FOCUS_PRESET_MINUTES as readonly number[]).includes(
    selectedMinutes,
  );

  const handleConfirmCustom = () => {
    const result = validateCustomFocusMinutes(customInput);
    if (!result.valid || result.minutes === null) {
      setErrorText(t('focus.customDurationError'));
      return;
    }
    setErrorText(null);
    onSelectMinutes(result.minutes);
    setCustomModalOpen(false);
  };

  return (
    <View style={[styles.container, { gap: theme.spacing.xs }]}>
      <Text variant="label" color="textSecondary">
        {t('focus.durationLabel')}
      </Text>
      <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
        {FOCUS_PRESET_MINUTES.map((minutes) => (
          <Chip
            key={minutes}
            label={t('common.minutesShort', { count: minutes })}
            selected={selectedMinutes === minutes}
            onPress={() => onSelectMinutes(minutes)}
          />
        ))}
        <Chip
          label={
            isCustomSelected
              ? `${t('focus.customDuration')} (${selectedMinutes}m)`
              : t('focus.customDuration')
          }
          selected={isCustomSelected}
          onPress={() => {
            setCustomInput(String(selectedMinutes));
            setErrorText(null);
            setCustomModalOpen(true);
          }}
        />
      </View>

      <ModalSheet
        visible={customModalOpen}
        title={t('focus.customDurationTitle')}
        onClose={() => setCustomModalOpen(false)}
      >
        <Text variant="caption" color="textSecondary">
          {t('focus.customDurationHint')}
        </Text>
        <TextInput
          value={customInput}
          onChangeText={(value) => {
            setCustomInput(value);
            if (errorText) setErrorText(null);
          }}
          keyboardType="number-pad"
          maxLength={3}
          accessibilityLabel={t('focus.customDurationTitle')}
          placeholder="25"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            theme.typography.subheading,
            {
              minHeight: theme.touchTarget.minHeight,
              borderRadius: theme.radii.md,
              borderColor: errorText ? theme.colors.error : theme.colors.borderStrong,
              backgroundColor: theme.colors.surface,
              color: theme.colors.textPrimary,
              paddingHorizontal: theme.spacing.md,
            },
          ]}
        />
        {errorText ? (
          <Text variant="caption" color="error">
            {errorText}
          </Text>
        ) : null}
        <Button
          label={t('common.confirm')}
          fullWidth
          onPress={handleConfirmCustom}
        />
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  input: {
    width: '100%',
    borderWidth: 1,
  },
});
