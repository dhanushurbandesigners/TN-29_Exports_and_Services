import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import { useEffect } from 'react';

import { SessionProvider } from '@/auth/session';
import { useAppStore } from '@/store/app-store';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    void useAppStore.persist.rehydrate();
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SessionProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </SessionProvider>
    </ThemeProvider>
  );
}
