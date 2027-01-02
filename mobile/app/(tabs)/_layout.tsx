import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandColors, Fonts } from '../../constants/theme';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: BrandColors.background,
          borderTopWidth: 1.5,
          borderTopColor: BrandColors.ink,
          height: 60 + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
          elevation: 0,
        },
        tabBarItemStyle: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
        },
        tabBarLabelStyle: {
          fontFamily: Fonts.mono,
          fontSize: 10,
          textTransform: 'uppercase',
          marginTop: 2,
        },
        tabBarActiveTintColor: BrandColors.primary,
        tabBarInactiveTintColor: BrandColors.ink,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'MAP',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'map' : 'map-outline'} size={20} color={typeof color === 'string' ? color : BrandColors.ink} />
          ),
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{
          title: 'PLAN',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'navigate' : 'navigate-outline'} size={20} color={typeof color === 'string' ? color : BrandColors.ink} />
          ),
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: 'REPORT',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'warning' : 'warning-outline'} size={20} color={typeof color === 'string' ? color : BrandColors.ink} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'MY REPORTS',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'list' : 'list-outline'} size={20} color={typeof color === 'string' ? color : BrandColors.ink} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'PROFILE',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={20} color={typeof color === 'string' ? color : BrandColors.ink} />
          ),
        }}
      />
      <Tabs.Screen name="vehicles" options={{ href: null }} />
      <Tabs.Screen name="stops" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
