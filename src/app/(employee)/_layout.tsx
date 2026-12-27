import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { Redirect, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session';
import { AttendancePalette } from '@/constants/theme';

const TAB_SYMBOLS = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  attendance: { ios: 'calendar', android: 'event_available', web: 'event_available' },
  tasks: { ios: 'checklist', android: 'task_alt', web: 'task_alt' },
  leave: { ios: 'airplane', android: 'beach_access', web: 'beach_access' },
  profile: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
} as const;

export default function EmployeeLayout() {
  const { session } = useSession();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontError) {
      console.error('Unable to load the Inter font family for employee screens.', fontError);
    }
  }, [fontError]);

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }
  if (session.role !== 'employee') {
    return <Redirect href="/admin/dashboard" />;
  }

  if (!fontsLoaded && !fontError) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator color={AttendancePalette.deepTeal} />
        <Text style={styles.loadingText}>Preparing your workspace…</Text>
      </SafeAreaView>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: AttendancePalette.primary,
        tabBarInactiveTintColor: AttendancePalette.secondaryText,
        tabBarHideOnKeyboard: true,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        sceneStyle: { backgroundColor: AttendancePalette.ivory },
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.home} tintColor={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Attendance',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.attendance} tintColor={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.tasks} tintColor={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="leave"
        options={{
          title: 'Leave',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.leave} tintColor={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.profile} tintColor={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen name="dashboard" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: AttendancePalette.ivory,
  },
  loadingText: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  tabBar: {
    height: 74,
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 8,
    marginHorizontal: 0,
    marginBottom: 0,
    paddingTop: 8,
    paddingBottom: 7,
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    borderRadius: 26,
    backgroundColor: AttendancePalette.whiteSurface,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8,
  },
  tabLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
  },
});
