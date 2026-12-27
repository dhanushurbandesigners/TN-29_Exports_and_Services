import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useMemo } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import type { EmployeeLeaveRequest, RequestStatus } from '@/store/app-store';

const STATUS_STYLES: Record<RequestStatus, { color: string; background: string }> = {
  Pending: { color: AttendancePalette.late, background: AttendancePalette.lateTint },
  Approved: { color: AttendancePalette.success, background: AttendancePalette.successTint },
  Rejected: { color: AttendancePalette.error, background: AttendancePalette.errorTint },
};

function formatDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function LeaveRequestCard({ request }: { request: EmployeeLeaveRequest }) {
  const statusStyle = STATUS_STYLES[request.status];

  return (
    <View style={styles.requestCard}>
      <View style={styles.requestHeader}>
        <View style={styles.requestCopy}>
          <Text style={styles.requestType}>{request.type}</Text>
          <Text style={styles.requestDates}>
            {formatDate(request.startDate)} – {formatDate(request.endDate)}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusStyle.background }]}>
          <Text style={[styles.statusText, { color: statusStyle.color }]}>{request.status}</Text>
        </View>
      </View>
      <Text style={styles.requestReason}>{request.reason}</Text>
      {request.adminRemark ? (
        <View style={styles.remark}>
          <Text style={styles.remarkLabel}>Administrator remark</Text>
          <Text style={styles.remarkText}>{request.adminRemark}</Text>
        </View>
      ) : null}
      <Text style={styles.requestId}>{request.id}</Text>
    </View>
  );
}

export default function EmployeeLeaveScreen() {
  const reduceMotion = useReducedMotion();
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const requests = workspace?.leaveRequests ?? [];
  const balances = useMemo(
    () =>
      (workspace?.leaveBalances ?? []).map((balance) => ({
        ...balance,
        remaining: Math.max(0, balance.allocated - balance.used),
      })),
    [workspace],
  );

  if (!isHydrated || !workspace) {
    return <EmployeeWorkspaceState loading={!isHydrated} />;
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <FlatList
        data={requests}
        keyExtractor={(request) => request.id}
        renderItem={({ item, index }) => (
          <Animated.View entering={reduceMotion ? undefined : FadeInUp.delay(180 + index * 45).duration(280)}>
            <LeaveRequestCard request={item} />
          </Animated.View>
        )}
        ListHeaderComponent={
          <View>
            <View style={styles.heading}>
              <Text style={styles.title}>Leave</Text>
              <Text style={styles.subtitle}>Review your balance and submitted requests.</Text>
            </View>

            <Animated.View entering={reduceMotion ? undefined : FadeInUp.duration(300)}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Available balance</Text>
                <Text style={styles.sectionCaption}>Days</Text>
              </View>
              <View style={styles.balanceGrid}>
                {balances.map((balance) => {
                  const usedPercent = balance.allocated
                    ? Math.min(100, (balance.used / balance.allocated) * 100)
                    : 0;
                  return (
                    <View key={balance.type} style={styles.balanceCard}>
                      <Text style={styles.balanceType}>{balance.type.replace(' Leave', '')}</Text>
                      <Text style={styles.balanceRemaining}>{balance.remaining}</Text>
                      <Text style={styles.balanceMeta}>of {balance.allocated} days</Text>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${usedPercent}%` }]} />
                      </View>
                      <Text style={styles.balanceUsed}>{balance.used} used</Text>
                    </View>
                  );
                })}
              </View>
            </Animated.View>

            <View style={styles.listHeading}>
              <View>
                <Text style={styles.sectionTitle}>My leave requests</Text>
                <Text style={styles.sectionCaption}>Administrator decisions appear here.</Text>
              </View>
              <Pressable
                onPress={() => router.push('/(employee)/leave/request')}
                accessibilityRole="button"
                accessibilityLabel="Apply for leave"
                style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
                <SymbolView
                  name={{ ios: 'plus', android: 'add', web: 'add' }}
                  tintColor={AttendancePalette.card}
                  size={18}
                />
                <Text style={styles.addButtonText}>Apply</Text>
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No leave requests yet</Text>
            <Text style={styles.emptyMessage}>Your submitted requests will be listed here.</Text>
          </View>
        }
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.requestSeparator} />}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.ivory,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
  },
  heading: {
    marginBottom: 22,
  },
  title: {
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_700Bold',
    fontSize: 27,
    lineHeight: 34,
  },
  subtitle: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 22,
  },
  sectionHeader: {
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
  },
  sectionCaption: {
    marginTop: 3,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  balanceGrid: {
    marginBottom: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  balanceCard: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 92,
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  balanceType: {
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  balanceRemaining: {
    marginTop: 8,
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_700Bold',
    fontSize: 25,
    lineHeight: 30,
  },
  balanceMeta: {
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  progressTrack: {
    height: 5,
    marginTop: 11,
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: AttendancePalette.neutralTint,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: AttendancePalette.primary,
  },
  balanceUsed: {
    marginTop: 5,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  listHeading: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  addButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: AttendancePalette.primary,
  },
  addButtonText: {
    color: AttendancePalette.card,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  pressed: {
    opacity: 0.82,
  },
  requestCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  requestHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  requestCopy: {
    flex: 1,
  },
  requestType: {
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
  },
  requestDates: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  requestReason: {
    marginTop: 10,
    color: AttendancePalette.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  remark: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: AttendancePalette.tint,
  },
  remarkLabel: {
    color: AttendancePalette.primary,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  remarkText: {
    marginTop: 3,
    color: AttendancePalette.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 19,
  },
  requestId: {
    marginTop: 10,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  requestSeparator: {
    height: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  emptyTitle: {
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  emptyMessage: {
    marginTop: 5,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
  },
});
