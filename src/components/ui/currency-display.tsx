import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { selectDewBalance, selectLeafBalance, useWalletStore } from '@/stores';
import { useAppTheme } from '@/theme';

import { WalletBadge } from './wallet-badge';

export interface CurrencyDisplayProps {
  leaf?: number;
  dew?: number;
  style?: StyleProp<ViewStyle>;
}

export function CurrencyDisplay({ leaf, dew, style }: CurrencyDisplayProps) {
  const theme = useAppTheme();
  const storeLeaf = useWalletStore(selectLeafBalance);
  const storeDew = useWalletStore(selectDewBalance);

  return (
    <View style={[styles.row, { gap: theme.spacing.xs }, style]}>
      <WalletBadge currency="leaf" amount={leaf ?? storeLeaf} />
      <WalletBadge currency="dew" amount={dew ?? storeDew} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
