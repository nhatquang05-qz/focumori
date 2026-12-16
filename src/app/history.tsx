import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  Chip,
  EmptyState,
  Screen,
  Text,
} from '@/components/ui';
import { getDatabase, getFocusSessionsPaginated } from '@/database';
import { getLocalizedPlantName } from '@/features/collection/plant-assets';
import { secondsToWholeMinutes } from '@/features/focus/duration-utils';
import { useTranslation, type TranslationKey } from '@/locales';
import { selectFocusCategories, useFocusStore } from '@/stores';
import { useAppTheme } from '@/theme';
import type { FocusSession } from '@/types';

const PAGE_SIZE = 25;

export default function FocusHistoryScreen() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();
  const categories = useFocusStore(selectFocusCategories);

  const [statusFilter, setStatusFilter] = useState<
    'all' | 'completed' | 'cancelled'
  >('all');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [items, setItems] = useState<FocusSession[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      setLoading(true);
      try {
        const rows = await getFocusSessionsPaginated(getDatabase(), {
          limit: PAGE_SIZE,
          offset,
          status: statusFilter,
          categoryId: categoryFilter,
        });
        setItems((prev) => (append ? [...prev, ...rows] : rows));
        setHasMore(rows.length === PAGE_SIZE);
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, categoryFilter],
  );

  useEffect(() => {
    let active = true;
    void getFocusSessionsPaginated(getDatabase(), {
      limit: PAGE_SIZE,
      offset: 0,
      status: statusFilter,
      categoryId: categoryFilter,
    }).then((rows) => {
      if (!active) return;
      setItems(rows);
      setHasMore(rows.length === PAGE_SIZE);
    });
    return () => {
      active = false;
    };
  }, [statusFilter, categoryFilter]);

  const resolveCategoryLabel = (catId: string | null) => {
    const found = categories.find((c) => c.id === catId);
    if (!found) return t('categories.other');
    return found.isDefault
      ? t(found.labelKey as TranslationKey)
      : found.labelKey;
  };

  return (
    <Screen scrollable={false} contentContainerStyle={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          { gap: theme.spacing.sm },
        ]}
        ListHeaderComponent={
          <View style={{ gap: theme.spacing.sm, marginBottom: 4 }}>
            <AppHeader title={t('profile.historyTitle')} showBack />

            <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
              <Chip
                label={t('collection.filterAll')}
                selected={statusFilter === 'all'}
                onPress={() => setStatusFilter('all')}
              />
              <Chip
                label={t('statistics.statusCompleted')}
                selected={statusFilter === 'completed'}
                onPress={() => setStatusFilter('completed')}
              />
              <Chip
                label={t('statistics.statusCancelled')}
                selected={statusFilter === 'cancelled'}
                onPress={() => setStatusFilter('cancelled')}
              />
            </View>

            <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
              <Chip
                label={t('collection.filterAll')}
                selected={categoryFilter === null}
                onPress={() => setCategoryFilter(null)}
              />
              {categories.map((cat) => (
                <Chip
                  key={cat.id}
                  label={
                    cat.isDefault
                      ? t(cat.labelKey as TranslationKey)
                      : cat.labelKey
                  }
                  selected={categoryFilter === cat.id}
                  onPress={() => setCategoryFilter(cat.id)}
                />
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Card padding="sm" style={{ gap: 4 }}>
            <View style={styles.rowBetween}>
              <Text variant="bodyStrong" style={styles.title} numberOfLines={1}>
                {item.title ?? t('statistics.untitledSession')}
              </Text>
              <Chip
                label={
                  item.status === 'completed'
                    ? t('statistics.statusCompleted')
                    : t('statistics.statusCancelled')
                }
                tone={item.status === 'completed' ? 'success' : 'warning'}
              />
            </View>
            <Text variant="caption" color="textSecondary">
              {resolveCategoryLabel(item.categoryId)} ·{' '}
              {t('common.minutesShort', {
                count: secondsToWholeMinutes(item.actualDurationSeconds),
              })}{' '}
              · {new Date(item.startedAt).toLocaleString()}
            </Text>
            {item.plantCatalogId ? (
              <Text variant="caption" color="primary">
                {getLocalizedPlantName(item.plantCatalogId, locale)}
              </Text>
            ) : null}
            {item.sessionNote ? (
              <Text variant="caption" color="textMuted">
                {item.sessionNote}
              </Text>
            ) : null}
          </Card>
        )}
        ListEmptyComponent={
          <EmptyState
            title={t('statistics.emptyTitle')}
            description={t('statistics.emptyBody')}
          />
        }
        ListFooterComponent={
          hasMore ? (
            <Button
              label={t('statistics.loadMore')}
              variant="outline"
              loading={loading}
              fullWidth
              onPress={() => {
                void loadPage(items.length, true);
              }}
            />
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingVertical: 0,
  },
  listContent: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingVertical: 20,
    paddingBottom: 32,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flex: 1,
  },
});
