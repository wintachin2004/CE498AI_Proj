
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
} from 'expo-router';

import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider } from '@/contexts/auth-context';

import NotificationBanner from '@/components/notifications/NotificationBanner';
import { useAccidentNotifications } from '@/hooks/useAccidentNotifications';
import { mapNotificationToAccident } from '@/services/notifications/notificationMapper';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const { lastNotification } = useAccidentNotifications();

  const accident = mapNotificationToAccident(
    lastNotification?.request.content.data
  );

  return (
    <AuthProvider>
      <ThemeProvider
        value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}
      >
        <AnimatedSplashOverlay />

        {accident && (
          <NotificationBanner
            key={lastNotification?.request.identifier}
            accident={accident}
          />
        )}

        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="report" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </ThemeProvider>
    </AuthProvider>
  );
}
