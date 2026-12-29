import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import { useAppStore } from '@/store/app-store';

function formatMessageTime(value: string): string {
  return new Date(value).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function EmployeeQueriesScreen() {
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const queries = useAppStore((state) => state.queries);
  const messages = useAppStore((state) => state.queryMessages);
  const tasks = useAppStore((state) => state.tasks);
  const markQueryRead = useAppStore((state) => state.markQueryRead);
  const employeeKey = workspace?.employee.key ?? '';

  const myQueries = useMemo(
    () => queries.filter((item) => item.employeeKey === employeeKey),
    [queries, employeeKey],
  );

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(employee)/home');
    }
  }

  if (!isHydrated || !workspace) {
    return <EmployeeWorkspaceState loading={!isHydrated} onBack={goBack} />;
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Go back">
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              tintColor={AttendancePalette.primary}
              size={20}
            />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>QUERIES</Text>
            <Text style={styles.title}>Task questions</Text>
          </View>
        </View>

        {myQueries.length > 0 ? (
          myQueries.map((query) => {
            const task = tasks.find((item) => item.id === query.taskId);
            const last = messages
              .filter((item) => item.queryId === query.id)
              .sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO))[0];
            const isUnread = query.readAtISO === null;
            return (
              <Pressable
                key={query.id}
                onPress={() => {
                  markQueryRead(query.id);
                  router.push({
                    pathname: '/(employee)/tasks/queries/[taskId]',
                    params: { taskId: query.taskId },
                  });
                }}
                style={({ pressed }) => [
                  { ...styles.queryRow },
                  pressed && styles.pressed,
                  isUnread && styles.queryRowUnread,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Query for task ${query.taskId}, ${query.status}, unread: ${isUnread}`}>
                <View style={styles.queryCopy}>
                  <View style={styles.queryTop}>
                    <Text style={[styles.queryTaskId, isUnread && styles.queryTaskIdUnread]}>
                      {query.taskId}
                    </Text>
                    <Text style={styles.queryStatus}>{query.status}</Text>
                  </View>
                  <Text style={[styles.queryTitle, isUnread && styles.queryTitleUnread]}>
                    {task?.title ?? 'Untitled task'}
                  </Text>
                  {last ? (
                    <Text style={[styles.queryLastMessage, isUnread && styles.queryLastMessageUnread]}>
                      {last.body}
                    </Text>
                  ) : null}
                  <View style={styles.queryBottom}>
                    <Text style={[styles.queryTime, isUnread && styles.queryTimeUnread]}>
                      {last ? formatMessageTime(last.createdAtISO) : ''}
                    </Text>
                    {isUnread ? (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadText}>New</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <SymbolView
              name={{ ios: 'message', android: 'message', web: 'message' }}
              tintColor={AttendancePalette.secondaryText}
              size={40}
            />
            <Text style={styles.emptyTitle}>No queries yet</Text>
            <Text style={styles.emptyDescription}>
              Start a thread from any task details screen.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 90,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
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
  queryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    marginBottom: 10,
  },
  queryRowUnread: {
    backgroundColor: AttendancePalette.limeTint,
    borderColor: AttendancePalette.primary,
  },
  queryCopy: {
    flex: 1,
  },
  queryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  queryTaskId: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  queryTaskIdUnread: {
    color: AttendancePalette.primary,
  },
  queryStatus: {
    marginLeft: 6,
    color: AttendancePalette.primaryText,
    fontSize: 12,
    fontWeight: '600',
  },
  queryTitle: {
    marginTop: 6,
    color: AttendancePalette.primaryText,
    fontSize: 16,
    fontWeight: '700',
  },
  queryTitleUnread: {
    color: AttendancePalette.text,
  },
  queryLastMessage: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 19,
  },
  queryLastMessageUnread: {
    color: AttendancePalette.text,
  },
  queryBottom: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  queryTime: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '600',
  },
  queryTimeUnread: {
    color: AttendancePalette.primary,
  },
  unreadBadge: {
    minWidth: 26,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: AttendancePalette.primary,
  },
  unreadText: {
    color: AttendancePalette.onPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyTitle: {
    color: AttendancePalette.text,
    fontSize: 18,
    fontWeight: '700',
  },
  emptyDescription: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 260,
  },
});
