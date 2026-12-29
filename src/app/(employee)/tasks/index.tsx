import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import { useAppStore } from '@/store/app-store';
import type { TaskPriority, TaskStatus, WorkTask } from '@/store/app-store';

type TaskFilter = 'All' | TaskStatus | 'Overdue';
type IconName = 'tasks' | 'clock' | 'calendar' | 'inbox' | 'check';

type TaskRecord = WorkTask;

const SYMBOLS = {
  tasks: { ios: 'checklist', android: 'task_alt', web: 'task_alt' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  inbox: { ios: 'tray', android: 'inbox', web: 'inbox' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
} as const;

const TASK_FILTERS: TaskFilter[] = [
  'All',
  'Assigned',
  'In Progress',
  'Submitted',
  'Completed',
  'Rejected',
  'Overdue',
];

const STATUS_COLORS: Record<TaskStatus, string> = {
  Assigned: AttendancePalette.secondaryText,
  'In Progress': AttendancePalette.primary,
  Submitted: AttendancePalette.submitted,
  Completed: AttendancePalette.success,
  Rejected: AttendancePalette.error,
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  High: AttendancePalette.error,
  Medium: AttendancePalette.mediumPriority,
  Low: AttendancePalette.secondaryText,
};

const ENTRANCE_SPRING = {
  damping: 19,
  stiffness: 170,
  mass: 0.85,
};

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

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function isOverdue(task: TaskRecord, today: Date) {
  if (task.status === 'Completed' || task.status === 'Submitted') return false;
  const [yearText, monthText, dayText] = task.dueDateISO.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dueDate = new Date(year, month - 1, day);
  if (dueDate.getFullYear() !== year || dueDate.getMonth() !== month - 1 || dueDate.getDate() !== day) {
    return false;
  }
  return startOfDay(dueDate) < startOfDay(today);
}

function normalizeTaskFilter(filter: string | string[] | undefined): TaskFilter {
  const candidate = Array.isArray(filter) ? filter[0] : filter;
  return TASK_FILTERS.find((option) => option === candidate) ?? 'All';
}

function getTaskCount(status: TaskFilter, today: Date, tasks: TaskRecord[]) {
  if (status === 'All') return tasks.length;
  if (status === 'Overdue') return tasks.filter((task) => isOverdue(task, today)).length;
  return tasks.filter((task) => task.status === status).length;
}

function formatTaskDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export default function EmployeeTasksScreen() {
  const reduceMotion = useReducedMotion();
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const { filter: routeFilter } = useLocalSearchParams<{ filter?: string | string[] }>();
  const [selectedFilter, setSelectedFilter] = useState<TaskFilter>(() =>
    normalizeTaskFilter(routeFilter),
  );
  const today = new Date();

  useEffect(() => {
    setSelectedFilter(normalizeTaskFilter(routeFilter));
  }, [routeFilter]);

  const headerProgress = useSharedValue(reduceMotion ? 1 : 0);
  const summaryProgress = useSharedValue(reduceMotion ? 1 : 0);
  const filtersProgress = useSharedValue(reduceMotion ? 1 : 0);
  const tasksProgress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      headerProgress.value = 1;
      summaryProgress.value = 1;
      filtersProgress.value = 1;
      tasksProgress.value = 1;
    } else {
      headerProgress.value = withSpring(1, ENTRANCE_SPRING);
      summaryProgress.value = withDelay(
        100,
        withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }),
      );
      filtersProgress.value = withDelay(
        180,
        withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }),
      );
      tasksProgress.value = withDelay(
        240,
        withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
      );
    }

    return () => {
      cancelAnimation(headerProgress);
      cancelAnimation(summaryProgress);
      cancelAnimation(filtersProgress);
      cancelAnimation(tasksProgress);
    };
  }, [filtersProgress, headerProgress, reduceMotion, summaryProgress, tasksProgress]);

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerProgress.value,
    transform: [{ translateY: -12 * (1 - headerProgress.value) }],
  }));
  const summaryStyle = useAnimatedStyle(() => ({
    opacity: summaryProgress.value,
    transform: [
      { translateY: 12 * (1 - summaryProgress.value) },
      { scale: 0.98 + 0.02 * summaryProgress.value },
    ],
  }));
  const filtersStyle = useAnimatedStyle(() => ({
    opacity: filtersProgress.value,
    transform: [{ translateY: 8 * (1 - filtersProgress.value) }],
  }));
  const tasksStyle = useAnimatedStyle(() => ({
    opacity: tasksProgress.value,
    transform: [{ translateY: 10 * (1 - tasksProgress.value) }],
  }));

  const visibleTasks =
    selectedFilter === 'All'
      ? workspace?.tasks ?? []
      : selectedFilter === 'Overdue'
        ? (workspace?.tasks ?? []).filter((task) => isOverdue(task, today))
        : (workspace?.tasks ?? []).filter((task) => task.status === selectedFilter);
  const tasks = workspace?.tasks ?? [];
  const inProgressCount = getTaskCount('In Progress', today, tasks);
  const completedCount = getTaskCount('Completed', today, tasks);
  const queries = useAppStore((state) => state.queries);
  const unreadQueryCount = queries.filter(
    (q) =>
      q.employeeKey === (workspace?.employee.key ?? '') &&
      q.readAtISO === null,
  ).length;

  if (!isHydrated || !workspace) {
    return <EmployeeWorkspaceState loading={!isHydrated} />;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.header, headerStyle]}>
          <View style={styles.headerCopy}>
            <Text style={styles.headerEyebrow}>WORKSPACE</Text>
            <Text style={styles.headerTitle}>My Tasks</Text>
            <Text style={styles.headerSubtitle}>Stay focused on what needs to get done.</Text>
          </View>
          <View style={styles.headerIcon}>
            <AppSymbol name="tasks" color={AttendancePalette.deepTeal} size={22} />
          </View>
        </Animated.View>

        <Animated.View style={[styles.summaryCard, summaryStyle]}>
          <SummaryMetric label="Total Tasks" value={tasks.length} emphasis />
          <View style={styles.summaryDivider} />
          <SummaryMetric label="In Progress" value={inProgressCount} />
          <View style={styles.summaryDivider} />
          <SummaryMetric label="Completed" value={completedCount} />
        </Animated.View>

        <Pressable
          onPress={() => router.push({ pathname: '/(employee)/tasks/queries' })}
          style={styles.queriesButton}
          accessibilityRole="button"
          accessibilityLabel={`Queries, ${unreadQueryCount} unread`}>
          <Text style={styles.queriesButtonText}>Queries</Text>
          {unreadQueryCount > 0 ? (
            <View style={styles.queriesBadge}>
              <Text style={styles.queriesBadgeText}>{unreadQueryCount}</Text>
            </View>
          ) : null}
        </Pressable>

        <Animated.View style={[styles.filterSection, filtersStyle]}>
          <Text style={styles.sectionTitle}>Your workload</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContent}
            accessibilityLabel="Filter tasks by status">
            {TASK_FILTERS.map((filter) => {
              const isSelected = selectedFilter === filter;
              return (
                <Pressable
                  key={filter}
                  onPress={() => setSelectedFilter(filter)}
                  style={[styles.filterTab, isSelected && styles.filterTabSelected]}
                  accessibilityRole="tab"
                  accessibilityLabel={`${filter}, ${getTaskCount(filter, today, tasks)} tasks`}
                  accessibilityState={{ selected: isSelected }}>
                  <Text style={[styles.filterText, isSelected && styles.filterTextSelected]}>
                    {filter}
                  </Text>
                  <Text
                    style={[styles.filterCount, isSelected && styles.filterCountSelected]}>
                    {getTaskCount(filter, today, tasks)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        <Animated.View style={[styles.taskList, tasksStyle]}>
          <View style={styles.listHeading}>
            <Text style={styles.sectionTitle}>
              {selectedFilter === 'All' ? 'Assigned to you' : selectedFilter}
            </Text>
            <Text style={styles.listCount}>
              {visibleTasks.length} {visibleTasks.length === 1 ? 'task' : 'tasks'}
            </Text>
          </View>

          {visibleTasks.length > 0 ? (
            visibleTasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                reduceMotion={reduceMotion}
                today={today}
              />
            ))
          ) : (
            <EmptyTasksState filter={selectedFilter} />
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryMetric({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: number;
  emphasis?: boolean;
}) {
  return (
    <View style={styles.summaryMetric}>
      <Text style={[styles.summaryValue, emphasis && styles.summaryValueEmphasis]}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function TaskCard({
  task,
  index,
  reduceMotion,
  today,
}: {
  task: TaskRecord;
  index: number;
  reduceMotion: boolean;
  today: Date;
}) {
  const statusColor = STATUS_COLORS[task.status];
  const hasProgress = task.status !== 'Assigned';
  const overdue = isOverdue(task, today);

  function openTask() {
    router.push({
      pathname: '/(employee)/tasks/[taskId]',
      params: { taskId: task.id },
    });
  }

  return (
    <Pressable
      onPress={openTask}
      style={styles.taskCardPressable}
      accessibilityRole="button"
      accessibilityLabel={`Task ${task.id}, ${task.title}, ${task.status}`}>
      <Animated.View
        entering={reduceMotion ? undefined : FadeInUp.delay(280 + index * 75).duration(360)}
        style={[styles.taskCardInner]}>
        <View style={styles.taskCardTop}>
        <View style={styles.taskIdentity}>
          <View style={styles.taskIcon}>
            <AppSymbol name="tasks" color={AttendancePalette.deepTeal} size={17} />
          </View>
          <Text style={styles.taskId}>{task.id}</Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            task.status === 'Submitted' && styles.statusBadgeSubmitted,
            task.status === 'Completed' && styles.statusBadgeCompleted,
            overdue && styles.statusBadgeOverdue,
          ]}>
          {task.status === 'Completed' ? (
            <AppSymbol name="check" color={AttendancePalette.success} size={12} />
          ) : null}
          <Text
            style={[
              styles.statusBadgeText,
              { color: overdue ? AttendancePalette.error : statusColor },
            ]}>
            {overdue ? `${task.status} · Overdue` : task.status}
          </Text>
        </View>
      </View>

      <Text style={styles.taskTitle}>{task.title}</Text>
      <Text style={styles.taskDescription}>{task.description}</Text>

      <View style={styles.taskMeta}>
        <View style={styles.metaItem}>
          <AppSymbol name="calendar" color={AttendancePalette.secondaryText} size={13} />
          <Text style={styles.metaText}>Assigned {formatTaskDate(task.assignedDateISO)}</Text>
        </View>
        <View style={styles.metaItem}>
          <AppSymbol name="clock" color={AttendancePalette.secondaryText} size={13} />
          <Text style={styles.metaText}>Due {formatTaskDate(task.dueDateISO)}</Text>
        </View>
      </View>

      <View style={styles.taskCardBottom}>
        <View style={styles.priorityGroup}>
          <View style={[styles.priorityDot, { backgroundColor: PRIORITY_COLORS[task.priority] }]} />
          <Text style={styles.priorityLabel}>{task.priority} priority</Text>
        </View>
        {hasProgress ? (
          <Text style={styles.progressLabel}>
            {task.status === 'Submitted'
              ? 'Submitted'
              : task.status === 'Completed'
                ? 'Complete'
                : `${task.progress}%`}
          </Text>
        ) : null}
      </View>

      {hasProgress ? (
        <View
          style={styles.progressTrack}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: task.progress }}>
          <View style={[styles.progressFill, { width: `${task.progress}%` }]} />
        </View>
      ) : null}
    </Animated.View>
    </Pressable>
  );
}

function EmptyTasksState({ filter }: { filter: TaskFilter }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <AppSymbol name="inbox" color={AttendancePalette.deepTeal} size={26} />
      </View>
      <Text style={styles.emptyTitle}>No tasks found</Text>
      <Text style={styles.emptyDescription}>
        {filter === 'All'
          ? 'There are no assigned tasks right now.'
          : `There are no tasks marked ${filter.toLowerCase()} right now.`}
      </Text>
    </View>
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
    gap: 18,
  },
  header: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  headerEyebrow: {
    color: AttendancePalette.champagneGold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  headerTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
    lineHeight: 21,
  },
  headerIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  summaryCard: {
    minHeight: 94,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: AttendancePalette.deepTeal,
    elevation: 3,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  summaryMetric: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 3,
  },
  summaryValue: {
    color: AttendancePalette.ivory,
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  summaryValueEmphasis: {
    color: AttendancePalette.softGold,
  },
  summaryLabel: {
    color: AttendancePalette.backgroundOverlayStrong,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    height: 42,
    backgroundColor: AttendancePalette.whiteOverlayDivider,
  },
  filterSection: {
    gap: 10,
  },
  sectionTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
  },
  filtersContent: {
    gap: 8,
    paddingRight: 20,
  },
  filterTab: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  filterTabSelected: {
    backgroundColor: AttendancePalette.deepTeal,
    borderColor: AttendancePalette.deepTeal,
  },
  filterText: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    fontWeight: '600',
  },
  filterTextSelected: {
    color: AttendancePalette.whiteSurface,
  },
  filterCount: {
    minWidth: 22,
    overflow: 'hidden',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: AttendancePalette.ivory,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  filterCountSelected: {
    backgroundColor: AttendancePalette.backgroundOverlayLight,
    color: AttendancePalette.softGold,
  },
  taskList: {
    gap: 11,
  },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 1,
  },
  listCount: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  queriesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: AttendancePalette.primary,
    marginBottom: 16,
  },
  queriesButtonText: {
    color: AttendancePalette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  queriesBadge: {
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: AttendancePalette.card,
  },
  queriesBadgeText: {
    color: AttendancePalette.text,
    fontSize: 12,
    fontWeight: '700',
  },
  taskCardPressable: {
    padding: 17,
    borderRadius: 18,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    elevation: 2,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  taskCardInner: {
    padding: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    elevation: 0,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
  },
  taskCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  taskIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taskIcon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: AttendancePalette.ivory,
  },
  taskId: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: AttendancePalette.neutralTint,
  },
  statusBadgeSubmitted: {
    backgroundColor: AttendancePalette.submittedTint,
  },
  statusBadgeCompleted: {
    backgroundColor: AttendancePalette.presentTint,
  },
  statusBadgeOverdue: {
    backgroundColor: AttendancePalette.absentTint,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  taskTitle: {
    marginTop: 12,
    color: AttendancePalette.primaryText,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
  taskDescription: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 15,
    lineHeight: 22,
  },
  taskMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  taskCardBottom: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  priorityGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  progressLabel: {
    color: AttendancePalette.deepTeal,
    fontSize: 13,
    fontWeight: '700',
  },
  progressTrack: {
    height: 4,
    overflow: 'hidden',
    marginTop: 2,
    borderRadius: 2,
    backgroundColor: AttendancePalette.ivory,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: AttendancePalette.champagneGold,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 30,
    borderRadius: 18,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: AttendancePalette.ivory,
  },
  emptyTitle: {
    marginTop: 12,
    color: AttendancePalette.primaryText,
    fontSize: 17,
    fontWeight: '700',
  },
  emptyDescription: {
    maxWidth: 260,
    marginTop: 5,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
});
