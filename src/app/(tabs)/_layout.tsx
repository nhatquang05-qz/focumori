import { router, Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { gardenArt } from '@/assets/focumori';
import { GameTabBar } from '@/components/game-ui';
import { ActiveSessionBanner } from '@/features/focus/active-session-banner';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

const TAB_ICON_MAP = {
  focus: gardenArt.ui_icons_timer,
  garden: gardenArt.ui_icons_garden,
  collection: gardenArt.ui_icons_collection,
  statistics: gardenArt.ui_icons_stats,
  profile: gardenArt.ui_icons_profile,
} as const;

export default function TabsLayout() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ActiveSessionBanner />
      <Tabs
        screenOptions={{
          headerShown: false,
          lazy: true,
        }}
        tabBar={({ state, descriptors }) => (
          <GameTabBar
            tabs={state.routes.map((route, index) => {
              const { options } = descriptors[route.key];
              const label =
                typeof options.title === 'string' ? options.title : route.name;
              const focused = state.index === index;
              const iconKey = route.name as keyof typeof TAB_ICON_MAP;
              const iconSource =
                TAB_ICON_MAP[iconKey] ?? gardenArt.ui_icons_garden;

              return {
                key: route.key,
                label,
                iconSource,
                focused,
                onPress: () => {
                  if (!focused) {
                    router.navigate(`/(tabs)/${iconKey}`);
                  }
                },
              };
            })}
          />
        )}
      >
        <Tabs.Screen name="focus" options={{ title: t('tabs.focus') }} />
        <Tabs.Screen name="garden" options={{ title: t('tabs.garden') }} />
        <Tabs.Screen name="collection" options={{ title: t('tabs.collection') }} />
        <Tabs.Screen name="statistics" options={{ title: t('tabs.statistics') }} />
        <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
