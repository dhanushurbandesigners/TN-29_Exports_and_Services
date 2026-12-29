import { Redirect, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { ThemeColors } from '@/constants/theme';
import { useSession } from '@/auth/session';
import { useAppStore } from '@/store/app-store';

const TAB_SYMBOLS = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  employees: { ios: 'person.2.fill', android: 'groups', web: 'groups' },
  attendance: { ios: 'calendar', android: 'event_available', web: 'event_available' },
  tasks: { ios: 'checklist', android: 'task_alt', web: 'task_alt' },
  reviews: { ios: 'tray.full.fill', android: 'fact_check', web: 'fact_check' },
  alerts: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
  queries: { ios: 'bubble.left.fill', android: 'chat', web: 'chat' },
} as const;

export default function AdminLayout() {
  const { session } = useSession();
  const unreadAlerts = useAppStore((state) =>
    state.notifications.filter(
      (item) => item.recipientRole === 'admin' && item.readAtISO === null,
    ).length,
  );

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }
  if (session.role !== 'admin') {
    return <Redirect href="/(employee)/home" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ThemeColors.charcoal,
        tabBarInactiveTintColor: ThemeColors.secondaryText,
        tabBarHideOnKeyboard: true,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}>
      <Tabs.Screen
        name="dashboard"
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
        name="employees"
        options={{
          title: 'Employees',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.employees} tintColor={color} size={20} />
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
        name="assign-work"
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
        name="review-submissions"
        options={{
          title: 'Reviews',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.reviews} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.alerts} tintColor={color} size={20} />
              {unreadAlerts > 0 ? (
                <View style={styles.tabBadge}>
                  <Text style={styles.tabBadgeText}>
                    {unreadAlerts > 9 ? '9+' : String(unreadAlerts)}
                  </Text>
                </View>
              ) : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen name="assign-work/form" options={{ href: null }} />
      <Tabs.Screen name="assign-work/[taskId]" options={{ href: null }} />
      <Tabs.Screen name="assign-work/[taskId]/review" options={{ href: null }} />
      <Tabs.Screen name="attendance/[employeeKey]" options={{ href: null }} />
      <Tabs.Screen name="employees/form" options={{ href: null }} />
      <Tabs.Screen name="employees/[employeeKey]" options={{ href: null }} />
      <Tabs.Screen
        name="queries"
        options={{
          title: 'Queries',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
              <SymbolView name={TAB_SYMBOLS.queries} tintColor={color} size={20} />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="queries/[queryId]" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 70,
    paddingTop: 6,
    paddingBottom: 8,
    borderTopColor: ThemeColors.border,
    backgroundColor: ThemeColors.card,
  },
  tabIconPill: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabIconPillActive: {
    backgroundColor: ThemeColors.lime,
  },
  tabBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ThemeColors.lime,
    borderWidth: 2,
    borderColor: ThemeColors.card,
  },
  tabBadgeText: {
    color: ThemeColors.onPrimary,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 12,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});