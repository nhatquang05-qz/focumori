import { Image, StyleSheet, View } from 'react-native';

import { Button, Card, ModalSheet, Text } from '@/components/ui';
import { getPlantPreviewImage } from '@/features/collection/plant-assets';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';
import type { FocusSession } from '@/types';

import { secondsToWholeMinutes } from './duration-utils';
import { MoriAnimator } from './mori-animator';
import type { BreakKind } from './focus-timer-types';

export interface FocusSessionSummaryProps {
  session: FocusSession | null;
  categoryLabel: string;
  plantName: string;
  plantSlug: string;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  onFinish: () => void;
  onStartBreak: (kind: BreakKind) => void;
}

export function FocusSessionSummary({
  session,
  categoryLabel,
  plantName,
  plantSlug,
  shortBreakMinutes,
  longBreakMinutes,
  onFinish,
  onStartBreak,
}: FocusSessionSummaryProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  if (!session) {
    return null;
  }

  const completedMinutes = secondsToWholeMinutes(session.actualDurationSeconds);

  return (
    <ModalSheet
      visible
      title={t('focus.summaryTitle')}
      onClose={onFinish}
    >
      <View style={[styles.visualRow, { gap: theme.spacing.md }]}>
        <MoriAnimator
          mode="completed"
          size={88}
          accessibilityLabel={t('focus.summaryTitle')}
        />
        <Image
          source={getPlantPreviewImage(plantSlug)}
          resizeMode="contain"
          accessibilityLabel={plantName}
          style={styles.plantImage}
        />
      </View>

      <Text variant="body" color="textSecondary" align="center">
        {t('focus.summarySubtitle')}
      </Text>

      <Card variant="muted" padding="sm" style={{ gap: theme.spacing.xs }}>
        <View style={styles.detailRow}>
          <Text variant="caption" color="textSecondary">
            {t('focus.summaryDuration')}
          </Text>
          <Text variant="bodyStrong">
            {t('common.minutesShort', { count: completedMinutes })}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text variant="caption" color="textSecondary">
            {t('focus.categoryLabel')}
          </Text>
          <Text variant="bodyStrong">{categoryLabel}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text variant="caption" color="textSecondary">
            {t('focus.plantLabel')}
          </Text>
          <Text variant="bodyStrong">{plantName}</Text>
        </View>
      </Card>

      <Text variant="caption" color="textMuted" align="center">
        {t('focus.summaryRewardsNote')}
      </Text>

      <View style={[styles.breakRow, { gap: theme.spacing.xs }]}>
        <Button
          label={t('focus.startShortBreak', { minutes: shortBreakMinutes })}
          variant="outline"
          onPress={() => onStartBreak('short')}
          style={styles.breakBtn}
        />
        <Button
          label={t('focus.startLongBreak', { minutes: longBreakMinutes })}
          variant="outline"
          onPress={() => onStartBreak('long')}
          style={styles.breakBtn}
        />
      </View>

      <Button label={t('focus.finishSession')} fullWidth onPress={onFinish} />
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  visualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantImage: {
    width: 84,
    height: 84,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakRow: {
    flexDirection: 'row',
  },
  breakBtn: {
    flex: 1,
  },
});
