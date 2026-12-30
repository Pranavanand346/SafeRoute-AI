import { Tabs } from 'expo-router';
import { BrandColors, Fonts } from '../../constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: BrandColors.background,
          borderTopWidth: 1.5,
          borderTopColor: BrandColors.ink,
          height: 56,
          paddingBottom: 6,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontFamily: Fonts.mono,
          fontSize: 10,
          textTransform: 'uppercase',
        },
        tabBarActiveTintColor: BrandColors.primary,
        tabBarInactiveTintColor: BrandColors.ink,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'MAP' }} />
      <Tabs.Screen name="plan" options={{ title: 'PLAN' }} />
      <Tabs.Screen name="report" options={{ title: 'REPORT' }} />
      <Tabs.Screen name="history" options={{ title: 'MY REPORTS' }} />
      <Tabs.Screen name="profile" options={{ title: 'PROFILE' }} />
      <Tabs.Screen name="vehicles" options={{ href: null }} />
      <Tabs.Screen name="stops" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
