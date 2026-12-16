import { useState, type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { useAppTheme } from '@/theme';

export type NineSlicePanelVariant = 'paper' | 'wood' | 'botanical';

export interface NineSlicePanelProps {
  variant?: NineSlicePanelVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * Asset-driven SVG nine-slice panel replacing generic rounded white cards.
 * Renders cozy hand-painted parchment paper, carved oak wood, or botanical
 * sage frames with soft brown ink outlines and corner ornaments without
 * stretching decorative corners.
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
  const [size, setSize] = useState({ width: 0, height: 0 });

  const pad =
    padding === 'none'
      ? 0
      : padding === 'sm'
        ? 12
        : padding === 'lg'
          ? 20
          : 16;

  const colors = (() => {
    if (variant === 'wood') {
      return isDark
        ? {
            fill: '#6E492D',
            bevelTop: '#8C603E',
            bevelBottom: '#4E311C',
            stroke: '#331E10',
            innerLine: 'rgba(248, 245, 233, 0.16)',
            peg: '#D9B17A',
          }
        : {
            fill: '#C8925C',
            bevelTop: '#DDA975',
            bevelBottom: '#9D6A3B',
            stroke: '#5E3C22',
            innerLine: 'rgba(255, 248, 232, 0.35)',
            peg: '#7B4E2B',
          };
    }

    if (variant === 'botanical') {
      return isDark
        ? {
            fill: '#233F32',
            bevelTop: '#2E5241',
            bevelBottom: '#192E24',
            stroke: selected ? '#F4D58D' : '#588263',
            innerLine: 'rgba(168, 195, 160, 0.25)',
            peg: '#8ED19E',
          }
        : {
            fill: '#EAF2E0',
            bevelTop: '#F5FAF0',
            bevelBottom: '#D4E4C4',
            stroke: selected ? '#355E3B' : '#749B68',
            innerLine: 'rgba(53, 94, 59, 0.18)',
            peg: '#6E9B5D',
          };
    }

    // Default: warm cozy parchment paper
    return isDark
      ? {
          fill: '#24394B',
          bevelTop: '#2D465C',
          bevelBottom: '#1A2B39',
          stroke: selected ? '#F4D58D' : '#5E4B3C',
          innerLine: 'rgba(248, 245, 233, 0.14)',
          peg: '#8BA888',
        }
      : {
          fill: '#FCF7E8',
          bevelTop: '#FFFDF5',
          bevelBottom: '#EDE2C6',
          stroke: selected ? '#355E3B' : '#8C6B4F',
          innerLine: 'rgba(140, 107, 79, 0.22)',
          peg: '#7FA66D',
        };
  })();

  const w = Math.max(24, size.width);
  const h = Math.max(24, size.height);
  const r = Math.min(18, Math.floor(Math.min(w, h) / 3));

  return (
    <View
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        const nextH = Math.round(e.nativeEvent.layout.height);
        if (nextW !== size.width || nextH !== size.height) {
          setSize({ width: nextW, height: nextH });
        }
      }}
      style={[styles.wrapper, { padding: pad }, style]}
    >
      {size.width > 0 && size.height > 0 ? (
        <Svg
          width={w}
          height={h}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          {/* Base shadow drop */}
          <Rect
            x={1.5}
            y={3}
            width={w - 3}
            height={h - 3}
            rx={r}
            fill={colors.bevelBottom}
          />
          {/* Main illustrated surface */}
          <Rect
            x={1.5}
            y={1.5}
            width={w - 3}
            height={h - 5}
            rx={r}
            fill={colors.fill}
            stroke={colors.stroke}
            strokeWidth={selected ? 2.4 : 1.8}
          />
          {/* Soft top inner highlight */}
          <Line
            x1={r}
            y1={4.5}
            x2={w - r}
            y2={4.5}
            stroke={colors.bevelTop}
            strokeWidth={2}
            strokeLinecap="round"
          />
          {/* Subtle inner parchment/wood seam */}
          {h > 44 ? (
            <Rect
              x={6}
              y={6}
              width={w - 12}
              height={h - 14}
              rx={Math.max(4, r - 4)}
              fill="none"
              stroke={colors.innerLine}
              strokeWidth={1}
              strokeDasharray={variant === 'paper' ? '4 4' : undefined}
            />
          ) : null}

          {/* Decorative corner pegs (wood) or tiny botanical leaf accents (paper/botanical) */}
          {variant === 'wood' && w > 80 && h > 40 ? (
            <>
              <Circle cx={12} cy={12} r={2.4} fill={colors.peg} />
              <Circle cx={w - 12} cy={12} r={2.4} fill={colors.peg} />
              <Circle cx={12} cy={h - 14} r={2.4} fill={colors.peg} />
              <Circle cx={w - 12} cy={h - 14} r={2.4} fill={colors.peg} />
            </>
          ) : variant === 'botanical' && w > 80 && h > 48 ? (
            <>
              <Path
                d={`M10 14 Q16 8 22 14 Q16 18 10 14 Z`}
                fill={colors.peg}
                opacity={0.75}
              />
              <Path
                d={`M${w - 22} 14 Q${w - 16} 8 ${w - 10} 14 Q${w - 16} 18 ${w - 22} 14 Z`}
                fill={colors.peg}
                opacity={0.75}
              />
            </>
          ) : null}
        </Svg>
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
  return <NineSlicePanel variant="botanical" {...props} />;
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    position: 'relative',
  },
  content: {
    width: '100%',
  },
});
