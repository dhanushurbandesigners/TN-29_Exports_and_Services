import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { QueryThread } from '@/components/queries/query-thread';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import { useAppStore } from '@/store/app-store';

export default function EmployeeQueryThreadScreen() {
  const { taskId: routeTaskId } = useLocalSearchParams<{
    taskId?: string | string[];
  }>();
  const taskId = Array.isArray(routeTaskId) ? routeTaskId[0] : routeTaskId;
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const messages = useAppStore((state) => state.queryMessages);
  const tasks = useAppStore((state) => state.tasks);
  const employees = useAppStore((state) => state.employees);
  const markQueryRead = useAppStore((state) => state.markQueryRead);
  const sendQueryMessage = useAppStore((state) => state.sendQueryMessage);
  const getOrCreateQuery = useAppStore((state) => state.getOrCreateQuery);
  const task = useMemo(() => tasks.find((item) => item.id === taskId), [tasks, taskId]);
  const employee = useMemo(
    () => employees.find((item) => item.key === task?.employeeKey),
    [employees, task],
  );
  const query = useMemo(
    () => {
      if (!taskId || !task || !employee) return null;
      return getOrCreateQuery(taskId!, employee.key);
    },
    [taskId, task, employee, getOrCreateQuery],
  );
  const threadMessages = useMemo(
    () => messages.filter((item) => item.queryId === query?.id),
    [messages, query],
  );
  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(employee)/tasks');
    }
  }

  if (!isHydrated || !workspace || !task || !employee || !query) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <ActivityIndicator color={AttendancePalette.primary} size="large" />
        <Text style={styles.mutedText}>Loading query thread…</Text>
      </SafeAreaView>
    );
  }

  const resolvedMyKey = workspace.employee.key;
  const resolvedMyName = workspace.employee.name;

  return (
    <QueryThread
      task={task}
      query={query}
      messages={threadMessages}
      myRole="employee"
      myName={resolvedMyName}
      onSend={(body) => {
        sendQueryMessage(taskId!, resolvedMyKey, body, 'employee', resolvedMyName);
        markQueryRead(query.id);
      }}
      onBack={goBack}
    />
  );
}

const styles = StyleSheet.create({
  centeredScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
    backgroundColor: AttendancePalette.background,
  },
  mutedText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
});
