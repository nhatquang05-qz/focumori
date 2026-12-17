import type { ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { gardenArt } from '@/assets/focumori';
import { useAppTheme } from '@/theme';

export type NineSlicePanelVariant = 'paper' | 'wood' | 'botanical' | 'floral' | 'notebook';

export interface NineSlicePanelProps {
  variant?: NineSlicePanelVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

const PANEL_ASSET_MAP = {
  paper: {
    source: gardenArt.ui_controls_paper,
    capInsets: { top: 48, right: 48, bottom: 48, left: 48 },
  },
  wood: {
    source: gardenArt.ui_controls_wood,
    capInsets: { top: 24, right: 32, bottom: 24, left: 32 },
  },
  botanical: {
    source: gardenArt.ui_controls_floral,
    capInsets: { top: 56, right: 56, bottom: 56, left: 56 },
  },
  floral: {
    source: gardenArt.ui_controls_floral,
    capInsets: { top: 56, right: 56, bottom: 56, left: 56 },
  },
  notebook: {
    source: gardenArt.ui_controls_notebook,
    capInsets: { top: 56, right: 56, bottom: 56, left: 56 },
  },
} as const;

/**
 * Nine-slice illustrated panel backed by Focumori artboard PNG skins
 * (paper, wood, floral, notebook) preserving corner details via capInsets.
 */
export function NineSlicePanel({
  variant = 'paper',
  padding = 'md',
  selected = false,
  style,
  children,
}: NineSlicePanelProps) {
  const theme = useAppTheme();
  const isDark = theme.mode === 'dark';
  const skin = PANEL_ASSET_MAP[variant];

  const pad =
    padding === 'none'
      ? 0
      : padding === 'sm'
        ? 14
        : padding === 'lg'
          ? 24
          : 18;

  return (
    <View
      style={[
        styles.wrapper,
        {
          padding: pad,
          borderRadius: 18,
          borderWidth: selected ? 2 : 0,
          borderColor: selected ? theme.colors.primary : 'transparent',
        },
        style,
      ]}
    >
      <Image
        source={skin.source}
        capInsets={skin.capInsets}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
        style={[
          styles.skinImage,
          { opacity: isDark ? 0.92 : 1 },
        ]}
      />
      {isDark && variant !== 'wood' ? (
        <View pointerEvents="none" style={styles.darkOverlay} />
      ) : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

export function PaperPanel(props: Omit<NineSlicePanelProps, 'variant'>) {
  return <NineSlicePanel variant="paper" {...props} />;
}

export function WoodenPanel(props: Omit<NineSlicePanelProps, 'variant'>) {
  return <NineSlicePanel variant="wood" {...props} />;
}

export function BotanicalFrame(props: Omit<NineSlicePanelProps, 'variant'>) {
  return <NineSlicePanel variant="floral" {...props} />;
}

export function NotebookPanel(props: Omit<NineSlicePanelProps, 'variant'>) {
  return <NineSlicePanel variant="notebook" {...props} />;
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  skinImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  darkOverlay: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderRadius: 14,
    backgroundColor: 'rgba(20, 36, 51, 0.68)',
  },
  content: {
    width: '100%',
  },
});
