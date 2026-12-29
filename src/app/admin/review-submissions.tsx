import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AdminPlaceholderScreen, AdminPlaceholderStyles } from '@/components/admin/admin-placeholder-screen';
import { AttendancePalette } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

export default function AdminReviewSubmissionsScreen() {
  const tasks = useAppStore((state) => state.tasks);
  const employees = useAppStore((state) => state.employees);
  const submissions = useMemo(
    () => tasks.filter((task) => task.status === 'Submitted'),
    [tasks],
  );

  return (
    <AdminPlaceholderScreen
      title="Review Submissions"
      description="Submitted work awaiting administrator review.">
      {submissions.length ? (
        submissions.map((task) => (
          <View key={task.id} style={AdminPlaceholderStyles.card}>
            <Text style={AdminPlaceholderStyles.primaryText}>{task.title}</Text>
            <Text style={AdminPlaceholderStyles.secondaryText}>
              {employees.find((employee) => employee.key === task.employeeKey)?.name ?? task.employeeKey}
              {' · '}
              {task.id} · Submitted
            </Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/admin/assign-work/[taskId]/review',
                  params: { taskId: task.id },
                })
              }
              style={({ pressed }) => [styles.reviewButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Review work for ${task.id}`}>
              <Text style={styles.reviewButtonText}>Review work</Text>
            </Pressable>
          </View>
        ))
      ) : (
        <View style={AdminPlaceholderStyles.card}>
          <Text style={AdminPlaceholderStyles.primaryText}>No submissions to review</Text>
          <Text style={AdminPlaceholderStyles.secondaryText}>
            Submitted work will appear here.
          </Text>
        </View>
      )}
    </AdminPlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  reviewButton: {
    marginTop: 10,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: AttendancePalette.tint,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  reviewButtonText: {
    color: AttendancePalette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.82,
  },
});
