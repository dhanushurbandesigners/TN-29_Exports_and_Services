import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { QueryThread } from '@/components/queries/query-thread';
import { useAppStore } from '@/store/app-store';

export default function AdminQueryThreadScreen() {
  const { queryId: routeQueryId } = useLocalSearchParams<{
    queryId?: string | string[];
  }>();
  const queryId = Array.isArray(routeQueryId) ? routeQueryId[0] : routeQueryId;
  const queries = useAppStore((state) => state.queries);
  const messages = useAppStore((state) => state.queryMessages);
  const tasks = useAppStore((state) => state.tasks);
  const employees = useAppStore((state) => state.employees);
  const markQueryRead = useAppStore((state) => state.markQueryRead);
  const sendQueryMessage = useAppStore((state) => state.sendQueryMessage);
  const resolveQuery = useAppStore((state) => state.resolveQuery);
  const query = useMemo(() => queries.find((item) => item.id === queryId), [queries, queryId]);
  const task = useMemo(() => tasks.find((item) => item.id === query?.taskId), [tasks, query]);
  const employee = useMemo(
    () => employees.find((item) => item.key === task?.employeeKey),
    [employees, task],
  );
  const threadMessages = useMemo(
    () => messages.filter((item) => item.queryId === queryId),
    [messages, queryId],
  );
  const adminName = 'Administrator';

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({ pathname: '/admin/queries' });
    }
  }

  if (!query || !task || !employee) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Query not found</Text>
        <Pressable onPress={goBack} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <QueryThread
      task={task}
      query={query}
      messages={threadMessages}
      myRole="admin"
      myName={adminName}
      onSend={(body) => {
        sendQueryMessage(task.id, employee.key, body, 'admin', adminName);
        markQueryRead(query.id);
      }}
      onMarkResolved={() => {
        resolveQuery(query.id);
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
  title: {
    color: AttendancePalette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  primaryButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: AttendancePalette.primary,
  },
  primaryButtonText: {
    color: AttendancePalette.card,
    fontSize: 14,
    fontWeight: '700',
  },
});
