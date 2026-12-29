import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session';
import { MotionPressable } from '@/components/employee/employee-home-ui';
import { ThemeColors } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';
import { resolveAttendanceDay } from '@/utils/attendance-view';

const LOGO_IMAGE = require('../../../assets/images/tn29-logo.png');
const ADMIN_HEADER_IMAGE = require('../../../assets/images/admin.jpg');

function getLocalDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning, Admin';
  if (hour < 17) return 'Good afternoon, Admin';
  return 'Good evening, Admin';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0] ?? '?').slice(0, 2).toUpperCase();
}

function formatSyncTime(value: string | null): string {
  if (!value) return 'not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'unavailable';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getStatusDotColor(status: string): string {
  switch (status) {
    case 'Present':
      return ThemeColors.present;
    case 'Late':
      return ThemeColors.late;
    case 'Absent':
      return ThemeColors.absent;
    case 'Leave':
      return ThemeColors.leave;
    default:
      return ThemeColors.holiday;
  }
}

export default function AdminDashboard() {
  const { signOut } = useSession();
  const employees = useAppStore((state) => state.employees);
  const attendanceRecords = useAppStore((state) => state.attendanceRecords);
  const holidays = useAppStore((state) => state.holidays);
  const tasks = useAppStore((state) => state.tasks);
  const leaveRequests = useAppStore((state) => state.leaveRequests);
  const correctionRequests = useAppStore((state) => state.correctionRequests);
  const biometricDevices = useAppStore((state) => state.biometricDevices);
  const notifications = useAppStore((state) => state.notifications);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((item) => item.recipientRole === 'admin' && item.readAtISO === null).length,
    [notifications],
  );

  const now = useMemo(() => new Date(), []);

  const data = useMemo(() => {
    const todayKey = getLocalDateKey(now);
    const dayOfWeek = now.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const holiday = holidays.find((item) => item.date === todayKey) ?? null;
    const isOfficeOff = isWeekend || holiday !== null;

    const activeEmployees = employees.filter((employee) => employee.isActive);
    const employeeNameByKey = new Map(
      employees.map((employee) => [employee.key, employee.name]),
    );
    const activeEmployeeKeys = new Set(activeEmployees.map((employee) => employee.key));

    const teamToday = activeEmployees.map((employee) => {
      const resolved = resolveAttendanceDay({
        employeeKey: employee.key,
        dateKey: todayKey,
        dayOfWeek,
        todayKey,
        attendanceRecords,
        holidays,
        leaveRequests,
      });
      return {
        employee,
        status: resolved.status,
      };
    });

    const presentCount = teamToday.filter(
      (item) => item.status === 'Present' || item.status === 'Late',
    ).length;
    const lateCount = teamToday.filter((item) => item.status === 'Late').length;
    const absentCount = teamToday.filter((item) => item.status === 'Absent').length;
    const leaveCount = teamToday.filter((item) => item.status === 'Leave').length;

    const statusSummaryParts = [
      lateCount ? `${lateCount} late` : '',
      absentCount ? `${absentCount} absent` : '',
      leaveCount ? `${leaveCount} on leave` : '',
    ].filter(Boolean);
    const statusSummary =
      statusSummaryParts.length > 0
        ? statusSummaryParts.join(' · ')
        : presentCount > 0
          ? 'Everyone is on time'
          : 'No punches yet today';

    const attentionItems = [
      ...tasks
        .filter((task) => task.status === 'Submitted')
        .map((task) => ({
          id: `sub-${task.id}`,
          personName: employeeNameByKey.get(task.employeeKey) ?? 'Employee',
          detail: `Submission · ${task.title}`,
          route: {
            pathname: '/admin/assign-work/[taskId]/review',
            params: { taskId: task.id },
          } as const,
        })),
      ...leaveRequests
        .filter((request) => request.status === 'Pending')
        .map((request) => ({
          id: `leave-${request.id}`,
          personName: employeeNameByKey.get(request.employeeKey) ?? 'Employee',
          detail: `${request.type} · ${request.startDate}`,
          route: '/admin/review-submissions' as const,
        })),
      ...correctionRequests
        .filter((request) => request.status === 'Pending')
        .map((request) => ({
          id: `corr-${request.id}`,
          personName: employeeNameByKey.get(request.employeeKey) ?? 'Employee',
          detail: `${request.punchType} · ${request.date}`,
          route: '/admin/review-submissions' as const,
        })),
    ];

    const activeDevices = biometricDevices.filter((device) =>
      activeEmployeeKeys.has(device.employeeKey),
    );
    const onlineDevices = activeDevices.filter((device) => device.status === 'Online').length;
    const offlineDevices = activeDevices.filter((device) => device.status === 'Offline').length;
    const unreportedDevices = activeDevices.filter(
      (device) => device.status === 'Unknown',
    ).length;
    const deviceStatus =
      [
        onlineDevices ? `${onlineDevices} online` : '',
        offlineDevices ? `${offlineDevices} offline` : '',
        unreportedDevices ? `${unreportedDevices} unreported` : '',
      ]
        .filter(Boolean)
        .join(', ') || 'no device records';

    const lastSyncedAt = activeDevices.reduce<string | null>((latest, device) => {
      if (!device.lastSyncedAt) return latest;
      if (!latest || Date.parse(device.lastSyncedAt) > Date.parse(latest)) {
        return device.lastSyncedAt;
      }
      return latest;
    }, null);

    return {
      isOfficeOff,
      holidayName: holiday?.name ?? null,
      totalEmployees: activeEmployees.length,
      presentCount,
      teamToday,
      statusSummary,
      attentionItems,
      deviceStatus,
      lastSyncedAt,
    };
  }, [
    attendanceRecords,
    biometricDevices,
    correctionRequests,
    employees,
    holidays,
    leaveRequests,
    now,
    tasks,
  ]);

  function signOutAdmin() {
    signOut();
    router.replace('/(auth)/login');
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="dark" backgroundColor={ThemeColors.background} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <ImageBackground
          source={ADMIN_HEADER_IMAGE}
          resizeMode="cover"
          style={styles.headerBanner}>
          <View style={styles.headerOverlay} />

            <View style={styles.headerTopBar}>
              <View style={styles.logoBadge}>
                <Image
                  source={LOGO_IMAGE}
                  resizeMode="contain"
                  accessibilityLabel="TN29 Exports and Services logo"
                  style={styles.logo}
                />
              </View>
              <View style={styles.headerActions}>
                <Pressable
                  onPress={() => router.push({ pathname: '/admin/notifications' })}
                  style={styles.notificationBellButton}
                  accessibilityRole="button"
                  accessibilityLabel="Notifications">
                  <SymbolView
                    name={{ ios: 'bell.fill', android: 'notifications', web: 'notifications' }}
                    tintColor={ThemeColors.charcoal}
                    size={20}
                  />
                  {unreadNotificationCount > 0 ? (
                    <View style={styles.bellBadge}>
                      <Text style={styles.bellBadgeText}>{unreadNotificationCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
                <MotionPressable
                  onPress={signOutAdmin}
                  accessibilityRole="button"
                  accessibilityLabel="Log out"
                  style={styles.logoutButton}>
                  <Text style={styles.logoutText}>Log out</Text>
                </MotionPressable>
              </View>
            </View>

          <View style={styles.headerCopy}>
            <Text style={styles.greetingText}>{getGreeting(now.getHours())}</Text>
            <Text style={styles.dateText}>
              {now.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
              {data.holidayName ? ` · ${data.holidayName}` : ''}
            </Text>
          </View>
        </ImageBackground>

        <View style={styles.body}>
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Who&apos;s in today</Text>
            <View style={styles.card}>
              {data.isOfficeOff ? (
                <View style={styles.offBlock}>
                  <Text style={styles.offHeadline}>Office is off today</Text>
                  <Text style={styles.offSubtext}>
                    {data.holidayName ?? 'Weekend — no shifts scheduled'}
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.countRow}>
                    <Text style={styles.bigCount}>
                      {data.presentCount} of {data.totalEmployees}
                    </Text>
                    <Text style={styles.countLabel}>in today</Text>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.avatarRow}>
                    {data.teamToday.map(({ employee, status }) => (
                      <MotionPressable
                        key={employee.key}
                        onPress={() => router.push(`/admin/attendance/${employee.key}`)}
                        accessibilityRole="button"
                        accessibilityLabel={`${employee.name}, ${status}`}
                        style={styles.personItem}>
                        <View style={styles.personAvatar}>
                          <Text style={styles.personInitials}>
                            {getInitials(employee.name)}
                          </Text>
                          <View
                            style={[
                              styles.statusDot,
                              { backgroundColor: getStatusDotColor(status) },
                            ]}
                          />
                        </View>
                      </MotionPressable>
                    ))}
                  </ScrollView>

                  <Text style={styles.summaryLine}>{data.statusSummary}</Text>
                </>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Needs your attention</Text>
            <View style={styles.listCard}>
              {data.attentionItems.length > 0 ? (
                data.attentionItems.map((item, index) => (
                  <View key={item.id}>
                    <View style={styles.attentionRow}>
                      <View style={styles.attentionCopy}>
                        <Text numberOfLines={1} style={styles.attentionPerson}>
                          {item.personName}
                        </Text>
                        <Text numberOfLines={1} style={styles.attentionDetail}>
                          {item.detail}
                        </Text>
                      </View>
                      <MotionPressable
                        onPress={() => router.push(item.route)}
                        accessibilityRole="button"
                        accessibilityLabel={`Review ${item.personName}`}
                        style={styles.reviewButton}>
                        <Text style={styles.reviewButtonText}>Review</Text>
                      </MotionPressable>
                    </View>
                    {index < data.attentionItems.length - 1 ? (
                      <View style={styles.listDivider} />
                    ) : null}
                  </View>
                ))
              ) : (
                <View style={styles.emptyAttention}>
                  <Text style={styles.emptyAttentionText}>All caught up</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Quick actions</Text>
            <MotionPressable
              onPress={() => router.push('/admin/assign-work/form')}
              accessibilityRole="button"
              accessibilityLabel="Assign work"
              style={styles.primaryActionButton}>
              <Text style={styles.primaryActionText}>Assign work</Text>
            </MotionPressable>

            <View style={styles.secondaryActionsRow}>
              <MotionPressable
                onPress={() => router.push('/admin/employees')}
                accessibilityRole="button"
                style={styles.textActionButton}>
                <Text style={styles.textActionLabel}>Employees</Text>
              </MotionPressable>
              <MotionPressable
                onPress={() => router.push('/admin/attendance')}
                accessibilityRole="button"
                style={styles.textActionButton}>
                <Text style={styles.textActionLabel}>Attendance</Text>
              </MotionPressable>
              <MotionPressable
                onPress={() => router.push('/admin/review-submissions')}
                accessibilityRole="button"
                style={styles.textActionButton}>
                <Text style={styles.textActionLabel}>Reviews</Text>
              </MotionPressable>
              <MotionPressable
                onPress={() => router.push({ pathname: '/admin/queries' })}
                accessibilityRole="button"
                style={styles.textActionButton}>
                <Text style={styles.textActionLabel}>Queries</Text>
              </MotionPressable>
            </View>
          </View>

          <Text style={styles.deviceFooter}>
            Devices: {data.deviceStatus} · Last sync {formatSyncTime(data.lastSyncedAt)}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  scrollContent: {
    paddingBottom: 104,
  },
  headerBanner: {
    width: '100%',
    minHeight: 168,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 22,
    justifyContent: 'space-between',
    backgroundColor: ThemeColors.charcoal,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: ThemeColors.charcoalOverlay65,
  },
  headerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: ThemeColors.card,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notificationBellButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: ThemeColors.card,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  logoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: ThemeColors.whiteOverlaySubtle,
  },
  logoutText: {
    color: ThemeColors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  bellBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#DC2626',
    borderWidth: 1,
    borderColor: ThemeColors.charcoal,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  headerCopy: {
    marginTop: 22,
    gap: 3,
  },
  greetingText: {
    color: ThemeColors.white,
    fontSize: 24,
    fontWeight: '700',
  },
  dateText: {
    color: ThemeColors.whiteOverlayStrong,
    fontSize: 14,
    fontWeight: '500',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 22,
    gap: 24,
  },
  section: {
    gap: 10,
  },
  sectionHeading: {
    color: ThemeColors.charcoal,
    fontSize: 16,
    fontWeight: '700',
  },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    gap: 14,
  },
  offBlock: {
    gap: 4,
  },
  offHeadline: {
    color: ThemeColors.charcoal,
    fontSize: 20,
    fontWeight: '700',
  },
  offSubtext: {
    color: ThemeColors.secondaryText,
    fontSize: 13,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  bigCount: {
    color: ThemeColors.charcoal,
    fontSize: 32,
    fontWeight: '700',
  },
  countLabel: {
    color: ThemeColors.secondaryText,
    fontSize: 14,
    fontWeight: '500',
  },
  avatarRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 2,
  },
  personItem: {
    alignItems: 'center',
  },
  personAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ThemeColors.tint,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personInitials: {
    color: ThemeColors.charcoal,
    fontSize: 13,
    fontWeight: '700',
  },
  statusDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: ThemeColors.card,
  },
  summaryLine: {
    color: ThemeColors.secondaryText,
    fontSize: 13,
    fontWeight: '500',
  },
  listCard: {
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    overflow: 'hidden',
  },
  attentionRow: {
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  attentionCopy: {
    flex: 1,
    gap: 2,
  },
  attentionPerson: {
    color: ThemeColors.charcoal,
    fontSize: 14,
    fontWeight: '700',
  },
  attentionDetail: {
    color: ThemeColors.secondaryText,
    fontSize: 13,
  },
  reviewButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: ThemeColors.tint,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  reviewButtonText: {
    color: ThemeColors.charcoal,
    fontSize: 13,
    fontWeight: '600',
  },
  listDivider: {
    height: 1,
    marginHorizontal: 14,
    backgroundColor: ThemeColors.border,
  },
  emptyAttention: {
    minHeight: 56,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  emptyAttentionText: {
    color: ThemeColors.secondaryText,
    fontSize: 14,
    fontWeight: '500',
  },
  primaryActionButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: ThemeColors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    color: ThemeColors.charcoal,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    paddingTop: 4,
  },
  textActionButton: {
    paddingVertical: 6,
  },
  textActionLabel: {
    color: ThemeColors.charcoal,
    fontSize: 14,
    fontWeight: '600',
  },
  deviceFooter: {
    color: ThemeColors.secondaryText,
    fontSize: 12,
    lineHeight: 17,
  },
});
