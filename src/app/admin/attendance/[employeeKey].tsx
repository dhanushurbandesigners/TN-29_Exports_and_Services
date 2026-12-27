import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import {
  formatAttendanceClock,
  formatWorkingDuration,
  resolveAttendanceDay,
  summarizeAttendancePunches,
  type AttendanceDayDisplayStatus,
} from '@/utils/attendance-view';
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

type MonthValue = {
  year: number;
  month: number;
};

type AttendanceDayRow = {
  key: string;
  dateLabel: string;
  weekdayLabel: string;
  status: AttendanceDayDisplayStatus;
  checkIn: string;
  checkOut: string;
  workingHours: string;
  note?: string;
};

function getLocalDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function getMonthLabel({ year, month }: MonthValue): string {
  return new Date(Date.UTC(year, month, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function moveMonth(value: MonthValue, offset: number): MonthValue {
  const date = new Date(Date.UTC(value.year, value.month + offset, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

function buildDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function AdminEmployeeAttendanceScreen() {
  const { employeeKey: routeEmployeeKey } = useLocalSearchParams<{
    employeeKey?: string | string[];
  }>();
  const employeeKey = Array.isArray(routeEmployeeKey)
    ? routeEmployeeKey[0]
    : routeEmployeeKey;
  const employees = useAppStore((state) => state.employees);
  const attendanceRecords = useAppStore((state) => state.attendanceRecords);
  const holidays = useAppStore((state) => state.holidays);
  const leaveRequests = useAppStore((state) => state.leaveRequests);
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const employee = employees.find((item) => item.key === employeeKey);
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const [selectedMonth, setSelectedMonth] = useState<MonthValue>(() => ({
    year: now.getFullYear(),
    month: now.getMonth(),
  }));
  const currentMonthValue = now.getFullYear() * 12 + now.getMonth();
  const selectedMonthValue = selectedMonth.year * 12 + selectedMonth.month;
  const isNextMonthDisabled = selectedMonthValue >= currentMonthValue;

  const dayRows = useMemo<AttendanceDayRow[]>(() => {
    if (!employee) return [];
    const numberOfDays = new Date(
      Date.UTC(selectedMonth.year, selectedMonth.month + 1, 0),
    ).getUTCDate();

    return Array.from({ length: numberOfDays }, (_, index) => {
      const day = index + 1;
      const date = new Date(Date.UTC(selectedMonth.year, selectedMonth.month, day));
      const dateKey = buildDateKey(selectedMonth.year, selectedMonth.month, day);
      const dayView = resolveAttendanceDay({
        employeeKey: employee.key,
        dateKey,
        dayOfWeek: date.getUTCDay(),
        todayKey,
        attendanceRecords,
        holidays,
        leaveRequests,
      });
      const summary = dayView.record
        ? summarizeAttendancePunches(dayView.record.punches)
        : null;

      return {
        key: dateKey,
        dateLabel: date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }),
        weekdayLabel: date.toLocaleDateString('en-US', {
          weekday: 'short',
          timeZone: 'UTC',
        }),
        status: dayView.status,
        checkIn: formatAttendanceClock(summary?.firstIn ?? null),
        checkOut: formatAttendanceClock(summary?.lastOut ?? null),
        workingHours: summary ? formatWorkingDuration(summary.workingMinutes) : '—',
        note: dayView.note,
      };
    });
  }, [
    attendanceRecords,
    employee,
    holidays,
    leaveRequests,
    selectedMonth.month,
    selectedMonth.year,
    todayKey,
  ]);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/attendance');
    }
  }

  function changeMonth(offset: number) {
    setSelectedMonth((current) => moveMonth(current, offset));
  }

  if (!hasHydrated) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <ActivityIndicator color={AttendancePalette.primary} size="large" />
        <Text style={styles.mutedText}>Loading monthly attendance…</Text>
      </SafeAreaView>
    );
  }

  if (!employee) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Employee not found</Text>
        <Pressable onPress={goBack} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Back to attendance</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          onPress={goBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Back to employee attendance list">
          <Text style={styles.backArrow}>‹</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>EMPLOYEE ATTENDANCE</Text>
          <Text style={styles.title}>Monthly record</Text>
        </View>
      </View>

      <View style={styles.employeeCard}>
        <Text style={styles.employeeName}>{employee.name}</Text>
        <Text style={styles.employeeMeta}>
          {employee.employeeId} · {employee.department}
        </Text>
      </View>

      <View style={styles.monthSelector}>
        <Pressable
          onPress={() => changeMonth(-1)}
          style={styles.monthButton}
          accessibilityRole="button"
          accessibilityLabel="Previous month">
          <Text style={styles.monthArrow}>‹</Text>
        </Pressable>
        <Text style={styles.monthLabel}>{getMonthLabel(selectedMonth)}</Text>
        <Pressable
          onPress={() => changeMonth(1)}
          disabled={isNextMonthDisabled}
          style={[styles.monthButton, isNextMonthDisabled && styles.disabledButton]}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          accessibilityState={{ disabled: isNextMonthDisabled }}>
          <Text style={[styles.monthArrow, isNextMonthDisabled && styles.disabledArrow]}>
            ›
          </Text>
        </Pressable>
      </View>

      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeading, styles.dateColumn]}>Date</Text>
        <Text style={[styles.tableHeading, styles.statusColumn]}>Status</Text>
      </View>

      <FlatList
        data={dayRows}
        keyExtractor={(item) => item.key}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={DaySeparator}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <AttendanceDayCard item={item} />}
      />
    </SafeAreaView>
  );
}

function AttendanceDayCard({ item }: { item: AttendanceDayRow }) {
  return (
    <View style={styles.dayCard}>
      <View style={styles.dayHeading}>
        <View style={styles.dateCopy}>
          <Text style={styles.dateText}>{item.dateLabel}</Text>
          <Text style={styles.weekdayText}>{item.weekdayLabel}</Text>
        </View>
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
      {item.note ? <Text style={styles.dayNote}>{item.note}</Text> : null}
      <View style={styles.punchRow}>
        <PunchValue label="Check-in" value={item.checkIn} />
        <PunchValue label="Check-out" value={item.checkOut} />
        <PunchValue label="Hours" value={item.workingHours} />
      </View>
    </View>
  );
}

function PunchValue({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.punchValue}>
      <Text style={styles.punchLabel}>{label}</Text>
      <Text style={styles.punchText} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function DaySeparator() {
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
    gap: 14,
    padding: 24,
    backgroundColor: AttendancePalette.background,
  },
  mutedText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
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
  backArrow: {
    marginTop: -4,
    color: AttendancePalette.primary,
    fontSize: 32,
    lineHeight: 38,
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
    fontSize: 23,
    fontWeight: '700',
  },
  employeeCard: {
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 14,
    borderRadius: 15,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  employeeName: {
    color: AttendancePalette.text,
    fontSize: 17,
    fontWeight: '700',
  },
  employeeMeta: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  monthSelector: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginBottom: 10,
    paddingHorizontal: 8,
    borderRadius: 14,
    backgroundColor: AttendancePalette.tint,
  },
  monthButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  monthArrow: {
    marginTop: -3,
    color: AttendancePalette.primary,
    fontSize: 30,
    lineHeight: 36,
  },
  monthLabel: {
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.45,
  },
  disabledArrow: {
    color: AttendancePalette.secondaryText,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: 5,
  },
  tableHeading: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  dateColumn: {
    flex: 1,
  },
  statusColumn: {
    textAlign: 'right',
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  dayCard: {
    padding: 13,
    borderRadius: 15,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  dayHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dateCopy: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  dateText: {
    color: AttendancePalette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  weekdayText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dayNote: {
    marginTop: 5,
    color: AttendancePalette.secondaryText,
    fontSize: 12,
  },
  punchRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: AttendancePalette.border,
  },
  punchValue: {
    flex: 1,
    gap: 4,
  },
  punchLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 11,
  },
  punchText: {
    color: AttendancePalette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  separator: {
    height: 8,
  },
  primaryButton: {
    minHeight: 48,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: AttendancePalette.primary,
  },
  primaryButtonText: {
    color: AttendancePalette.card,
    fontSize: 15,
    fontWeight: '700',
  },
});
