import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { focumoriAssets } from '@/assets/focumori';
import { BottomTabItem } from '@/components/navigation/bottom-tab-item';
import { ActiveSessionBanner } from '@/features/focus/active-session-banner';
import { useTranslation } from '@/locales';
import { useAppTheme } from '@/theme';

export default function TabsLayout() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ActiveSessionBanner />
      <Tabs
      screenOptions={{
        headerShown: false,
        lazy: true,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: theme.colors.surfaceElevated,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          height: 62 + bottomPadding,
          paddingTop: 6,
          paddingBottom: bottomPadding,
        },
        tabBarItemStyle: {
          minHeight: 48,
        },
      }}
    >
      <Tabs.Screen
        name="focus"
        options={{
          title: t('tabs.focus'),
          tabBarAccessibilityLabel: t('tabs.focus'),
          tabBarIcon: ({ focused }) => (
            <BottomTabItem
              iconSource={focumoriAssets.ui_icons_timer}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="garden"
        options={{
          title: t('tabs.garden'),
          tabBarAccessibilityLabel: t('tabs.garden'),
          tabBarIcon: ({ focused }) => (
            <BottomTabItem
              iconSource={focumoriAssets.ui_icons_garden}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="collection"
        options={{
          title: t('tabs.collection'),
          tabBarAccessibilityLabel: t('tabs.collection'),
          tabBarIcon: ({ focused }) => (
            <BottomTabItem
              iconSource={focumoriAssets.ui_icons_collection}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="statistics"
        options={{
          title: t('tabs.statistics'),
          tabBarAccessibilityLabel: t('tabs.statistics'),
          tabBarIcon: ({ focused }) => (
            <BottomTabItem
              iconSource={focumoriAssets.ui_icons_stats}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarAccessibilityLabel: t('tabs.profile'),
          tabBarIcon: ({ focused }) => (
            <BottomTabItem
              iconSource={focumoriAssets.ui_icons_home}
              focused={focused}
            />
          ),
        }}
      />
    </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
