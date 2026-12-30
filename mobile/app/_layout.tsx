import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Anton_400Regular } from '@expo-google-fonts/anton';
import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { NavigationProvider } from '../context/NavigationContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded] = useFonts({
    Anton_400Regular,
    IBMPlexMono_500Medium,
    Manrope_500Medium,
    Manrope_700Bold,
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded]);

  if (!loaded) return null;

  return (
    <NavigationProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="login" />
        <Stack.Screen name="navigate" />
        <Stack.Screen name="my-reports" />
      </Stack>
    </NavigationProvider>
  );
}
