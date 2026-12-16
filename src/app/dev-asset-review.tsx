import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  AppState,
  Image,
  StyleSheet,
  View,
  type AppStateStatus,
  type ImageSourcePropType,
} from 'react-native';

import { focumoriAssets } from '@/assets/focumori';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Screen,
  Text,
  WalletBadge,
} from '@/components/ui';
import { getLocalizedPlantName } from '@/features/collection/plant-assets';
import { useTranslation, type TranslationKey } from '@/locales';
import { useAppTheme } from '@/theme';

type SequenceId = 'walk' | 'water' | 'read' | 'celebrate';

interface SequenceConfig {
  id: SequenceId;
  labelKey: TranslationKey;
  frames: readonly [
    ImageSourcePropType,
    ImageSourcePropType,
    ImageSourcePropType,
    ImageSourcePropType,
  ];
}

const MASCOT_SEQUENCES: readonly SequenceConfig[] = [
  {
    id: 'walk',
    labelKey: 'assetReview.sequenceWalk',
    frames: [
      focumoriAssets.mascot_animations_walk_01,
      focumoriAssets.mascot_animations_walk_02,
      focumoriAssets.mascot_animations_walk_03,
      focumoriAssets.mascot_animations_walk_04,
    ],
  },
  {
    id: 'water',
    labelKey: 'assetReview.sequenceWater',
    frames: [
      focumoriAssets.mascot_animations_water_01,
      focumoriAssets.mascot_animations_water_02,
      focumoriAssets.mascot_animations_water_03,
      focumoriAssets.mascot_animations_water_04,
    ],
  },
  {
    id: 'read',
    labelKey: 'assetReview.sequenceRead',
    frames: [
      focumoriAssets.mascot_animations_read_01,
      focumoriAssets.mascot_animations_read_02,
      focumoriAssets.mascot_animations_read_03,
      focumoriAssets.mascot_animations_read_04,
    ],
  },
  {
    id: 'celebrate',
    labelKey: 'assetReview.sequenceCelebrate',
    frames: [
      focumoriAssets.mascot_animations_celebrate_01,
      focumoriAssets.mascot_animations_celebrate_02,
      focumoriAssets.mascot_animations_celebrate_03,
      focumoriAssets.mascot_animations_celebrate_04,
    ],
  },
];

const STARTER_PLANTS: readonly {
  id: string;
  stages: readonly { labelKey: TranslationKey; source: ImageSourcePropType }[];
}[] = [
  {
    id: 'clover',
    stages: [
      {
        labelKey: 'plants.stages.seedling',
        source: focumoriAssets.plants_clover_1_seedling,
      },
      {
        labelKey: 'plants.stages.sprout',
        source: focumoriAssets.plants_clover_2_sprout,
      },
      {
        labelKey: 'plants.stages.young',
        source: focumoriAssets.plants_clover_3_young,
      },
      {
        labelKey: 'plants.stages.mature',
        source: focumoriAssets.plants_clover_4_mature,
      },
    ],
  },
  {
    id: 'sunflower',
    stages: [
      {
        labelKey: 'plants.stages.seedling',
        source: focumoriAssets.plants_sunflower_1_seedling,
      },
      {
        labelKey: 'plants.stages.sprout',
        source: focumoriAssets.plants_sunflower_2_sprout,
      },
      {
        labelKey: 'plants.stages.young',
        source: focumoriAssets.plants_sunflower_3_young,
      },
      {
        labelKey: 'plants.stages.mature',
        source: focumoriAssets.plants_sunflower_4_mature,
      },
    ],
  },
  {
    id: 'daisy',
    stages: [
      {
        labelKey: 'plants.stages.seedling',
        source: focumoriAssets.plants_daisy_1_seedling,
      },
      {
        labelKey: 'plants.stages.sprout',
        source: focumoriAssets.plants_daisy_2_sprout,
      },
      {
        labelKey: 'plants.stages.young',
        source: focumoriAssets.plants_daisy_3_young,
      },
      {
        labelKey: 'plants.stages.mature',
        source: focumoriAssets.plants_daisy_4_mature,
      },
    ],
  },
];

const GARDEN_TILES: readonly {
  id: string;
  labelKey: TranslationKey;
  source: ImageSourcePropType;
}[] = [
  {
    id: 'grass',
    labelKey: 'assetReview.tileGrass',
    source: focumoriAssets.garden_tiles_grass,
  },
  {
    id: 'soil',
    labelKey: 'assetReview.tileSoil',
    source: focumoriAssets.garden_tiles_soil,
  },
  {
    id: 'stone',
    labelKey: 'assetReview.tileStone',
    source: focumoriAssets.garden_tiles_stone,
  },
  {
    id: 'water',
    labelKey: 'assetReview.tileWater',
    source: focumoriAssets.garden_tiles_water,
  },
];

export default function DevAssetReviewScreen() {
  const theme = useAppTheme();
  const { locale, t } = useTranslation();

  const [selectedSequenceId, setSelectedSequenceId] =
    useState<SequenceId>('walk');
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAppActive, setIsAppActive] = useState(
    AppState.currentState === 'active',
  );

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const active = nextState === 'active';
        setIsAppActive(active);
        if (!active) {
          setIsPlaying(false);
        }
      },
    );
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!__DEV__ || !isPlaying || !isAppActive) {
      return;
    }

    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % 4);
    }, 280);

    return () => {
      clearInterval(timer);
    };
  }, [isPlaying, isAppActive]);

  if (!__DEV__) {
    return (
      <Screen>
        <EmptyState
          title={t('assetReview.title')}
          description={t('assetReview.unavailableInProd')}
          actionLabel={t('common.back')}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const activeSequence =
    MASCOT_SEQUENCES.find((seq) => seq.id === selectedSequenceId) ??
    MASCOT_SEQUENCES[0];

  return (
    <Screen contentContainerStyle={[styles.container, { gap: theme.spacing.md }]}>
      <View style={[styles.header, { gap: theme.spacing.xs }]}>
        <View style={styles.headerTopRow}>
          <Button
            label={t('common.back')}
            variant="outline"
            onPress={() => router.back()}
          />
          <Chip label={t('common.provisionalBadge')} tone="warning" />
        </View>
        <Text variant="title">{t('assetReview.title')}</Text>
        <Text variant="caption" color="textSecondary">
          {t('assetReview.subtitle')}
        </Text>
      </View>

      <Card variant="muted" style={{ gap: theme.spacing.sm }}>
        <Text variant="heading">{t('assetReview.sectionBranding')}</Text>
        <View style={styles.logoFrame}>
          <Image
            source={focumoriAssets.branding_logo_horizontal}
            resizeMode="contain"
            accessibilityLabel={t('app.logoAlt')}
            style={styles.previewLogo}
          />
        </View>
        <View style={[styles.currencyRow, { gap: theme.spacing.sm }]}>
          <WalletBadge currency="leaf" amount={100} />
          <WalletBadge currency="dew" amount={25} />
        </View>
      </Card>

      <Card style={{ gap: theme.spacing.sm }}>
        <Text variant="heading">{t('assetReview.sectionMascotPoses')}</Text>
        <View style={[styles.poseGrid, { gap: theme.spacing.sm }]}>
          <View
            style={[
              styles.poseBox,
              {
                backgroundColor: theme.colors.surfaceMuted,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            <Image
              source={focumoriAssets.mascot_idle}
              resizeMode="contain"
              accessibilityLabel={t('assetReview.poseIdle')}
              style={styles.poseImage}
            />
            <Text variant="caption" color="textSecondary">
              {t('assetReview.poseIdle')}
            </Text>
          </View>
          <View
            style={[
              styles.poseBox,
              {
                backgroundColor: theme.colors.surfaceMuted,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            <Image
              source={focumoriAssets.mascot_focus}
              resizeMode="contain"
              accessibilityLabel={t('assetReview.poseFocus')}
              style={styles.poseImage}
            />
            <Text variant="caption" color="textSecondary">
              {t('assetReview.poseFocus')}
            </Text>
          </View>
        </View>
      </Card>

      <Card style={{ gap: theme.spacing.sm }}>
        <Text variant="heading">{t('assetReview.sectionSequences')}</Text>
        <View style={[styles.chipRow, { gap: theme.spacing.xs }]}>
          {MASCOT_SEQUENCES.map((seq) => (
            <Chip
              key={seq.id}
              label={t(seq.labelKey)}
              selected={seq.id === selectedSequenceId}
              onPress={() => {
                setSelectedSequenceId(seq.id);
                setFrameIndex(0);
              }}
            />
          ))}
        </View>

        <View
          style={[
            styles.sequenceStage,
            {
              backgroundColor: theme.colors.surfaceMuted,
              borderRadius: theme.radii.md,
            },
          ]}
        >
          <View style={styles.sequenceFrameStack}>
            {activeSequence.frames.map((frameSource, idx) => (
              <Image
                key={`${activeSequence.id}-${idx}`}
                source={frameSource}
                resizeMode="contain"
                fadeDuration={0}
                style={[
                  styles.sequenceFrameImage,
                  { opacity: idx === frameIndex ? 1 : 0 },
                ]}
              />
            ))}
          </View>
          <Text variant="mono" color="textSecondary">
            {t('assetReview.frameIndicator', {
              current: frameIndex + 1,
              total: activeSequence.frames.length,
            })}
          </Text>
        </View>

        <View style={[styles.sequenceControls, { gap: theme.spacing.xs }]}>
          <Button
            label={isPlaying ? t('assetReview.pause') : t('assetReview.play')}
            variant="primary"
            onPress={() => setIsPlaying((prev) => !prev)}
            style={styles.controlButton}
          />
          <Button
            label={t('assetReview.stepFrame')}
            variant="outline"
            onPress={() => {
              setIsPlaying(false);
              setFrameIndex((prev) => (prev + 1) % 4);
            }}
            style={styles.controlButton}
          />
        </View>
      </Card>

      <Card style={{ gap: theme.spacing.md }}>
        <Text variant="heading">{t('assetReview.sectionStarterPlants')}</Text>
        {STARTER_PLANTS.map((plant) => (
          <View key={plant.id} style={{ gap: theme.spacing.xs }}>
            <Text variant="bodyStrong">
              {getLocalizedPlantName(plant.id, locale)}
            </Text>
            <View style={[styles.stageRow, { gap: theme.spacing.xs }]}>
              {plant.stages.map((stage) => (
                <View
                  key={stage.labelKey}
                  style={[
                    styles.stageCell,
                    {
                      backgroundColor: theme.colors.surfaceMuted,
                      borderRadius: theme.radii.sm,
                    },
                  ]}
                >
                  <Image
                    source={stage.source}
                    resizeMode="contain"
                    accessibilityLabel={`${getLocalizedPlantName(plant.id, locale)} — ${t(stage.labelKey)}`}
                    style={styles.stageImage}
                  />
                  <Text variant="caption" color="textSecondary" align="center">
                    {t(stage.labelKey)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </Card>

      <Card style={{ gap: theme.spacing.sm }}>
        <Text variant="heading">{t('assetReview.sectionTiles')}</Text>
        <View style={[styles.stageRow, { gap: theme.spacing.xs }]}>
          {GARDEN_TILES.map((tile) => (
            <View
              key={tile.id}
              style={[
                styles.stageCell,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderRadius: theme.radii.sm,
                },
              ]}
            >
              <Image
                source={tile.source}
                resizeMode="contain"
                accessibilityLabel={t(tile.labelKey)}
                style={styles.tileImage}
              />
              <Text variant="caption" color="textSecondary" align="center">
                {t(tile.labelKey)}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <Text variant="caption" color="textMuted" align="center">
        {t('assetReview.provisionalNotice')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingBottom: 32,
  },
  header: {
    width: '100%',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  logoFrame: {
    width: '100%',
    alignItems: 'center',
  },
  previewLogo: {
    width: '100%',
    maxWidth: 280,
    aspectRatio: 2,
  },
  currencyRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  poseGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  poseBox: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  poseImage: {
    width: 112,
    height: 112,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  sequenceStage: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
  },
  sequenceFrameStack: {
    width: 140,
    height: 140,
    position: 'relative',
  },
  sequenceFrameImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 140,
    height: 140,
  },
  sequenceControls: {
    flexDirection: 'row',
  },
  controlButton: {
    flex: 1,
  },
  stageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stageCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 4,
  },
  stageImage: {
    width: 56,
    height: 56,
  },
  tileImage: {
    width: 56,
    height: 56,
  },
});
