import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { AdminPlaceholderScreen, AdminPlaceholderStyles } from '@/components/admin/admin-placeholder-screen';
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
