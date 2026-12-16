import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import {
  useAppTheme,
  type SemanticColors,
  type TypographyVariant,
} from '@/theme';

export type TextColorToken = keyof Pick<
  SemanticColors,
  | 'textPrimary'
  | 'textSecondary'
  | 'textMuted'
  | 'textInverse'
  | 'textOnPrimary'
  | 'textOnAccent'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
>;

export interface AppTextProps extends RNTextProps {
  variant?: TypographyVariant;
  color?: TextColorToken;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
}

export function Text({
  variant = 'body',
  color = 'textPrimary',
  align,
  style,
  ...rest
}: AppTextProps) {
  const theme = useAppTheme();

  return (
    <RNText
      style={[
        theme.typography[variant],
        { color: theme.colors[color] },
        align ? { textAlign: align } : undefined,
        style,
      ]}
      {...rest}
    />
  );
}
