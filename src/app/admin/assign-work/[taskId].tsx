import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { useAppStore, type TaskPriority, type TaskStatus } from '@/store/app-store';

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
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function AdminTaskDetailsScreen() {
  const { taskId: routeTaskId } = useLocalSearchParams<{
    taskId?: string | string[];
  }>();
  const taskId = Array.isArray(routeTaskId) ? routeTaskId[0] : routeTaskId;
  const task = useAppStore((state) => state.tasks.find((item) => item.id === taskId));
  const employee = useAppStore((state) =>
    task ? state.employees.find((item) => item.key === task.employeeKey) : undefined,
  );
  const hasHydrated = useAppStore((state) => state.hasHydrated);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/assign-work');
    }
  }

  if (!hasHydrated) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <ActivityIndicator color={AttendancePalette.primary} size="large" />
        <Text style={styles.mutedText}>Loading work details…</Text>
      </SafeAreaView>
    );
  }

  if (!task) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Task not found</Text>
        <Pressable onPress={goBack} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Back to Tasks</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Back to Tasks">
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              tintColor={AttendancePalette.primary}
              size={20}
            />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>WORK ASSIGNMENT</Text>
            <Text style={styles.title}>Task details</Text>
          </View>
        </View>

        <View style={styles.taskCard}>
          <View style={styles.taskTopLine}>
            <Text style={styles.taskId}>{task.id}</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: STATUS_BACKGROUNDS[task.status] },
              ]}>
              <Text style={[styles.statusText, { color: STATUS_COLORS[task.status] }]}>
                {task.status}
              </Text>
            </View>
          </View>
          <Text style={styles.taskTitle}>{task.title}</Text>
          <Text style={styles.description}>{task.description}</Text>
        </View>

        <View style={styles.detailsCard}>
          <DetailRow label="Assigned employee" value={employee?.name ?? task.employeeKey} />
          {employee ? (
            <DetailRow label="Employee ID" value={employee.employeeId} />
          ) : null}
          <DetailRow label="Priority" value={task.priority} valueColor={PRIORITY_COLORS[task.priority]} />
          <DetailRow label="Assigned date" value={formatTaskDate(task.assignedDateISO)} />
          <DetailRow label="Deadline" value={formatTaskDate(task.dueDateISO)} />
          {task.status !== 'Assigned' ? (
            <View style={styles.progressSection}>
              <View style={styles.progressHeading}>
                <Text style={styles.detailLabel}>Progress</Text>
                <Text style={styles.progressValue}>{task.progress}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${task.progress}%` }]} />
              </View>
            </View>
          ) : null}
          {task.status === 'Rejected' && task.reviewRemarks ? (
            <View style={styles.remarksCard}>
              <Text style={styles.remarksTitle}>Administrator remarks</Text>
              <Text style={styles.remarksText}>{task.reviewRemarks}</Text>
            </View>
          ) : null}
        </View>

        {task.status === 'Completed' ? (
          <View style={styles.readOnlyNotice}>
            <Text style={styles.readOnlyTitle}>Completed task</Text>
            <Text style={styles.readOnlyText}>
              Completed tasks are read-only and cannot be changed.
            </Text>
          </View>
        ) : task.status === 'Submitted' ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/admin/assign-work/[taskId]/review',
                params: { taskId: task.id },
              })
            }
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Review work">
            <Text style={styles.primaryButtonText}>Review work</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/admin/assign-work/form',
                params: { taskId: task.id },
              })
            }
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Edit task">
            <Text style={styles.primaryButtonText}>Edit Task</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({
  label,
  value,
  valueColor = AttendancePalette.text,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, { color: valueColor }]}>{value}</Text>
    </View>
  );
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
    gap: 14,
    padding: 24,
    backgroundColor: AttendancePalette.background,
  },
  content: {
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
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
  mutedText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
  taskCard: {
    padding: 16,
    borderRadius: 17,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  taskTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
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
    marginTop: 12,
    color: AttendancePalette.text,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '700',
  },
  description: {
    marginTop: 6,
    color: AttendancePalette.secondaryText,
    fontSize: 15,
    lineHeight: 22,
  },
  detailsCard: {
    paddingHorizontal: 15,
    borderRadius: 16,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  detailRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AttendancePalette.border,
  },
  detailLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  detailValue: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  progressSection: {
    paddingVertical: 13,
  },
  progressHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressValue: {
    color: AttendancePalette.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  progressTrack: {
    height: 7,
    overflow: 'hidden',
    borderRadius: 4,
    backgroundColor: AttendancePalette.neutralTint,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: AttendancePalette.primary,
  },
  remarksCard: {
    marginBottom: 13,
    padding: 12,
    borderRadius: 12,
    backgroundColor: AttendancePalette.absentTint,
  },
  remarksTitle: {
    color: AttendancePalette.absent,
    fontSize: 13,
    fontWeight: '700',
  },
  remarksText: {
    marginTop: 5,
    color: AttendancePalette.text,
    fontSize: 14,
    lineHeight: 20,
  },
  readOnlyNotice: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: AttendancePalette.presentTint,
  },
  readOnlyTitle: {
    color: AttendancePalette.present,
    fontSize: 15,
    fontWeight: '700',
  },
  readOnlyText: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: AttendancePalette.primary,
  },
  primaryButtonText: {
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
