import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Path, Rect } from 'react-native-svg';

import { useAppStore } from '@/store/app-store';

import {
  AnimatedHoursBar,
  AnimatedProgressBar,
  EmployeeInitialsAvatar,
  MotionPressable,
} from '@/components/employee/employee-home-ui';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { ThemeColors } from '@/constants/theme';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import type { Announcement, EmployeeWorkspace, WorkTask } from '@/store/app-store';
import {
  calculateAttendancePercentage,
  formatAttendanceClock,
  formatWorkingDuration,
  resolveAttendanceDay,
  summarizeAttendancePunches,
} from '@/utils/attendance-view';

const SYMBOLS = {
  sun: { ios: 'sun.max.fill', android: 'wb_sunny', web: 'wb_sunny' },
  moon: { ios: 'moon.fill', android: 'dark_mode', web: 'dark_mode' },
  attendance: { ios: 'calendar', android: 'event_available', web: 'event_available' },
  tasks: { ios: 'checklist', android: 'task_alt', web: 'task_alt' },
  leave: { ios: 'umbrella.fill', android: 'beach_access', web: 'beach_access' },
  announcement: { ios: 'megaphone.fill', android: 'campaign', web: 'campaign' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  priorityHigh: { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' },
  priorityMedium: { ios: 'clock.fill', android: 'schedule', web: 'schedule' },
  priorityLow: { ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' },
  queries: { ios: 'message.fill', android: 'message', web: 'message' },
  bell: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
} as const;

const LOGO_IMAGE = require('../../../../assets/images/tn29-logo.png');

const ACTIONS = [
  { icon: 'attendance', label: 'Attendance' },
  { icon: 'tasks', label: 'Tasks' },
  { icon: 'queries', label: 'Queries' },
  { icon: 'leave', label: 'Leave' },
  { icon: 'announcement', label: 'Updates' },
] as const;

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

type Workspace = EmployeeWorkspace;

function getTimeOfDay(hour: number): 'morning' | 'afternoon' | 'evening' {
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

function getGreeting(hour: number): string {
  const period = getTimeOfDay(hour);
  if (period === 'morning') return 'Good morning,';
  if (period === 'afternoon') return 'Good afternoon,';
  return 'Good evening,';
}

function getFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

function getDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatDate(value: string): string {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function getHeroHeadline(dayStatus: string): string {
  switch (dayStatus) {
    case 'Weekend':
      return "You're off today";
    case 'Holiday':
      return 'Holiday today';
    case 'Leave':
      return "You're on leave today";
    case 'Present':
      return 'Clocked in';
    case 'Late':
      return 'Clocked in late';
    case 'Absent':
      return 'Marked absent';
    default:
      return 'Not clocked in yet';
  }
}

function getTodayAttendanceSummary(now: Date, workspace: Workspace) {
  const todayKey = getDateKey(now);
  const day = resolveAttendanceDay({
    employeeKey: workspace.employee.key,
    dateKey: todayKey,
    dayOfWeek: now.getDay(),
    todayKey,
    attendanceRecords: workspace.attendanceRecords,
    holidays: workspace.holidays,
    leaveRequests: workspace.leaveRequests,
  });
  const summary = summarizeAttendancePunches(day.record?.punches ?? []);

  return { dayStatus: day.status, ...summary };
}

function getMonthAttendancePercent(now: Date, workspace: Workspace): number {
  const todayKey = getDateKey(now);
  const counts = { present: 0, late: 0, absent: 0 };

  for (let dayNumber = 1; dayNumber <= now.getDate(); dayNumber += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), dayNumber);
    const day = resolveAttendanceDay({
      employeeKey: workspace.employee.key,
      dateKey: getDateKey(date),
      dayOfWeek: date.getDay(),
      todayKey,
      attendanceRecords: workspace.attendanceRecords,
      holidays: workspace.holidays,
      leaveRequests: workspace.leaveRequests,
    });

    if (day.status === 'Present') counts.present += 1;
    if (day.status === 'Late') counts.late += 1;
    if (day.status === 'Absent') counts.absent += 1;
  }

  return calculateAttendancePercentage(counts);
}

function getWeekHours(now: Date, workspace: Workspace): number[] {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const todayKey = getDateKey(now);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    const day = resolveAttendanceDay({
      employeeKey: workspace.employee.key,
      dateKey: getDateKey(date),
      dayOfWeek: date.getDay(),
      todayKey,
      attendanceRecords: workspace.attendanceRecords,
      holidays: workspace.holidays,
      leaveRequests: workspace.leaveRequests,
    });
    return summarizeAttendancePunches(day.record?.punches ?? []).workingMinutes;
  });
}

function getUpcomingTasks(tasks: WorkTask[]): WorkTask[] {
  return tasks
    .filter(
      (task) =>
        task.status !== 'Completed' &&
        task.status !== 'Submitted',
    )
    .slice()
    .sort(
      (left, right) =>
        left.dueDateISO.localeCompare(right.dueDateISO) ||
        left.assignedDateISO.localeCompare(right.assignedDateISO),
    )
    .slice(0, 2);
}

function getOverdueCount(tasks: WorkTask[], todayKey: string): number {
  return tasks.filter(
    (task) =>
      task.status !== 'Completed' &&
      task.status !== 'Submitted' &&
      task.dueDateISO < todayKey,
  ).length;
}

function getDueLabel(task: WorkTask, todayKey: string): string {
  if (task.dueDateISO < todayKey) return 'Overdue';
  if (task.dueDateISO === todayKey) return 'Due today';
  return `Due ${formatDate(task.dueDateISO)}`;
}

function getLatestAnnouncement(announcements: Announcement[]): Announcement | null {
  return announcements
    .slice()
    .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt))[0] ?? null;
}

export default function EmployeeHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const notifications = useAppStore((state) => state.notifications);
  const now = useMemo(() => new Date(), []);

  const today = useMemo(
    () => (workspace ? getTodayAttendanceSummary(now, workspace) : null),
    [now, workspace],
  );
  const monthAttendancePercent = useMemo(
    () => (workspace ? getMonthAttendancePercent(now, workspace) : 0),
    [now, workspace],
  );
  const weekHours = useMemo(
    () => (workspace ? getWeekHours(now, workspace) : []),
    [now, workspace],
  );
  const upcomingTasks = useMemo(
    () => getUpcomingTasks(workspace?.tasks ?? []),
    [workspace],
  );
  const announcement = useMemo(
    () => getLatestAnnouncement(workspace?.announcements ?? []),
    [workspace?.announcements],
  );
  const unreadNotificationCount = useMemo(
    () =>
      notifications.filter(
        (item) =>
          item.recipientRole === 'employee' &&
          item.recipientKey === workspace?.employee.key &&
          item.readAtISO === null,
      ).length,
    [notifications, workspace?.employee.key],
  );
  const casualLeave = workspace?.leaveBalances.find((balance) => balance.type === 'Casual Leave');
  const leaveDaysRemaining = casualLeave
    ? Math.max(0, casualLeave.allocated - casualLeave.used)
    : null;
  const leaveProgress =
    casualLeave && casualLeave.allocated > 0
      ? Math.max(0, Math.min(1, leaveDaysRemaining! / casualLeave.allocated))
      : 0;

  if (!isHydrated || !workspace || !today) {
    return <EmployeeWorkspaceState loading={!isHydrated} />;
  }

  const goToAttendance = () => router.push('/(employee)/attendance');
  const goToTasks = () => router.push('/(employee)/tasks');
  const goToLeave = () => router.push('/(employee)/leave/request');
  const goToAnnouncements = () => router.push('/(employee)/home/announcements');
  const goToQueries = () => router.push({ pathname: '/(employee)/tasks/queries' });

  const hour = now.getHours();
  const isDaytime = hour >= 6 && hour < 18;
  const weeklyTotalMinutes = weekHours.reduce((total, minutes) => total + minutes, 0);
  const maxDayMinutes = Math.max(8 * 60, ...weekHours);
  const todayKey = getDateKey(now);
  const todayIndex = (now.getDay() + 6) % 7;
  const shiftProgress = Math.min(1, today.workingMinutes / (8 * 60));
  const overdueCount = getOverdueCount(workspace.tasks, todayKey);
  const firstName = getFirstName(workspace.employee.name);
  const heroHeadline = getHeroHeadline(today.dayStatus);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Animated.View
          entering={reduceMotion ? undefined : FadeIn.duration(280)}
          style={[
            styles.bannerWrapper,
            { minHeight: 240 + insets.top, paddingTop: insets.top + 12 },
          ]}>
            <View style={styles.bannerTopBar}>
              <View style={styles.bannerLeft}>
                <View style={styles.bannerLogoBadge}>
                  <Image
                    source={LOGO_IMAGE}
                    resizeMode="contain"
                    accessibilityLabel="TN 29"
                    style={styles.bannerLogoImage}
                  />
                </View>
                <Pressable
                  onPress={() => router.push({ pathname: '/(employee)/notifications' })}
                  style={({ pressed }) => [styles.notificationBell, pressed && styles.pressed]}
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
              </View>
              <EmployeeInitialsAvatar name={workspace.employee.name} />
            </View>

          <View style={styles.bannerContentRow}>
            <View style={styles.bannerGreetingBlock}>
              <Text style={styles.bannerGreeting}>{getGreeting(hour)}</Text>
              <Text numberOfLines={1} style={styles.bannerFirstName}>
                {firstName}
              </Text>
              <View style={styles.dateChip}>
                <SymbolView
                  name={isDaytime ? SYMBOLS.sun : SYMBOLS.moon}
                  tintColor={ThemeColors.lime}
                  size={13}
                />
                <Text style={styles.dateChipText}>
                  {now.toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
                </Text>
              </View>
            </View>

            <DeskLaptopIllustration />
          </View>
        </Animated.View>

        <View style={styles.body}>
          <View style={styles.statusCard}>
            <View style={styles.statusTop}>
              <Text style={styles.statusEyebrow}>Today</Text>
              <View style={styles.monthBadge}>
                <Text style={styles.monthText}>{monthAttendancePercent}% this month</Text>
              </View>
            </View>

            <Text style={styles.statusHeadline}>{heroHeadline}</Text>

            <View style={styles.shiftTimes}>
              <ShiftTime label="Clock in" value={formatAttendanceClock(today.firstIn)} />
              <View style={styles.timeDivider} />
              <ShiftTime label="Clock out" value={formatAttendanceClock(today.lastOut)} />
            </View>

            <View style={styles.shiftProgressLabel}>
              <Text style={styles.progressLabel}>Today&apos;s hours</Text>
              <Text style={styles.progressValue}>
                {formatWorkingDuration(today.workingMinutes)} of 8h
              </Text>
            </View>
            <AnimatedProgressBar
              progress={shiftProgress}
              color={ThemeColors.primary}
              trackColor={ThemeColors.tint}
              height={7}
              animateOnceKey="home-shift-progress"
            />
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>This week</Text>
              <Text style={styles.weekTotal}>{Math.round(weeklyTotalMinutes / 60)}h logged</Text>
            </View>
            <View style={styles.sectionCard}>
              <View style={styles.weekChart}>
                {weekHours.map((minutes, index) => (
                  <View key={`${WEEKDAY_LABELS[index]}-${index}`} style={styles.weekColumn}>
                    <AnimatedHoursBar
                      progress={minutes / maxDayMinutes}
                      color={index === todayIndex ? ThemeColors.primary : ThemeColors.chartMuted}
                      trackColor={ThemeColors.tint}
                      animateOnceKey={`home-week-bar-${index}`}
                    />
                    <Text
                      style={[
                        styles.weekdayLabel,
                        index === todayIndex && styles.todayWeekdayLabel,
                      ]}>
                      {WEEKDAY_LABELS[index]}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Up next</Text>
                {overdueCount > 0 ? (
                  <Text style={styles.overdueSummary}>
                    {overdueCount} {overdueCount === 1 ? 'task is' : 'tasks are'} overdue
                  </Text>
                ) : null}
              </View>
              <MotionPressable
                onPress={goToTasks}
                accessibilityRole="button"
                accessibilityLabel="See all tasks"
                style={styles.viewAllButton}>
                <Text style={styles.viewAllText}>See all</Text>
              </MotionPressable>
            </View>

            {upcomingTasks.length ? (
              <View style={styles.taskList}>
                {upcomingTasks.map((task) => (
                  <TaskCard key={task.id} task={task} dueLabel={getDueLabel(task, todayKey)} />
                ))}
              </View>
            ) : (
              <View style={styles.emptyTaskCard}>
                <Text style={styles.emptyTaskText}>Nothing due right now</Text>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Latest update</Text>
            </View>
            <MotionPressable
              onPress={goToAnnouncements}
              accessibilityRole="button"
              accessibilityLabel="View updates"
              style={styles.announcementCard}>
              <View style={styles.announcementImageWrap}>
                <Image
                  source={LOGO_IMAGE}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                  style={styles.announcementImage}
                />
              </View>
              <View style={styles.announcementCopy}>
                <Text numberOfLines={1} style={styles.announcementTitle}>
                  {announcement?.title ?? 'No new updates'}
                </Text>
                {announcement?.message ? (
                  <Text numberOfLines={2} style={styles.announcementMessage}>
                    {announcement.message}
                  </Text>
                ) : null}
              </View>
              <SymbolView name={SYMBOLS.chevron} tintColor={ThemeColors.secondaryText} size={16} />
            </MotionPressable>
          </View>

          {casualLeave ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Leave balance</Text>
              </View>
              <MotionPressable
                onPress={goToLeave}
                accessibilityRole="button"
                accessibilityLabel={`${leaveDaysRemaining} days of casual leave remaining`}
                style={styles.leaveCard}>
                <View style={styles.leaveTopRow}>
                  <View style={styles.leaveIconWrap}>
                    <SymbolView name={SYMBOLS.leave} tintColor={ThemeColors.dark} size={18} />
                  </View>
                  <View style={styles.leaveCopy}>
                    <Text style={styles.leaveTitle}>{casualLeave.type}</Text>
                    <Text style={styles.leaveSubtitle}>
                      {casualLeave.used} of {casualLeave.allocated} days used
                    </Text>
                  </View>
                  <Text style={styles.leaveRemaining}>{leaveDaysRemaining}d left</Text>
                </View>
                <AnimatedProgressBar
                  progress={leaveProgress}
                  color={ThemeColors.primary}
                  trackColor={ThemeColors.tint}
                  height={7}
                  animateOnceKey="home-leave-progress"
                />
              </MotionPressable>
            </View>
          ) : null}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Quick links</Text>
            </View>
            <View style={styles.shortcutsRow}>
              {ACTIONS.map((action) => (
                <Shortcut
                  key={action.label}
                  icon={action.icon}
                  label={action.label}
                  onPress={
                    action.icon === 'attendance'
                      ? goToAttendance
                      : action.icon === 'tasks'
                        ? goToTasks
                        : action.icon === 'queries'
                          ? goToQueries
                          : action.icon === 'leave'
                            ? goToLeave
                            : goToAnnouncements
                  }
                />
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function DeskLaptopIllustration() {
  return (
    <View style={styles.bannerIllustration} accessibilityElementsHidden importantForAccessibility="no">
      <Svg width={84} height={66} viewBox="0 0 84 66" fill="none">
        {/* Laptop screen */}
        <Rect
          x={24}
          y={12}
          width={36}
          height={24}
          rx={3}
          stroke={ThemeColors.lime}
          strokeWidth={2}
        />
        {/* Laptop base */}
        <Path
          d="M18 36H66L69 42H15L18 36Z"
          stroke={ThemeColors.lime}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {/* Desk surface */}
        <Line
          x1={8}
          y1={46}
          x2={76}
          y2={46}
          stroke={ThemeColors.lime}
          strokeWidth={2}
          strokeLinecap="round"
        />
        {/* Desk legs */}
        <Line
          x1={16}
          y1={46}
          x2={16}
          y2={60}
          stroke={ThemeColors.lime}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Line
          x1={68}
          y1={46}
          x2={68}
          y2={60}
          stroke={ThemeColors.lime}
          strokeWidth={2}
          strokeLinecap="round"
        />
        {/* Coffee mug */}
        <Rect
          x={60}
          y={29}
          width={8}
          height={7}
          rx={1.5}
          stroke={ThemeColors.lime}
          strokeWidth={1.75}
        />
      </Svg>
    </View>
  );
}

function ShiftTime({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.shiftTime}>
      <Text style={styles.timeLabel}>{label}</Text>
      <Text style={styles.timeValue}>{value}</Text>
    </View>
  );
}

function TaskCard({ task, dueLabel }: { task: WorkTask; dueLabel: string }) {
  const isOverdue = dueLabel === 'Overdue';
  const isDueToday = dueLabel === 'Due today';

  const priorityConfig =
    task.priority === 'High'
      ? {
          icon: SYMBOLS.priorityHigh,
          color: ThemeColors.absent,
          background: ThemeColors.absentTint,
        }
      : task.priority === 'Medium'
        ? {
            icon: SYMBOLS.priorityMedium,
            color: ThemeColors.late,
            background: ThemeColors.lateTint,
          }
        : {
            icon: SYMBOLS.priorityLow,
            color: ThemeColors.dark,
            background: ThemeColors.tint,
          };

  const dueChipStyle = isOverdue
    ? { backgroundColor: ThemeColors.absentTint, color: ThemeColors.absent }
    : isDueToday
      ? { backgroundColor: ThemeColors.lateTint, color: ThemeColors.late }
      : { backgroundColor: ThemeColors.tint, color: ThemeColors.dark };

  return (
    <View style={styles.taskCard}>
      <View style={[styles.priorityIconBox, { backgroundColor: priorityConfig.background }]}>
        <SymbolView name={priorityConfig.icon} tintColor={priorityConfig.color} size={17} />
      </View>
      <View style={styles.taskCopy}>
        <Text numberOfLines={2} style={styles.taskTitle}>
          {task.title}
        </Text>
      </View>
      <View style={[styles.dueChip, { backgroundColor: dueChipStyle.backgroundColor }]}>
        <Text style={[styles.dueChipText, { color: dueChipStyle.color }]}>{dueLabel}</Text>
      </View>
    </View>
  );
}

function Shortcut({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof SYMBOLS;
  label: string;
  onPress: () => void;
}) {
  return (
    <MotionPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.shortcut}>
      <View style={styles.shortcutIcon}>
        <SymbolView name={SYMBOLS[icon]} tintColor={ThemeColors.dark} size={20} />
      </View>
      <Text style={styles.shortcutLabel}>{label}</Text>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  scrollContent: {
    paddingBottom: 122,
  },
  bannerWrapper: {
    width: '100%',
    paddingHorizontal: 20,
    paddingBottom: 48,
    justifyContent: 'space-between',
    backgroundColor: ThemeColors.charcoal,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  bannerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerLogoBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: ThemeColors.backgroundOverlayStrong,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerLogoImage: {
    width: '100%',
    height: '100%',
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationBell: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: ThemeColors.backgroundOverlayStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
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
  pressed: {
    opacity: 0.82,
  },
  bannerContentRow: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  bannerGreetingBlock: {
    flex: 1,
  },
  bannerIllustration: {
    paddingBottom: 2,
  },
  bannerGreeting: {
    color: ThemeColors.whiteOverlayStrong,
    fontFamily: 'Inter_500Medium',
    fontSize: 18,
    lineHeight: 24,
  },
  bannerFirstName: {
    color: ThemeColors.white,
    fontFamily: 'Inter_700Bold',
    fontSize: 32,
    lineHeight: 38,
  },
  dateChip: {
    marginTop: 10,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: ThemeColors.whiteOverlaySubtle,
  },
  dateChipText: {
    color: ThemeColors.white,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  body: {
    paddingHorizontal: 20,
  },
  statusCard: {
    marginTop: -30,
    padding: 18,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
    shadowColor: ThemeColors.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  statusTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusEyebrow: {
    color: ThemeColors.secondaryText,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  monthBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: ThemeColors.primary,
  },
  monthText: {
    color: ThemeColors.onPrimary,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  statusHeadline: {
    marginTop: 6,
    color: ThemeColors.dark,
    fontFamily: 'Inter_700Bold',
    fontSize: 21,
    lineHeight: 27,
  },
  shiftTimes: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  shiftTime: {
    flex: 1,
    gap: 2,
  },
  timeDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 14,
    backgroundColor: ThemeColors.border,
  },
  timeLabel: {
    color: ThemeColors.secondaryText,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  timeValue: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
  },
  shiftProgressLabel: {
    marginTop: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    color: ThemeColors.secondaryText,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  progressValue: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  section: {
    marginTop: 22,
  },
  sectionHeader: {
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
  },
  weekTotal: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
  },
  sectionCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
  },
  weekChart: {
    height: 80,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  weekColumn: {
    alignItems: 'center',
    gap: 6,
  },
  weekdayLabel: {
    color: ThemeColors.secondaryText,
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
  },
  todayWeekdayLabel: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_700Bold',
  },
  overdueSummary: {
    marginTop: 2,
    color: ThemeColors.absent,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  viewAllButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: ThemeColors.primary,
  },
  viewAllText: {
    color: ThemeColors.onPrimary,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  taskList: {
    gap: 10,
  },
  taskCard: {
    minHeight: 62,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
  },
  priorityIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskCopy: {
    flex: 1,
  },
  taskTitle: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    lineHeight: 19,
  },
  dueChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  dueChipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  emptyTaskCard: {
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: ThemeColors.border,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
  },
  emptyTaskText: {
    color: ThemeColors.secondaryText,
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  announcementCard: {
    minHeight: 76,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
  },
  announcementImageWrap: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  announcementImage: {
    width: '100%',
    height: '100%',
  },
  announcementCopy: {
    flex: 1,
    gap: 3,
  },
  announcementTitle: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  announcementMessage: {
    color: ThemeColors.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 17,
  },
  leaveCard: {
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
  },
  leaveTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  leaveIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: ThemeColors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveCopy: {
    flex: 1,
    gap: 2,
  },
  leaveTitle: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  leaveSubtitle: {
    color: ThemeColors.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  leaveRemaining: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
  },
  shortcutsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  shortcut: {
    width: '23%',
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shortcutIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: ThemeColors.tint,
  },
  shortcutLabel: {
    color: ThemeColors.dark,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
});
