import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  Chip,
  CurrencyDisplay,
  EmptyState,
  ModalSheet,
  Screen,
  Text,
  Toast,
} from '@/components/ui';
import {
  GARDEN_ITEM_CATALOG_SPECS,
  getNextGardenExpansionTier,
} from '@/constants/balancing';
import {
  getGardenItemImage,
  getLocalizedItemName,
  getLocalizedPlantName,
  getPlantPreviewImage,
} from '@/features/collection/plant-assets';
import { useTranslation } from '@/locales';
import {
  selectGardenItems,
  selectInventoryItems,
  selectPlantCatalog,
  selectUserPlants,
  selectUserProfile,
  useGardenStore,
  useInventoryStore,
  useUserStore,
  useWalletStore,
} from '@/stores';
import { useAppTheme } from '@/theme';
import type { GardenItem } from '@/types';

import {
  expandGarden,
  movePlacedItemInGarden,
  placeOwnedItemInGarden,
  rotatePlacedItemInGarden,
  storePlacedItemToInventory,
} from './garden-engine-service';
import { IsometricGardenCanvas } from './isometric-garden-canvas';

type PendingPlacement =
  | {
      kind: 'plant';
      userPlantId: string;
      plantCatalogId: string;
      name: string;
      width: 1;
      height: 1;
    }
  | {
      kind: 'item';
      itemCatalogId: string;
      name: string;
      width: number;
      height: number;
    };

type InventoryTab = 'plants' | 'decorations' | 'terrain';

export function GardenScreenView() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();

  const profile = useUserStore(selectUserProfile);
  const reloadProfile = useUserStore((s) => s.reloadProfile);
  const reloadWallet = useWalletStore((s) => s.reloadWallet);
  const plantCatalog = useGardenStore(selectPlantCatalog);
  const userPlants = useGardenStore(selectUserPlants);
  const gardenItems = useGardenStore(selectGardenItems);
  const reloadGarden = useGardenStore((s) => s.reloadGarden);
  const inventoryItems = useInventoryStore(selectInventoryItems);
  const reloadInventory = useInventoryStore((s) => s.reloadInventory);

  const [isEditMode, setIsEditMode] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [expandOpen, setExpandOpen] = useState(false);
  const [invTab, setInvTab] = useState<InventoryTab>('plants');
  const [invSearch, setInvSearch] = useState('');
  const [pendingPlacement, setPendingPlacement] =
    useState<PendingPlacement | null>(null);
  const [selectedItem, setSelectedItem] = useState<GardenItem | null>(null);
  const [movingItem, setMovingItem] = useState<GardenItem | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error' | 'info';
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const gardenWidth = profile?.gardenWidth ?? 6;
  const gardenHeight = profile?.gardenHeight ?? 6;
  const nextExpansion = getNextGardenExpansionTier(gardenWidth);

  const placedPlantIdSet = useMemo(
    () =>
      new Set(
        gardenItems
          .map((g) => g.userPlantId)
          .filter((id): id is string => Boolean(id)),
      ),
    [gardenItems],
  );

  const availablePlants = useMemo(() => {
    const query = invSearch.trim().toLowerCase();
    return userPlants
      .filter((p) => !placedPlantIdSet.has(p.id))
      .map((p) => {
        const def = plantCatalog.find((c) => c.id === p.plantCatalogId);
        const name = getLocalizedPlantName(def?.slug ?? p.plantCatalogId, locale);
        return { plant: p, slug: def?.slug ?? 'clover', name };
      })
      .filter((entry) => !query || entry.name.toLowerCase().includes(query));
  }, [userPlants, placedPlantIdSet, plantCatalog, locale, invSearch]);

  const availableDecorAndTerrain = useMemo(() => {
    const query = invSearch.trim().toLowerCase();
    return inventoryItems
      .filter((inv) => inv.itemKind === 'item' && inv.quantity > 0)
      .map((inv) => {
        const spec = GARDEN_ITEM_CATALOG_SPECS.find(
          (s) => s.id === inv.referenceId,
        );
        const name = getLocalizedItemName(inv.referenceId, locale);
        const placedCount = gardenItems.filter(
          (g) => g.itemKind === 'item' && g.referenceId === inv.referenceId,
        ).length;
        return { inv, spec, name, placedCount };
      })
      .filter(({ spec, name }) => {
        if (!spec) return false;
        const matchesTab =
          invTab === 'terrain'
            ? spec.itemType === 'path' || spec.itemType === 'tile'
            : spec.itemType === 'decoration';
        return matchesTab && (!query || name.toLowerCase().includes(query));
      });
  }, [inventoryItems, gardenItems, invTab, locale, invSearch]);

  const syncGardenAndInventory = async () => {
    await Promise.all([reloadGarden(), reloadInventory()]);
  };

  const handleTapTile = async (gridX: number, gridY: number) => {
    if (!isEditMode || busy) return;

    if (movingItem) {
      setBusy(true);
      try {
        await movePlacedItemInGarden(movingItem.id, gridX, gridY);
        await syncGardenAndInventory();
        setMovingItem(null);
        setSelectedItem(null);
        setToast({ message: t('garden.movedSuccess'), tone: 'success' });
      } catch (error) {
        setToast({
          message: error instanceof Error ? error.message : 'Cannot move here.',
          tone: 'error',
        });
      } finally {
        setBusy(false);
      }
      return;
    }

    if (pendingPlacement) {
      setBusy(true);
      try {
        await placeOwnedItemInGarden(
          pendingPlacement.kind === 'plant'
            ? {
                itemKind: 'plant',
                referenceId: pendingPlacement.plantCatalogId,
                userPlantId: pendingPlacement.userPlantId,
                gridX,
                gridY,
              }
            : {
                itemKind: 'item',
                referenceId: pendingPlacement.itemCatalogId,
                gridX,
                gridY,
              },
        );
        await syncGardenAndInventory();
        setPendingPlacement(null);
        setToast({ message: t('garden.placedSuccess'), tone: 'success' });
      } catch (error) {
        setToast({
          message: error instanceof Error ? error.message : 'Cannot place here.',
          tone: 'error',
        });
      } finally {
        setBusy(false);
      }
    }
  };

  const handleSelectGardenItem = (item: GardenItem) => {
    if (!isEditMode) {
      setSelectedItem(item);
      return;
    }
    if (movingItem || pendingPlacement) return;
    setSelectedItem(item);
  };

  const handleRotateSelected = async () => {
    if (!selectedItem || busy) return;
    setBusy(true);
    try {
      const updated = await rotatePlacedItemInGarden(selectedItem.id);
      await reloadGarden();
      setSelectedItem(updated);
      setToast({ message: t('garden.rotatedSuccess'), tone: 'success' });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : 'Cannot rotate item.',
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleStoreSelected = async () => {
    if (!selectedItem || busy) return;
    setBusy(true);
    try {
      await storePlacedItemToInventory(selectedItem.id);
      await syncGardenAndInventory();
      setSelectedItem(null);
      setToast({ message: t('garden.storedSuccess'), tone: 'info' });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : 'Unable to store item.',
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleExpandGarden = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await expandGarden();
      await Promise.all([reloadProfile(), reloadWallet()]);
      setExpandOpen(false);
      setResetSignal((s) => s + 1);
      setToast({
        message: t('garden.expandSuccess', { size: result.profile.gardenWidth }),
        tone: 'success',
      });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : 'Cannot expand garden.',
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const selectedItemLabel = selectedItem
    ? selectedItem.itemKind === 'plant'
      ? getLocalizedPlantName(selectedItem.referenceId, locale)
      : getLocalizedItemName(selectedItem.referenceId, locale)
    : '';

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <AppHeader
        title={t('garden.title')}
        subtitle={t('garden.sizeLabel', {
          width: gardenWidth,
          height: gardenHeight,
        })}
        rightSlot={<CurrencyDisplay />}
      />

      {toast ? (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onDismiss={() => setToast(null)}
        />
      ) : null}

      <View style={[styles.modeRow, { gap: theme.spacing.xs }]}>
        <Chip
          label={isEditMode ? t('garden.doneEditing') : t('garden.editGarden')}
          selected={isEditMode}
          onPress={() => {
            setIsEditMode((prev) => !prev);
            setPendingPlacement(null);
            setMovingItem(null);
            setSelectedItem(null);
          }}
        />
        <Chip
          label={t('garden.resetCamera')}
          onPress={() => setResetSignal((s) => s + 1)}
        />
        {nextExpansion ? (
          <Chip
            label={`${t('garden.expand')} (${nextExpansion.size}×${nextExpansion.size})`}
            tone="primary"
            onPress={() => setExpandOpen(true)}
          />
        ) : null}
      </View>

      {isEditMode ? (
        <Card variant="muted" padding="sm">
          <View style={styles.editHintRow}>
            <Text variant="caption" color="textSecondary" style={styles.hintText}>
              {pendingPlacement
                ? t('garden.tapTileHint', { name: pendingPlacement.name })
                : movingItem
                  ? t('garden.moveHint', { name: selectedItemLabel })
                  : t('garden.selectItemHint')}
            </Text>
            {pendingPlacement || movingItem ? (
              <Button
                label={t('garden.cancelPlacement')}
                variant="ghost"
                onPress={() => {
                  setPendingPlacement(null);
                  setMovingItem(null);
                }}
              />
            ) : null}
          </View>
        </Card>
      ) : null}

      <IsometricGardenCanvas
        gardenWidth={gardenWidth}
        gardenHeight={gardenHeight}
        gardenItems={gardenItems}
        plantCatalog={plantCatalog}
        isEditMode={isEditMode}
        selectedGardenItemId={selectedItem?.id ?? null}
        pendingPlacementFootprint={
          pendingPlacement
            ? { width: pendingPlacement.width, height: pendingPlacement.height }
            : movingItem
              ? {
                  width: movingItem.footprintWidth,
                  height: movingItem.footprintHeight,
                }
              : null
        }
        onTapTile={(x, y) => {
          void handleTapTile(x, y);
        }}
        onSelectGardenItem={handleSelectGardenItem}
        resetSignal={resetSignal}
      />

      <View style={[styles.actionsRow, { gap: theme.spacing.xs }]}>
        <Button
          label={t('garden.inventory')}
          variant="primary"
          onPress={() => setInventoryOpen(true)}
          style={styles.actionButton}
        />
        <Button
          label={t('garden.shop')}
          variant="secondary"
          onPress={() => router.push('/shop')}
          style={styles.actionButton}
        />
      </View>

      {gardenItems.length === 0 ? (
        <Card variant="muted" style={{ gap: theme.spacing.xs }}>
          <Text variant="subheading">{t('garden.emptyTitle')}</Text>
          <Text variant="body" color="textSecondary">
            {t('garden.emptyBody')}
          </Text>
        </Card>
      ) : null}

      {/* Selected Placed Item Sheet */}
      <ModalSheet
        visible={selectedItem !== null && !movingItem}
        title={selectedItemLabel}
        onClose={() => setSelectedItem(null)}
      >
        {selectedItem ? (
          <View style={{ gap: theme.spacing.sm }}>
            <Text variant="caption" color="textSecondary">
              ({selectedItem.gridX}, {selectedItem.gridY}) ·{' '}
              {selectedItem.footprintWidth}×{selectedItem.footprintHeight}
            </Text>
            <View style={[styles.actionsRow, { gap: theme.spacing.xs }]}>
              <Button
                label={t('garden.moveAction')}
                variant="primary"
                onPress={() => {
                  setIsEditMode(true);
                  setMovingItem(selectedItem);
                }}
                style={styles.actionButton}
              />
              {selectedItem.isSymmetric ? (
                <Button
                  label={t('garden.rotateAction')}
                  variant="outline"
                  disabled={busy}
                  onPress={() => {
                    void handleRotateSelected();
                  }}
                  style={styles.actionButton}
                />
              ) : null}
              <Button
                label={t('garden.storeAction')}
                variant="secondary"
                disabled={busy}
                onPress={() => {
                  void handleStoreSelected();
                }}
                style={styles.actionButton}
              />
            </View>
          </View>
        ) : null}
      </ModalSheet>

      {/* Functional Inventory Sheet */}
      <ModalSheet
        visible={inventoryOpen}
        title={t('garden.inventoryTitle')}
        onClose={() => setInventoryOpen(false)}
      >
        <View style={[styles.modeRow, { gap: theme.spacing.xs }]}>
          <Chip
            label={t('garden.invTabPlants')}
            selected={invTab === 'plants'}
            onPress={() => setInvTab('plants')}
          />
          <Chip
            label={t('garden.invTabDecorations')}
            selected={invTab === 'decorations'}
            onPress={() => setInvTab('decorations')}
          />
          <Chip
            label={t('garden.invTabTerrain')}
            selected={invTab === 'terrain'}
            onPress={() => setInvTab('terrain')}
          />
        </View>

        <TextInput
          value={invSearch}
          onChangeText={setInvSearch}
          placeholder={t('common.searchPlaceholder')}
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.searchInput,
            theme.typography.caption,
            {
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface,
              color: theme.colors.textPrimary,
              borderRadius: theme.radii.md,
              paddingHorizontal: theme.spacing.sm,
            },
          ]}
        />

        <ScrollView style={styles.invScroll} showsVerticalScrollIndicator={false}>
          <View style={{ gap: theme.spacing.xs }}>
            {invTab === 'plants' ? (
              availablePlants.length === 0 ? (
                <EmptyState title={t('garden.emptyInventory')} />
              ) : (
                availablePlants.map(({ plant, slug, name }) => (
                  <Card key={plant.id} padding="sm">
                    <View style={styles.invRow}>
                      <Image
                        source={getPlantPreviewImage(slug)}
                        resizeMode="contain"
                        style={styles.invThumb}
                      />
                      <View style={styles.invInfo}>
                        <Text variant="bodyStrong">{name}</Text>
                        <Text variant="caption" color="textSecondary">
                          {new Date(plant.acquiredAt).toLocaleDateString()}
                        </Text>
                      </View>
                      <Button
                        label={t('garden.placeAction')}
                        variant="primary"
                        onPress={() => {
                          setIsEditMode(true);
                          setPendingPlacement({
                            kind: 'plant',
                            userPlantId: plant.id,
                            plantCatalogId: plant.plantCatalogId,
                            name,
                            width: 1,
                            height: 1,
                          });
                          setInventoryOpen(false);
                        }}
                      />
                    </View>
                  </Card>
                ))
              )
            ) : availableDecorAndTerrain.length === 0 ? (
              <EmptyState title={t('garden.emptyInventory')} />
            ) : (
              availableDecorAndTerrain.map(({ inv, spec, name, placedCount }) => (
                <Card key={inv.id} padding="sm">
                  <View style={styles.invRow}>
                    <Image
                      source={getGardenItemImage(inv.referenceId)}
                      resizeMode="contain"
                      style={styles.invThumb}
                    />
                    <View style={styles.invInfo}>
                      <Text variant="bodyStrong">{name}</Text>
                      <Text variant="caption" color="textSecondary">
                        {t('garden.availableCount', { count: inv.quantity })} ·{' '}
                        {t('garden.placedCount', { count: placedCount })}
                      </Text>
                    </View>
                    <Button
                      label={t('garden.placeAction')}
                      variant="primary"
                      onPress={() => {
                        setIsEditMode(true);
                        setPendingPlacement({
                          kind: 'item',
                          itemCatalogId: inv.referenceId,
                          name,
                          width: spec?.gridWidth ?? 1,
                          height: spec?.gridHeight ?? 1,
                        });
                        setInventoryOpen(false);
                      }}
                    />
                  </View>
                </Card>
              ))
            )}
          </View>
        </ScrollView>
      </ModalSheet>

      {/* Garden Expansion Modal */}
      <ModalSheet
        visible={expandOpen}
        title={t('garden.expandTitle')}
        onClose={() => setExpandOpen(false)}
      >
        {nextExpansion ? (
          <>
            <Text variant="body" color="textSecondary">
              {t('garden.expandBody', {
                size: nextExpansion.size,
                cost: nextExpansion.costLeaf,
                level: nextExpansion.requiredLevel,
              })}
            </Text>
            <Button
              label={t('common.confirm')}
              loading={busy}
              fullWidth
              onPress={() => {
                void handleExpandGarden();
              }}
            />
          </>
        ) : (
          <Text variant="body" color="textSecondary">
            {t('garden.expandMax')}
          </Text>
        )}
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
  modeRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  editHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hintText: {
    flex: 1,
  },
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionButton: {
    flexGrow: 1,
  },
  searchInput: {
    width: '100%',
    minHeight: 44,
    borderWidth: 1,
  },
  invScroll: {
    maxHeight: 320,
  },
  invRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  invThumb: {
    width: 44,
    height: 44,
  },
  invInfo: {
    flex: 1,
    gap: 2,
  },
});
