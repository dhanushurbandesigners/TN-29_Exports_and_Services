import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AttendancePalette } from '@/constants/theme';
import { AdminPlaceholderScreen } from '@/components/admin/admin-placeholder-screen';
import { useAppStore } from '@/store/app-store';

function formatMessageTime(value: string): string {
  return new Date(value).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminQueriesScreen() {
  const queries = useAppStore((state) => state.queries);
  const messages = useAppStore((state) => state.queryMessages);
  const employees = useAppStore((state) => state.employees);
  const markQueryRead = useAppStore((state) => state.markQueryRead);

  return (
    <AdminPlaceholderScreen
      title="Task Queries"
      description="One chat thread per task, between each employee and an administrator.">
      {queries.length > 0 ? (
        queries.map((query) => {
          const employee = employees.find((item) => item.key === query.employeeKey);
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
                  pathname: '/admin/queries/[queryId]',
                  params: { queryId: query.id },
                });
              }}
              style={({ pressed }) => [
                { ...styles.queryRow },
                pressed && styles.pressed,
                isUnread && styles.queryRowUnread,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Query for task ${query.taskId}, ${employee?.name ?? 'employee'}, ${query.status}`}>
              <View style={styles.queryCopy}>
                <View style={styles.queryTop}>
                  <Text style={[styles.queryTaskId, isUnread && styles.queryTaskIdUnread]}>
                    {query.taskId}
                  </Text>
                  <Text style={[styles.queryStatus, isUnread && styles.queryStatusUnread]}>
                    {query.status}
                  </Text>
                </View>
                <View style={styles.queryPerson}>
                  <Text style={[styles.queryPersonName, isUnread && styles.queryPersonNameUnread]}>
                    {employee?.name ?? 'Unknown employee'}
                  </Text>
                  <Text style={[styles.queryPersonId, isUnread && styles.queryPersonIdUnread]}>
                    {employee?.employeeId ?? ''}
                  </Text>
                </View>
                <Text style={[styles.queryLastMessage, isUnread && styles.queryLastMessageUnread]}>
                  {last ? last.body : 'No messages yet'}
                </Text>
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
            Employees can start a thread from any assigned task&apos;s details screen.
          </Text>
        </View>
      )}
    </AdminPlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  queryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    backgroundColor: AttendancePalette.card,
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
  queryStatusUnread: {
    color: AttendancePalette.text,
  },
  queryPerson: {
    marginTop: 4,
    gap: 2,
  },
  queryPersonName: {
    color: AttendancePalette.primaryText,
    fontSize: 15,
    fontWeight: '700',
  },
  queryPersonNameUnread: {
    color: AttendancePalette.text,
  },
  queryPersonId: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
  },
  queryPersonIdUnread: {
    color: AttendancePalette.text,
  },
  queryLastMessage: {
    marginTop: 6,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 19,
  },
  queryLastMessageUnread: {
    color: AttendancePalette.text,
  },
  queryBottom: {
    marginTop: 8,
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
    marginTop: 20,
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
