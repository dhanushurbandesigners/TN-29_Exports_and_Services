import { SymbolView } from 'expo-symbols';
import * as Network from 'expo-network';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave' | 'holiday';
type PunchType = 'IN' | 'OUT';
type RequestStatus = 'Pending' | 'Approved' | 'Rejected';
type RequestModal = 'correction' | 'leave' | null;
type CorrectionType = 'Missing IN' | 'Missing OUT' | 'Incorrect time';
type LeaveType = 'Casual Leave' | 'Sick Leave' | 'Earned Leave';

type Punch = {
  id: string;
  type: PunchType;
  minuteOfDay: number;
};

type PunchSummary = {
  firstIn: number | null;
  lastOut: number | null;
  workingMinutes: number;
  unmatchedPunchIds: string[];
};

type AttendanceRecord = {
  date: Date;
  key: string;
  status: AttendanceStatus;
  punches: Punch[];
  summary: PunchSummary;
  lateMinutes: number;
  earlyExitMinutes: number;
  overtimeMinutes: number;
};

type CalendarDay = {
  date: Date;
  key: string;
  record: AttendanceRecord | null;
  future: boolean;
} | null;

type CorrectionRequest = {
  id: string;
  date: string;
  punchType: CorrectionType;
  details: string;
  reason: string;
  status: RequestStatus;
  adminRemark?: string;
};

type LeaveRequest = {
  id: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: RequestStatus;
  adminRemark?: string;
};

type LeaveBalance = {
  type: LeaveType;
  allocated: number;
  used: number;
  remaining: number;
};

type IconName =
  | 'calendar'
  | 'clock'
  | 'chevron-left'
  | 'chevron-right'
  | 'check'
  | 'close'
  | 'alert'
  | 'file'
  | 'refresh'
  | 'wifi'
  | 'wifi-off'
  | 'arrow-up'
  | 'arrow-down'
  | 'leave'
  | 'plus';

const SYMBOLS = {
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  'chevron-left': { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  'chevron-right': { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  alert: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  file: { ios: 'doc.text', android: 'description', web: 'description' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' },
  wifi: { ios: 'wifi', android: 'wifi', web: 'wifi' },
  'wifi-off': { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  'arrow-up': { ios: 'arrow.up', android: 'north', web: 'north' },
  'arrow-down': { ios: 'arrow.down', android: 'south', web: 'south' },
  leave: { ios: 'airplane', android: 'flight', web: 'flight' },
  plus: { ios: 'plus', android: 'add', web: 'add' },
} as const;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ATTENDANCE_STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'leave', 'holiday'];
const CORRECTION_TYPES: CorrectionType[] = ['Missing IN', 'Missing OUT', 'Incorrect time'];
const LEAVE_TYPES: LeaveType[] = ['Casual Leave', 'Sick Leave', 'Earned Leave'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const SHIFT_START_MINUTES = 9 * 60;
const SHIFT_END_MINUTES = 17 * 60 + 30;
const STANDARD_WORK_MINUTES = 8 * 60;
const EMPLOYEE = { name: 'Jordan Lee', id: 'EMP-2048' };
const MOCK_LAST_SAMPLE = new Date(2026, 11, 24, 17, 45);

const STATUS_COLORS: Record<AttendanceStatus, string> = {
  present: AttendancePalette.success,
  absent: AttendancePalette.error,
  late: '#B87324',
  leave: '#4D7FA5',
  holiday: '#858B8B',
};

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  leave: 'Leave',
  holiday: 'Holiday',
};

const MOCK_CORRECTIONS: CorrectionRequest[] = [
  {
    id: 'COR-1042',
    date: '2026-12-18',
    punchType: 'Missing OUT',
    details: 'Last OUT punch was not recorded.',
    reason: 'The device appeared unavailable at shift end.',
    status: 'Pending',
  },
  {
    id: 'COR-1018',
    date: '2026-12-09',
    punchType: 'Incorrect time',
    details: 'Please review the recorded first IN time.',
    reason: 'The recorded time differs from my recollection.',
    status: 'Approved',
    adminRemark: 'Reviewed against the device log; request approved.',
  },
];

const MOCK_LEAVE_REQUESTS: LeaveRequest[] = [
  {
    id: 'LEV-2081',
    type: 'Casual Leave',
    startDate: '2026-12-28',
    endDate: '2026-12-29',
    reason: 'Personal commitments.',
    status: 'Pending',
  },
  {
    id: 'LEV-2059',
    type: 'Sick Leave',
    startDate: '2026-12-02',
    endDate: '2026-12-03',
    reason: 'Recovery time.',
    status: 'Approved',
    adminRemark: 'Approved by the manager.',
  },
];

const INITIAL_LEAVE_BALANCES: LeaveBalance[] = [
  { type: 'Casual Leave', allocated: 12, used: 4, remaining: 8 },
  { type: 'Sick Leave', allocated: 10, used: 2, remaining: 8 },
  { type: 'Earned Leave', allocated: 15, used: 6, remaining: 9 },
];

function AppSymbol({
  name,
  color,
  size = 18,
}: {
  name: IconName;
  color: string;
  size?: number;
}) {
  return (
    <SymbolView
      name={SYMBOLS[name]}
      tintColor={color}
      size={size}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function formatDate(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return date.toLocaleDateString('en-US', options ?? {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatClock(minuteOfDay: number | null): string {
  if (minuteOfDay === null) return '—';
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  const hour12 = String(hours % 12 || 12).padStart(2, '0');
  return `${hour12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
}

function formatDuration(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

function summarizePunches(punches: Punch[]): PunchSummary {
  let openIn: Punch | null = null;
  let firstIn: number | null = null;
  let lastOut: number | null = null;
  let workingMinutes = 0;
  const unmatchedPunchIds: string[] = [];

  for (const punch of punches) {
    if (punch.type === 'IN') {
      if (openIn) unmatchedPunchIds.push(openIn.id);
      openIn = punch;
      if (firstIn === null) firstIn = punch.minuteOfDay;
    } else {
      lastOut = punch.minuteOfDay;
      if (openIn) {
        workingMinutes += Math.max(0, punch.minuteOfDay - openIn.minuteOfDay);
        openIn = null;
      } else {
        unmatchedPunchIds.push(punch.id);
      }
    }
  }

  if (openIn) unmatchedPunchIds.push(openIn.id);
  return { firstIn, lastOut, workingMinutes, unmatchedPunchIds };
}

function buildMockRecord(date: Date, today: Date): AttendanceRecord | null {
  const normalizedDate = startOfDay(date);
  if (normalizedDate > today || date.getDay() === 0 || date.getDay() === 6) return null;

  const day = date.getDate();
  const month = date.getMonth();
  let status: AttendanceStatus = 'present';
  if (month === 11 && day === 25) status = 'holiday';
  else if (day === 12) status = 'leave';
  else if (day === 5 || day === 14) status = 'absent';
  else if (day === 9 || day === 19 || day === 23) status = 'late';

  let punches: Punch[] = [];
  if (status === 'present' || status === 'late') {
    const firstIn = status === 'late'
      ? 9 * 60 + 17
      : day % 3 === 0
        ? 8 * 60 + 56
        : 9 * 60 + 3;
    const finalOut = day % 8 === 0
      ? 18 * 60 + 15
      : day % 4 === 0
        ? 17 * 60 + 10
        : 17 * 60 + 35;
    punches = [
      { id: `${dateKey(date)}-in-1`, type: 'IN', minuteOfDay: firstIn },
      { id: `${dateKey(date)}-out-1`, type: 'OUT', minuteOfDay: 13 * 60 },
      { id: `${dateKey(date)}-in-2`, type: 'IN', minuteOfDay: 13 * 60 + 45 },
    ];
    if (day !== 23) {
      punches.push({
        id: `${dateKey(date)}-out-2`,
        type: 'OUT',
        minuteOfDay: finalOut,
      });
    }
  }

  const summary = summarizePunches(punches);
  const lateMinutes = summary.firstIn === null
    ? 0
    : Math.max(0, summary.firstIn - SHIFT_START_MINUTES);
  const earlyExitMinutes = summary.lastOut === null
    ? 0
    : Math.max(0, SHIFT_END_MINUTES - summary.lastOut);
  const overtimeMinutes = Math.max(0, summary.workingMinutes - STANDARD_WORK_MINUTES);

  return {
    date: normalizedDate,
    key: dateKey(normalizedDate),
    status,
    punches,
    summary,
    lateMinutes,
    earlyExitMinutes,
    overtimeMinutes,
  };
}

function getCalendarDays(monthDate: Date, today: Date): CalendarDay[] {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return Array.from({ length: 42 }, (_, index) => {
    const day = index - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) return null;
    const date = new Date(year, month, day);
    return {
      date,
      key: dateKey(date),
      record: buildMockRecord(date, today),
      future: startOfDay(date) > today,
    };
  });
}

function statusLabel(status: AttendanceStatus | null): string {
  return status ? STATUS_LABELS[status] : 'No record';
}

function isAttendanceStatus(status: RequestStatus | AttendanceStatus): status is AttendanceStatus {
  return Object.prototype.hasOwnProperty.call(STATUS_COLORS, status);
}

function getDefaultCorrectionType(record: AttendanceRecord | null): CorrectionType {
  const unmatchedIds = record?.summary.unmatchedPunchIds ?? [];
  const lastUnmatched = unmatchedIds[unmatchedIds.length - 1];
  const unmatchedPunch = record?.punches.find((punch) => punch.id === lastUnmatched);
  if (unmatchedPunch?.type === 'IN') return 'Missing OUT';
  if (unmatchedPunch?.type === 'OUT') return 'Missing IN';
  return 'Incorrect time';
}

function SummaryCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.summaryCard}>
      <View style={[styles.summaryMark, { backgroundColor: color }]} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function StatusBadge({ status }: { status: RequestStatus | AttendanceStatus }) {
  const color = isAttendanceStatus(status)
    ? STATUS_COLORS[status]
    : status === 'Approved'
      ? AttendancePalette.success
      : status === 'Rejected'
        ? AttendancePalette.error
        : '#B87324';
  return (
    <View style={[styles.statusBadge, { backgroundColor: `${color}18` }]}>
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text style={[styles.statusBadgeText, { color }]}>{statusLabelForBadge(status)}</Text>
    </View>
  );
}

function statusLabelForBadge(status: RequestStatus | AttendanceStatus): string {
  return isAttendanceStatus(status) ? STATUS_LABELS[status] : status;
}

function RequestCard({
  id,
  title,
  date,
  detail,
  status,
  remark,
}: {
  id: string;
  title: string;
  date: string;
  detail: string;
  status: RequestStatus;
  remark?: string;
}) {
  return (
    <View style={styles.requestCard}>
      <View style={styles.requestTopLine}>
        <Text style={styles.requestId}>{id}</Text>
        <StatusBadge status={status} />
      </View>
      <Text style={styles.requestTitle}>{title}</Text>
      <Text style={styles.requestDate}>{date}</Text>
      <Text style={styles.requestDetail}>{detail}</Text>
      {remark ? <Text style={styles.adminRemark}>Admin note: {remark}</Text> : null}
    </View>
  );
}

export default function EmployeeAttendanceScreen() {
  const reduceMotion = useReducedMotion();
  const networkState = Network.useNetworkState();
  const today = useMemo(() => startOfDay(new Date()), []);
  const [monthDate, setMonthDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(today);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [requestModal, setRequestModal] = useState<RequestModal>(null);
  const [requestTab, setRequestTab] = useState<'correction' | 'leave'>('correction');
  const [correctionDate, setCorrectionDate] = useState(dateKey(today));
  const [correctionType, setCorrectionType] = useState<CorrectionType>('Missing OUT');
  const [correctionDetails, setCorrectionDetails] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionError, setCorrectionError] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveType>('Casual Leave');
  const [leaveStartDate, setLeaveStartDate] = useState('');
  const [leaveEndDate, setLeaveEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveError, setLeaveError] = useState('');
  const [correctionRequests, setCorrectionRequests] = useState(MOCK_CORRECTIONS);
  const [leaveRequests, setLeaveRequests] = useState(MOCK_LEAVE_REQUESTS);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const monthDays = useMemo(
    () => getCalendarDays(monthDate, today),
    [monthDate, today],
  );
  const records = useMemo(
    () => monthDays.flatMap((day) => day?.record ? [day.record] : []),
    [monthDays],
  );
  const selectedRecord = records.find((record) => record.key === dateKey(selectedDate)) ?? null;
  const monthSummary = useMemo(() => ({
    present: records.filter((record) => record.status === 'present').length,
    absent: records.filter((record) => record.status === 'absent').length,
    late: records.filter((record) => record.status === 'late').length,
    leave: records.filter((record) => record.status === 'leave').length,
    holiday: records.filter((record) => record.status === 'holiday').length,
    workingMinutes: records.reduce((total, record) => total + record.summary.workingMinutes, 0),
    lateMinutes: records.reduce((total, record) => total + record.lateMinutes, 0),
    earlyExitMinutes: records.reduce((total, record) => total + record.earlyExitMinutes, 0),
    overtimeMinutes: records.reduce((total, record) => total + record.overtimeMinutes, 0),
  }), [records]);
  const sortedHistory = useMemo(
    () => [...records].sort((a, b) => b.date.getTime() - a.date.getTime()),
    [records],
  );
  const visibleHistory = showAllHistory ? sortedHistory : sortedHistory.slice(0, 8);
  const isOffline = networkState.isConnected === false ||
    networkState.isInternetReachable === false;
  const canGoNext = monthDate.getFullYear() < today.getFullYear() ||
    (monthDate.getFullYear() === today.getFullYear() &&
      monthDate.getMonth() < today.getMonth());
  const todayRecord = buildMockRecord(today, today);
  const monthLabel = `${MONTH_NAMES[monthDate.getMonth()]} ${monthDate.getFullYear()}`;

  function changeMonth(direction: -1 | 1) {
    if (direction === 1 && !canGoNext) return;
    const nextMonth = new Date(
      monthDate.getFullYear(),
      monthDate.getMonth() + direction,
      1,
    );
    const maxDay = new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth() + 1,
      0,
    ).getDate();
    setMonthDate(nextMonth);
    setSelectedDate(new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth(),
      Math.min(selectedDate.getDate(), maxDay),
    ));
  }

  function selectCalendarDate(day: CalendarDay) {
    if (!day || day.future) return;
    setSelectedDate(day.date);
  }

  function openCorrectionForm() {
    setCorrectionDate(dateKey(selectedDate));
    setCorrectionType(getDefaultCorrectionType(selectedRecord));
    setCorrectionError('');
    setRequestModal('correction');
  }

  function openLeaveForm() {
    setLeaveStartDate('');
    setLeaveEndDate('');
    setLeaveError('');
    setRequestModal('leave');
  }

  function submitCorrection() {
    const parsedDate = parseDate(correctionDate);
    if (!parsedDate || startOfDay(parsedDate) > today) {
      setCorrectionError('Enter a valid attendance date that is not in the future.');
      return;
    }
    if (!correctionDetails.trim() || !correctionReason.trim()) {
      setCorrectionError('Add the requested correction details and a reason.');
      return;
    }

    const request: CorrectionRequest = {
      id: `COR-${1043 + correctionRequests.length}`,
      date: correctionDate,
      punchType: correctionType,
      details: correctionDetails.trim(),
      reason: correctionReason.trim(),
      status: 'Pending',
    };
    setCorrectionRequests((current) => [request, ...current]);
    setRequestModal(null);
    setRequestTab('correction');
    setCorrectionDetails('');
    setCorrectionReason('');
    Alert.alert(
      'Request saved',
      'Your attendance correction is awaiting administrator review. The attendance record has not been changed.',
    );
  }

  function submitLeaveRequest() {
    const start = parseDate(leaveStartDate);
    const end = parseDate(leaveEndDate);
    if (!start || !end) {
      setLeaveError('Enter valid start and end dates in YYYY-MM-DD format.');
      return;
    }
    if (start > end) {
      setLeaveError('The end date must be on or after the start date.');
      return;
    }
    if (!leaveReason.trim()) {
      setLeaveError('Add a reason for your leave request.');
      return;
    }

    const request: LeaveRequest = {
      id: `LEV-${2082 + leaveRequests.length}`,
      type: leaveType,
      startDate: leaveStartDate,
      endDate: leaveEndDate,
      reason: leaveReason.trim(),
      status: 'Pending',
    };
    setLeaveRequests((current) => [request, ...current]);
    setRequestModal(null);
    setRequestTab('leave');
    setLeaveReason('');
    Alert.alert(
      'Request saved',
      'Your leave request is pending administrator approval.',
    );
  }

  async function downloadMonthlyReport() {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Use the mobile app',
        'Creating and sharing a local PDF report is supported in the Android and iOS app.',
      );
      return;
    }

    setIsGeneratingReport(true);
    try {
      const html = createReportHtml(monthLabel, records, monthSummary, leaveRequests);
      const result = await Print.printToFileAsync({ html });
      if (!result.uri) throw new Error('The PDF was created without a file location.');
      const sharingAvailable = await Sharing.isAvailableAsync();
      if (!sharingAvailable) {
        Alert.alert(
          'Report ready',
          'The attendance report is ready, but sharing is unavailable on this device.',
        );
        return;
      }
      await Sharing.shareAsync(result.uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Attendance report — ${monthLabel}`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected PDF error occurred.';
      Alert.alert('Could not create report', message);
    } finally {
      setIsGeneratingReport(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Animated.View entering={reduceMotion ? undefined : FadeInUp.duration(350)} style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle}>My Attendance</Text>
            <Text style={styles.headerSubtitle}>Track your attendance history</Text>
          </View>
          <View style={styles.headerIcon} accessible accessibilityLabel="Attendance calendar">
            <AppSymbol name="calendar" color={AttendancePalette.deepTeal} size={22} />
          </View>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(70).duration(360)}
          style={styles.todayCard}>
          <View style={styles.cardAccent} />
          <View style={styles.todayHeader}>
            <View style={styles.todayHeaderCopy}>
              <Text style={styles.sectionKicker}>TODAY&apos;S ATTENDANCE</Text>
              <Text style={styles.todayDate}>
                {formatDate(today, { month: 'short', day: 'numeric', year: 'numeric' })}
              </Text>
            </View>
            {todayRecord ? (
              <StatusBadge status={todayRecord.status} />
            ) : (
              <View style={styles.todayNoRecordBadge}>
                <Text style={styles.todayNoRecordText}>No record</Text>
              </View>
            )}
          </View>
          <Text style={styles.mockLabel}>ATTENDANCE RECORD</Text>
          <View style={styles.todayDivider} />
          <View style={styles.todayTimes}>
            <TodayTime
              label="FIRST IN"
              value={formatClock(todayRecord?.summary.firstIn ?? null)}
            />
            <TodayTime
              label="LAST OUT"
              value={formatClock(todayRecord?.summary.lastOut ?? null)}
            />
          </View>
          <View style={styles.hoursStrip}>
            <View style={styles.hoursIcon}>
              <AppSymbol name="clock" color={AttendancePalette.deepTeal} size={17} />
            </View>
            <Text style={styles.hoursLabel}>Calculated working time</Text>
            <Text style={styles.hoursValue}>
              {todayRecord ? formatDuration(todayRecord.summary.workingMinutes) : '—'}
            </Text>
          </View>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(130).duration(360)}
          style={styles.section}>
          <View style={styles.monthHeader}>
            <Pressable
              onPress={() => changeMonth(-1)}
              style={styles.monthButton}
              accessibilityRole="button"
              accessibilityLabel="Previous month">
              <AppSymbol name="chevron-left" color={AttendancePalette.deepTeal} size={18} />
            </Pressable>
            <View style={styles.monthTitleBlock}>
              <Text style={styles.monthTitle}>{monthLabel}</Text>
              <Text style={styles.mockMonthLabel}>Attendance calendar</Text>
            </View>
            <Pressable
              onPress={() => changeMonth(1)}
              disabled={!canGoNext}
              style={[styles.monthButton, !canGoNext && styles.disabledControl]}
              accessibilityRole="button"
              accessibilityLabel="Next month"
              accessibilityState={{ disabled: !canGoNext }}>
              <AppSymbol
                name="chevron-right"
                color={canGoNext ? AttendancePalette.deepTeal : AttendancePalette.secondaryText}
                size={18}
              />
            </Pressable>
          </View>

          <Animated.View
            key={monthLabel}
            entering={reduceMotion ? undefined : FadeInUp.duration(260)}
            style={styles.calendarCard}>
            <View style={styles.weekdayRow}>
              {WEEKDAYS.map((weekday) => (
                <Text key={weekday} style={styles.weekdayText}>{weekday}</Text>
              ))}
            </View>
            <View style={styles.calendarGrid}>
              {monthDays.map((day, index) => {
                if (!day) {
                  return <View key={`empty-${monthLabel}-${index}`} style={styles.calendarEmptyCell} />;
                }
                const isSelected = dateKey(selectedDate) === day.key;
                const color = day.record ? STATUS_COLORS[day.record.status] : null;
                const label = `${formatDate(day.date, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}${day.record ? `, ${STATUS_LABELS[day.record.status]}` : ', no attendance record'}`;
                return (
                  <Pressable
                    key={day.key}
                    onPress={() => selectCalendarDate(day)}
                    disabled={day.future}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    accessibilityState={{ selected: isSelected, disabled: day.future }}
                    style={[
                      styles.calendarCell,
                      isSelected && styles.calendarCellSelected,
                      day.future && styles.calendarCellFuture,
                    ]}>
                    <Text
                      style={[
                        styles.calendarDay,
                        isSelected && styles.calendarDaySelected,
                        day.future && styles.calendarDayFuture,
                      ]}>
                      {day.date.getDate()}
                    </Text>
                    {color ? (
                      <View style={[styles.calendarStatusDot, { backgroundColor: color }]} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.legendRow}>
              {ATTENDANCE_STATUSES.map((status) => (
                <View key={status} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: STATUS_COLORS[status] }]} />
                  <Text style={styles.legendText}>{STATUS_LABELS[status]}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.weekendNote}>Weekends and future dates have no attendance entry.</Text>
          </Animated.View>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(200).duration(360)}
          style={styles.section}>
          <SectionHeading
            title="Monthly Summary"
            subtitle={monthLabel}
          />
          <View style={styles.summaryGrid}>
            <SummaryCard label="Present" value={String(monthSummary.present)} color={STATUS_COLORS.present} />
            <SummaryCard label="Absent" value={String(monthSummary.absent)} color={STATUS_COLORS.absent} />
            <SummaryCard label="Late" value={String(monthSummary.late)} color={STATUS_COLORS.late} />
            <SummaryCard
              label="Working hours"
              value={formatDuration(monthSummary.workingMinutes)}
              color={AttendancePalette.deepTeal}
            />
          </View>
          <Text style={styles.monthExtraStats}>
            Leave {monthSummary.leave}  ·  Holidays {monthSummary.holiday}
          </Text>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(260).duration(360)}
          style={styles.section}>
          <SectionHeading
            title="Selected Day"
            subtitle={formatDate(selectedDate, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          />
          <View style={styles.detailsCard}>
            <View style={styles.detailsTop}>
              <View style={styles.detailsStatusLine}>
                {selectedRecord ? (
                  <StatusBadge status={selectedRecord.status} />
                ) : (
                  <Text style={styles.noRecordLabel}>
                    {selectedDate.getDay() === 0 || selectedDate.getDay() === 6
                      ? 'Weekend · no scheduled record'
                      : 'No attendance record'}
                  </Text>
                )}
              </View>
              <Text style={styles.detailsMockLabel}>ATTENDANCE DETAILS</Text>
            </View>
            <View style={styles.detailMetrics}>
              <DetailMetric
                label="First IN"
                value={formatClock(selectedRecord?.summary.firstIn ?? null)}
              />
              <DetailMetric
                label="Last OUT"
                value={formatClock(selectedRecord?.summary.lastOut ?? null)}
              />
              <DetailMetric
                label="Working time"
                value={selectedRecord ? formatDuration(selectedRecord.summary.workingMinutes) : '—'}
              />
            </View>
            {selectedRecord?.status === 'late' ? (
              <Text style={styles.detailInsight}>Late arrival: {formatDuration(selectedRecord.lateMinutes)}</Text>
            ) : selectedRecord?.status === 'present' ? (
              <Text style={styles.detailInsight}>Arrival within the scheduled shift.</Text>
            ) : null}
            {selectedRecord?.earlyExitMinutes ? (
              <View style={styles.insightLine}>
                <AppSymbol name="arrow-down" color={STATUS_COLORS.late} size={15} />
                <Text style={styles.earlyExitText}>
                  Early exit · {formatDuration(selectedRecord.earlyExitMinutes)}
                </Text>
              </View>
            ) : null}
            {selectedRecord?.overtimeMinutes ? (
              <View style={styles.insightLine}>
                <AppSymbol name="arrow-up" color={AttendancePalette.success} size={15} />
                <Text style={styles.overtimeText}>
                  Overtime · {formatDuration(selectedRecord.overtimeMinutes)}
                </Text>
              </View>
            ) : null}
            {selectedRecord?.summary.unmatchedPunchIds.length ? (
              <View style={styles.missingPunchNotice}>
                <AppSymbol name="alert" color={STATUS_COLORS.late} size={17} />
                <Text style={styles.missingPunchText}>
                  A punch needs review. Request a correction for administrator verification.
                </Text>
              </View>
            ) : null}
            <View style={styles.detailActions}>
              <Pressable
                onPress={openCorrectionForm}
                style={styles.secondaryAction}
                accessibilityRole="button">
                <AppSymbol name="plus" color={AttendancePalette.deepTeal} size={16} />
                <Text style={styles.secondaryActionText}>Request correction</Text>
              </Pressable>
            </View>
            <Text style={styles.readOnlyNote}>Attendance records can only be updated after administrator verification.</Text>
          </View>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(320).duration(360)}
          style={styles.section}>
          <SectionHeading title="Daily Punch Timeline" subtitle="Chronological punch events" />
          <View style={styles.timelineCard}>
            {selectedRecord?.punches.length ? (
              selectedRecord.punches.map((punch, index) => {
                const unmatched = selectedRecord.summary.unmatchedPunchIds.includes(punch.id);
                const isIn = punch.type === 'IN';
                return (
                  <View key={punch.id} style={styles.timelineRow}>
                    <View style={styles.timelineRail}>
                      <View
                        style={[
                          styles.timelineDot,
                          { backgroundColor: unmatched ? STATUS_COLORS.late : isIn ? AttendancePalette.deepTeal : AttendancePalette.champagneGold },
                        ]}
                      />
                      {index < selectedRecord.punches.length - 1 ? <View style={styles.timelineLine} /> : null}
                    </View>
                    <View style={styles.timelineEvent}>
                      <Text style={styles.timelineTime}>{formatClock(punch.minuteOfDay)}</Text>
                      <View style={styles.timelineEventCopy}>
                        <Text style={styles.timelineType}>{punch.type}</Text>
                        <Text style={[styles.timelineNote, unmatched && styles.timelineWarning]}>
                          {unmatched ? 'Unmatched · needs review' : isIn ? 'Entry event' : 'Exit event'}
                        </Text>
                      </View>
                      <View style={[styles.punchTag, isIn ? styles.punchTagIn : styles.punchTagOut]}>
                        <Text style={[styles.punchTagText, isIn ? styles.punchTagTextIn : styles.punchTagTextOut]}>
                          {punch.type}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            ) : (
              <Text style={styles.emptyTimeline}>
                No attendance events were recorded for this date.
              </Text>
            )}
            <View style={styles.timelineFooter}>
              <AppSymbol name="clock" color={AttendancePalette.deepTeal} size={15} />
              <Text style={styles.timelineFooterText}>
                Total working time: {selectedRecord
                  ? formatDuration(selectedRecord.summary.workingMinutes)
                  : '—'}
              </Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(380).duration(360)}
          style={styles.section}>
          <SectionHeading title="Overtime & Early Exit" subtitle="Monthly totals" />
          <View style={styles.timeInsightsCard}>
            <View style={styles.timeInsightBlock}>
              <View style={[styles.timeInsightIcon, styles.overtimeIcon]}>
                <AppSymbol name="arrow-up" color={AttendancePalette.success} size={17} />
              </View>
              <Text style={styles.timeInsightLabel}>Overtime</Text>
              <Text style={styles.timeInsightValue}>{formatDuration(monthSummary.overtimeMinutes)}</Text>
              <Text style={styles.timeInsightFoot}>total this month</Text>
            </View>
            <View style={styles.timeInsightDivider} />
            <View style={styles.timeInsightBlock}>
              <View style={[styles.timeInsightIcon, styles.earlyIcon]}>
                <AppSymbol name="arrow-down" color={STATUS_COLORS.late} size={17} />
              </View>
              <Text style={styles.timeInsightLabel}>Early exit</Text>
              <Text style={styles.timeInsightValue}>{formatDuration(monthSummary.earlyExitMinutes)}</Text>
              <Text style={styles.timeInsightFoot}>total this month</Text>
            </View>
          </View>
          <Text style={styles.shiftNote}>Scheduled hours are 9:00 AM–5:30 PM. Overtime and early exits reflect recorded punches.</Text>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(440).duration(360)}
          style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <SectionHeading title="Attendance History" subtitle={`${monthLabel} · newest first`} />
            <Pressable
              onPress={downloadMonthlyReport}
              disabled={isGeneratingReport}
              style={[styles.reportButton, isGeneratingReport && styles.disabledControl]}
              accessibilityRole="button"
              accessibilityLabel="Download monthly attendance report">
              <AppSymbol
                name={isGeneratingReport ? 'refresh' : 'file'}
                color={AttendancePalette.deepTeal}
                size={16}
              />
              <Text style={styles.reportButtonText}>{isGeneratingReport ? 'Creating…' : 'PDF'}</Text>
            </Pressable>
          </View>
          <View style={styles.historyCard}>
            {visibleHistory.length ? visibleHistory.map((record, index) => (
              <Pressable
                key={record.key}
                onPress={() => setSelectedDate(record.date)}
                accessibilityRole="button"
                accessibilityLabel={`${formatDate(record.date, { month: 'short', day: 'numeric', year: 'numeric' })}, ${statusLabel(record.status)}, view details`}
                style={[
                  styles.historyRow,
                  index < visibleHistory.length - 1 && styles.historyDivider,
                  record.key === dateKey(selectedDate) && styles.historyRowSelected,
                ]}>
                <View style={[styles.historyStatusBar, { backgroundColor: STATUS_COLORS[record.status] }]} />
                <View style={styles.historyMain}>
                  <View style={styles.historyTopLine}>
                    <Text style={styles.historyDate}>{formatDate(record.date, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}</Text>
                    <StatusBadge status={record.status} />
                  </View>
                  <Text style={styles.historyPunches}>
                    {formatClock(record.summary.firstIn)}  —  {formatClock(record.summary.lastOut)}
                  </Text>
                  <View style={styles.historyBottomLine}>
                    <Text style={styles.historyHours}>
                      {formatDuration(record.summary.workingMinutes)}
                    </Text>
                    {record.summary.unmatchedPunchIds.length ? (
                      <Text style={styles.historyFlag}>Punch needs review</Text>
                    ) : record.overtimeMinutes ? (
                      <Text style={styles.historyOvertime}>OT {formatDuration(record.overtimeMinutes)}</Text>
                    ) : record.earlyExitMinutes ? (
                      <Text style={styles.historyEarly}>Early {formatDuration(record.earlyExitMinutes)}</Text>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            )) : (
              <Text style={styles.emptyHistory}>No attendance records for this month.</Text>
            )}
          </View>
          {sortedHistory.length > 8 ? (
            <Pressable
              onPress={() => setShowAllHistory((current) => !current)}
              style={styles.showHistoryButton}
              accessibilityRole="button">
              <Text style={styles.showHistoryText}>{showAllHistory ? 'Show less' : 'View all records'}</Text>
            </Pressable>
          ) : null}
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(500).duration(360)}
          style={styles.section}>
          <SectionHeading title="Leave Balance" subtitle="Available leave balances" />
          <View style={styles.leaveBalanceCard}>
            {INITIAL_LEAVE_BALANCES.map((balance, index) => {
              const usedPercent = Math.min(100, (balance.used / balance.allocated) * 100);
              return (
                <View
                  key={balance.type}
                  style={[
                    styles.leaveBalanceRow,
                    index < INITIAL_LEAVE_BALANCES.length - 1 && styles.leaveBalanceDivider,
                  ]}>
                  <View style={styles.leaveBalanceHead}>
                    <Text style={styles.leaveTypeName}>{balance.type}</Text>
                    <Text style={styles.leaveRemaining}>{balance.remaining} days remaining</Text>
                  </View>
                  <View style={styles.leaveProgressTrack}>
                    <View style={[styles.leaveProgressFill, { width: `${usedPercent}%` }]} />
                  </View>
                  <Text style={styles.leaveBalanceMeta}>
                    Allocated {balance.allocated}  ·  Used {balance.used}  ·  Remaining {balance.remaining}
                  </Text>
                </View>
              );
            })}
            <Pressable onPress={openLeaveForm} style={styles.primaryAction} accessibilityRole="button">
              <AppSymbol name="plus" color={AttendancePalette.whiteSurface} size={17} />
              <Text style={styles.primaryActionText}>New leave request</Text>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(560).duration(360)}
          style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <SectionHeading title="Requests" subtitle="Request status and administrator remarks" />
            <Pressable
              onPress={() => {
                setRequestTab('correction');
                openCorrectionForm();
              }}
              style={styles.smallAddButton}
              accessibilityRole="button"
              accessibilityLabel="Create a correction request">
              <AppSymbol name="plus" color={AttendancePalette.deepTeal} size={17} />
            </Pressable>
          </View>
          <View style={styles.requestTabs}>
            <Pressable
              onPress={() => setRequestTab('correction')}
              style={[styles.requestTab, requestTab === 'correction' && styles.requestTabActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: requestTab === 'correction' }}>
              <Text style={[styles.requestTabText, requestTab === 'correction' && styles.requestTabTextActive]}>
                Corrections ({correctionRequests.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setRequestTab('leave')}
              style={[styles.requestTab, requestTab === 'leave' && styles.requestTabActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: requestTab === 'leave' }}>
              <Text style={[styles.requestTabText, requestTab === 'leave' && styles.requestTabTextActive]}>
                Leave ({leaveRequests.length})
              </Text>
            </Pressable>
          </View>
          {requestTab === 'correction' ? (
            <View style={styles.requestList}>
              {correctionRequests.map((request) => (
                <RequestCard
                  key={request.id}
                  id={request.id}
                  title={`${request.punchType} · ${request.details}`}
                  date={formatDate(parseDate(request.date) ?? today, { month: 'short', day: 'numeric', year: 'numeric' })}
                  detail={request.reason}
                  status={request.status}
                  remark={request.adminRemark}
                />
              ))}
              <Text style={styles.requestDisclaimer}>Submitting a correction never edits an attendance record; an administrator must review it.</Text>
            </View>
          ) : (
            <View style={styles.requestList}>
              {leaveRequests.map((request) => (
                <RequestCard
                  key={request.id}
                  id={request.id}
                  title={`${request.type} · ${request.reason}`}
                  date={`${formatDate(parseDate(request.startDate) ?? today, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })} – ${formatDate(parseDate(request.endDate) ?? today, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}`}
                  detail="Leave requests remain subject to administrator approval."
                  status={request.status}
                  remark={request.adminRemark}
                />
              ))}
              <Text style={styles.requestDisclaimer}>Leave requests require administrator approval.</Text>
            </View>
          )}
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(620).duration(360)}
          style={styles.syncCard}>
          <View style={[styles.syncIcon, isOffline && styles.syncIconOffline]}>
            <AppSymbol
              name={isOffline ? 'wifi-off' : 'wifi'}
              color={isOffline ? AttendancePalette.error : AttendancePalette.deepTeal}
              size={19}
            />
          </View>
          <View style={styles.syncCopy}>
            <Text style={styles.syncTitle}>{isOffline ? 'Offline mode' : 'Connectivity'}</Text>
            <Text style={styles.syncSubtitle}>
              {isOffline
                ? 'Offline · attendance information remains available'
                : networkState.isConnected === true
                  ? 'Online'
                  : 'Connection status unavailable'}
            </Text>
            <Text style={styles.syncTimestamp}>
              Last updated: {formatDate(MOCK_LAST_SAMPLE, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      <RequestFormModal
        visible={requestModal !== null}
        mode={requestModal}
        onClose={() => setRequestModal(null)}
        correctionDate={correctionDate}
        onCorrectionDateChange={setCorrectionDate}
        correctionType={correctionType}
        onCorrectionTypeChange={setCorrectionType}
        correctionDetails={correctionDetails}
        onCorrectionDetailsChange={setCorrectionDetails}
        correctionReason={correctionReason}
        onCorrectionReasonChange={setCorrectionReason}
        correctionError={correctionError}
        onSubmitCorrection={submitCorrection}
        leaveType={leaveType}
        onLeaveTypeChange={setLeaveType}
        leaveStartDate={leaveStartDate}
        onLeaveStartDateChange={setLeaveStartDate}
        leaveEndDate={leaveEndDate}
        onLeaveEndDateChange={setLeaveEndDate}
        leaveReason={leaveReason}
        onLeaveReasonChange={setLeaveReason}
        leaveError={leaveError}
        onSubmitLeave={submitLeaveRequest}
      />
    </SafeAreaView>
  );
}

function TodayTime({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.todayTimeColumn}>
      <Text style={styles.todayTimeLabel}>{label}</Text>
      <Text style={styles.todayTimeValue}>{value}</Text>
    </View>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
    </View>
  );
}

function DetailMetric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailMetric}>
      <Text style={styles.detailMetricLabel}>{label}</Text>
      <Text style={styles.detailMetricValue}>{value}</Text>
    </View>
  );
}

function RequestFormModal({
  visible,
  mode,
  onClose,
  correctionDate,
  onCorrectionDateChange,
  correctionType,
  onCorrectionTypeChange,
  correctionDetails,
  onCorrectionDetailsChange,
  correctionReason,
  onCorrectionReasonChange,
  correctionError,
  onSubmitCorrection,
  leaveType,
  onLeaveTypeChange,
  leaveStartDate,
  onLeaveStartDateChange,
  leaveEndDate,
  onLeaveEndDateChange,
  leaveReason,
  onLeaveReasonChange,
  leaveError,
  onSubmitLeave,
}: {
  visible: boolean;
  mode: RequestModal;
  onClose: () => void;
  correctionDate: string;
  onCorrectionDateChange: (value: string) => void;
  correctionType: CorrectionType;
  onCorrectionTypeChange: (value: CorrectionType) => void;
  correctionDetails: string;
  onCorrectionDetailsChange: (value: string) => void;
  correctionReason: string;
  onCorrectionReasonChange: (value: string) => void;
  correctionError: string;
  onSubmitCorrection: () => void;
  leaveType: LeaveType;
  onLeaveTypeChange: (value: LeaveType) => void;
  leaveStartDate: string;
  onLeaveStartDateChange: (value: string) => void;
  leaveEndDate: string;
  onLeaveEndDateChange: (value: string) => void;
  leaveReason: string;
  onLeaveReasonChange: (value: string) => void;
  leaveError: string;
  onSubmitLeave: () => void;
}) {
  const isCorrection = mode === 'correction';
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleGroup}>
              <Text style={styles.modalTitle}>
                {isCorrection ? 'Attendance correction' : 'Leave request'}
              </Text>
              <Text style={styles.modalSubtitle}>Requests are reviewed by an administrator</Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.modalClose}
              accessibilityRole="button"
              accessibilityLabel="Close form">
              <AppSymbol name="close" color={AttendancePalette.deepTeal} size={18} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalScrollContent}>
            {isCorrection ? (
              <>
                <FormLabel text="Attendance date" />
                <FormInput
                  value={correctionDate}
                  onChangeText={onCorrectionDateChange}
                  placeholder="YYYY-MM-DD"
                  accessibilityLabel="Attendance date in year month day format"
                  keyboardType="numbers-and-punctuation"
                />
                <FormLabel text="Punch issue" />
                <OptionChips
                  options={CORRECTION_TYPES}
                  selected={correctionType}
                  onSelect={onCorrectionTypeChange}
                />
                <FormLabel text="Requested correction details" />
                <FormInput
                  value={correctionDetails}
                  onChangeText={onCorrectionDetailsChange}
                  placeholder="Describe the punch that needs review"
                  accessibilityLabel="Requested correction details"
                  multiline
                />
                <FormLabel text="Reason" />
                <FormInput
                  value={correctionReason}
                  onChangeText={onCorrectionReasonChange}
                  placeholder="Explain why this correction is needed"
                  accessibilityLabel="Correction request reason"
                  multiline
                />
                <Text style={styles.modalReadOnlyNote}>
                  Attendance records remain unchanged until an administrator verifies a correction.
                </Text>
                {correctionError ? <Text style={styles.formError}>{correctionError}</Text> : null}
                <Pressable onPress={onSubmitCorrection} style={styles.modalSubmit} accessibilityRole="button">
                  <Text style={styles.modalSubmitText}>Save correction request</Text>
                </Pressable>
              </>
            ) : (
              <>
                <FormLabel text="Leave type" />
                <OptionChips
                  options={LEAVE_TYPES}
                  selected={leaveType}
                  onSelect={onLeaveTypeChange}
                />
                <FormLabel text="Start date" />
                <FormInput
                  value={leaveStartDate}
                  onChangeText={onLeaveStartDateChange}
                  placeholder="YYYY-MM-DD"
                  accessibilityLabel="Leave start date in year month day format"
                  keyboardType="numbers-and-punctuation"
                />
                <FormLabel text="End date" />
                <FormInput
                  value={leaveEndDate}
                  onChangeText={onLeaveEndDateChange}
                  placeholder="YYYY-MM-DD"
                  accessibilityLabel="Leave end date in year month day format"
                  keyboardType="numbers-and-punctuation"
                />
                <FormLabel text="Reason" />
                <FormInput
                  value={leaveReason}
                  onChangeText={onLeaveReasonChange}
                  placeholder="Add a brief reason"
                  accessibilityLabel="Leave request reason"
                  multiline
                />
                <Text style={styles.modalReadOnlyNote}>
                  Leave requests remain pending until an administrator approves them.
                </Text>
                {leaveError ? <Text style={styles.formError}>{leaveError}</Text> : null}
                <Pressable onPress={onSubmitLeave} style={styles.modalSubmit} accessibilityRole="button">
                  <Text style={styles.modalSubmitText}>Save leave request</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function FormLabel({ text }: { text: string }) {
  return <Text style={styles.formLabel}>{text}</Text>;
}

function FormInput({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  keyboardType,
  multiline = false,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  keyboardType?: 'default' | 'numbers-and-punctuation';
  multiline?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={AttendancePalette.secondaryText}
      accessibilityLabel={accessibilityLabel}
      keyboardType={keyboardType ?? 'default'}
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      style={[styles.formInput, multiline && styles.formInputMultiline]}
    />
  );
}

function OptionChips<T extends string>({
  options,
  selected,
  onSelect,
}: {
  options: T[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.optionChips}>
      {options.map((option) => (
        <Pressable
          key={option}
          onPress={() => onSelect(option)}
          style={[styles.optionChip, selected === option && styles.optionChipSelected]}
          accessibilityRole="radio"
          accessibilityState={{ selected: selected === option }}>
          <Text style={[styles.optionChipText, selected === option && styles.optionChipTextSelected]}>
            {option}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createReportHtml(
  monthLabel: string,
  records: AttendanceRecord[],
  summary: {
    present: number;
    absent: number;
    late: number;
    leave: number;
    holiday: number;
    workingMinutes: number;
    lateMinutes: number;
    earlyExitMinutes: number;
    overtimeMinutes: number;
  },
  leaveRequests: LeaveRequest[],
): string {
  const rows = records.map((record) => `
    <tr>
      <td>${escapeHtml(formatDate(record.date, { month: 'short', day: 'numeric', year: 'numeric' }))}</td>
      <td>${escapeHtml(STATUS_LABELS[record.status])}</td>
      <td>${escapeHtml(formatClock(record.summary.firstIn))}</td>
      <td>${escapeHtml(formatClock(record.summary.lastOut))}</td>
      <td>${escapeHtml(formatDuration(record.summary.workingMinutes))}</td>
      <td>${record.lateMinutes ? escapeHtml(formatDuration(record.lateMinutes)) : '—'}</td>
      <td>${record.earlyExitMinutes ? escapeHtml(formatDuration(record.earlyExitMinutes)) : '—'}</td>
      <td>${record.overtimeMinutes ? escapeHtml(formatDuration(record.overtimeMinutes)) : '—'}</td>
    </tr>`).join('');
  const leaveRows = leaveRequests.map((request) => `
    <tr>
      <td>${escapeHtml(request.type)}</td>
      <td>${escapeHtml(request.startDate)} – ${escapeHtml(request.endDate)}</td>
      <td>${escapeHtml(request.status)}</td>
      <td>${escapeHtml(request.reason)}</td>
    </tr>`).join('');

  return `<!doctype html>
  <html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <style>
    @page{size:A4 landscape;margin:22px}
    body{font-family:Arial,sans-serif;color:#19363a;margin:24px}
    header{background:#153E46;color:#fff;padding:22px;border-radius:12px}
    h1{font-size:26px;margin:0 0 7px} h2{font-size:20px;margin:24px 0 10px;color:#153E46}
    p{margin:5px 0;font-size:14px}.summary{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}
    .stat{background:#F7F3EA;border:1px solid #E5C99F;padding:10px;border-radius:8px;font-size:14px}
    table{width:100%;border-collapse:collapse;font-size:11px}
    th{background:#153E46;color:#fff;text-align:left}th,td{padding:8px 6px;border:1px solid #d6ddd9}
    tr:nth-child(even){background:#F7F3EA}.foot{margin-top:22px;color:#657579;font-size:12px}
  </style></head><body>
    <header><h1>Monthly Attendance Report</h1>
      <p>${escapeHtml(EMPLOYEE.name)} · ${escapeHtml(EMPLOYEE.id)}</p>
      <p>${escapeHtml(monthLabel)}</p>
    </header>
    <div class="summary">
      <div class="stat">Present: ${summary.present}</div>
      <div class="stat">Absent: ${summary.absent}</div>
      <div class="stat">Late: ${summary.late}</div>
      <div class="stat">Leave: ${summary.leave}</div>
      <div class="stat">Holidays: ${summary.holiday}</div>
      <div class="stat">Working time: ${escapeHtml(formatDuration(summary.workingMinutes))}</div>
      <div class="stat">Late time: ${escapeHtml(formatDuration(summary.lateMinutes))}</div>
      <div class="stat">Early exit: ${escapeHtml(formatDuration(summary.earlyExitMinutes))}</div>
      <div class="stat">Overtime: ${escapeHtml(formatDuration(summary.overtimeMinutes))}</div>
    </div>
    <h2>Date-wise attendance</h2>
    <table><thead><tr><th>Date</th><th>Status</th><th>First IN</th><th>Last OUT</th><th>Hours</th><th>Late</th><th>Early exit</th><th>Overtime</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="8">No dated attendance records.</td></tr>'}</tbody>
    </table>
    <h2>Leave request details</h2>
    <table><thead><tr><th>Type</th><th>Dates</th><th>Status</th><th>Reason</th></tr></thead>
      <tbody>${leaveRows || '<tr><td colspan="4">No leave requests recorded.</td></tr>'}</tbody>
    </table>
    <p class="foot">Attendance records are subject to administrator review.</p>
  </body></html>`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: AttendancePalette.ivory },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 36, gap: 22 },
  header: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerCopy: { gap: 3 },
  headerTitle: { color: AttendancePalette.primaryText, fontSize: 24, lineHeight: 29, fontWeight: '700' },
  headerSubtitle: { color: AttendancePalette.secondaryText, fontSize: 13 },
  headerIcon: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    borderRadius: 22, backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1, borderColor: AttendancePalette.border,
  },
  todayCard: { overflow: 'hidden', padding: 18, borderRadius: 22, backgroundColor: AttendancePalette.deepTeal },
  cardAccent: {
    position: 'absolute', top: 0, right: 28, width: 58, height: 3,
    borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: AttendancePalette.champagneGold,
  },
  todayHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  todayHeaderCopy: { flex: 1 },
  sectionKicker: { color: AttendancePalette.softGold, fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  todayDate: { marginTop: 6, color: AttendancePalette.ivory, fontSize: 15, fontWeight: '600' },
  mockLabel: { marginTop: 10, color: AttendancePalette.softGold, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  todayNoRecordBadge: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(247,243,234,0.12)' },
  todayNoRecordText: { color: AttendancePalette.ivory, fontSize: 13, fontWeight: '700' },
  todayDivider: { height: StyleSheet.hairlineWidth, marginVertical: 14, backgroundColor: 'rgba(247,243,234,0.18)' },
  todayTimes: { flexDirection: 'row', gap: 8 },
  todayTimeColumn: { flex: 1, gap: 5 },
  todayTimeLabel: { color: 'rgba(247,243,234,0.68)', fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  todayTimeValue: { color: AttendancePalette.whiteSurface, fontSize: 22, lineHeight: 27, fontWeight: '700' },
  hoursStrip: { minHeight: 48, flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingHorizontal: 10, borderRadius: 12, backgroundColor: 'rgba(247,243,234,0.10)' },
  hoursIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', marginRight: 9, borderRadius: 9, backgroundColor: AttendancePalette.softGold },
  hoursLabel: { flex: 1, color: AttendancePalette.ivory, fontSize: 14 },
  hoursValue: { color: AttendancePalette.softGold, fontSize: 20, fontWeight: '700' },
  section: { gap: 11 },
  monthHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  disabledControl: { opacity: 0.45 },
  monthTitleBlock: { flex: 1, alignItems: 'center' },
  monthTitle: { color: AttendancePalette.primaryText, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  mockMonthLabel: { marginTop: 2, color: AttendancePalette.secondaryText, fontSize: 13, textAlign: 'center' },
  calendarCard: { paddingHorizontal: 10, paddingTop: 12, paddingBottom: 12, borderRadius: 18, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  weekdayRow: { flexDirection: 'row', marginBottom: 4 },
  weekdayText: { flex: 1, color: AttendancePalette.secondaryText, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarCell: { width: '14.285%', height: 47, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  calendarEmptyCell: { width: '14.285%', height: 47 },
  calendarCellSelected: { backgroundColor: AttendancePalette.deepTeal },
  calendarCellFuture: { opacity: 0.35 },
  calendarDay: { color: AttendancePalette.primaryText, fontSize: 14, fontWeight: '600' },
  calendarDaySelected: { color: AttendancePalette.whiteSurface },
  calendarDayFuture: { color: AttendancePalette.secondaryText },
  calendarStatusDot: { width: 5, height: 5, marginTop: 3, borderRadius: 3 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 8, paddingTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { color: AttendancePalette.secondaryText, fontSize: 13 },
  weekendNote: { marginTop: 10, color: AttendancePalette.secondaryText, fontSize: 13, lineHeight: 18 },
  sectionHeading: { gap: 3, flex: 1 },
  sectionTitle: { color: AttendancePalette.primaryText, fontSize: 20, lineHeight: 25, fontWeight: '700' },
  sectionSubtitle: { color: AttendancePalette.secondaryText, fontSize: 13, lineHeight: 18 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  summaryCard: { width: '48.5%', minHeight: 96, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 15, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  summaryMark: { width: 18, height: 3, marginBottom: 8, borderRadius: 2 },
  summaryValue: { color: AttendancePalette.primaryText, fontSize: 24, lineHeight: 29, fontWeight: '700' },
  summaryLabel: { marginTop: 2, color: AttendancePalette.secondaryText, fontSize: 14 },
  monthExtraStats: { marginTop: -3, color: AttendancePalette.secondaryText, fontSize: 13 },
  detailsCard: { padding: 15, borderRadius: 17, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  detailsTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  detailsStatusLine: { flex: 1 },
  detailsMockLabel: { color: AttendancePalette.secondaryText, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  noRecordLabel: { color: AttendancePalette.secondaryText, fontSize: 14, fontWeight: '600' },
  detailMetrics: { flexDirection: 'row', marginTop: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AttendancePalette.border },
  detailMetric: { flex: 1, gap: 5 },
  detailMetricLabel: { color: AttendancePalette.secondaryText, fontSize: 13 },
  detailMetricValue: { color: AttendancePalette.primaryText, fontSize: 15, fontWeight: '700' },
  detailInsight: { marginTop: 12, color: AttendancePalette.secondaryText, fontSize: 14 },
  insightLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9 },
  earlyExitText: { color: STATUS_COLORS.late, fontSize: 14, fontWeight: '600' },
  overtimeText: { color: AttendancePalette.success, fontSize: 14, fontWeight: '600' },
  missingPunchNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12, padding: 10, borderRadius: 10, backgroundColor: '#B8732418' },
  missingPunchText: { flex: 1, color: '#835317', fontSize: 14, lineHeight: 20 },
  detailActions: { flexDirection: 'row', marginTop: 13 },
  secondaryAction: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, borderRadius: 11, backgroundColor: AttendancePalette.ivory },
  secondaryActionText: { color: AttendancePalette.deepTeal, fontSize: 16, fontWeight: '700' },
  readOnlyNote: { marginTop: 10, color: AttendancePalette.secondaryText, fontSize: 13, lineHeight: 18 },
  timelineCard: { padding: 15, borderRadius: 17, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  timelineRow: { minHeight: 57, flexDirection: 'row' },
  timelineRail: { width: 22, alignItems: 'center' },
  timelineDot: { width: 10, height: 10, marginTop: 5, borderRadius: 5, zIndex: 1 },
  timelineLine: { position: 'absolute', top: 13, bottom: -5, width: 1, backgroundColor: AttendancePalette.border },
  timelineEvent: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  timelineTime: { width: 78, color: AttendancePalette.primaryText, fontSize: 14, fontWeight: '700' },
  timelineEventCopy: { flex: 1 },
  timelineType: { color: AttendancePalette.primaryText, fontSize: 14, fontWeight: '700' },
  timelineNote: { marginTop: 2, color: AttendancePalette.secondaryText, fontSize: 13 },
  timelineWarning: { color: '#9B6220' },
  punchTag: { minWidth: 38, alignItems: 'center', paddingHorizontal: 7, paddingVertical: 4, borderRadius: 7 },
  punchTagIn: { backgroundColor: '#153E4614' },
  punchTagOut: { backgroundColor: '#D1A66B25' },
  punchTagText: { fontSize: 12, fontWeight: '700' },
  punchTagTextIn: { color: AttendancePalette.deepTeal },
  punchTagTextOut: { color: '#80551F' },
  emptyTimeline: { paddingVertical: 9, color: AttendancePalette.secondaryText, fontSize: 14, lineHeight: 20 },
  timelineFooter: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 6, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: AttendancePalette.border },
  timelineFooterText: { color: AttendancePalette.primaryText, fontSize: 13, fontWeight: '600' },
  timeInsightsCard: { flexDirection: 'row', padding: 14, borderRadius: 17, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  timeInsightBlock: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  timeInsightIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  overtimeIcon: { backgroundColor: '#2F806A18' },
  earlyIcon: { backgroundColor: '#B8732418' },
  timeInsightLabel: { marginTop: 8, color: AttendancePalette.secondaryText, fontSize: 14 },
  timeInsightValue: { marginTop: 3, color: AttendancePalette.primaryText, fontSize: 20, fontWeight: '700' },
  timeInsightFoot: { marginTop: 2, color: AttendancePalette.secondaryText, fontSize: 13 },
  timeInsightDivider: { width: StyleSheet.hairlineWidth, marginVertical: 5, backgroundColor: AttendancePalette.border },
  shiftNote: { color: AttendancePalette.secondaryText, fontSize: 13, lineHeight: 19 },
  sectionHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  reportButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, borderRadius: 10, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  reportButtonText: { color: AttendancePalette.deepTeal, fontSize: 16, fontWeight: '700' },
  historyCard: { overflow: 'hidden', borderRadius: 16, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  historyRow: { minHeight: 78, flexDirection: 'row', alignItems: 'stretch', paddingRight: 11 },
  historyRowSelected: { backgroundColor: '#153E4608' },
  historyDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AttendancePalette.border },
  historyStatusBar: { width: 3, marginRight: 10 },
  historyMain: { flex: 1, justifyContent: 'center', paddingVertical: 9 },
  historyTopLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  historyDate: { color: AttendancePalette.primaryText, fontSize: 14, fontWeight: '700' },
  historyPunches: { marginTop: 5, color: AttendancePalette.secondaryText, fontSize: 13 },
  historyBottomLine: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  historyHours: { color: AttendancePalette.primaryText, fontSize: 14, fontWeight: '600' },
  historyFlag: { color: '#9B6220', fontSize: 12, fontWeight: '600' },
  historyOvertime: { color: AttendancePalette.success, fontSize: 12, fontWeight: '600' },
  historyEarly: { color: STATUS_COLORS.late, fontSize: 12, fontWeight: '600' },
  emptyHistory: { padding: 14, color: AttendancePalette.secondaryText, fontSize: 14, lineHeight: 20 },
  showHistoryButton: { alignSelf: 'center', paddingVertical: 7, paddingHorizontal: 14 },
  showHistoryText: { color: AttendancePalette.deepTeal, fontSize: 15, fontWeight: '700' },
  leaveBalanceCard: { padding: 14, borderRadius: 17, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  leaveBalanceRow: { paddingVertical: 10 },
  leaveBalanceDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AttendancePalette.border },
  leaveBalanceHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  leaveTypeName: { color: AttendancePalette.primaryText, fontSize: 15, fontWeight: '700' },
  leaveRemaining: { color: AttendancePalette.deepTeal, fontSize: 13, fontWeight: '600' },
  leaveProgressTrack: { height: 5, marginTop: 9, borderRadius: 3, backgroundColor: AttendancePalette.ivory, overflow: 'hidden' },
  leaveProgressFill: { height: '100%', borderRadius: 3, backgroundColor: AttendancePalette.champagneGold },
  leaveBalanceMeta: { marginTop: 6, color: AttendancePalette.secondaryText, fontSize: 12 },
  primaryAction: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 10, borderRadius: 11, backgroundColor: AttendancePalette.deepTeal },
  primaryActionText: { color: AttendancePalette.whiteSurface, fontSize: 16, fontWeight: '700' },
  smallAddButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  requestTabs: { flexDirection: 'row', padding: 4, borderRadius: 12, backgroundColor: '#153E460D' },
  requestTab: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  requestTabActive: { backgroundColor: AttendancePalette.whiteSurface },
  requestTabText: { color: AttendancePalette.secondaryText, fontSize: 13, fontWeight: '600' },
  requestTabTextActive: { color: AttendancePalette.deepTeal, fontWeight: '700' },
  requestList: { gap: 9 },
  requestCard: { padding: 12, borderRadius: 14, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  requestTopLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  requestId: { color: AttendancePalette.secondaryText, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  requestTitle: { marginTop: 8, color: AttendancePalette.primaryText, fontSize: 15, fontWeight: '700', lineHeight: 21 },
  requestDate: { marginTop: 4, color: AttendancePalette.secondaryText, fontSize: 13 },
  requestDetail: { marginTop: 5, color: AttendancePalette.secondaryText, fontSize: 14, lineHeight: 20 },
  adminRemark: { marginTop: 7, color: AttendancePalette.deepTeal, fontSize: 14, lineHeight: 20 },
  requestDisclaimer: { color: AttendancePalette.secondaryText, fontSize: 13, lineHeight: 18 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 10 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  statusBadgeText: { fontSize: 13, fontWeight: '700' },
  syncCard: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderRadius: 15, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  syncIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#153E4610' },
  syncIconOffline: { backgroundColor: '#B7484814' },
  syncCopy: { flex: 1 },
  syncTitle: { color: AttendancePalette.primaryText, fontSize: 15, fontWeight: '700' },
  syncSubtitle: { marginTop: 3, color: AttendancePalette.secondaryText, fontSize: 13, lineHeight: 18 },
  syncTimestamp: { marginTop: 3, color: AttendancePalette.secondaryText, fontSize: 12, lineHeight: 17 },
  demoBadge: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, backgroundColor: AttendancePalette.ivory },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(16,47,54,0.42)' },
  modalSheet: { maxHeight: '90%', paddingTop: 18, paddingHorizontal: 20, paddingBottom: 18, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: AttendancePalette.ivory },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AttendancePalette.border },
  modalTitleGroup: { flex: 1 },
  modalTitle: { color: AttendancePalette.primaryText, fontSize: 18, fontWeight: '700' },
  modalSubtitle: { marginTop: 3, color: AttendancePalette.secondaryText, fontSize: 13, lineHeight: 18 },
  modalClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: AttendancePalette.whiteSurface },
  modalScrollContent: { paddingTop: 14, paddingBottom: 12 },
  formLabel: { marginTop: 12, marginBottom: 6, color: AttendancePalette.primaryText, fontSize: 14, fontWeight: '700' },
  formInput: { minHeight: 48, paddingHorizontal: 12, borderRadius: 11, color: AttendancePalette.primaryText, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border, fontSize: 15 },
  formInputMultiline: { minHeight: 84, paddingTop: 11 },
  optionChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  optionChip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: AttendancePalette.whiteSurface, borderWidth: 1, borderColor: AttendancePalette.border },
  optionChipSelected: { backgroundColor: AttendancePalette.deepTeal, borderColor: AttendancePalette.deepTeal },
  optionChipText: { color: AttendancePalette.secondaryText, fontSize: 13, fontWeight: '600' },
  optionChipTextSelected: { color: AttendancePalette.whiteSurface },
  modalReadOnlyNote: { marginTop: 12, color: AttendancePalette.secondaryText, fontSize: 13, lineHeight: 19 },
  formError: { marginTop: 10, color: AttendancePalette.error, fontSize: 14, lineHeight: 20 },
  modalSubmit: { minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 14, borderRadius: 12, backgroundColor: AttendancePalette.deepTeal },
  modalSubmitText: { color: AttendancePalette.whiteSurface, fontSize: 16, fontWeight: '700' },
});
