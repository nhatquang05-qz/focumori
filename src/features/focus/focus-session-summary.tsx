import { Image, StyleSheet, View } from 'react-native';

import {
  GameButton,
  GameDialog,
  IllustratedBadge,
  PaperPanel,
} from '@/components/game-ui';
import { Text } from '@/components/ui';
import { getBotanicalCategoryForPlant } from '@/constants/botanical-categories';
import { getPlantPreviewImage } from '@/features/collection/plant-assets';
import { useTranslation, type TranslationKey } from '@/locales';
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
  const botanicalCat = getBotanicalCategoryForPlant(plantSlug);
  const didLevelUp = receipt !== null && receipt.levelAfter > receipt.levelBefore;

  return (
    <GameDialog visible title={t('focus.summaryTitle')} onClose={onFinish}>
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
          <IllustratedBadge
            label={t('focus.summaryLevelUp', {
              before: receipt.levelBefore,
              after: receipt.levelAfter,
            })}
            tone="leaf"
          />
        </View>
      ) : null}

      <Text variant="body" color="textSecondary" align="center">
        {t('focus.summarySubtitle')}
      </Text>

      <PaperPanel padding="sm" style={{ gap: theme.spacing.xs }}>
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
          <View style={styles.plantInfoRow}>
            <Text variant="bodyStrong">{plantName}</Text>
            <IllustratedBadge
              label={t(`botanical.${botanicalCat}` as TranslationKey)}
              tone="leaf"
            />
          </View>
        </View>

        {receipt ? (
          <View style={styles.detailRow}>
            <Text variant="caption" color="textSecondary">
              {t('focus.summaryRewardsEarned')}
            </Text>
            <Text variant="bodyStrong" color="success">
              +{receipt.leafEarned} {t('currency.leaf')} · +{receipt.expEarned}{' '}
              {t('currency.carePoints')}
            </Text>
          </View>
        ) : (
          <Text variant="caption" color="textMuted">
            {t('focus.summaryNoRewardShort')}
          </Text>
        )}
      </PaperPanel>

      <View style={[styles.breakRow, { gap: theme.spacing.xs }]}>
        <GameButton
          label={t('focus.startShortBreak', { minutes: shortBreakMinutes })}
          variant="parchment"
          onPress={() => onStartBreak('short')}
          style={styles.breakBtn}
        />
        <GameButton
          label={t('focus.startLongBreak', { minutes: longBreakMinutes })}
          variant="parchment"
          onPress={() => onStartBreak('long')}
          style={styles.breakBtn}
        />
      </View>

      <View style={[styles.breakRow, { gap: theme.spacing.xs }]}>
        {receipt?.userPlantId ? (
          <GameButton
            label={t('focus.addPlantToGarden')}
            variant="wood"
            onPress={onAddToGarden}
            style={styles.breakBtn}
          />
        ) : null}
        <GameButton
          label={t('focus.finishSession')}
          variant="primary"
          onPress={onFinish}
          style={styles.breakBtn}
        />
      </View>
    </GameDialog>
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
