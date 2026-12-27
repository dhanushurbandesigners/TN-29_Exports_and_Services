import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { resolveAttendanceDay, type AttendanceDayDisplayStatus } from '@/utils/attendance-view';
import { useAppStore } from '@/store/app-store';

const STATUS_COLORS: Record<AttendanceDayDisplayStatus, string> = {
  Present: AttendancePalette.present,
  Late: AttendancePalette.late,
  Absent: AttendancePalette.absent,
  Leave: AttendancePalette.leave,
  Holiday: AttendancePalette.holiday,
  Weekend: AttendancePalette.secondaryText,
  Upcoming: AttendancePalette.secondaryText,
  'No record': AttendancePalette.secondaryText,
};

const STATUS_BACKGROUNDS: Record<AttendanceDayDisplayStatus, string> = {
  Present: AttendancePalette.presentTint,
  Late: AttendancePalette.lateTint,
  Absent: AttendancePalette.absentTint,
  Leave: AttendancePalette.leaveTint,
  Holiday: AttendancePalette.neutralTint,
  Weekend: AttendancePalette.neutralTint,
  Upcoming: AttendancePalette.neutralTint,
  'No record': AttendancePalette.neutralTint,
};

function getLocalDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function AdminAttendanceScreen() {
  const employees = useAppStore((state) => state.employees);
  const attendanceRecords = useAppStore((state) => state.attendanceRecords);
  const holidays = useAppStore((state) => state.holidays);
  const leaveRequests = useAppStore((state) => state.leaveRequests);
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const [query, setQuery] = useState('');
  const today = new Date();
  const todayKey = getLocalDateKey(today);

  const activeEmployees = useMemo(
    () => employees.filter((employee) => employee.isActive),
    [employees],
  );
  const filteredEmployees = useMemo(() => {
    const search = query.trim().toLowerCase();
    return activeEmployees
      .filter((employee) => {
        if (!search) return true;
        return [
          employee.name,
          employee.employeeId,
          employee.department,
        ].some((value) => value.toLowerCase().includes(search));
      })
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [activeEmployees, query]);

  if (!hasHydrated) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <ActivityIndicator color={AttendancePalette.primary} size="large" />
        <Text style={styles.mutedText}>Loading attendance records…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ADMINISTRATION</Text>
        <Text style={styles.title}>Attendance</Text>
        <Text style={styles.subtitle}>
          Today&apos;s status for {activeEmployees.length} active employees
        </Text>
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search name, employee ID or department"
        placeholderTextColor={AttendancePalette.secondaryText}
        style={styles.searchInput}
        accessibilityLabel="Search employees by name, ID, or department"
        returnKeyType="search"
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />

      <FlatList
        data={filteredEmployees}
        keyExtractor={(employee) => employee.key}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={EmployeeSeparator}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const todayView = resolveAttendanceDay({
            employeeKey: item.key,
            dateKey: todayKey,
            dayOfWeek: today.getDay(),
            todayKey,
            attendanceRecords,
            holidays,
            leaveRequests,
          });
          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/admin/attendance/[employeeKey]',
                  params: { employeeKey: item.key },
                })
              }
              style={({ pressed }) => [styles.employeeCard, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.employeeId}, today's status ${todayView.status}`}>
              <View style={styles.employeeAvatar}>
                <Text style={styles.employeeInitials}>
                  {item.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? '')
                    .join('')}
                </Text>
              </View>
              <View style={styles.employeeCopy}>
                <Text style={styles.employeeName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.employeeMeta} numberOfLines={1}>
                  {item.employeeId} · {item.department}
                </Text>
              </View>
              <View style={styles.statusColumn}>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: STATUS_BACKGROUNDS[todayView.status] },
                  ]}>
                  <Text
                    style={[
                      styles.statusText,
                      { color: STATUS_COLORS[todayView.status] },
                    ]}>
                    {todayView.status}
                  </Text>
                </View>
                {todayView.note ? (
                  <Text style={styles.statusNote} numberOfLines={1}>
                    {todayView.note}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.chevron} accessibilityElementsHidden>
                ›
              </Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No employees found</Text>
            <Text style={styles.emptyMessage}>
              Try a different name, employee ID, or department.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function EmployeeSeparator() {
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
  },
  eyebrow: {
    color: AttendancePalette.primary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    marginTop: 3,
    color: AttendancePalette.text,
    fontSize: 25,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  searchInput: {
    minHeight: 48,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    borderRadius: 13,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    color: AttendancePalette.text,
    fontSize: 15,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 100,
  },
  employeeCard: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 15,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  employeeAvatar: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: AttendancePalette.tint,
  },
  employeeInitials: {
    color: AttendancePalette.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  employeeCopy: {
    flex: 1,
    gap: 4,
  },
  employeeName: {
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  employeeMeta: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  statusColumn: {
    alignItems: 'flex-end',
    gap: 3,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 11,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusNote: {
    maxWidth: 106,
    color: AttendancePalette.secondaryText,
    fontSize: 11,
  },
  chevron: {
    color: AttendancePalette.secondaryText,
    fontSize: 23,
  },
  separator: {
    height: 9,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 42,
  },
  emptyTitle: {
    color: AttendancePalette.text,
    fontSize: 17,
    fontWeight: '700',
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
