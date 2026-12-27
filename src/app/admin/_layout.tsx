import { Redirect, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StyleSheet } from 'react-native';

import { AttendancePalette } from '@/constants/theme';
import { useSession } from '@/auth/session';

const TAB_SYMBOLS = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  employees: { ios: 'person.2.fill', android: 'groups', web: 'groups' },
  attendance: { ios: 'calendar', android: 'event_available', web: 'event_available' },
  tasks: { ios: 'checklist', android: 'task_alt', web: 'task_alt' },
  reviews: { ios: 'tray.full.fill', android: 'fact_check', web: 'fact_check' },
} as const;

export default function AdminLayout() {
  const { session } = useSession();

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }
  if (session.role !== 'admin') {
    return <Redirect href="/(employee)/dashboard" />;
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
      }}>
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.home} tintColor={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="employees"
        options={{
          title: 'Employees',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.employees} tintColor={color} size={22} />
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
        name="assign-work"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.tasks} tintColor={color} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="review-submissions"
        options={{
          title: 'Reviews',
          tabBarIcon: ({ color }) => (
            <SymbolView name={TAB_SYMBOLS.reviews} tintColor={color} size={22} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 68,
    paddingTop: 7,
    paddingBottom: 8,
    borderTopColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.card,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
});