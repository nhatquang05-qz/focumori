import { useMemo, useState } from 'react';
import { Image, StyleSheet, TextInput, View } from 'react-native';

import { gardenArt } from '@/assets/focumori';
import {
  GameButton,
  GameCurrencyHUD,
  GamePriceTag,
  GameScreen,
  IllustratedBadge,
  PaperPanel,
} from '@/components/game-ui';
import { mapErrorToFriendlyMessage, popupApi } from '@/components/popup';
import {
  AppHeader,
  CategoryTabs,
  StatusBadge,
  Text,
} from '@/components/ui';
import {
  FULL_PLANT_CATALOG_SPECS,
  GARDEN_EXPANSION_TIERS,
  GARDEN_ITEM_CATALOG_SPECS,
  getNextGardenExpansionTier,
} from '@/constants/balancing';
import { getBotanicalCategoryForPlant } from '@/constants/botanical-categories';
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
import { useTranslation, type TranslationKey } from '@/locales';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [busy, setBusy] = useState(false);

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

  const confirmPurchase = (params: {
    kind: 'plant' | 'item' | 'expansion';
    id: string;
    name: string;
    priceText: string;
    plantSlug?: string;
  }) => {
    if (busy) return;
    popupApi.confirm({
      title: t('shop.confirmTitle'),
      message: t('shop.confirmBody', {
        price: params.priceText,
        name: params.name,
      }),
      confirmLabel: t('common.confirm'),
      onConfirm: async () => {
        setBusy(true);
        try {
          if (params.kind === 'plant') {
            await unlockPlantSpecies(params.id);
            await Promise.all([reloadGarden(), reloadWallet()]);
            popupApi.celebrate({
              kind: 'plant_unlock',
              title: params.name,
              subtitle: t('shop.unlockSuccess', { name: params.name }),
              badgeText: t('common.unlocked'),
              imageSource: params.plantSlug
                ? getPlantPreviewImage(params.plantSlug)
                : undefined,
            });
          } else if (params.kind === 'item') {
            await purchaseGardenItem(params.id);
            await Promise.all([reloadInventory(), reloadWallet()]);
            popupApi.success(
              t('shop.purchaseSuccess', { name: params.name }),
            );
          } else {
            const result = await expandGarden();
            await Promise.all([reloadProfile(), reloadWallet()]);
            popupApi.success(
              t('garden.expandSuccess', { size: result.profile.gardenWidth }),
            );
          }
        } catch (error) {
          popupApi.error(mapErrorToFriendlyMessage(error, locale));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const query = searchQuery.trim().toLowerCase();

  const unlockablePlants = useMemo(
    () =>
      FULL_PLANT_CATALOG_SPECS.filter((p) => {
        if (p.isStarter) return false;
        if (!query) return true;
        return getLocalizedPlantName(p.slug, locale)
          .toLowerCase()
          .includes(query);
      }),
    [locale, query],
  );

  const decorations = useMemo(
    () =>
      GARDEN_ITEM_CATALOG_SPECS.filter((i) => {
        if (i.itemType !== 'decoration') return false;
        if (!query) return true;
        return getLocalizedItemName(i.id, locale).toLowerCase().includes(query);
      }),
    [locale, query],
  );

  const terrainItems = useMemo(
    () =>
      GARDEN_ITEM_CATALOG_SPECS.filter((i) => {
        if (i.itemType !== 'path' && i.itemType !== 'tile') return false;
        if (!query) return true;
        return getLocalizedItemName(i.id, locale).toLowerCase().includes(query);
      }),
    [locale, query],
  );

  return (
    <GameScreen
      scene="shop"
      contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}
    >
      <AppHeader
        title={t('shop.title')}
        showBack
        rightSlot={<GameCurrencyHUD />}
      />

      <View style={styles.shopBanner}>
        <Image
          source={gardenArt.ui_controls_awning}
          resizeMode="stretch"
          accessibilityIgnoresInvertColors
          style={styles.awningImage}
        />
        <View style={styles.signFrame}>
          <Image
            source={gardenArt.ui_controls_shop_sign}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            style={styles.signImage}
          />
          <Text variant="heading" color="textOnPrimary" style={styles.signTitle}>
            {t('shop.title')}
          </Text>
        </View>
      </View>

      <CategoryTabs
        scrollable
        tabs={[
          { value: 'plants', label: t('shop.tabPlants') },
          { value: 'decorations', label: t('shop.tabDecorations') },
          { value: 'terrain', label: t('shop.tabTerrain') },
          { value: 'expansion', label: t('shop.tabExpansion') },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab !== 'expansion' ? (
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('common.searchPlaceholder')}
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.searchInput,
            theme.typography.body,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
              borderRadius: theme.radii.md,
              paddingHorizontal: theme.spacing.sm,
            },
          ]}
        />
      ) : null}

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
            const botanicalCat = getBotanicalCategoryForPlant(plant.slug);

            return (
              <PaperPanel key={plant.id} padding="sm">
                <View style={styles.itemRow}>
                  <Image
                    source={getPlantPreviewImage(plant.slug)}
                    resizeMode="contain"
                    style={styles.thumb}
                  />
                  <View style={styles.itemInfo}>
                    <Text variant="bodyStrong">{name}</Text>
                    <View style={styles.metaRow}>
                      <IllustratedBadge
                        label={t(`botanical.${botanicalCat}` as TranslationKey)}
                        tone="leaf"
                      />
                      <StatusBadge
                        label={t('common.levelReq', {
                          level: plant.requiredLevel,
                        })}
                        tone={levelLocked ? 'warning' : 'neutral'}
                      />
                    </View>
                    <Text variant="caption" color="textSecondary" numberOfLines={2}>
                      {getLocalizedPlantDescription(plant.slug, locale)}
                    </Text>
                    {!isUnlocked ? (
                      <GamePriceTag
                        leaf={plant.unlockCostLeaf}
                        dew={plant.unlockCostDew}
                      />
                    ) : null}
                  </View>
                  {isUnlocked ? (
                    <StatusBadge
                      label={t('shop.alreadyUnlocked')}
                      tone="success"
                    />
                  ) : (
                    <GameButton
                      label={t('common.unlock')}
                      variant={levelLocked ? 'parchment' : 'primary'}
                      disabled={busy}
                      onPress={() =>
                        confirmPurchase({
                          kind: 'plant',
                          id: plant.id,
                          name,
                          priceText,
                          plantSlug: plant.slug,
                        })
                      }
                    />
                  )}
                </View>
              </PaperPanel>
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
              <PaperPanel key={item.id} padding="sm">
                <View style={styles.itemRow}>
                  <Image
                    source={getGardenItemImage(item.id)}
                    resizeMode="contain"
                    style={styles.thumb}
                  />
                  <View style={styles.itemInfo}>
                    <Text variant="bodyStrong">{name}</Text>
                    <View style={styles.metaRow}>
                      <IllustratedBadge
                        label={`${item.gridWidth}×${item.gridHeight}`}
                        tone="parchment"
                      />
                      <StatusBadge
                        label={t('common.levelReq', {
                          level: item.requiredLevel,
                        })}
                        tone={levelLocked ? 'warning' : 'neutral'}
                      />
                    </View>
                    <Text variant="caption" color="textSecondary" numberOfLines={2}>
                      {getLocalizedItemDescription(item.id, locale)}
                    </Text>
                    <GamePriceTag leaf={item.costLeaf} dew={item.costDew} />
                  </View>
                  <GameButton
                    label={t('common.buy')}
                    variant={levelLocked ? 'parchment' : 'primary'}
                    disabled={busy}
                    onPress={() =>
                      confirmPurchase({
                        kind: 'item',
                        id: item.id,
                        name,
                        priceText,
                      })
                    }
                  />
                </View>
              </PaperPanel>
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
              <PaperPanel key={tier.size} padding="md">
                <View style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text variant="heading">
                      {tier.size} × {tier.size}
                    </Text>
                    <Text variant="caption" color="textSecondary">
                      {t('common.levelReq', { level: tier.requiredLevel })}
                    </Text>
                    {!isOwned ? <GamePriceTag leaf={tier.costLeaf} /> : null}
                  </View>
                  {isOwned ? (
                    <StatusBadge label={t('common.unlocked')} tone="success" />
                  ) : isNext ? (
                    <GameButton
                      label={t('garden.expand')}
                      variant="primary"
                      disabled={busy}
                      onPress={() =>
                        confirmPurchase({
                          kind: 'expansion',
                          id: `tier-${tier.size}`,
                          name: `${tier.size} × ${tier.size}`,
                          priceText,
                        })
                      }
                    />
                  ) : (
                    <StatusBadge label={t('common.locked')} tone="neutral" />
                  )}
                </View>
              </PaperPanel>
            );
          })}
        </View>
      )}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingBottom: 24,
  },
  shopBanner: {
    width: '100%',
    alignItems: 'center',
  },
  awningImage: {
    width: '100%',
    height: 54,
  },
  signFrame: {
    width: 210,
    height: 72,
    marginTop: -12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  signImage: {
    position: 'absolute',
    width: 210,
    height: 72,
  },
  signTitle: {
    paddingTop: 4,
  },
  searchInput: {
    width: '100%',
    minHeight: 48,
    borderWidth: 1,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 60,
    height: 60,
  },
  itemInfo: {
    flex: 1,
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
});
