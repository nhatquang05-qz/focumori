import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { useAppTheme } from '@/theme';

export interface BottomTabItemProps {
  iconSource: ImageSourcePropType;
  focused: boolean;
}

export function BottomTabItem({ iconSource, focused }: BottomTabItemProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: focused ? theme.colors.leafSurface : 'transparent',
          borderRadius: theme.radii.full,
        },
      ]}
    >
      <Image
        source={iconSource}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
        style={[styles.icon, { opacity: focused ? 1 : 0.65 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 44,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 22,
    height: 22,
  },
});
