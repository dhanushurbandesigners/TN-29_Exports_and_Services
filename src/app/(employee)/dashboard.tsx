import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInUp,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';

type IconName =
  | 'notification'
  | 'profile'
  | 'calendar'
  | 'clock'
  | 'sync'
  | 'tasks'
  | 'home'
  | 'attendance'
  | 'announcement'
  | 'chevron'
  | 'alert'
  | 'leave';

type TaskStatus = 'Assigned' | 'In Progress' | 'Submitted' | 'Completed';
type TaskPriority = 'High' | 'Medium' | 'Low';
type SummaryFilter = 'Assigned' | 'In Progress' | 'Overdue';
type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Holiday';
type MissingPunchType = 'IN' | 'OUT';

type DashboardTask = {
  id: string;
  title: string;
  dueDate: string;
  dueDateISO: string;
  priority: TaskPriority;
  status: TaskStatus;
};

type AttendanceRecord = {
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  workingHours: string | null;
  status: AttendanceStatus;
};

const SYMBOLS = {
  notification: { ios: 'bell', android: 'notifications', web: 'notifications' },
  profile: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  sync: { ios: 'arrow.triangle.2.circlepath', android: 'sync', web: 'sync' },
  tasks: { ios: 'checklist', android: 'task_alt', web: 'task_alt' },
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  attendance: { ios: 'calendar', android: 'event_available', web: 'event_available' },
  announcement: { ios: 'megaphone.fill', android: 'campaign', web: 'campaign' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  alert: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  leave: { ios: 'sun.max.fill', android: 'beach_access', web: 'beach_access' },
} as const;

const EMPLOYEE = {
  name: 'Jordan Lee',
  initials: 'JL',
  id: 'EMP0842',
};

const DEMO_ATTENDANCE = {
  status: 'Present' as const,
  checkIn: '09:02 AM' as string | null,
  checkOut: '05:45 PM' as string | null,
  lastSync: 'Dec 24, 2026 · 06:00 PM',
  deviceStatus: 'Not connected',
};

const DEMO_TASKS: DashboardTask[] = [
  {
    id: 'WRK-2607',
    title: 'Review monthly attendance report',
    dueDate: 'Dec 27, 2026',
    dueDateISO: '2026-12-27',
    priority: 'High',
    status: 'In Progress',
  },
  {
    id: 'WRK-2606',
    title: 'Update equipment inventory',
    dueDate: 'Dec 29, 2026',
    dueDateISO: '2026-12-29',
    priority: 'Medium',
    status: 'Assigned',
  },
  {
    id: 'WRK-2605',
    title: 'Complete workplace safety checklist',
    dueDate: 'Dec 24, 2026',
    dueDateISO: '2026-12-24',
    priority: 'High',
    status: 'Submitted',
  },
  {
    id: 'WRK-2604',
    title: 'Prepare onboarding materials',
    dueDate: 'Dec 22, 2026',
    dueDateISO: '2026-12-22',
    priority: 'Low',
    status: 'Completed',
  },
  {
    id: 'WRK-2603',
    title: 'Review updated shift schedule',
    dueDate: 'Dec 30, 2026',
    dueDateISO: '2026-12-30',
    priority: 'Medium',
    status: 'In Progress',
  },
  {
    id: 'WRK-2602',
    title: 'Read information security guidelines',
    dueDate: 'Jan 05, 2027',
    dueDateISO: '2027-01-05',
    priority: 'Low',
    status: 'Assigned',
  },
  {
    id: 'WRK-2601',
    title: 'Submit weekly work summary',
    dueDate: 'Dec 17, 2026',
    dueDateISO: '2026-12-17',
    priority: 'Medium',
    status: 'Completed',
  },
  {
    id: 'WRK-2600',
    title: 'Submit workstation inspection summary',
    dueDate: 'Dec 23, 2026',
    dueDateISO: '2026-12-23',
    priority: 'High',
    status: 'In Progress',
  },
];

const RECENT_ATTENDANCE: AttendanceRecord[] = [
  {
    date: 'Dec 24, 2026',
    checkIn: '09:02 AM',
    checkOut: '05:45 PM',
    workingHours: '8h 43m',
    status: 'Present',
  },
  {
    date: 'Dec 23, 2026',
    checkIn: '09:16 AM',
    checkOut: null,
    workingHours: null,
    status: 'Late',
  },
  {
    date: 'Dec 22, 2026',
    checkIn: null,
    checkOut: null,
    workingHours: null,
    status: 'Absent',
  },
  {
    date: 'Dec 21, 2026',
    checkIn: null,
    checkOut: null,
    workingHours: null,
    status: 'Holiday',
  },
  {
    date: 'Dec 18, 2026',
    checkIn: '08:56 AM',
    checkOut: '05:31 PM',
    workingHours: '8h 35m',
    status: 'Present',
  },
];

const WEEKLY_HOURS_BY_WEEKDAY: (number | null)[] = [0, 0, 0, null, 8.7, 8.7, 0];

const MONTHLY_ATTENDANCE = {
  presentDays: 20,
  absentDays: 2,
  workingDays: 22,
};

const LEAVE_BALANCES = [
  { name: 'Casual leave', total: 12, used: 3, remaining: 9 },
  { name: 'Sick leave', total: 10, used: 2, remaining: 8 },
  { name: 'Earned leave', total: 15, used: 5, remaining: 10 },
];

const LAST_SYNCED_AT = 'Dec 24, 2026 · 06:00 PM';

const ANNOUNCEMENT = {
  title: 'Year-end office schedule',
  message:
    'The office will close at 2:00 PM on December 31. Please coordinate any team coverage with your manager.',
  author: 'People & Operations',
  date: 'Dec 22, 2026',
  isRead: false,
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  High: AttendancePalette.error,
  Medium: '#9A733A',
  Low: AttendancePalette.secondaryText,
};

const ATTENDANCE_STATUS_COLORS: Record<AttendanceStatus, string> = {
  Present: AttendancePalette.success,
  Late: '#9A733A',
  Absent: AttendancePalette.error,
  Holiday: '#81799B',
};

const ATTENDANCE_STATUS_BACKGROUNDS: Record<AttendanceStatus, string> = {
  Present: '#E8F2ED',
  Late: '#F5ECD9',
  Absent: '#F7EAEA',
  Holiday: '#EFEDF4',
};

const PRESS_SPRING = {
  damping: 19,
  stiffness: 210,
  mass: 0.75,
};

const RING_SEGMENT_COUNT = 24;
const RING_SIZE = 112;
const RING_MARKER_SIZE = 7;
const RING_RADIUS = 49;

function AppSymbol({
  name,
  color,
  size = 18,
}: {
  name: IconName;
  color: string;
  size?: number;
}) {
  return (
    <SymbolView
      name={SYMBOLS[name]}
      tintColor={color}
      size={size}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

function getGreeting(hour: number) {
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getAttendanceStatus(
  checkIn: string | null,
  status: 'Present' | 'Late',
): 'Present' | 'Late' | 'Not Marked' {
  return checkIn ? status : 'Not Marked';
}

function parseDateOnly(value: string): Date | null {
  const [yearText, monthText, dayText] = value.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function isTaskOverdue(task: DashboardTask, today: Date) {
  if (task.status === 'Completed' || task.status === 'Submitted') return false;
  const dueDate = parseDateOnly(task.dueDateISO);
  return dueDate !== null && startOfDay(dueDate) < startOfDay(today);
}

function getEntrance(reduceMotion: boolean, delay: number) {
  return reduceMotion ? undefined : FadeInUp.delay(delay).duration(360);
}

function createDemoSnapshot(refreshedAt: Date | null = null) {
  return {
    attendance: { ...DEMO_ATTENDANCE },
    tasks: DEMO_TASKS.map((task) => ({ ...task })),
    recentAttendance: RECENT_ATTENDANCE.map((record) => ({ ...record })),
    weeklyHoursByWeekday: [...WEEKLY_HOURS_BY_WEEKDAY],
    monthlyAttendance: { ...MONTHLY_ATTENDANCE },
    leaves: LEAVE_BALANCES.map((leave) => ({ ...leave })),
    announcement: { ...ANNOUNCEMENT },
    lastSyncedAt: LAST_SYNCED_AT,
    refreshedAt,
  };
}

function getWeeklyHours(
  today: Date,
  hoursByWeekday: (number | null)[] = WEEKLY_HOURS_BY_WEEKDAY,
) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index);
    return {
      date,
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      hours: hoursByWeekday[date.getDay()] ?? null,
      isToday: index === 6,
    };
  });
}

function formatHours(hours: number) {
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

function getMissingPunch(record: AttendanceRecord): MissingPunchType | null {
  if (record.status === 'Absent' || record.status === 'Holiday') return null;
  if (record.checkIn && !record.checkOut) return 'OUT';
  if (!record.checkIn && record.checkOut) return 'IN';
  return null;
}

export default function EmployeeDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [snapshot, setSnapshot] = useState(createDemoSnapshot);
  const [refreshing, setRefreshing] = useState(false);
  const refreshLock = useRef(false);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weeklyHours = getWeeklyHours(today, snapshot.weeklyHoursByWeekday);
  const weeklyHoursTotal = weeklyHours.reduce((total, day) => total + (day.hours ?? 0), 0);
  const missedPunch = snapshot.recentAttendance.find((record) => getMissingPunch(record));
  const dateLabel = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const attendanceStatus = getAttendanceStatus(
    snapshot.attendance.checkIn,
    snapshot.attendance.status,
  );
  const attendanceStatusColor =
    attendanceStatus === 'Present'
      ? AttendancePalette.success
      : attendanceStatus === 'Late'
        ? AttendancePalette.champagneGold
        : AttendancePalette.secondaryText;

  const pendingCount = snapshot.tasks.filter((task) => task.status === 'Assigned').length;
  const inProgressCount = snapshot.tasks.filter((task) => task.status === 'In Progress').length;
  const overdueCount = snapshot.tasks.filter((task) => isTaskOverdue(task, today)).length;
  const upcomingTasks = snapshot.tasks
    .map((task) => ({ task, dueDate: parseDateOnly(task.dueDateISO) }))
    .filter(
      (item): item is { task: DashboardTask; dueDate: Date } =>
        item.dueDate !== null &&
        startOfDay(item.dueDate) >= startOfDay(today) &&
        item.task.status !== 'Completed' &&
        item.task.status !== 'Submitted',
    )
    .sort((left, right) => left.dueDate.getTime() - right.dueDate.getTime())
    .slice(0, 3);

  const refreshDemoData = useCallback(async () => {
    if (refreshLock.current) return;
    refreshLock.current = true;
    setRefreshing(true);

    try {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 500);
      });
      setSnapshot(createDemoSnapshot(new Date()));
    } finally {
      setRefreshing(false);
      refreshLock.current = false;
    }
  }, []);

  const requestCorrection = (record: AttendanceRecord, punchType: MissingPunchType) => {
    Alert.alert(
      'Attendance correction',
      `${record.date}: missing ${punchType} punch.\n\nAttendance records cannot be changed here. Any correction must be reviewed and verified by an administrator.`,
      [{ text: 'Close', style: 'cancel' }],
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshDemoData}
            colors={[AttendancePalette.deepTeal]}
            tintColor={AttendancePalette.deepTeal}
            title="Refreshing attendance and task summary"
            titleColor={AttendancePalette.secondaryText}
          />
        }
        showsVerticalScrollIndicator={false}>
        <Animated.View entering={getEntrance(reduceMotion, 0)} style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.greeting}>{getGreeting(now.getHours())}</Text>
            <Text style={styles.employeeName}>{EMPLOYEE.name}</Text>
            <View style={styles.headerMeta}>
              <Text style={styles.employeeId}>{EMPLOYEE.id}</Text>
              <View style={styles.metaDot} />
              <Text style={styles.headerDate}>{dateLabel}</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <View
              style={styles.notificationButton}
              accessible
              accessibilityRole="image"
              accessibilityLabel="Notifications, one unread.">
              <AppSymbol name="notification" color={AttendancePalette.deepTeal} size={21} />
              <View style={styles.notificationDot} />
            </View>
            <Pressable
              onPress={() => router.push('/(employee)/profile')}
              style={({ pressed }) => [styles.avatar, pressed && styles.avatarPressed]}
              accessibilityRole="button"
              accessibilityLabel={`Open profile for ${EMPLOYEE.name}`}>
              <Text style={styles.avatarText}>{EMPLOYEE.initials}</Text>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View
          entering={getEntrance(reduceMotion, 80)}
          style={styles.attendanceCard}>
          <View style={styles.cardAccent} />
          <View style={styles.attendanceTop}>
            <View style={styles.sectionTitleGroup}>
              <View style={styles.attendanceIcon}>
                <AppSymbol name="calendar" color={AttendancePalette.softGold} size={19} />
              </View>
              <View>
                <Text style={styles.cardEyebrow}>TODAY&apos;S ATTENDANCE</Text>
                <Text style={styles.attendanceDate}>{dateLabel}</Text>
              </View>
            </View>
            <View style={styles.attendanceStatus}>
              <View style={[styles.statusDot, { backgroundColor: attendanceStatusColor }]} />
              <Text style={styles.attendanceStatusText}>{attendanceStatus}</Text>
            </View>
          </View>

          <Text style={styles.demoLabel}>ATTENDANCE RECORD</Text>
          <View style={styles.attendanceDivider} />
          <View style={styles.timeRow}>
            <AttendanceTime label="CHECK-IN" value={snapshot.attendance.checkIn} />
            <View style={styles.timeColumnDivider} />
            <AttendanceTime label="CHECK-OUT" value={snapshot.attendance.checkOut} />
          </View>
          <View style={styles.syncDetails}>
            <View style={styles.syncDetailsCopy}>
              <Text style={styles.syncLabel}>LAST UPDATED</Text>
              <Text style={styles.syncTime}>{snapshot.attendance.lastSync}</Text>
            </View>
            <View style={styles.deviceStatus}>
              <AppSymbol name="sync" color={AttendancePalette.softGold} size={14} />
              <Text style={styles.deviceStatusText}>{snapshot.attendance.deviceStatus}</Text>
            </View>
          </View>
          <Text style={styles.deviceDisclaimer}>
            Biometric reader not connected
          </Text>
        </Animated.View>

        <Animated.View entering={getEntrance(reduceMotion, 160)} style={styles.section}>
          <SectionHeading
            title="My Workload"
            subtitle="Task summary"
            trailing="View tasks"
            onTrailingPress={() => router.push('/(employee)/tasks')}
          />
          <View style={styles.summaryCards}>
            <TaskSummaryCard
              label="Pending"
              count={pendingCount}
              icon="tasks"
              filter="Assigned"
              reduceMotion={reduceMotion}
              onPress={() =>
                router.push({
                  pathname: '/(employee)/tasks',
                  params: { filter: 'Assigned' },
                })
              }
            />
            <TaskSummaryCard
              label="In Progress"
              count={inProgressCount}
              icon="clock"
              filter="In Progress"
              reduceMotion={reduceMotion}
              onPress={() =>
                router.push({
                  pathname: '/(employee)/tasks',
                  params: { filter: 'In Progress' },
                })
              }
            />
            <TaskSummaryCard
              label="Overdue"
              count={overdueCount}
              icon="calendar"
              filter="Overdue"
              reduceMotion={reduceMotion}
              onPress={() =>
                router.push({
                  pathname: '/(employee)/tasks',
                  params: { filter: 'Overdue' },
                })
              }
            />
          </View>
        </Animated.View>

        <Animated.View entering={getEntrance(reduceMotion, 240)} style={styles.section}>
          <SectionHeading
            title="Upcoming Deadlines"
            subtitle="Next tasks due"
            trailing="All tasks"
            onTrailingPress={() => router.push('/(employee)/tasks')}
          />
          <View style={styles.surfaceCard}>
            {upcomingTasks.map(({ task }, index) => (
              <UpcomingTaskRow
                key={task.id}
                task={task}
                reduceMotion={reduceMotion}
                index={index}
                isLast={index === upcomingTasks.length - 1}
              />
            ))}
            {upcomingTasks.length === 0 ? (
              <Text style={styles.emptyUpcoming}>No upcoming deadlines.</Text>
            ) : null}
          </View>
        </Animated.View>

        <Animated.View entering={getEntrance(reduceMotion, 320)} style={styles.section}>
          <SectionHeading
            title="Recent Attendance"
            subtitle="Last five workdays"
            trailing="View all"
            onTrailingPress={() => router.push('/(employee)/attendance')}
          />
          <View style={styles.surfaceCard}>
            {snapshot.recentAttendance.map((record, index) => (
              <RecentAttendanceRow
                key={record.date}
                record={record}
                reduceMotion={reduceMotion}
                index={index}
                isLast={index === snapshot.recentAttendance.length - 1}
              />
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={getEntrance(reduceMotion, 400)} style={styles.section}>
          <SectionHeading
            title="Latest Announcement"
            subtitle="Latest company update"
          />
          <View style={styles.announcementCard}>
            <View style={styles.announcementIcon}>
              <AppSymbol name="announcement" color={AttendancePalette.deepTeal} size={20} />
            </View>
            <View style={styles.announcementContent}>
              <View style={styles.announcementTitleRow}>
                <Text style={styles.announcementTitle}>{snapshot.announcement.title}</Text>
                {!snapshot.announcement.isRead ? (
                  <View style={styles.unreadDot} accessible accessibilityLabel="Unread" />
                ) : null}
              </View>
              <Text style={styles.announcementMessage}>{snapshot.announcement.message}</Text>
              <View style={styles.announcementMeta}>
                <Text style={styles.announcementAuthor}>{snapshot.announcement.author}</Text>
                <View style={styles.metaDot} />
                <Text style={styles.announcementDate}>{snapshot.announcement.date}</Text>
              </View>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={getEntrance(reduceMotion, 480)} style={styles.section}>
          <SectionHeading
            title="Weekly Working Hours"
            subtitle="Last 7 days"
          />
          <WeeklyHoursChart days={weeklyHours} totalHours={weeklyHoursTotal} />
        </Animated.View>

        <Animated.View entering={getEntrance(reduceMotion, 560)} style={styles.section}>
          <SectionHeading
            title="Monthly Attendance"
            subtitle="December 2026 · month to date"
          />
          <MonthlyAttendanceCard
            presentDays={snapshot.monthlyAttendance.presentDays}
            absentDays={snapshot.monthlyAttendance.absentDays}
            workingDays={snapshot.monthlyAttendance.workingDays}
            reduceMotion={reduceMotion}
          />
        </Animated.View>

        {missedPunch ? (
          <Animated.View entering={getEntrance(reduceMotion, 640)} style={styles.missedPunchCard}>
            <View style={styles.missedPunchIcon}>
              <AppSymbol name="alert" color={AttendancePalette.error} size={20} />
            </View>
            <View style={styles.missedPunchContent}>
              <Text style={styles.missedPunchTitle}>Missed punch detected</Text>
              <Text style={styles.missedPunchDescription}>
                {missedPunch.date} · Missing {getMissingPunch(missedPunch)} punch
              </Text>
              <Text style={styles.missedPunchNote}>
                Any correction requires administrator verification.
              </Text>
              <Pressable
                onPress={() => {
                  const punchType = getMissingPunch(missedPunch);
                  if (punchType) requestCorrection(missedPunch, punchType);
                }}
                style={({ pressed }) => [
                  styles.correctionButton,
                  pressed && styles.actionPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Request correction for missing ${getMissingPunch(missedPunch)} punch on ${missedPunch.date}`}>
                <Text style={styles.correctionButtonText}>Request Correction</Text>
                <AppSymbol name="chevron" color={AttendancePalette.deepTeal} size={13} />
              </Pressable>
            </View>
          </Animated.View>
        ) : null}

        <Animated.View entering={getEntrance(reduceMotion, 720)} style={styles.section}>
          <SectionHeading
            title="Leave Balance"
            subtitle="Available days by leave type"
          />
          <View style={styles.leaveCard}>
            {snapshot.leaves.map((leave, index) => (
              <LeaveBalanceRow
                key={leave.name}
                leave={leave}
                isLast={index === snapshot.leaves.length - 1}
              />
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={getEntrance(reduceMotion, 800)} style={styles.section}>
          <SectionHeading title="Attendance updates" subtitle="Biometric reader status" />
          <View style={styles.offlineCard}>
            <View style={styles.offlineTop}>
              <View style={styles.offlineIcon}>
                <AppSymbol name="sync" color={AttendancePalette.deepTeal} size={19} />
              </View>
              <View style={styles.offlineCopy}>
                <Text style={styles.offlineTitle}>Last updated</Text>
                <Text style={styles.offlineTime}>{snapshot.lastSyncedAt}</Text>
              </View>
            </View>
            <View style={styles.offlineDivider} />
            <Text style={styles.offlineStatusTitle}>Biometric reader status</Text>
            <Text style={styles.offlineDescription}>
              Attendance is recorded by your workplace biometric reader. Contact your administrator if a punch is missing.
            </Text>
            {snapshot.refreshedAt ? (
              <Text style={styles.localRefreshMessage}>
                Information refreshed at{' '}
                {snapshot.refreshedAt.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                .
              </Text>
            ) : null}
          </View>
        </Animated.View>

        <Text style={styles.footerNote}>
          Pull down to refresh your attendance and work summary.
        </Text>
      </ScrollView>

      <View style={[styles.bottomNavigation, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <NavigationItem name="home" label="Home" active reduceMotion={reduceMotion} />
        <NavigationItem
          name="attendance"
          label="Attendance"
          reduceMotion={reduceMotion}
          onPress={() => router.push('/(employee)/attendance')}
        />
        <NavigationItem
          name="tasks"
          label="Tasks"
          reduceMotion={reduceMotion}
          onPress={() => router.push('/(employee)/tasks')}
        />
        <NavigationItem
          name="profile"
          label="Profile"
          reduceMotion={reduceMotion}
          onPress={() => router.push('/(employee)/profile')}
        />
      </View>
    </SafeAreaView>
  );
}

function AttendanceTime({ label, value }: { label: string; value: string | null }) {
  return (
    <View style={styles.timeColumn}>
      <Text style={styles.timeLabel}>{label}</Text>
      <Text style={[styles.timeValue, !value && styles.timeValueMissing]}>
        {value ?? 'Not recorded'}
      </Text>
    </View>
  );
}

function WeeklyHoursChart({
  days,
  totalHours,
}: {
  days: ReturnType<typeof getWeeklyHours>;
  totalHours: number;
}) {
  const maximumHours = Math.max(...days.map((day) => day.hours ?? 0), 1);

  return (
    <View style={styles.weeklyCard}>
      <View style={styles.weeklyTotalRow}>
        <View>
          <Text style={styles.weeklyTotalLabel}>TOTAL THIS WEEK</Text>
          <Text style={styles.weeklyDemoLabel}>Recorded hours</Text>
        </View>
        <Text style={styles.weeklyTotal}>{formatHours(totalHours)}</Text>
      </View>
      <View style={styles.weeklyChart}>
        {days.map((day, index) => (
          <WeeklyHoursBar
            key={`${day.date.toISOString()}-${index}`}
            day={day}
            index={index}
            maximumHours={maximumHours}
          />
        ))}
      </View>
      <View style={styles.chartLegend}>
        <View style={[styles.chartLegendDot, styles.chartLegendToday]} />
        <Text style={styles.chartLegendText}>Today</Text>
        <View style={[styles.chartLegendDot, styles.chartLegendOther]} />
        <Text style={styles.chartLegendText}>Previous days</Text>
      </View>
    </View>
  );
}

function WeeklyHoursBar({
  day,
  index,
  maximumHours,
}: {
  day: ReturnType<typeof getWeeklyHours>[number];
  index: number;
  maximumHours: number;
}) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const maxBarHeight = 75;

  useEffect(() => {
    progress.value = reduceMotion
      ? 1
      : withDelay(
          index * 45,
          withTiming(1, { duration: 540, easing: Easing.out(Easing.cubic) }),
        );
    return () => cancelAnimation(progress);
  }, [index, progress, reduceMotion]);

  const barStyle = useAnimatedStyle(() => ({
    height: ((day.hours ?? 0) / maximumHours) * maxBarHeight * progress.value,
  }));
  const accessibleHours = day.hours === null ? 'No hours recorded' : formatHours(day.hours);

  return (
    <View
      style={styles.weeklyBarColumn}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${day.label}, ${accessibleHours}${day.isToday ? ', today' : ''}`}>
      <Text style={[styles.weeklyBarValue, day.isToday && styles.weeklyBarValueToday]}>
        {day.hours === null ? '—' : formatHours(day.hours)}
      </Text>
      <View style={styles.weeklyBarTrack}>
        {day.hours !== null && day.hours > 0 ? (
          <Animated.View
            style={[
              styles.weeklyBarFill,
              day.isToday ? styles.weeklyBarFillToday : styles.weeklyBarFillPrevious,
              barStyle,
            ]}
          />
        ) : null}
      </View>
      <Text style={[styles.weeklyDayLabel, day.isToday && styles.weeklyDayLabelToday]}>
        {day.label}
      </Text>
    </View>
  );
}

function MonthlyAttendanceCard({
  presentDays,
  absentDays,
  workingDays,
  reduceMotion,
}: {
  presentDays: number;
  absentDays: number;
  workingDays: number;
  reduceMotion: boolean;
}) {
  const percentage = workingDays > 0 ? Math.round((presentDays / workingDays) * 100) : 0;
  const progress = useSharedValue(reduceMotion ? percentage / 100 : 0);

  useEffect(() => {
    progress.value = reduceMotion
      ? percentage / 100
      : withDelay(
          150,
          withTiming(percentage / 100, {
            duration: 1000,
            easing: Easing.out(Easing.cubic),
          }),
        );
    return () => cancelAnimation(progress);
  }, [percentage, progress, reduceMotion]);

  return (
    <View style={styles.monthlyCard}>
      <View
        style={styles.ringContainer}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`Monthly attendance ${percentage} percent`}
        accessibilityValue={{ min: 0, max: 100, now: percentage }}>
        <View style={styles.ringTrack} />
        {Array.from({ length: RING_SEGMENT_COUNT }, (_, index) => {
          const angle = -Math.PI / 2 + (2 * Math.PI * index) / RING_SEGMENT_COUNT;
          const left =
            RING_SIZE / 2 + RING_RADIUS * Math.cos(angle) - RING_MARKER_SIZE / 2;
          const top =
            RING_SIZE / 2 + RING_RADIUS * Math.sin(angle) - RING_MARKER_SIZE / 2;

          return (
            <RingMarker
              key={index}
              progress={progress}
              threshold={(index + 0.5) / RING_SEGMENT_COUNT}
              style={{ left, top }}
            />
          );
        })}
        <View style={styles.ringCenter}>
          <Text style={styles.ringPercentage}>{percentage}%</Text>
          <Text style={styles.ringCaption}>ATTENDANCE</Text>
        </View>
      </View>
      <View style={styles.monthlyMetrics}>
        <Text style={styles.monthlyMetricsTitle}>Monthly summary</Text>
        <View style={styles.monthlyMetricRow}>
          <View style={[styles.monthlyMetricDot, styles.presentMetricDot]} />
          <Text style={styles.monthlyMetricLabel}>Present days</Text>
          <Text style={styles.monthlyMetricValue}>{presentDays}</Text>
        </View>
        <View style={styles.monthlyMetricRow}>
          <View style={[styles.monthlyMetricDot, styles.absentMetricDot]} />
          <Text style={styles.monthlyMetricLabel}>Absent days</Text>
          <Text style={styles.monthlyMetricValue}>{absentDays}</Text>
        </View>
        <View style={styles.monthlyMetricRow}>
          <View style={[styles.monthlyMetricDot, styles.workingMetricDot]} />
          <Text style={styles.monthlyMetricLabel}>Working days</Text>
          <Text style={styles.monthlyMetricValue}>{workingDays}</Text>
        </View>
        <Text style={styles.monthlyDemoNote}>Month to date</Text>
      </View>
    </View>
  );
}

function RingMarker({
  progress,
  threshold,
  style,
}: {
  progress: SharedValue<number>;
  threshold: number;
  style: { left: number; top: number };
}) {
  const markerStyle = useAnimatedStyle(() => {
    const active = progress.value >= threshold;
    return {
      opacity: active ? 1 : 0.34,
      backgroundColor: active ? AttendancePalette.champagneGold : '#D8DED9',
      transform: [{ scale: active ? 1 : 0.78 }],
    };
  });

  return <Animated.View style={[styles.ringMarker, style, markerStyle]} />;
}

function LeaveBalanceRow({
  leave,
  isLast,
}: {
  leave: (typeof LEAVE_BALANCES)[number];
  isLast: boolean;
}) {
  const usedPercent =
    leave.total > 0 ? Math.min(100, Math.max(0, (leave.used / leave.total) * 100)) : 0;

  return (
    <View style={[styles.leaveRow, !isLast && styles.leaveRowDivider]}>
      <View style={styles.leaveTopRow}>
        <Text style={styles.leaveName}>{leave.name}</Text>
        <Text style={styles.leaveRemaining}>
          {leave.remaining} <Text style={styles.leaveRemainingCaption}>remaining</Text>
        </Text>
      </View>
      <View
        style={styles.leaveProgressTrack}
        accessibilityRole="progressbar"
        accessibilityLabel={`${leave.name}, ${leave.used} of ${leave.total} days used`}
        accessibilityValue={{ min: 0, max: leave.total, now: leave.used }}>
        <View style={[styles.leaveProgressFill, { width: `${usedPercent}%` }]} />
      </View>
      <Text style={styles.leaveUsed}>
        {leave.used} of {leave.total} days used
      </Text>
    </View>
  );
}

function SectionHeading({
  title,
  subtitle,
  trailing,
  onTrailingPress,
}: {
  title: string;
  subtitle: string;
  trailing?: string;
  onTrailingPress?: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionHeadingCopy}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
      {trailing && onTrailingPress ? (
        <Pressable
          onPress={onTrailingPress}
          style={({ pressed }) => [styles.sectionAction, pressed && styles.actionPressed]}
          accessibilityRole="button"
          accessibilityLabel={trailing}>
          <Text style={styles.sectionActionText}>{trailing}</Text>
          <AppSymbol name="chevron" color={AttendancePalette.deepTeal} size={13} />
        </Pressable>
      ) : null}
    </View>
  );
}

function TaskSummaryCard({
  label,
  count,
  icon,
  filter,
  reduceMotion,
  onPress,
}: {
  label: string;
  count: number;
  icon: IconName;
  filter: SummaryFilter;
  reduceMotion: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.summaryCardWrap, animatedStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          if (!reduceMotion) scale.value = withSpring(0.96, PRESS_SPRING);
        }}
        onPressOut={() => {
          if (!reduceMotion) scale.value = withSpring(1, PRESS_SPRING);
        }}
        style={({ pressed }) => [styles.summaryCard, pressed && styles.summaryCardPressed]}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${count} tasks`}
        accessibilityHint={`Open tasks filtered by ${filter}`}>
        <View style={styles.summaryCardTop}>
          <View style={styles.summaryIcon}>
            <AppSymbol name={icon} color={AttendancePalette.deepTeal} size={16} />
          </View>
          <Text style={styles.summaryCount}>{count}</Text>
        </View>
        <Text style={styles.summaryLabel} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function UpcomingTaskRow({
  task,
  reduceMotion,
  index,
  isLast,
}: {
  task: DashboardTask;
  reduceMotion: boolean;
  index: number;
  isLast: boolean;
}) {
  return (
    <Animated.View
      entering={getEntrance(reduceMotion, 280 + index * 75)}
      style={[styles.upcomingRow, !isLast && styles.rowDivider]}
      accessible
      accessibilityLabel={`${task.id}, ${task.title}, due ${task.dueDate}, ${task.priority} priority, ${task.status}.`}>
      <View style={styles.taskIcon}>
        <AppSymbol name="tasks" color={AttendancePalette.deepTeal} size={16} />
      </View>
      <View style={styles.upcomingTaskCopy}>
        <View style={styles.upcomingTaskTop}>
          <Text style={styles.taskId}>{task.id}</Text>
          <View style={styles.taskStatusBadge}>
            <Text style={styles.taskStatusText}>{task.status}</Text>
          </View>
        </View>
        <Text style={styles.taskTitle} numberOfLines={2}>
          {task.title}
        </Text>
        <View style={styles.taskMeta}>
          <View style={styles.dueDateGroup}>
            <AppSymbol name="calendar" color={AttendancePalette.secondaryText} size={13} />
            <Text style={styles.dueDateText}>Due {task.dueDate}</Text>
          </View>
          <View style={styles.priorityGroup}>
            <View style={[styles.priorityDot, { backgroundColor: PRIORITY_COLORS[task.priority] }]} />
            <Text style={styles.priorityText}>{task.priority}</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

function RecentAttendanceRow({
  record,
  reduceMotion,
  index,
  isLast,
}: {
  record: AttendanceRecord;
  reduceMotion: boolean;
  index: number;
  isLast: boolean;
}) {
  const color = ATTENDANCE_STATUS_COLORS[record.status];
  return (
    <Animated.View
      entering={getEntrance(reduceMotion, 360 + index * 55)}
      style={[styles.recentRow, !isLast && styles.rowDivider]}>
      <View style={styles.recentDateGroup}>
        <Text style={styles.recentDate}>{record.date}</Text>
        <Text style={styles.recentTimes}>
          {record.checkIn ?? '—'}  ·  {record.checkOut ?? '—'}
        </Text>
      </View>
      <View style={styles.recentHoursGroup}>
        <Text style={styles.recentHours}>{record.workingHours ?? '—'}</Text>
        <View
          style={[
            styles.attendanceBadge,
            { backgroundColor: ATTENDANCE_STATUS_BACKGROUNDS[record.status] },
          ]}>
          <View style={[styles.attendanceBadgeDot, { backgroundColor: color }]} />
          <Text style={[styles.attendanceBadgeText, { color }]}>{record.status}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

function NavigationItem({
  name,
  label,
  active = false,
  reduceMotion,
  onPress,
}: {
  name: IconName;
  label: string;
  active?: boolean;
  reduceMotion: boolean;
  onPress?: () => void;
}) {
  const scale = useSharedValue(1);
  const color = active ? AttendancePalette.deepTeal : AttendancePalette.secondaryText;
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      style={styles.navigationItem}
      onPress={onPress}
      onPressIn={() => {
        if (!reduceMotion) scale.value = withSpring(0.92, PRESS_SPRING);
      }}
      onPressOut={() => {
        if (!reduceMotion) scale.value = withSpring(1, PRESS_SPRING);
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}>
      <Animated.View style={[styles.navigationIcon, iconStyle]}>
        <AppSymbol name={name} color={color} size={21} />
        {active ? <View style={styles.activeIndicator} /> : null}
      </Animated.View>
      <Text style={[styles.navigationLabel, active && styles.navigationLabelActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AttendancePalette.ivory,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 18,
  },
  header: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  greeting: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    fontWeight: '500',
  },
  employeeName: {
    color: AttendancePalette.primaryText,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  headerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  employeeId: {
    color: AttendancePalette.deepTeal,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: AttendancePalette.champagneGold,
  },
  headerDate: {
    flexShrink: 1,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  notificationButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  notificationDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AttendancePalette.champagneGold,
    borderWidth: 1,
    borderColor: AttendancePalette.whiteSurface,
  },
  avatar: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    backgroundColor: AttendancePalette.deepTeal,
    borderWidth: 2,
    borderColor: AttendancePalette.softGold,
  },
  avatarPressed: {
    opacity: 0.78,
  },
  avatarText: {
    color: AttendancePalette.whiteSurface,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  attendanceCard: {
    overflow: 'hidden',
    padding: 17,
    borderRadius: 21,
    backgroundColor: AttendancePalette.deepTeal,
    elevation: 4,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
  },
  cardAccent: {
    position: 'absolute',
    top: 0,
    right: 24,
    width: 54,
    height: 3,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: AttendancePalette.champagneGold,
  },
  attendanceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitleGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  attendanceIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: 'rgba(229, 201, 159, 0.15)',
  },
  cardEyebrow: {
    color: AttendancePalette.softGold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  attendanceDate: {
    marginTop: 3,
    color: AttendancePalette.ivory,
    fontSize: 15,
    fontWeight: '600',
  },
  attendanceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(247, 243, 234, 0.12)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  attendanceStatusText: {
    color: AttendancePalette.ivory,
    fontSize: 14,
    fontWeight: '700',
  },
  demoLabel: {
    marginTop: 13,
    color: AttendancePalette.softGold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  attendanceDivider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 12,
    marginBottom: 11,
    backgroundColor: 'rgba(247, 243, 234, 0.18)',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeColumn: {
    flex: 1,
    gap: 5,
    paddingVertical: 2,
  },
  timeColumnDivider: {
    width: StyleSheet.hairlineWidth,
    height: 35,
    marginHorizontal: 16,
    backgroundColor: 'rgba(247, 243, 234, 0.2)',
  },
  timeLabel: {
    color: 'rgba(247, 243, 234, 0.68)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  timeValue: {
    color: AttendancePalette.whiteSurface,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  timeValueMissing: {
    color: AttendancePalette.softGold,
    fontSize: 14,
  },
  syncDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(247, 243, 234, 0.18)',
  },
  syncDetailsCopy: {
    flex: 1,
    gap: 3,
  },
  syncLabel: {
    color: 'rgba(247, 243, 234, 0.66)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  syncTime: {
    color: AttendancePalette.ivory,
    fontSize: 13,
    fontWeight: '600',
  },
  deviceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(247, 243, 234, 0.11)',
  },
  deviceStatusText: {
    color: AttendancePalette.softGold,
    fontSize: 13,
    fontWeight: '600',
  },
  deviceDisclaimer: {
    marginTop: 8,
    color: 'rgba(247, 243, 234, 0.64)',
    fontSize: 13,
  },
  section: {
    gap: 10,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionHeadingCopy: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 7,
    paddingLeft: 7,
  },
  actionPressed: {
    opacity: 0.55,
  },
  sectionActionText: {
    color: AttendancePalette.deepTeal,
    fontSize: 15,
    fontWeight: '700',
  },
  summaryCards: {
    flexDirection: 'row',
    gap: 9,
  },
  summaryCardWrap: {
    flex: 1,
  },
  summaryCard: {
    minHeight: 92,
    justifyContent: 'space-between',
    padding: 11,
    borderRadius: 16,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    elevation: 2,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
  },
  summaryCardPressed: {
    backgroundColor: '#FDFBF6',
  },
  summaryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryIcon: {
    width: 29,
    height: 29,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: AttendancePalette.ivory,
  },
  summaryCount: {
    color: AttendancePalette.deepTeal,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  surfaceCard: {
    paddingHorizontal: 13,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    elevation: 2,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.055,
    shadowRadius: 8,
  },
  upcomingRow: {
    minHeight: 90,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AttendancePalette.border,
  },
  taskIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: AttendancePalette.ivory,
  },
  upcomingTaskCopy: {
    flex: 1,
    gap: 4,
  },
  upcomingTaskTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  taskId: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  taskStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: '#EDF2F1',
  },
  taskStatusText: {
    color: AttendancePalette.deepTeal,
    fontSize: 12,
    fontWeight: '700',
  },
  taskTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  taskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  dueDateGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dueDateText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  priorityGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyUpcoming: {
    paddingVertical: 22,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    textAlign: 'center',
  },
  recentRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 9,
  },
  recentDateGroup: {
    flex: 1,
    gap: 4,
  },
  recentDate: {
    color: AttendancePalette.primaryText,
    fontSize: 14,
    fontWeight: '700',
  },
  recentTimes: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  recentHoursGroup: {
    alignItems: 'flex-end',
    gap: 4,
  },
  recentHours: {
    color: AttendancePalette.primaryText,
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  attendanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
  },
  attendanceBadgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  attendanceBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  announcementCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 15,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    elevation: 2,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.055,
    shadowRadius: 8,
  },
  announcementIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: AttendancePalette.ivory,
  },
  announcementContent: {
    flex: 1,
    gap: 6,
  },
  announcementTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
  },
  announcementTitle: {
    flex: 1,
    color: AttendancePalette.primaryText,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AttendancePalette.champagneGold,
  },
  announcementMessage: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
    lineHeight: 22,
  },
  announcementMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 1,
  },
  announcementAuthor: {
    color: AttendancePalette.deepTeal,
    fontSize: 13,
    fontWeight: '700',
  },
  announcementDate: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  weeklyCard: {
    padding: 15,
    borderRadius: 18,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    elevation: 2,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.055,
    shadowRadius: 8,
  },
  weeklyTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  weeklyTotalLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  weeklyDemoLabel: {
    marginTop: 3,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  weeklyTotal: {
    color: AttendancePalette.deepTeal,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  weeklyChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 5,
  },
  weeklyBarColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  weeklyBarValue: {
    minHeight: 15,
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  weeklyBarValueToday: {
    color: AttendancePalette.deepTeal,
    fontWeight: '700',
  },
  weeklyBarTrack: {
    width: 16,
    height: 75,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: 8,
    backgroundColor: '#F1EEE7',
  },
  weeklyBarFill: {
    width: '100%',
    borderRadius: 8,
  },
  weeklyBarFillToday: {
    backgroundColor: AttendancePalette.champagneGold,
  },
  weeklyBarFillPrevious: {
    backgroundColor: AttendancePalette.deepTeal,
  },
  weeklyDayLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '500',
  },
  weeklyDayLabelToday: {
    color: AttendancePalette.deepTeal,
    fontWeight: '700',
  },
  chartLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 12,
  },
  chartLegendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  chartLegendToday: {
    backgroundColor: AttendancePalette.champagneGold,
  },
  chartLegendOther: {
    marginLeft: 8,
    backgroundColor: AttendancePalette.deepTeal,
  },
  chartLegendText: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
  },
  monthlyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    elevation: 2,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.055,
    shadowRadius: 8,
  },
  ringContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringTrack: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 7,
    borderColor: '#E8ECE8',
  },
  ringMarker: {
    position: 'absolute',
    width: RING_MARKER_SIZE,
    height: RING_MARKER_SIZE,
    borderRadius: RING_MARKER_SIZE / 2,
  },
  ringCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPercentage: {
    color: AttendancePalette.deepTeal,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  ringCaption: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  monthlyMetrics: {
    flex: 1,
    gap: 9,
  },
  monthlyMetricsTitle: {
    marginBottom: 2,
    color: AttendancePalette.primaryText,
    fontSize: 16,
    fontWeight: '700',
  },
  monthlyMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthlyMetricDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  presentMetricDot: {
    backgroundColor: AttendancePalette.champagneGold,
  },
  absentMetricDot: {
    backgroundColor: AttendancePalette.error,
  },
  workingMetricDot: {
    backgroundColor: AttendancePalette.deepTeal,
  },
  monthlyMetricLabel: {
    flex: 1,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  monthlyMetricValue: {
    color: AttendancePalette.primaryText,
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  monthlyDemoNote: {
    marginTop: 1,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 18,
  },
  missedPunchCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 14,
    borderRadius: 17,
    backgroundColor: '#FFF9F5',
    borderWidth: 1,
    borderColor: '#EAD6CC',
  },
  missedPunchIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#F8EAE5',
  },
  missedPunchContent: {
    flex: 1,
    gap: 5,
  },
  missedPunchTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 16,
    fontWeight: '700',
  },
  missedPunchDescription: {
    color: AttendancePalette.error,
    fontSize: 14,
    fontWeight: '700',
  },
  missedPunchNote: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 19,
  },
  correctionButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 2,
    paddingRight: 5,
  },
  correctionButtonText: {
    color: AttendancePalette.deepTeal,
    fontSize: 16,
    fontWeight: '700',
  },
  leaveCard: {
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    elevation: 2,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.055,
    shadowRadius: 8,
  },
  leaveRow: {
    gap: 7,
    paddingVertical: 13,
  },
  leaveRowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AttendancePalette.border,
  },
  leaveTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leaveName: {
    color: AttendancePalette.primaryText,
    fontSize: 15,
    fontWeight: '700',
  },
  leaveRemaining: {
    color: AttendancePalette.deepTeal,
    fontSize: 14,
    fontWeight: '700',
  },
  leaveRemainingCaption: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '500',
  },
  leaveProgressTrack: {
    height: 6,
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: '#EAEDE9',
  },
  leaveProgressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: AttendancePalette.champagneGold,
  },
  leaveUsed: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  offlineCard: {
    padding: 14,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  offlineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  offlineIcon: {
    width: 37,
    height: 37,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: AttendancePalette.ivory,
  },
  offlineCopy: {
    flex: 1,
    gap: 3,
  },
  offlineTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 15,
    fontWeight: '700',
  },
  offlineTime: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  offlineDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 12,
    backgroundColor: AttendancePalette.border,
  },
  offlineStatusTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 14,
    fontWeight: '700',
  },
  offlineDescription: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 21,
  },
  localRefreshMessage: {
    marginTop: 8,
    color: AttendancePalette.deepTeal,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  footerNote: {
    paddingHorizontal: 8,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  bottomNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingHorizontal: 8,
    backgroundColor: AttendancePalette.whiteSurface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: AttendancePalette.border,
  },
  navigationItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navigationIcon: {
    position: 'relative',
    width: 40,
    height: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 0,
    width: 14,
    height: 2,
    borderRadius: 1,
    backgroundColor: AttendancePalette.champagneGold,
  },
  navigationLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '500',
  },
  navigationLabelActive: {
    color: AttendancePalette.deepTeal,
    fontWeight: '700',
  },
});
