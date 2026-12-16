import { useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  Chip,
  CurrencyDisplay,
  ModalSheet,
  RarityBadge,
  Screen,
  Text,
  Toast,
} from '@/components/ui';
import {
  FULL_PLANT_CATALOG_SPECS,
  GARDEN_EXPANSION_TIERS,
  GARDEN_ITEM_CATALOG_SPECS,
  getNextGardenExpansionTier,
} from '@/constants/balancing';
import {
  getGardenItemImage,
  getLocalizedItemDescription,
  getLocalizedItemName,
  getLocalizedPlantDescription,
  getLocalizedPlantName,
  getPlantPreviewImage,
} from '@/features/collection/plant-assets';
import { expandGarden } from '@/features/garden/garden-engine-service';
import {
  purchaseGardenItem,
  unlockPlantSpecies,
} from '@/features/shop/shop-service';
import { useTranslation } from '@/locales';
import {
  selectUnlockedSpecies,
  selectUserProfile,
  useGardenStore,
  useInventoryStore,
  useUserStore,
  useWalletStore,
} from '@/stores';
import { useAppTheme } from '@/theme';

type ShopTab = 'plants' | 'decorations' | 'terrain' | 'expansion';

interface PendingPurchase {
  kind: 'plant' | 'item' | 'expansion';
  id: string;
  name: string;
  priceText: string;
}

export default function ShopScreen() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const reloadProfile = useUserStore((s) => s.reloadProfile);
  const reloadWallet = useWalletStore((s) => s.reloadWallet);
  const unlockedSpecies = useGardenStore(selectUnlockedSpecies);
  const reloadGarden = useGardenStore((s) => s.reloadGarden);
  const reloadInventory = useInventoryStore((s) => s.reloadInventory);

  const [tab, setTab] = useState<ShopTab>('plants');
  const [pending, setPending] = useState<PendingPurchase | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);

  const unlockedSet = useMemo(
    () => new Set(unlockedSpecies.map((u) => u.plantCatalogId)),
    [unlockedSpecies],
  );
  const userLevel = profile?.level ?? 1;
  const currentGardenSize = profile?.gardenWidth ?? 6;
  const nextTier = getNextGardenExpansionTier(currentGardenSize);

  const formatPrice = (leaf: number, dew: number): string => {
    const parts: string[] = [];
    if (leaf > 0) parts.push(`${leaf} ${t('currency.leaf')}`);
    if (dew > 0) parts.push(`${dew} ${t('currency.dew')}`);
    return parts.join(' · ') || '0';
  };

  const handleConfirmPurchase = async () => {
    if (!pending || busy) return;
    setBusy(true);
    try {
      if (pending.kind === 'plant') {
        await unlockPlantSpecies(pending.id);
        await Promise.all([reloadGarden(), reloadWallet()]);
        setToast({
          message: t('shop.unlockSuccess', { name: pending.name }),
          tone: 'success',
        });
      } else if (pending.kind === 'item') {
        await purchaseGardenItem(pending.id);
        await Promise.all([reloadInventory(), reloadWallet()]);
        setToast({
          message: t('shop.purchaseSuccess', { name: pending.name }),
          tone: 'success',
        });
      } else {
        const result = await expandGarden();
        await Promise.all([reloadProfile(), reloadWallet()]);
        setToast({
          message: t('garden.expandSuccess', {
            size: result.profile.gardenWidth,
          }),
          tone: 'success',
        });
      }
      setPending(null);
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : 'Purchase failed.',
        tone: 'error',
      });
      setPending(null);
    } finally {
      setBusy(false);
    }
  };

  const unlockablePlants = FULL_PLANT_CATALOG_SPECS.filter((p) => !p.isStarter);
  const decorations = GARDEN_ITEM_CATALOG_SPECS.filter(
    (i) => i.itemType === 'decoration',
  );
  const terrainItems = GARDEN_ITEM_CATALOG_SPECS.filter(
    (i) => i.itemType === 'path' || i.itemType === 'tile',
  );

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader
        title={t('shop.title')}
        showBack
        rightSlot={<CurrencyDisplay />}
      />

      {toast ? (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onDismiss={() => setToast(null)}
        />
      ) : null}

      <View style={[styles.tabRow, { gap: theme.spacing.xs }]}>
        <Chip
          label={t('shop.tabPlants')}
          selected={tab === 'plants'}
          onPress={() => setTab('plants')}
        />
        <Chip
          label={t('shop.tabDecorations')}
          selected={tab === 'decorations'}
          onPress={() => setTab('decorations')}
        />
        <Chip
          label={t('shop.tabTerrain')}
          selected={tab === 'terrain'}
          onPress={() => setTab('terrain')}
        />
        <Chip
          label={t('shop.tabExpansion')}
          selected={tab === 'expansion'}
          onPress={() => setTab('expansion')}
        />
      </View>

      {tab === 'plants' ? (
        <View style={{ width: '100%', gap: theme.spacing.sm }}>
          {unlockablePlants.map((plant) => {
            const isUnlocked = unlockedSet.has(plant.id);
            const name = getLocalizedPlantName(plant.slug, locale);
            const priceText = formatPrice(
              plant.unlockCostLeaf,
              plant.unlockCostDew,
            );
            const levelLocked = userLevel < plant.requiredLevel;
            return (
              <Card key={plant.id} padding="sm">
                <View style={styles.itemRow}>
                  <Image
                    source={getPlantPreviewImage(plant.slug)}
                    resizeMode="contain"
                    style={styles.thumb}
                  />
                  <View style={styles.itemInfo}>
                    <Text variant="bodyStrong">{name}</Text>
                    <View style={styles.metaRow}>
                      <RarityBadge rarity={plant.rarity} />
                      <Text variant="caption" color="textMuted">
                        {t('common.levelReq', { level: plant.requiredLevel })}
                      </Text>
                    </View>
                    <Text variant="caption" color="textSecondary" numberOfLines={2}>
                      {getLocalizedPlantDescription(plant.slug, locale)}
                    </Text>
                  </View>
                  {isUnlocked ? (
                    <Chip label={t('shop.alreadyUnlocked')} tone="success" />
                  ) : (
                    <Button
                      label={priceText}
                      variant={levelLocked ? 'outline' : 'primary'}
                      onPress={() =>
                        setPending({
                          kind: 'plant',
                          id: plant.id,
                          name,
                          priceText,
                        })
                      }
                    />
                  )}
                </View>
              </Card>
            );
          })}
        </View>
      ) : tab === 'decorations' || tab === 'terrain' ? (
        <View style={{ width: '100%', gap: theme.spacing.sm }}>
          {(tab === 'decorations' ? decorations : terrainItems).map((item) => {
            const name = getLocalizedItemName(item.id, locale);
            const priceText = formatPrice(item.costLeaf, item.costDew);
            const levelLocked = userLevel < item.requiredLevel;
            return (
              <Card key={item.id} padding="sm">
                <View style={styles.itemRow}>
                  <Image
                    source={getGardenItemImage(item.id)}
                    resizeMode="contain"
                    style={styles.thumb}
                  />
                  <View style={styles.itemInfo}>
                    <Text variant="bodyStrong">{name}</Text>
                    <View style={styles.metaRow}>
                      <RarityBadge rarity={item.rarity} />
                      <Text variant="caption" color="textMuted">
                        {item.gridWidth}×{item.gridHeight} ·{' '}
                        {t('common.levelReq', { level: item.requiredLevel })}
                      </Text>
                    </View>
                    <Text variant="caption" color="textSecondary" numberOfLines={2}>
                      {getLocalizedItemDescription(item.id, locale)}
                    </Text>
                  </View>
                  <Button
                    label={priceText}
                    variant={levelLocked ? 'outline' : 'primary'}
                    onPress={() =>
                      setPending({
                        kind: 'item',
                        id: item.id,
                        name,
                        priceText,
                      })
                    }
                  />
                </View>
              </Card>
            );
          })}
        </View>
      ) : (
        <View style={{ width: '100%', gap: theme.spacing.sm }}>
          {GARDEN_EXPANSION_TIERS.map((tier) => {
            const isOwned = currentGardenSize >= tier.size;
            const isNext = nextTier?.size === tier.size;
            const priceText = formatPrice(tier.costLeaf, 0);
            return (
              <Card key={tier.size} padding="md">
                <View style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text variant="heading">
                      {tier.size} × {tier.size}
                    </Text>
                    <Text variant="caption" color="textSecondary">
                      {t('common.levelReq', { level: tier.requiredLevel })}
                    </Text>
                  </View>
                  {isOwned ? (
                    <Chip label={t('common.unlocked')} tone="success" />
                  ) : isNext ? (
                    <Button
                      label={priceText}
                      variant="primary"
                      onPress={() =>
                        setPending({
                          kind: 'expansion',
                          id: `tier-${tier.size}`,
                          name: `${tier.size} × ${tier.size}`,
                          priceText,
                        })
                      }
                    />
                  ) : (
                    <Chip label={priceText} tone="neutral" />
                  )}
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <ModalSheet
        visible={pending !== null}
        title={t('shop.confirmTitle')}
        onClose={() => setPending(null)}
      >
        {pending ? (
          <>
            <Text variant="body" color="textSecondary">
              {t('shop.confirmBody', {
                price: pending.priceText,
                name: pending.name,
              })}
            </Text>
            <View style={[styles.confirmRow, { gap: theme.spacing.xs }]}>
              <Button
                label={t('common.cancel')}
                variant="outline"
                onPress={() => setPending(null)}
                style={styles.confirmBtn}
              />
              <Button
                label={t('common.confirm')}
                variant="primary"
                loading={busy}
                onPress={() => {
                  void handleConfirmPurchase();
                }}
                style={styles.confirmBtn}
              />
            </View>
          </>
        ) : null}
      </ModalSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingBottom: 24,
  },
  tabRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumb: {
    width: 52,
    height: 52,
  },
  itemInfo: {
    flex: 1,
    gap: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmRow: {
    flexDirection: 'row',
  },
  confirmBtn: {
    flex: 1,
  },
});
