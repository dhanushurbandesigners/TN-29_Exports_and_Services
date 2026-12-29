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
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session';
import { AttendancePalette } from '@/constants/theme';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import { useAppStore } from '@/store/app-store';

const TAB_SYMBOLS = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  attendance: { ios: 'calendar', android: 'event_available', web: 'event_available' },
  tasks: { ios: 'checklist', android: 'task_alt', web: 'task_alt' },
  leave: { ios: 'airplane', android: 'beach_access', web: 'beach_access' },
  notifications: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
  queries: { ios: 'bubble.left.fill', android: 'chat', web: 'chat' },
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
  const notifications = useAppStore((state) => state.notifications);
  const { workspace } = useCurrentEmployeeWorkspace();

  const unreadCount = notifications.filter(
    (item) =>
      item.recipientRole === 'employee' &&
      item.recipientKey === (workspace?.employee.key ?? null) &&
      item.readAtISO === null,
  ).length;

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
        tabBarActiveTintColor: AttendancePalette.dark,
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
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.home} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Attendance',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.attendance} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.tasks} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="leave"
        options={{
          title: 'Leave',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.leave} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.notifications} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="tasks/queries"
        options={{
          title: 'Queries',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.queries} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.profile} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="home/announcements" options={{ href: null }} />
      <Tabs.Screen name="tasks/[taskId]" options={{ href: null }} />
      <Tabs.Screen name="tasks/queries/[taskId]" options={{ href: null }} />
      <Tabs.Screen name="attendance/calendar" options={{ href: null }} />
      <Tabs.Screen name="attendance/corrections" options={{ href: null }} />
      <Tabs.Screen name="attendance/day-details" options={{ href: null }} />
      <Tabs.Screen name="attendance/history" options={{ href: null }} />
      <Tabs.Screen name="attendance/summary" options={{ href: null }} />
      <Tabs.Screen name="leave/request" options={{ href: null }} />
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
    paddingTop: 6,
    paddingBottom: 6,
    paddingHorizontal: 6,
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    borderRadius: 20,
    backgroundColor: AttendancePalette.whiteSurface,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  tabIconPill: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconPillActive: {
    backgroundColor: AttendancePalette.primary,
  },
  tabLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
  },
});
