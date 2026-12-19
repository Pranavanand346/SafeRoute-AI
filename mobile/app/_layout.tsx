import { Stack } from 'expo-router';
import { NavigationProvider } from '../context/NavigationContext';

export default function RootLayout() {
  return (
    <NavigationProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="login" />
        <Stack.Screen name="navigate" />
      </Stack>
    </NavigationProvider>
  );
}
