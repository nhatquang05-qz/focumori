import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import {
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { focumoriAssets, gardenArt } from '@/assets/focumori';
import {
  GameButton,
  GameCurrencyHUD,
  GameInventorySlot,
  GameScreen,
  PaperPanel,
} from '@/components/game-ui';
import { mapErrorToFriendlyMessage, popupApi } from '@/components/popup';
import {
  AppHeader,
  Button,
  CategoryTabs,
  EmptyState,
  ModalSheet,
  StatusBadge,
  Text,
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
import {
  IsometricGardenCanvas,
  type GardenPlacementPreview,
  type GardenZoomRequest,
} from './isometric-garden-canvas';
import {
  isFootprintPlacementValid,
  validateFootprintPlacement,
} from './isometric-math';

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

function findFirstValidSpot(
  footprintWidth: number,
  footprintHeight: number,
  gardenWidth: number,
  gardenHeight: number,
  gardenItems: readonly GardenItem[],
  ignoreGardenItemId?: string | null,
): { gridX: number; gridY: number } {
  for (let y = 0; y <= gardenHeight - footprintHeight; y += 1) {
    for (let x = 0; x <= gardenWidth - footprintWidth; x += 1) {
      if (
        isFootprintPlacementValid(
          x,
          y,
          footprintWidth,
          footprintHeight,
          gardenWidth,
          gardenHeight,
          gardenItems,
          ignoreGardenItemId,
        )
      ) {
        return { gridX: x, gridY: y };
      }
    }
  }
  return { gridX: 0, gridY: 0 };
}

export function GardenScreenView() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();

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
  const [zoomRequest, setZoomRequest] = useState<GardenZoomRequest | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [invTab, setInvTab] = useState<InventoryTab>('plants');
  const [invSearch, setInvSearch] = useState('');
  const [pendingPlacement, setPendingPlacement] =
    useState<PendingPlacement | null>(null);
  const [selectedItem, setSelectedItem] = useState<GardenItem | null>(null);
  const [movingItem, setMovingItem] = useState<GardenItem | null>(null);
  const [previewCoord, setPreviewCoord] = useState<{
    gridX: number;
    gridY: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const gardenWidth = profile?.gardenWidth ?? 6;
  const gardenHeight = profile?.gardenHeight ?? 6;
  const nextExpansion = getNextGardenExpansionTier(gardenWidth);
  const canvasHeight = Math.min(Math.max(Math.round(windowHeight * 0.5), 360), 480);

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

  const placementPreview: GardenPlacementPreview | null = useMemo(() => {
    if (!isEditMode || !previewCoord) return null;

    if (movingItem) {
      const valid = isFootprintPlacementValid(
        previewCoord.gridX,
        previewCoord.gridY,
        movingItem.footprintWidth,
        movingItem.footprintHeight,
        gardenWidth,
        gardenHeight,
        gardenItems,
        movingItem.id,
      );
      return {
        itemKind: movingItem.itemKind,
        referenceId: movingItem.referenceId,
        gridX: previewCoord.gridX,
        gridY: previewCoord.gridY,
        footprintWidth: movingItem.footprintWidth,
        footprintHeight: movingItem.footprintHeight,
        isValid: valid,
        ignoreGardenItemId: movingItem.id,
      };
    }

    if (pendingPlacement) {
      const valid = isFootprintPlacementValid(
        previewCoord.gridX,
        previewCoord.gridY,
        pendingPlacement.width,
        pendingPlacement.height,
        gardenWidth,
        gardenHeight,
        gardenItems,
      );
      return {
        itemKind: pendingPlacement.kind,
        referenceId:
          pendingPlacement.kind === 'plant'
            ? pendingPlacement.plantCatalogId
            : pendingPlacement.itemCatalogId,
        gridX: previewCoord.gridX,
        gridY: previewCoord.gridY,
        footprintWidth: pendingPlacement.width,
        footprintHeight: pendingPlacement.height,
        isValid: valid,
      };
    }

    return null;
  }, [
    isEditMode,
    previewCoord,
    movingItem,
    pendingPlacement,
    gardenWidth,
    gardenHeight,
    gardenItems,
  ]);

  const syncGardenAndInventory = async () => {
    await Promise.all([reloadGarden(), reloadInventory()]);
  };

  const cancelPreviewState = () => {
    setPendingPlacement(null);
    setMovingItem(null);
    setPreviewCoord(null);
  };

  // Android hardware Back cancels an active placement/move preview and keeps original coordinates.
  useEffect(() => {
    if (!pendingPlacement && !movingItem) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      cancelPreviewState();
      return true;
    });
    return () => sub.remove();
  }, [pendingPlacement, movingItem]);

  const previewBlockReason = useMemo(() => {
    if (!placementPreview) return 'ok' as const;
    return validateFootprintPlacement(
      placementPreview.gridX,
      placementPreview.gridY,
      placementPreview.footprintWidth,
      placementPreview.footprintHeight,
      gardenWidth,
      gardenHeight,
      gardenItems,
      placementPreview.ignoreGardenItemId,
    ).reason;
  }, [placementPreview, gardenWidth, gardenHeight, gardenItems]);

  // Tapping a tile updates only the transient preview coordinate; SQLite writes happen on Confirm.
  const handleTapTile = (gridX: number, gridY: number) => {
    if (!isEditMode || busy) return;
    if (movingItem || pendingPlacement) {
      setPreviewCoord({ gridX, gridY });
    }
  };

  const handleConfirmPreview = async () => {
    if (!placementPreview || !placementPreview.isValid || busy) return;
    setBusy(true);
    try {
      if (movingItem) {
        await movePlacedItemInGarden(
          movingItem.id,
          placementPreview.gridX,
          placementPreview.gridY,
        );
        await syncGardenAndInventory();
        cancelPreviewState();
        setSelectedItem(null);
        popupApi.success(t('garden.movedSuccess'));
      } else if (pendingPlacement) {
        await placeOwnedItemInGarden(
          pendingPlacement.kind === 'plant'
            ? {
                itemKind: 'plant',
                referenceId: pendingPlacement.plantCatalogId,
                userPlantId: pendingPlacement.userPlantId,
                gridX: placementPreview.gridX,
                gridY: placementPreview.gridY,
              }
            : {
                itemKind: 'item',
                referenceId: pendingPlacement.itemCatalogId,
                gridX: placementPreview.gridX,
                gridY: placementPreview.gridY,
              },
        );
        await syncGardenAndInventory();
        cancelPreviewState();
        popupApi.success(t('garden.placedSuccess'));
      }
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
    } finally {
      setBusy(false);
    }
  };

  const handleSelectGardenItem = (item: GardenItem) => {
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
      popupApi.success(t('garden.rotatedSuccess'));
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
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
      popupApi.info(t('garden.storedSuccess'));
    } catch (error) {
      popupApi.error(mapErrorToFriendlyMessage(error, locale));
    } finally {
      setBusy(false);
    }
  };

  const handlePromptExpand = () => {
    if (!nextExpansion || busy) return;
    popupApi.confirm({
      title: t('garden.expandTitle'),
      message: t('garden.expandBody', {
        size: nextExpansion.size,
        cost: nextExpansion.costLeaf,
        level: nextExpansion.requiredLevel,
      }),
      confirmLabel: t('common.confirm'),
      onConfirm: async () => {
        setBusy(true);
        try {
          const result = await expandGarden();
          await Promise.all([reloadProfile(), reloadWallet()]);
          setResetSignal((s) => s + 1);
          popupApi.success(
            t('garden.expandSuccess', { size: result.profile.gardenWidth }),
          );
        } catch (error) {
          popupApi.error(mapErrorToFriendlyMessage(error, locale));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const selectedItemLabel = selectedItem
    ? selectedItem.itemKind === 'plant'
      ? getLocalizedPlantName(selectedItem.referenceId, locale)
      : getLocalizedItemName(selectedItem.referenceId, locale)
    : '';

  const previewTargetName = pendingPlacement
    ? pendingPlacement.name
    : movingItem
      ? selectedItemLabel
      : '';

  return (
    <GameScreen
      scene="garden"
      contentContainerStyle={[styles.container, { gap: theme.spacing.sm }]}
    >
      <AppHeader
        title={t('garden.title')}
        subtitle={t('garden.sizeLabel', {
          width: gardenWidth,
          height: gardenHeight,
        })}
        rightSlot={<GameCurrencyHUD />}
      />

      {/* Hero Isometric Garden Viewport */}
      <View style={styles.viewportWrapper}>
        <IsometricGardenCanvas
          gardenWidth={gardenWidth}
          gardenHeight={gardenHeight}
          viewportHeight={canvasHeight}
          gardenItems={gardenItems}
          plantCatalog={plantCatalog}
          isEditMode={isEditMode}
          selectedGardenItemId={selectedItem?.id ?? null}
          placementPreview={placementPreview}
          onTapTile={handleTapTile}
          onSelectGardenItem={handleSelectGardenItem}
          resetSignal={resetSignal}
          zoomRequest={zoomRequest}
        />

        {/* Unobtrusive floating camera controls: +, -, Reset, Expand */}
        <View style={styles.floatingCameraRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zoom out"
            onPress={() =>
              setZoomRequest((prev) => ({
                id: (prev?.id ?? 0) + 1,
                factor: 0.82,
              }))
            }
            style={[
              styles.zoomBtn,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.borderStrong,
              },
            ]}
          >
            <Text variant="heading" color="textPrimary">
              −
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zoom in"
            onPress={() =>
              setZoomRequest((prev) => ({
                id: (prev?.id ?? 0) + 1,
                factor: 1.22,
              }))
            }
            style={[
              styles.zoomBtn,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.borderStrong,
              },
            ]}
          >
            <Text variant="heading" color="textPrimary">
              +
            </Text>
          </Pressable>
          <Button
            label={t('garden.resetCamera')}
            variant="secondary"
            onPress={() => setResetSignal((s) => s + 1)}
            style={styles.floatingBtn}
          />
          {nextExpansion ? (
            <Button
              label={`${t('garden.expand')} ${nextExpansion.size}×${nextExpansion.size}`}
              variant="outline"
              onPress={handlePromptExpand}
              style={[
                styles.floatingBtn,
                { backgroundColor: theme.colors.surfaceElevated },
              ]}
            />
          ) : null}
        </View>
      </View>

      {/* Preview-Confirm Action Bar (during placement or move) */}
      {isEditMode && placementPreview ? (
        <PaperPanel padding="sm" style={{ gap: theme.spacing.xs }}>
          <View style={styles.previewHeaderRow}>
            <Text variant="caption" color="textSecondary" style={styles.hintText}>
              {t('garden.previewHint', { name: previewTargetName })}
            </Text>
            <StatusBadge
              label={
                placementPreview.isValid
                  ? t('garden.validPosition')
                  : previewBlockReason === 'out_of_bounds'
                    ? t('garden.invalidPosition')
                    : t('garden.invalidPosition')
              }
              tone={placementPreview.isValid ? 'success' : 'error'}
            />
          </View>
          <View style={[styles.actionsRow, { gap: theme.spacing.xs }]}>
            <GameButton
              label={t('common.cancel')}
              variant="parchment"
              disabled={busy}
              onPress={cancelPreviewState}
              style={styles.actionButton}
            />
            <GameButton
              label={
                movingItem ? t('garden.confirmMove') : t('garden.confirmPlace')
              }
              variant="primary"
              disabled={!placementPreview.isValid || busy}
              loading={busy}
              onPress={() => {
                void handleConfirmPreview();
              }}
              style={styles.actionButton}
            />
          </View>
        </PaperPanel>
      ) : isEditMode ? (
        <PaperPanel padding="sm">
          <Text variant="caption" color="textSecondary">
            {t('garden.selectItemHint')}
          </Text>
        </PaperPanel>
      ) : null}

      {/* Organized Garden Toolbar with Icons & Labels */}
      <View style={[styles.toolbarRow, { gap: theme.spacing.xs }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isEditMode ? t('garden.doneEditing') : t('garden.editGarden')
          }
          onPress={() => {
            setIsEditMode((prev) => !prev);
            cancelPreviewState();
            setSelectedItem(null);
          }}
          style={({ pressed }) => [
            styles.toolbarItem,
            {
              backgroundColor: isEditMode
                ? theme.colors.primary
                : theme.colors.surface,
              borderColor: isEditMode
                ? theme.colors.primary
                : theme.colors.border,
              borderRadius: theme.radii.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Image
            source={focumoriAssets.ui_icons_garden}
            resizeMode="contain"
            style={styles.toolbarIcon}
          />
          <Text
            variant="label"
            color={isEditMode ? 'textOnPrimary' : 'textPrimary'}
            numberOfLines={1}
          >
            {isEditMode ? t('garden.doneEditing') : t('garden.editGarden')}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('garden.inventory')}
          onPress={() => setInventoryOpen(true)}
          style={({ pressed }) => [
            styles.toolbarItem,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Image
            source={focumoriAssets.ui_icons_inventory}
            resizeMode="contain"
            style={styles.toolbarIcon}
          />
          <Text variant="label" color="textPrimary" numberOfLines={1}>
            {t('garden.inventory')}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('garden.shop')}
          onPress={() => router.push('/shop')}
          style={({ pressed }) => [
            styles.toolbarItem,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Image
            source={gardenArt.ui_icons_shop}
            resizeMode="contain"
            style={styles.toolbarIcon}
          />
          <Text variant="label" color="textPrimary" numberOfLines={1}>
            {t('garden.shop')}
          </Text>
        </Pressable>
      </View>

      {gardenItems.length === 0 ? (
        <PaperPanel padding="sm" style={{ gap: theme.spacing.xxs }}>
          <Text variant="bodyStrong">{t('garden.emptyTitle')}</Text>
          <Text variant="caption" color="textSecondary">
            {t('garden.emptyBody')}
          </Text>
        </PaperPanel>
      ) : null}

      {/* Selected Placed Item Sheet (no raw grid coordinates exposed) */}
      <ModalSheet
        visible={selectedItem !== null && !movingItem}
        title={selectedItemLabel}
        onClose={() => setSelectedItem(null)}
      >
        {selectedItem ? (
          <View style={{ gap: theme.spacing.sm }}>
            <StatusBadge
              label={`${selectedItem.footprintWidth} × ${selectedItem.footprintHeight}`}
              tone="neutral"
            />
            <View style={[styles.actionsRow, { gap: theme.spacing.xs }]}>
              <Button
                label={t('garden.moveAction')}
                variant="primary"
                onPress={() => {
                  setIsEditMode(true);
                  setMovingItem(selectedItem);
                  setPreviewCoord({
                    gridX: selectedItem.gridX,
                    gridY: selectedItem.gridY,
                  });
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

      {/* Functional Inventory Sheet with CategoryTabs */}
      <ModalSheet
        visible={inventoryOpen}
        title={t('garden.inventoryTitle')}
        onClose={() => setInventoryOpen(false)}
      >
        <CategoryTabs
          tabs={[
            { value: 'plants', label: t('garden.invTabPlants') },
            { value: 'decorations', label: t('garden.invTabDecorations') },
            { value: 'terrain', label: t('garden.invTabTerrain') },
          ]}
          value={invTab}
          onChange={setInvTab}
        />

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
                  <PaperPanel key={plant.id} padding="sm">
                    <View style={styles.invRow}>
                      <GameInventorySlot
                        imageSource={getPlantPreviewImage(slug)}
                        label={name}
                        onPress={() => {
                          setIsEditMode(true);
                          setMovingItem(null);
                          setSelectedItem(null);
                          setPendingPlacement({
                            kind: 'plant',
                            userPlantId: plant.id,
                            plantCatalogId: plant.plantCatalogId,
                            name,
                            width: 1,
                            height: 1,
                          });
                          setPreviewCoord(
                            findFirstValidSpot(
                              1,
                              1,
                              gardenWidth,
                              gardenHeight,
                              gardenItems,
                            ),
                          );
                          setInventoryOpen(false);
                        }}
                      />
                      <View style={styles.invInfo}>
                        <Text variant="bodyStrong">{name}</Text>
                        <Text variant="caption" color="textSecondary">
                          {new Date(plant.acquiredAt).toLocaleDateString()}
                        </Text>
                      </View>
                      <GameButton
                        label={t('garden.placeAction')}
                        variant="primary"
                        onPress={() => {
                          setIsEditMode(true);
                          setMovingItem(null);
                          setSelectedItem(null);
                          setPendingPlacement({
                            kind: 'plant',
                            userPlantId: plant.id,
                            plantCatalogId: plant.plantCatalogId,
                            name,
                            width: 1,
                            height: 1,
                          });
                          setPreviewCoord(
                            findFirstValidSpot(
                              1,
                              1,
                              gardenWidth,
                              gardenHeight,
                              gardenItems,
                            ),
                          );
                          setInventoryOpen(false);
                        }}
                      />
                    </View>
                  </PaperPanel>
                ))
              )
            ) : availableDecorAndTerrain.length === 0 ? (
              <EmptyState title={t('garden.emptyInventory')} />
            ) : (
              availableDecorAndTerrain.map(({ inv, spec, name, placedCount }) => (
                <PaperPanel key={inv.id} padding="sm">
                  <View style={styles.invRow}>
                    <GameInventorySlot
                      imageSource={getGardenItemImage(inv.referenceId)}
                      label={name}
                      quantity={inv.quantity}
                      onPress={() => {
                        const w = spec?.gridWidth ?? 1;
                        const h = spec?.gridHeight ?? 1;
                        setIsEditMode(true);
                        setMovingItem(null);
                        setSelectedItem(null);
                        setPendingPlacement({
                          kind: 'item',
                          itemCatalogId: inv.referenceId,
                          name,
                          width: w,
                          height: h,
                        });
                        setPreviewCoord(
                          findFirstValidSpot(
                            w,
                            h,
                            gardenWidth,
                            gardenHeight,
                            gardenItems,
                          ),
                        );
                        setInventoryOpen(false);
                      }}
                    />
                    <View style={styles.invInfo}>
                      <Text variant="bodyStrong">{name}</Text>
                      <Text variant="caption" color="textSecondary">
                        {t('garden.availableCount', { count: inv.quantity })} ·{' '}
                        {t('garden.placedCount', { count: placedCount })}
                      </Text>
                    </View>
                    <GameButton
                      label={t('garden.placeAction')}
                      variant="primary"
                      onPress={() => {
                        const w = spec?.gridWidth ?? 1;
                        const h = spec?.gridHeight ?? 1;
                        setIsEditMode(true);
                        setMovingItem(null);
                        setSelectedItem(null);
                        setPendingPlacement({
                          kind: 'item',
                          itemCatalogId: inv.referenceId,
                          name,
                          width: w,
                          height: h,
                        });
                        setPreviewCoord(
                          findFirstValidSpot(
                            w,
                            h,
                            gardenWidth,
                            gardenHeight,
                            gardenItems,
                          ),
                        );
                        setInventoryOpen(false);
                      }}
                    />
                  </View>
                </PaperPanel>
              ))
            )}
          </View>
        </ScrollView>
      </ModalSheet>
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
  viewportWrapper: {
    width: '100%',
    position: 'relative',
  },
  floatingCameraRow: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  zoomBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBtn: {
    minHeight: 38,
    paddingHorizontal: 10,
  },
  previewHeaderRow: {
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
  toolbarRow: {
    width: '100%',
    flexDirection: 'row',
  },
  toolbarItem: {
    flex: 1,
    minHeight: 56,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    gap: 4,
  },
  toolbarIcon: {
    width: 22,
    height: 22,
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
