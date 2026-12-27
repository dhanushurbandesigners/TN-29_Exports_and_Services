import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { useAppStore, type TaskPriority, type TaskStatus } from '@/store/app-store';

type StatusFilter = 'All' | TaskStatus;

const STATUS_FILTERS: StatusFilter[] = [
  'All',
  'Assigned',
  'In Progress',
  'Submitted',
  'Completed',
  'Rejected',
];

const STATUS_COLORS: Record<TaskStatus, string> = {
  Assigned: AttendancePalette.secondaryText,
  'In Progress': AttendancePalette.primary,
  Submitted: AttendancePalette.leave,
  Completed: AttendancePalette.present,
  Rejected: AttendancePalette.absent,
};

const STATUS_BACKGROUNDS: Record<TaskStatus, string> = {
  Assigned: AttendancePalette.neutralTint,
  'In Progress': AttendancePalette.tint,
  Submitted: AttendancePalette.leaveTint,
  Completed: AttendancePalette.presentTint,
  Rejected: AttendancePalette.absentTint,
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  High: AttendancePalette.absent,
  Medium: AttendancePalette.late,
  Low: AttendancePalette.secondaryText,
};

function formatTaskDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function AdminTasksScreen() {
  const tasks = useAppStore((state) => state.tasks);
  const employees = useAppStore((state) => state.employees);
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  const employeeTasks = useMemo(
    () =>
      employeeFilter === 'all'
        ? tasks
        : tasks.filter((task) => task.employeeKey === employeeFilter),
    [employeeFilter, tasks],
  );
  const filteredTasks = useMemo(
    () =>
      employeeTasks
        .filter((task) => statusFilter === 'All' || task.status === statusFilter)
        .slice()
        .sort((left, right) => right.assignedDateISO.localeCompare(left.assignedDateISO)),
    [employeeTasks, statusFilter],
  );

  if (!hasHydrated) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <ActivityIndicator color={AttendancePalette.primary} size="large" />
        <Text style={styles.mutedText}>Loading work assignments…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <FlatList
        data={filteredTasks}
        keyExtractor={(task) => task.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={TaskSeparator}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Pressable
                onPress={() => router.replace('/admin/dashboard')}
                style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Back to Admin Home">
                <SymbolView
                  name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                  tintColor={AttendancePalette.primary}
                  size={20}
                />
              </Pressable>
              <View style={styles.headerCopy}>
                <Text style={styles.eyebrow}>ADMINISTRATION</Text>
                <Text style={styles.title}>Tasks</Text>
              </View>
              <Pressable
                onPress={() => router.push('/admin/assign-work/form')}
                style={({ pressed }) => [styles.assignButton, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Assign a task">
                <Text style={styles.assignButtonText}>+ Assign</Text>
              </Pressable>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryValue}>{tasks.length}</Text>
              <View style={styles.summaryCopy}>
                <Text style={styles.summaryTitle}>Work assignments</Text>
                <Text style={styles.summarySubtitle}>
                  {employeeTasks.length} for selected employee
                </Text>
              </View>
            </View>

            <Text style={styles.filterLabel}>Employee</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
              accessibilityLabel="Filter tasks by employee">
              <FilterChip
                label="All employees"
                selected={employeeFilter === 'all'}
                onPress={() => setEmployeeFilter('all')}
              />
              {employees
                .slice()
                .sort((left, right) => left.name.localeCompare(right.name))
                .map((employee) => (
                  <FilterChip
                    key={employee.key}
                    label={`${employee.name}${employee.isActive ? '' : ' · Inactive'}`}
                    selected={employeeFilter === employee.key}
                    onPress={() => setEmployeeFilter(employee.key)}
                  />
                ))}
            </ScrollView>

            <Text style={styles.filterLabel}>Status</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
              accessibilityLabel="Filter tasks by status">
              {STATUS_FILTERS.map((status) => {
                const count =
                  status === 'All'
                    ? employeeTasks.length
                    : employeeTasks.filter((task) => task.status === status).length;
                return (
                  <FilterChip
                    key={status}
                    label={`${status} · ${count}`}
                    selected={statusFilter === status}
                    onPress={() => setStatusFilter(status)}
                  />
                );
              })}
            </ScrollView>

            <View style={styles.listHeading}>
              <Text style={styles.sectionTitle}>All work</Text>
              <Text style={styles.listCount}>
                {filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'}
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const employee = employees.find((candidate) => candidate.key === item.employeeKey);
          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/admin/assign-work/[taskId]',
                  params: { taskId: item.id },
                })
              }
              style={({ pressed }) => [styles.taskCard, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${item.id}, ${item.title}, ${employee?.name ?? 'Employee unavailable'}, ${item.status}`}>
              <View style={styles.cardTop}>
                <Text style={styles.taskId}>{item.id}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: STATUS_BACKGROUNDS[item.status] },
                  ]}>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
                    {item.status}
                  </Text>
                </View>
              </View>
              <Text style={styles.taskTitle}>{item.title}</Text>
              <Text style={styles.employeeName} numberOfLines={1}>
                {employee?.name ?? 'Employee unavailable'}
                {employee ? ` · ${employee.employeeId}` : ''}
              </Text>
              <View style={styles.taskMeta}>
                <Text style={styles.metaText}>Due {formatTaskDate(item.dueDateISO)}</Text>
                <View style={styles.priority}>
                  <View
                    style={[
                      styles.priorityDot,
                      { backgroundColor: PRIORITY_COLORS[item.priority] },
                    ]}
                  />
                  <Text style={styles.metaText}>{item.priority} priority</Text>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No work assignments found</Text>
            <Text style={styles.emptyMessage}>
              Change the employee or status filters, or assign new work.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.filterChip, selected && styles.filterChipSelected]}
      accessibilityRole="button"
      accessibilityState={{ selected }}>
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

function TaskSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
  centeredScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: AttendancePalette.background,
  },
  mutedText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 100,
  },
  header: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    color: AttendancePalette.primary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  title: {
    marginTop: 2,
    color: AttendancePalette.text,
    fontSize: 24,
    fontWeight: '700',
  },
  assignButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: AttendancePalette.primary,
  },
  assignButtonText: {
    color: AttendancePalette.card,
    fontSize: 14,
    fontWeight: '700',
  },
  summaryCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 16,
    paddingHorizontal: 15,
    borderRadius: 16,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  summaryValue: {
    color: AttendancePalette.primary,
    fontSize: 28,
    fontWeight: '700',
  },
  summaryCopy: {
    flex: 1,
  },
  summaryTitle: {
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  summarySubtitle: {
    marginTop: 3,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  filterLabel: {
    marginTop: 5,
    marginBottom: 7,
    color: AttendancePalette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  chipRow: {
    gap: 8,
    paddingRight: 20,
    paddingBottom: 6,
  },
  filterChip: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  filterChipSelected: {
    backgroundColor: AttendancePalette.tint,
    borderColor: AttendancePalette.primary,
  },
  filterChipText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  filterChipTextSelected: {
    color: AttendancePalette.primary,
  },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 10,
  },
  sectionTitle: {
    color: AttendancePalette.text,
    fontSize: 18,
    fontWeight: '700',
  },
  listCount: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  taskCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  taskId: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  taskTitle: {
    marginTop: 10,
    color: AttendancePalette.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  employeeName: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  taskMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    marginTop: 11,
  },
  metaText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  priority: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  priorityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  separator: {
    height: 9,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 36,
    borderRadius: 16,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  emptyTitle: {
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyMessage: {
    marginTop: 6,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
});
