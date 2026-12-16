import { Image, StyleSheet, View } from 'react-native';

import { Button, Card, Chip, ModalSheet, RarityBadge, Text } from '@/components/ui';
import {
  getPlantPreviewImage,
  getPlantSpec,
} from '@/features/collection/plant-assets';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';
import type { FocusSession, RewardReceipt } from '@/types';

import { secondsToWholeMinutes } from './duration-utils';
import type { BreakKind } from './focus-timer-types';
import { MoriAnimator } from './mori-animator';

export interface FocusSessionSummaryProps {
  session: FocusSession | null;
  receipt: RewardReceipt | null;
  categoryLabel: string;
  plantName: string;
  plantSlug: string;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  onAddToGarden: () => void;
  onFinish: () => void;
  onStartBreak: (kind: BreakKind) => void;
}

export function FocusSessionSummary({
  session,
  receipt,
  categoryLabel,
  plantName,
  plantSlug,
  shortBreakMinutes,
  longBreakMinutes,
  onAddToGarden,
  onFinish,
  onStartBreak,
}: FocusSessionSummaryProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  if (!session) {
    return null;
  }

  const completedMinutes = secondsToWholeMinutes(session.actualDurationSeconds);
  const spec = getPlantSpec(plantSlug);
  const didLevelUp = receipt !== null && receipt.levelAfter > receipt.levelBefore;

  return (
    <ModalSheet visible title={t('focus.summaryTitle')} onClose={onFinish}>
      <View style={[styles.visualRow, { gap: theme.spacing.md }]}>
        <MoriAnimator
          mode="completed"
          size={84}
          accessibilityLabel={t('focus.summaryTitle')}
        />
        <Image
          source={getPlantPreviewImage(plantSlug)}
          resizeMode="contain"
          accessibilityLabel={plantName}
          style={styles.plantImage}
        />
      </View>

      {didLevelUp ? (
        <View style={styles.levelUpRow}>
          <Chip
            label={t('focus.summaryLevelUp', {
              before: receipt.levelBefore,
              after: receipt.levelAfter,
            })}
            tone="success"
          />
        </View>
      ) : null}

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
        {session.title ? (
          <View style={styles.detailRow}>
            <Text variant="caption" color="textSecondary">
              Task
            </Text>
            <Text variant="bodyStrong" numberOfLines={1}>
              {session.title}
            </Text>
          </View>
        ) : null}
        <View style={styles.detailRow}>
          <Text variant="caption" color="textSecondary">
            {t('focus.plantLabel')}
          </Text>
          <View style={styles.plantInfoRow}>
            <Text variant="bodyStrong">{plantName}</Text>
            {spec ? <RarityBadge rarity={spec.rarity} /> : null}
          </View>
        </View>

        {receipt ? (
          <View style={styles.detailRow}>
            <Text variant="caption" color="textSecondary">
              {t('focus.summaryRewardsEarned')}
            </Text>
            <Text variant="bodyStrong" color="success">
              +{receipt.leafEarned} {t('currency.leaf')} · +{receipt.expEarned} XP
            </Text>
          </View>
        ) : (
          <Text variant="caption" color="textMuted">
            {t('focus.summaryNoRewardShort')}
          </Text>
        )}
      </Card>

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

      <View style={[styles.breakRow, { gap: theme.spacing.xs }]}>
        {receipt?.userPlantId ? (
          <Button
            label={t('focus.addPlantToGarden')}
            variant="secondary"
            onPress={onAddToGarden}
            style={styles.breakBtn}
          />
        ) : null}
        <Button
          label={t('focus.finishSession')}
          variant="primary"
          onPress={onFinish}
          style={styles.breakBtn}
        />
      </View>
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
    width: 80,
    height: 80,
  },
  levelUpRow: {
    alignItems: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  plantInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  breakRow: {
    flexDirection: 'row',
  },
  breakBtn: {
    flex: 1,
  },
});
