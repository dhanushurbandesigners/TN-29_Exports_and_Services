import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session';
import { AttendancePalette } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

const LOGO = require('../../../assets/images/tn29-logo.png');

const ACTIONS = [
  {
    title: 'Employees',
    description: 'View employee records',
    route: '/admin/employees',
    icon: { ios: 'person.2.fill', android: 'groups', web: 'groups' },
  },
  {
    title: 'Attendance',
    description: 'Review attendance',
    route: '/admin/attendance',
    icon: { ios: 'calendar', android: 'event_available', web: 'event_available' },
  },
  {
    title: 'Assign Work',
    description: 'Manage assignments',
    route: '/admin/assign-work/form',
    icon: { ios: 'square.and.pencil', android: 'assignment', web: 'assignment' },
  },
  {
    title: 'Review Submissions',
    description: 'Check submitted work',
    route: '/admin/review-submissions',
    icon: { ios: 'tray.full.fill', android: 'fact_check', web: 'fact_check' },
  },
] as const;

function getLocalDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatSyncTime(value: string | null): string {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Time unavailable';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function AdminDashboard() {
  const { signOut } = useSession();
  const employees = useAppStore((state) => state.employees);
  const attendanceRecords = useAppStore((state) => state.attendanceRecords);
  const holidays = useAppStore((state) => state.holidays);
  const tasks = useAppStore((state) => state.tasks);
  const biometricDevices = useAppStore((state) => state.biometricDevices);
  const metrics = useMemo(() => {
    const todayKey = getLocalDateKey(new Date());
    const activeEmployees = employees.filter((employee) => employee.isActive);
    const activeEmployeeKeys = new Set(activeEmployees.map((employee) => employee.key));
    const todayRecords = attendanceRecords.filter(
      (record) =>
        record.date === todayKey && activeEmployeeKeys.has(record.employeeKey),
    );
    const pendingSubmissions = tasks.filter((task) => task.status === 'Submitted').length;
    const overdueTasks = tasks.filter(
      (task) =>
        task.dueDateISO < todayKey &&
        task.status !== 'Completed' &&
        task.status !== 'Submitted',
    ).length;
    const holiday = holidays.find((item) => item.date === todayKey);
    const activeDevices = biometricDevices.filter((device) =>
      activeEmployeeKeys.has(device.employeeKey),
    );
    const onlineDevices = activeDevices.filter((device) => device.status === 'Online').length;
    const offlineDevices = activeDevices.filter((device) => device.status === 'Offline').length;
    const unreportedDevices = activeDevices.filter(
      (device) => device.status === 'Unknown',
    ).length;
    const deviceStatus = [
      onlineDevices ? `${onlineDevices} online` : '',
      offlineDevices ? `${offlineDevices} offline` : '',
      unreportedDevices ? `${unreportedDevices} not reported` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    const lastSyncedAt = activeDevices.reduce<string | null>((latest, device) => {
      if (!device.lastSyncedAt) return latest;
      if (!latest || Date.parse(device.lastSyncedAt) > Date.parse(latest)) {
        return device.lastSyncedAt;
      }
      return latest;
    }, null);

    return {
      totalEmployees: activeEmployees.length,
      present: todayRecords.filter((record) => record.status === 'Present').length,
      absent: todayRecords.filter((record) => record.status === 'Absent').length,
      late: todayRecords.filter((record) => record.status === 'Late').length,
      pendingSubmissions,
      overdueTasks,
      todayKey,
      holidayName: holiday?.name ?? null,
      deviceStatus: deviceStatus || 'No device records',
      lastSyncedAt,
    };
  }, [attendanceRecords, biometricDevices, employees, holidays, tasks]);

  function signOutAdmin() {
    signOut();
    router.replace('/(auth)/login');
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image
              source={LOGO}
              resizeMode="contain"
              accessibilityLabel="TN29 Exports and Services logo"
              style={styles.logo}
            />
            <View>
              <Text style={styles.brandTitle}>Admin</Text>
              <Text style={styles.brandSubtitle}>Operations overview</Text>
            </View>
          </View>
          <Pressable
            onPress={signOutAdmin}
            style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
            accessibilityRole="button">
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>

        <View style={styles.dateCard}>
          <Text style={styles.dateLabel}>TODAY</Text>
          <Text style={styles.dateValue}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
          {metrics.holidayName ? (
            <Text style={styles.holidayText}>{metrics.holidayName}</Text>
          ) : null}
        </View>

        <View style={styles.metricsGrid}>
          <MetricCard label="Total employees" value={metrics.totalEmployees} tone="primary" />
          <MetricCard label="Present today" value={metrics.present} tone="present" />
          <MetricCard label="Absent today" value={metrics.absent} tone="absent" />
          <MetricCard label="Late today" value={metrics.late} tone="late" />
          <MetricCard
            label="Pending submission approvals"
            value={metrics.pendingSubmissions}
            tone="primary"
          />
          <MetricCard label="Overdue tasks" value={metrics.overdueTasks} tone="late" />
        </View>

        <View style={styles.deviceCard}>
          <View style={styles.deviceIcon}>
            <Text style={styles.deviceIconText}>BIO</Text>
          </View>
          <View style={styles.deviceCopy}>
            <Text style={styles.deviceTitle}>Biometric device</Text>
            <Text style={styles.deviceStatus}>{metrics.deviceStatus}</Text>
            <Text style={styles.deviceSync}>
              Last sync: {formatSyncTime(metrics.lastSyncedAt)}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Quick access</Text>
        <View style={styles.actionsGrid}>
          {ACTIONS.map((action) => (
            <Pressable
              key={action.title}
              onPress={() => router.push(action.route)}
              style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={action.title}>
              <View style={styles.actionIcon}>
                <SymbolView
                  name={action.icon}
                  tintColor={AttendancePalette.primary}
                  size={19}
                />
              </View>
              <View style={styles.actionCopy}>
                <Text style={styles.actionTitle}>{action.title}</Text>
                <Text style={styles.actionDescription}>{action.description}</Text>
              </View>
              <Text style={styles.actionArrow}>›</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MetricCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'primary' | 'present' | 'absent' | 'late';
}) {
  const color = {
    primary: AttendancePalette.primary,
    present: AttendancePalette.present,
    absent: AttendancePalette.absent,
    late: AttendancePalette.late,
  }[tone];

  return (
    <View style={styles.metricCard}>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 100,
  },
  header: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 46,
    height: 46,
  },
  brandTitle: {
    color: AttendancePalette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  brandSubtitle: {
    marginTop: 2,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  logoutButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  logoutText: {
    color: AttendancePalette.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  dateCard: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 18,
    backgroundColor: AttendancePalette.primary,
  },
  dateLabel: {
    color: AttendancePalette.tint,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  dateValue: {
    marginTop: 5,
    color: AttendancePalette.card,
    fontSize: 19,
    fontWeight: '700',
  },
  holidayText: {
    marginTop: 4,
    color: AttendancePalette.tint,
    fontSize: 13,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  metricCard: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 145,
    minHeight: 100,
    justifyContent: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  metricValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  metricLabel: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 18,
  },
  deviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
    padding: 15,
    borderRadius: 16,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  deviceIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: AttendancePalette.tint,
  },
  deviceIconText: {
    color: AttendancePalette.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  deviceCopy: {
    flex: 1,
  },
  deviceTitle: {
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  deviceStatus: {
    marginTop: 3,
    color: AttendancePalette.late,
    fontSize: 13,
    fontWeight: '600',
  },
  deviceSync: {
    marginTop: 3,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  sectionTitle: {
    marginBottom: 10,
    color: AttendancePalette.text,
    fontSize: 19,
    fontWeight: '700',
  },
  actionsGrid: {
    gap: 10,
  },
  actionCard: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 13,
    borderRadius: 15,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  actionIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: AttendancePalette.tint,
  },
  actionCopy: {
    flex: 1,
  },
  actionTitle: {
    color: AttendancePalette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  actionDescription: {
    marginTop: 2,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  actionArrow: {
    color: AttendancePalette.secondaryText,
    fontSize: 24,
  },
  pressed: {
    opacity: 0.82,
  },
});
