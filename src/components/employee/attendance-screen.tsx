import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  ImageBackground,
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
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  cancelAnimation,
  FadeIn,
  FadeInUp,
  FadeInDown,
  FadeOut,
  LinearTransition,
  SlideInRight,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AnimatedNumber,
  FloatingIcon,
  MotionPressable,
} from '@/components/employee/employee-home-ui';
import { DateField } from '@/components/ui/date-field';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { AttendancePalette, ThemeColors } from '@/constants/theme';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import {
  useAppStore,
  type AttendancePunch,
  type Employee,
  type EmployeeWorkspace,
} from '@/store/app-store';
import {
  calculateAttendancePercentage,
  resolveAttendanceDay,
  type AttendanceDayDisplayStatus,
} from '@/utils/attendance-view';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave' | 'holiday';
type RequestStatus = 'Pending' | 'Approved' | 'Rejected';
type CorrectionFilter = 'All' | RequestStatus;
type RequestModal = 'correction' | null;
type CorrectionType = 'Missing IN' | 'Missing OUT' | 'Incorrect time';
type AttendanceScreenName = 'overview' | 'calendar' | 'day-details' | 'history' | 'summary' | 'corrections';

type Punch = AttendancePunch;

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
  | 'plus'
  | 'chat'
  | 'history'
  | 'summary'
  | 'corrections'
  | 'back';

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
  chat: { ios: 'bubble.left', android: 'chat_bubble_outline', web: 'chat_bubble_outline' },
  history: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' },
  summary: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
  corrections: { ios: 'slider.horizontal.3', android: 'edit_note', web: 'edit_note' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
} as const;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ATTENDANCE_STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'leave', 'holiday'];
const CORRECTION_TYPES: CorrectionType[] = ['Missing IN', 'Missing OUT', 'Incorrect time'];
const CORRECTION_FILTERS: CorrectionFilter[] = ['All', 'Pending', 'Approved', 'Rejected'];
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
const WEEKLY_TARGET_MINUTES = 40 * 60;

const STATUS_COLORS: Record<AttendanceStatus, string> = {
  present: AttendancePalette.present,
  absent: AttendancePalette.absent,
  late: AttendancePalette.late,
  leave: AttendancePalette.leave,
  holiday: AttendancePalette.holiday,
};

const STATUS_TINTS: Record<AttendanceStatus, string> = {
  present: AttendancePalette.presentTint,
  absent: AttendancePalette.absentTint,
  late: AttendancePalette.lateTint,
  leave: AttendancePalette.leaveTint,
  holiday: AttendancePalette.neutralTint,
};

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  leave: 'Leave',
  holiday: 'Holiday',
};

const ATTENDANCE_BANNER_IMAGE = require('../../../assets/images/attendance.jpg');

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

function toLocalAttendanceStatus(
  status: AttendanceDayDisplayStatus,
): AttendanceStatus | null {
  switch (status) {
    case 'Present':
      return 'present';
    case 'Absent':
      return 'absent';
    case 'Late':
      return 'late';
    case 'Leave':
      return 'leave';
    case 'Holiday':
      return 'holiday';
    default:
      return null;
  }
}

function buildAttendanceRecord(
  date: Date,
  today: Date,
  workspace: EmployeeWorkspace,
): AttendanceRecord | null {
  const normalizedDate = startOfDay(date);
  if (normalizedDate > today) return null;

  const resolvedDay = resolveAttendanceDay({
    employeeKey: workspace.employee.key,
    dateKey: dateKey(normalizedDate),
    dayOfWeek: normalizedDate.getDay(),
    todayKey: dateKey(today),
    attendanceRecords: workspace.attendanceRecords,
    holidays: workspace.holidays,
    leaveRequests: workspace.leaveRequests,
  });
  const status = toLocalAttendanceStatus(resolvedDay.status);
  if (!status) return null;

  const punches = [...(resolvedDay.record?.punches ?? [])].sort(
    (left, right) => left.minuteOfDay - right.minuteOfDay,
  );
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

function getCalendarDays(
  monthDate: Date,
  today: Date,
  workspace: EmployeeWorkspace,
): CalendarDay[] {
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
      record: buildAttendanceRecord(date, today, workspace),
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

function StatusBadge({ status }: { status: RequestStatus | AttendanceStatus }) {
  const color = isAttendanceStatus(status)
    ? STATUS_COLORS[status]
    : status === 'Approved'
      ? AttendancePalette.success
      : status === 'Rejected'
        ? AttendancePalette.error
        : AttendancePalette.late;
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

function CorrectionStatusCounts({
  pending,
  approved,
  rejected,
}: {
  pending: number;
  approved: number;
  rejected: number;
}) {
  return (
    <View style={styles.correctionCountRow}>
      <CorrectionCount label="Pending" value={pending} />
      <CorrectionCount label="Approved" value={approved} />
      <CorrectionCount label="Rejected" value={rejected} />
    </View>
  );
}

function CorrectionCount({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.correctionCount}>
      <AnimatedNumber value={value} style={styles.correctionCountValue} />
      <Text style={styles.correctionCountLabel}>{label}</Text>
    </View>
  );
}

function CorrectionFilterBar({
  value,
  onChange,
}: {
  value: CorrectionFilter;
  onChange: (filter: CorrectionFilter) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [containerWidth, setContainerWidth] = useState(0);
  const indicatorOffset = useSharedValue(0);
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorOffset.value }],
  }));
  useEffect(() => {
    const filterIndex = CORRECTION_FILTERS.indexOf(value);
    const chipWidth = Math.max(containerWidth - 8, 0) / CORRECTION_FILTERS.length;
    const nextOffset = chipWidth * filterIndex;
    if (reduceMotion) {
      indicatorOffset.value = nextOffset;
      return;
    }

    indicatorOffset.value = withTiming(nextOffset, { duration: 280 });
  }, [containerWidth, indicatorOffset, reduceMotion, value]);

  return (
    <View
      style={styles.correctionFilterTrack}
      onLayout={(event) => setContainerWidth(event.nativeEvent.layout.width)}>
      <Animated.View
        style={[
          styles.correctionFilterIndicator,
          { width: Math.max(containerWidth - 8, 0) / CORRECTION_FILTERS.length },
          indicatorStyle,
        ]}
      />
      {CORRECTION_FILTERS.map((filter) => (
        <MotionPressable
          key={filter}
          onPress={() => onChange(filter)}
          accessibilityRole="button"
          accessibilityState={{ selected: filter === value }}
          style={styles.correctionFilterButton}>
          <Text
            style={[
              styles.correctionFilterText,
              filter === value && styles.correctionFilterTextSelected,
            ]}>
            {filter}
          </Text>
        </MotionPressable>
      ))}
    </View>
  );
}

function CorrectionTimelineNode({ status }: { status: RequestStatus }) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 1 - pulse.value * 0.18,
    transform: [{ scale: 1 + pulse.value * 0.12 }],
  }));
  const isPending = status === 'Pending';
  const color =
    status === 'Approved'
      ? AttendancePalette.success
      : status === 'Rejected'
        ? AttendancePalette.error
        : AttendancePalette.late;
  const icon: IconName = isPending ? 'clock' : status === 'Approved' ? 'check' : 'close';

  useEffect(() => {
    if (reduceMotion || !isPending) {
      pulse.value = 0;
      return;
    }

    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1100 }),
        withTiming(0, { duration: 1100 }),
      ),
      -1,
    );
    return () => cancelAnimation(pulse);
  }, [isPending, pulse, reduceMotion]);

  return (
    <Animated.View
      style={[
        styles.correctionTimelineNode,
        { backgroundColor: `${color}1A` },
        isPending && !reduceMotion ? pulseStyle : undefined,
      ]}>
      <AppSymbol name={icon} color={color} size={15} />
    </Animated.View>
  );
}

function CorrectionSteps({ status }: { status: RequestStatus }) {
  const isPending = status === 'Pending';
  const decisionColor =
    status === 'Approved'
      ? AttendancePalette.success
      : status === 'Rejected'
        ? AttendancePalette.error
        : AttendancePalette.primary;
  const steps = [
    { label: 'Submitted', complete: true, active: false },
    { label: 'In review', complete: !isPending, active: isPending },
    { label: 'Decision', complete: !isPending, active: !isPending },
  ];

  return (
    <View style={styles.correctionSteps}>
      {steps.map((step, index) => (
        <View key={step.label} style={styles.correctionStep}>
          <View style={styles.correctionStepRow}>
            <View
              style={[
                styles.correctionStepDot,
                (step.complete || step.active) && {
                  backgroundColor: index === 2 ? decisionColor : AttendancePalette.primary,
                },
              ]}>
              {step.complete ? (
                <AppSymbol
                  name={index === 2 && status === 'Rejected' ? 'close' : 'check'}
                  color={AttendancePalette.card}
                  size={9}
                />
              ) : null}
            </View>
            {index < steps.length - 1 ? (
              <View
                style={[
                  styles.correctionStepConnector,
                  step.complete && { backgroundColor: AttendancePalette.primary },
                ]}
              />
            ) : null}
          </View>
          <Text
            style={[
              styles.correctionStepLabel,
              (step.complete || step.active) && styles.correctionStepLabelActive,
            ]}>
            {step.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function CorrectionRequestCard({
  request,
  expanded,
  onToggle,
  today,
}: {
  request: EmployeeWorkspace['correctionRequests'][number];
  expanded: boolean;
  onToggle: () => void;
  today: Date;
}) {
  const reduceMotion = useReducedMotion();
  const requestDate = parseDate(request.date) ?? today;
  const month = formatDate(requestDate, { month: 'short' }).toUpperCase();
  const day = formatDate(requestDate, { day: '2-digit' });

  return (
    <Animated.View
      layout={reduceMotion ? undefined : LinearTransition.duration(280)}
      style={styles.correctionCard}>
      <MotionPressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${request.punchType}, ${request.status}, ${request.id}`}
        style={styles.correctionCardHeader}>
        <View style={styles.correctionDateBlock}>
          <Text style={styles.correctionDateDay}>{day}</Text>
          <Text style={styles.correctionDateMonth}>{month}</Text>
        </View>
        <View style={styles.correctionCardCopy}>
          <View style={styles.correctionCardMeta}>
            <Text style={styles.correctionRequestId}>{request.id}</Text>
            <StatusBadge status={request.status} />
          </View>
          <Text style={styles.correctionRequestType}>{request.punchType}</Text>
          <Text style={styles.correctionDescription}>{request.details}</Text>
        </View>
      </MotionPressable>
      {expanded ? (
        <Animated.View
          entering={reduceMotion ? undefined : FadeInDown.duration(240)}
          exiting={reduceMotion ? undefined : FadeOut.duration(180)}
          style={styles.correctionExpanded}>
          <Text style={styles.correctionExpandedLabel}>Reason</Text>
          <Text style={styles.correctionReason}>{request.reason}</Text>
          <View style={styles.correctionRemarkBubble}>
            <View style={styles.correctionRemarkHeading}>
              <AppSymbol name="chat" color={AttendancePalette.primary} size={14} />
              <Text style={styles.correctionExpandedLabel}>Admin remark</Text>
            </View>
            <Text style={styles.correctionRemarkText}>
              {request.adminRemark ?? 'No remark yet'}
            </Text>
          </View>
          <CorrectionSteps status={request.status} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function CorrectionsTimeline({
  requests,
  expandedId,
  onToggle,
  today,
}: {
  requests: EmployeeWorkspace['correctionRequests'];
  expandedId: string | null;
  onToggle: (id: string) => void;
  today: Date;
}) {
  const reduceMotion = useReducedMotion();
  const [timelineHeight, setTimelineHeight] = useState(0);
  const drawProgress = useSharedValue(reduceMotion ? 1 : 0);
  const lineStyle = useAnimatedStyle(() => ({
    height: Math.max(timelineHeight - 38, 0) * drawProgress.value,
  }));

  useEffect(() => {
    if (reduceMotion) {
      drawProgress.value = 1;
      return;
    }

    drawProgress.value = 0;
    drawProgress.value = withTiming(1, { duration: 360 });
    return () => cancelAnimation(drawProgress);
  }, [drawProgress, reduceMotion, timelineHeight]);

  return (
    <View
      style={styles.correctionTimeline}
      onLayout={(event) => setTimelineHeight(event.nativeEvent.layout.height)}>
      <Animated.View style={[styles.correctionTimelineSpine, lineStyle]} />
      {requests.map((request, index) => (
        <Animated.View
          key={request.id}
          entering={reduceMotion ? undefined : SlideInRight.delay(index * 70).duration(320)}
          layout={reduceMotion ? undefined : LinearTransition.duration(260)}
          style={styles.correctionTimelineItem}>
          <View style={styles.correctionNodeGutter}>
            <CorrectionTimelineNode status={request.status} />
          </View>
          <CorrectionRequestCard
            request={request}
            expanded={expandedId === request.id}
            onToggle={() => onToggle(request.id)}
            today={today}
          />
        </Animated.View>
      ))}
    </View>
  );
}

export function EmployeeAttendanceScreen({
  screen,
  selectedDateKey,
}: {
  screen: AttendanceScreenName;
  selectedDateKey?: string;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const addCorrectionRequest = useAppStore((state) => state.addCorrectionRequest);
  const today = useMemo(() => startOfDay(new Date()), []);
  const initialSelectedDate = parseDate(selectedDateKey ?? '') ?? today;
  const [monthDate, setMonthDate] = useState(
    () => new Date(initialSelectedDate.getFullYear(), initialSelectedDate.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate);
  const [selectedWeekDateKey, setSelectedWeekDateKey] = useState(() => dateKey(today));
  const [requestModal, setRequestModal] = useState<RequestModal>(null);
  const [correctionDate, setCorrectionDate] = useState(dateKey(today));
  const [correctionType, setCorrectionType] = useState<CorrectionType>('Missing OUT');
  const [correctionDetails, setCorrectionDetails] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionError, setCorrectionError] = useState('');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [correctionFilter, setCorrectionFilter] = useState<CorrectionFilter>('All');
  const [expandedCorrectionId, setExpandedCorrectionId] = useState<string | null>(null);
  const correctionRequests = useMemo(
    () => workspace?.correctionRequests ?? [],
    [workspace?.correctionRequests],
  );
  const correctionCounts = useMemo(
    () => ({
      pending: correctionRequests.filter((request) => request.status === 'Pending').length,
      approved: correctionRequests.filter((request) => request.status === 'Approved').length,
      rejected: correctionRequests.filter((request) => request.status === 'Rejected').length,
    }),
    [correctionRequests],
  );
  const visibleCorrectionRequests = useMemo(
    () => correctionFilter === 'All'
      ? correctionRequests
      : correctionRequests.filter((request) => request.status === correctionFilter),
    [correctionFilter, correctionRequests],
  );

  const monthDays = useMemo(
    () => workspace ? getCalendarDays(monthDate, today, workspace) : [],
    [monthDate, today, workspace],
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
  const summaryWeeks = useMemo(() => {
    const weeks: { label: string; workingMinutes: number }[] = [];
    for (let weekStart = 0; weekStart < monthDays.length; weekStart += 7) {
      const days = monthDays.slice(weekStart, weekStart + 7);
      if (!days.some(Boolean)) continue;
      weeks.push({
        label: `W${weeks.length + 1}`,
        workingMinutes: days.reduce(
          (total, day) => total + (day?.record?.summary.workingMinutes ?? 0),
          0,
        ),
      });
    }
    return weeks;
  }, [monthDays]);
  const sortedHistory = useMemo(
    () => [...records].sort((a, b) => b.date.getTime() - a.date.getTime()),
    [records],
  );
  const canGoNext = monthDate.getFullYear() < today.getFullYear() ||
    (monthDate.getFullYear() === today.getFullYear() &&
      monthDate.getMonth() < today.getMonth());
  const todayRecord = workspace ? buildAttendanceRecord(today, today, workspace) : null;
  const todayResolved = workspace
    ? resolveAttendanceDay({
        employeeKey: workspace.employee.key,
        dateKey: dateKey(today),
        dayOfWeek: today.getDay(),
        todayKey: dateKey(today),
        attendanceRecords: workspace.attendanceRecords,
        holidays: workspace.holidays,
        leaveRequests: workspace.leaveRequests,
      })
    : null;
  const isTodayOff =
    todayResolved?.status === 'Weekend' || todayResolved?.status === 'Holiday';
  const monthLabel = `${MONTH_NAMES[monthDate.getMonth()]} ${monthDate.getFullYear()}`;
  const attendancePercent = calculateAttendancePercentage(monthSummary);
  const presentAndLateCount = monthSummary.present + monthSummary.late;
  const trackedDaysCount = monthSummary.present + monthSummary.late + monthSummary.absent;
  const weekDays = useMemo(() => {
    if (!workspace) return [];
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
      const key = dateKey(date);
      return {
        date,
        key,
        future: date > today,
        record: buildAttendanceRecord(date, today, workspace),
      };
    });
  }, [today, workspace]);
  const selectedWeekDay =
    weekDays.find((day) => day.key === selectedWeekDateKey) ??
    weekDays.find((day) => day.key === dateKey(today)) ??
    weekDays[0] ??
    null;
  const maxWeekMinutes = Math.max(
    WEEKLY_TARGET_MINUTES,
    ...summaryWeeks.map((week) => week.workingMinutes),
  );
  const enter = (delay = 0) => reduceMotion
    ? undefined
    : FadeInUp.delay(delay).duration(320);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(employee)/home');
    }
  }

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
    router.push(`/(employee)/attendance/day-details?date=${day.key}`);
  }

  function openCorrectionForm() {
    setCorrectionDate(dateKey(selectedDate));
    setCorrectionType(getDefaultCorrectionType(selectedRecord));
    setCorrectionError('');
    setRequestModal('correction');
  }

  function submitCorrection() {
    const parsedDate = parseDate(correctionDate);
    if (!parsedDate || startOfDay(parsedDate) > today) {
      setCorrectionError('Check the date.');
      return;
    }
    if (!correctionDetails.trim() || !correctionReason.trim()) {
      setCorrectionError('Add details and reason.');
      return;
    }

    if (!workspace) {
      setCorrectionError('Employee unavailable.');
      return;
    }

    try {
      addCorrectionRequest(workspace.employee.key, {
        date: correctionDate,
        punchType: correctionType,
        details: correctionDetails.trim(),
        reason: correctionReason.trim(),
      });
    } catch (requestError) {
      setCorrectionError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not save request.',
      );
      return;
    }
    setRequestModal(null);
    setCorrectionDetails('');
    setCorrectionReason('');
    Alert.alert(
      'Request saved',
      'Pending admin review. Record unchanged.',
    );
  }

  async function downloadMonthlyReport() {
    if (!workspace) {
      Alert.alert('Report unavailable', 'Employee information is unavailable.');
      return;
    }
    if (Platform.OS === 'web') {
      Alert.alert(
        'Use the mobile app',
        'Creating and sharing a local PDF report is supported in the Android and iOS app.',
      );
      return;
    }

    setIsGeneratingReport(true);
    try {
      const html = createReportHtml(
        monthLabel,
        records,
        monthSummary,
        workspace.employee,
      );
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

  if (!isHydrated || !workspace) {
    return <EmployeeWorkspaceState loading={!isHydrated} onBack={goBack} />;
  }

  if (screen === 'history') {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <FlatList
          data={sortedHistory}
          keyExtractor={(record) => record.key}
          contentContainerStyle={styles.screenContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              <View style={styles.pageHeader}>
                <MotionPressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back" style={styles.backButton}>
                  <AppSymbol name="back" color={AttendancePalette.dark} size={20} />
                </MotionPressable>
                <Text style={styles.pageTitle}>History</Text>
                <MotionPressable
                  onPress={downloadMonthlyReport}
                  disabled={isGeneratingReport}
                  accessibilityRole="button"
                  accessibilityLabel="Download PDF"
                  style={[styles.reportButton, isGeneratingReport && styles.disabledControl]}>
                  <AppSymbol name={isGeneratingReport ? 'refresh' : 'file'} color={AttendancePalette.primary} size={17} />
                  <Text style={styles.reportButtonText}>{isGeneratingReport ? 'Wait' : 'PDF'}</Text>
                </MotionPressable>
              </View>
              <View style={styles.monthHeader}>
                <MotionPressable onPress={() => changeMonth(-1)} accessibilityRole="button" accessibilityLabel="Previous month" style={styles.monthButton}>
                  <AppSymbol name="chevron-left" color={AttendancePalette.dark} size={18} />
                </MotionPressable>
                <Text style={styles.monthTitle}>{monthLabel}</Text>
                <MotionPressable
                  onPress={() => changeMonth(1)}
                  disabled={!canGoNext}
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                  style={[styles.monthButton, !canGoNext && styles.disabledControl]}>
                  <AppSymbol name="chevron-right" color={AttendancePalette.dark} size={18} />
                </MotionPressable>
              </View>
            </View>
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={enter(index * 45)}>
              <MotionPressable
                onPress={() => router.push(`/(employee)/attendance/calendar?date=${item.key}`)}
                accessibilityRole="button"
                accessibilityLabel={`${formatDate(item.date, { month: 'short', day: 'numeric' })}, ${statusLabel(item.status)}, day details`}
                style={styles.historyRow}>
                <View style={[styles.historyStatusBar, { backgroundColor: STATUS_COLORS[item.status] }]} />
                <View style={styles.historyMain}>
                  <View style={styles.historyTopLine}>
                    <Text style={styles.historyDate}>{formatDate(item.date, { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
                    <StatusBadge status={item.status} />
                  </View>
                  <View style={styles.historyBottomLine}>
                    <Text style={styles.historyPunches}>{formatClock(item.summary.firstIn)}  ?  {formatClock(item.summary.lastOut)}</Text>
                    <Text style={styles.historyHours}>{formatDuration(item.summary.workingMinutes)}</Text>
                  </View>
                  {item.summary.unmatchedPunchIds.length ? (
                    <Text style={styles.historyFlag}>Punch needs review</Text>
                  ) : item.overtimeMinutes ? (
                    <Text style={styles.historyOvertime}>OT {formatDuration(item.overtimeMinutes)}</Text>
                  ) : item.earlyExitMinutes ? (
                    <Text style={styles.historyEarly}>Early {formatDuration(item.earlyExitMinutes)}</Text>
                  ) : null}
                </View>
              </MotionPressable>
            </Animated.View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <FloatingIcon><AppSymbol name="history" color={AttendancePalette.primary} size={25} /></FloatingIcon>
              <Text style={styles.emptyTitle}>No history</Text>
            </View>
          }
        />
      </SafeAreaView>
    );
  }

  const header = (title: string) => (
    <View style={styles.pageHeader}>
      <MotionPressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back" style={styles.backButton}>
        <AppSymbol name="back" color={AttendancePalette.dark} size={20} />
      </MotionPressable>
      <Text style={styles.pageTitle}>{title}</Text>
      <View style={styles.headerSpacer} />
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={AttendancePalette.ivory} />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          screen === 'overview' ? styles.overviewContent : styles.screenContent,
          screen === 'summary' && styles.summaryContent,
          screen === 'corrections' && styles.correctionsContent,
        ]}
        showsVerticalScrollIndicator={false}>
        {screen === 'overview' ? (
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(180)}>
            <ImageBackground
              source={ATTENDANCE_BANNER_IMAGE}
              resizeMode="cover"
              style={styles.overviewBanner}>
              <View style={styles.overviewBannerOverlay} />
              <Text style={styles.overviewBannerTitle}>
                Your {MONTH_NAMES[today.getMonth()]}
              </Text>
              <Text style={styles.overviewBannerSubtitle}>
                {presentAndLateCount} of {trackedDaysCount} days in
              </Text>
            </ImageBackground>

            <View style={styles.overviewBody}>
              <View style={styles.todayStrip}>
                {isTodayOff ? (
                  <View style={styles.todayOffRow}>
                    <Text style={styles.todayOffLabel}>
                      {todayResolved?.status === 'Holiday' ? 'Holiday' : 'Weekend'}
                    </Text>
                    <View style={styles.todayOffBadge}>
                      <Text style={styles.todayOffBadgeText}>No shift today</Text>
                    </View>
                  </View>
                ) : (
                  <>
                    <View style={styles.todayStripItem}>
                      <Text style={styles.todayStripLabel}>In</Text>
                      <Text style={styles.todayStripValue}>
                        {formatClock(todayRecord?.summary.firstIn ?? null)}
                      </Text>
                    </View>
                    <View style={styles.todayStripDivider} />
                    <View style={styles.todayStripItem}>
                      <Text style={styles.todayStripLabel}>Out</Text>
                      <Text style={styles.todayStripValue}>
                        {formatClock(todayRecord?.summary.lastOut ?? null)}
                      </Text>
                    </View>
                    <View style={styles.todayStripStatus}>
                      {todayRecord ? (
                        <StatusBadge status={todayRecord.status} />
                      ) : (
                        <View style={styles.heroStatusBadge}>
                          <Text style={styles.heroStatusText}>Not marked</Text>
                        </View>
                      )}
                    </View>
                  </>
                )}
              </View>

              <View style={styles.overviewSection}>
                <Text style={styles.overviewSectionTitle}>This week</Text>
                <View style={styles.weekStripCard}>
                  <View style={styles.weekStripRow}>
                    {weekDays.map((day) => {
                      const isSelected = selectedWeekDay?.key === day.key;
                      const dotColor = day.record ? STATUS_COLORS[day.record.status] : null;
                      return (
                        <MotionPressable
                          key={day.key}
                          onPress={() => setSelectedWeekDateKey(day.key)}
                          disabled={day.future}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isSelected, disabled: day.future }}
                          accessibilityLabel={formatDate(day.date, {
                            weekday: 'long',
                            month: 'short',
                            day: 'numeric',
                          })}
                          style={[
                            styles.weekDayCell,
                            isSelected && styles.weekDayCellSelected,
                            day.future && styles.weekDayCellFuture,
                          ]}>
                          <Text
                            style={[
                              styles.weekDayLetter,
                              isSelected && styles.weekDayTextSelected,
                            ]}>
                            {WEEKDAYS[day.date.getDay()][0]}
                          </Text>
                          <Text
                            style={[
                              styles.weekDayNum,
                              isSelected && styles.weekDayTextSelected,
                            ]}>
                            {day.date.getDate()}
                          </Text>
                          <View
                            style={[
                              styles.weekDayDot,
                              {
                                backgroundColor: isSelected
                                  ? ThemeColors.charcoal
                                  : dotColor ?? 'transparent',
                              },
                            ]}
                          />
                        </MotionPressable>
                      );
                    })}
                  </View>

                  {selectedWeekDay ? (
                    <View style={styles.weekPunchPanel}>
                      <View style={styles.weekPunchHeader}>
                        <Text style={styles.weekPunchDate}>
                          {formatDate(selectedWeekDay.date, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </Text>
                        {selectedWeekDay.record ? (
                          <Text style={styles.weekPunchHours}>
                            {formatDuration(selectedWeekDay.record.summary.workingMinutes)}
                          </Text>
                        ) : (
                          <Text style={styles.weekPunchEmptyLabel}>
                            {selectedWeekDay.date.getDay() === 0 ||
                            selectedWeekDay.date.getDay() === 6
                              ? 'Weekend'
                              : 'No record'}
                          </Text>
                        )}
                      </View>
                      {selectedWeekDay.record?.punches.length ? (
                        <View style={styles.weekPunchList}>
                          {selectedWeekDay.record.punches.map((punch) => {
                            const unmatched =
                              selectedWeekDay.record?.summary.unmatchedPunchIds.includes(
                                punch.id,
                              ) ?? false;
                            return (
                              <View key={punch.id} style={styles.weekPunchRow}>
                                <View
                                  style={[
                                    styles.weekPunchDot,
                                    {
                                      backgroundColor: unmatched
                                        ? STATUS_COLORS.late
                                        : punch.type === 'IN'
                                          ? ThemeColors.primary
                                          : ThemeColors.secondaryText,
                                    },
                                  ]}
                                />
                                <Text style={styles.weekPunchTime}>
                                  {formatClock(punch.minuteOfDay)}
                                </Text>
                                <Text style={styles.weekPunchType}>
                                  {punch.type}
                                  {unmatched ? ' · Needs review' : ''}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      ) : (
                        <Text style={styles.weekNoPunchesText}>No punches recorded</Text>
                      )}
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={styles.overviewSection}>
                <View style={styles.navListCard}>
                  {[
                    {
                      icon: 'calendar' as const,
                      label: 'Calendar',
                      route: '/(employee)/attendance/calendar' as const,
                    },
                    {
                      icon: 'history' as const,
                      label: 'History',
                      route: '/(employee)/attendance/history' as const,
                    },
                    {
                      icon: 'summary' as const,
                      label: 'Summary',
                      route: '/(employee)/attendance/summary' as const,
                    },
                    {
                      icon: 'corrections' as const,
                      label: 'Corrections',
                      route: '/(employee)/attendance/corrections' as const,
                    },
                  ].map((item, index) => (
                    <View key={item.label}>
                      <AttendanceAction
                        icon={item.icon}
                        label={item.label}
                        onPress={() => router.push(item.route)}
                      />
                      {index < 3 ? <View style={styles.navListDivider} /> : null}
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </Animated.View>
        ) : screen === 'calendar' ? (
          <>
            <Animated.View entering={enter()}>{header('Calendar')}</Animated.View>
            <Animated.View entering={enter(60)} style={styles.section}>
              <View style={styles.monthHeader}>
                <MotionPressable onPress={() => changeMonth(-1)} accessibilityRole="button" accessibilityLabel="Previous month" style={styles.monthButton}>
                  <AppSymbol name="chevron-left" color={AttendancePalette.dark} size={18} />
                </MotionPressable>
                <Text style={styles.monthTitle}>{monthLabel}</Text>
                <MotionPressable
                  onPress={() => changeMonth(1)}
                  disabled={!canGoNext}
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                  style={[styles.monthButton, !canGoNext && styles.disabledControl]}>
                  <AppSymbol name="chevron-right" color={AttendancePalette.dark} size={18} />
                </MotionPressable>
              </View>
              <Animated.View key={monthLabel} entering={enter(80)} style={styles.calendarCard}>
                <View style={styles.weekdayRow}>
                  {WEEKDAYS.map((weekday) => <Text key={weekday} style={styles.weekdayText}>{weekday}</Text>)}
                </View>
                <View style={styles.calendarGrid}>
                  {monthDays.map((day, index) => {
                    if (!day) return <View key={`empty-${monthLabel}-${index}`} style={styles.calendarEmptyCell} />;
                    const isSelected = dateKey(selectedDate) === day.key;
                    const color = day.record ? STATUS_COLORS[day.record.status] : null;
                    return (
                      <MotionPressable
                        key={day.key}
                        onPress={() => selectCalendarDate(day)}
                        disabled={day.future}
                        accessibilityRole="button"
                        accessibilityLabel={`${formatDate(day.date, { weekday: 'long', month: 'long', day: 'numeric' })}${day.record ? `, ${STATUS_LABELS[day.record.status]}` : ', no record'}`}
                        accessibilityState={{ selected: isSelected, disabled: day.future }}
                        style={[
                          styles.calendarCell,
                          day.record && !isSelected && { backgroundColor: STATUS_TINTS[day.record.status] },
                          isSelected && styles.calendarCellSelected,
                          day.future && styles.calendarCellFuture,
                        ]}>
                        <Text style={[styles.calendarDay, isSelected && styles.calendarDaySelected, day.future && styles.calendarDayFuture]}>{day.date.getDate()}</Text>
                        {color ? <View style={[styles.calendarStatusDot, { backgroundColor: color }]} /> : null}
                      </MotionPressable>
                    );
                  })}
                </View>
                <View style={styles.legendRow}>
                  {ATTENDANCE_STATUSES.filter((status) => status !== 'leave').map((status) => (
                    <View key={status} style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: STATUS_COLORS[status] }]} />
                      <Text style={styles.legendText}>{STATUS_LABELS[status]}</Text>
                    </View>
                  ))}
                </View>
              </Animated.View>
            </Animated.View>

          </>
        ) : screen === 'day-details' ? (
          <>
            <Animated.View entering={enter()}>{header('Day details')}</Animated.View>
            <Animated.View entering={enter(70)} style={styles.section}>
              <View style={styles.detailsCard}>
                <View style={styles.detailsTop}>
                  <Text style={styles.dayDetailDate}>{formatDate(selectedDate, { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
                  {selectedRecord ? <StatusBadge status={selectedRecord.status} /> : <Text style={styles.noRecordLabel}>{selectedDate.getDay() === 0 || selectedDate.getDay() === 6 ? 'Weekend' : 'No record'}</Text>}
                </View>
                <View style={styles.detailMetrics}>
                  <DetailMetric label="Check in" value={formatClock(selectedRecord?.summary.firstIn ?? null)} />
                  <DetailMetric label="Check out" value={formatClock(selectedRecord?.summary.lastOut ?? null)} />
                  <DetailMetric label="Hours" value={selectedRecord ? formatDuration(selectedRecord.summary.workingMinutes) : '-'} />
                </View>
                {selectedRecord?.summary.unmatchedPunchIds.length ? (
                  <View style={styles.missingPunchNotice}>
                    <AppSymbol name="alert" color={STATUS_COLORS.late} size={17} />
                    <Text style={styles.missingPunchText}>Punch needs review</Text>
                  </View>
                ) : null}
                <MotionPressable onPress={openCorrectionForm} accessibilityRole="button" style={styles.correctionButton}>
                  <AppSymbol name="plus" color="#FFFFFF" size={17} />
                  <Text style={styles.correctionButtonText}>Request correction</Text>
                </MotionPressable>
              </View>
            </Animated.View>
            <Animated.View entering={enter(130)} style={styles.section}>
              <Text style={styles.sectionTitle}>Punch timeline</Text>
              <View style={styles.timelineCard}>
                {selectedRecord?.punches.length ? selectedRecord.punches.map((punch, index) => {
                  const unmatched = selectedRecord.summary.unmatchedPunchIds.includes(punch.id);
                  return (
                    <View key={punch.id} style={styles.timelineRow}>
                      <View style={styles.timelineRail}>
                        <View style={[styles.timelineDot, { backgroundColor: unmatched ? STATUS_COLORS.late : punch.type === 'IN' ? ThemeColors.cyan : ThemeColors.lime }]} />
                        {index < selectedRecord.punches.length - 1 ? <View style={styles.timelineLine} /> : null}
                      </View>
                      <View style={styles.timelineEvent}>
                        <Text style={styles.timelineTime}>{formatClock(punch.minuteOfDay)}</Text>
                        <Text style={styles.timelineType}>{punch.type}{unmatched ? ' - Review' : ''}</Text>
                      </View>
                    </View>
                  );
                }) : (
                  <View style={styles.timelineEmpty}>
                    <FloatingIcon><AppSymbol name="clock" color={AttendancePalette.primary} size={22} /></FloatingIcon>
                    <Text style={styles.emptyTitle}>No punches</Text>
                  </View>
                )}
                <View style={styles.timelineFooter}>
                  <AppSymbol name="clock" color={AttendancePalette.primary} size={15} />
                  <Text style={styles.timelineFooterText}>Hours  {selectedRecord ? formatDuration(selectedRecord.summary.workingMinutes) : '-'}</Text>
                </View>
              </View>
            </Animated.View>
          </>
        ) : screen === 'summary' ? (
          <Animated.View
            entering={reduceMotion ? undefined : FadeIn.duration(180)}
            style={styles.summaryReportContainer}>
            {header('Summary')}

            <View style={styles.monthHeader}>
              <MotionPressable
                onPress={() => changeMonth(-1)}
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                style={styles.monthButton}>
                <AppSymbol name="chevron-left" color={AttendancePalette.dark} size={18} />
              </MotionPressable>
              <Text style={styles.monthTitle}>{monthLabel}</Text>
              <MotionPressable
                onPress={() => changeMonth(1)}
                disabled={!canGoNext}
                accessibilityRole="button"
                accessibilityLabel="Next month"
                style={[styles.monthButton, !canGoNext && styles.disabledControl]}>
                <AppSymbol name="chevron-right" color={AttendancePalette.dark} size={18} />
              </MotionPressable>
            </View>

            <View style={styles.reportHeadlineSection}>
              <View style={styles.reportPercentRow}>
                <Text style={styles.reportBigPercent}>{attendancePercent}%</Text>
                <Text style={styles.reportDaysBeside}>
                  {presentAndLateCount} of {trackedDaysCount} days
                </Text>
              </View>

              <View style={styles.splitBarTrack}>
                {monthSummary.present > 0 ? (
                  <View
                    style={[
                      styles.splitBarSegment,
                      {
                        flex: monthSummary.present,
                        backgroundColor: STATUS_COLORS.present,
                      },
                    ]}
                  />
                ) : null}
                {monthSummary.late > 0 ? (
                  <View
                    style={[
                      styles.splitBarSegment,
                      {
                        flex: monthSummary.late,
                        backgroundColor: STATUS_COLORS.late,
                      },
                    ]}
                  />
                ) : null}
                {monthSummary.absent > 0 ? (
                  <View
                    style={[
                      styles.splitBarSegment,
                      {
                        flex: monthSummary.absent,
                        backgroundColor: STATUS_COLORS.absent,
                      },
                    ]}
                  />
                ) : null}
              </View>

              <View style={styles.splitCountsRow}>
                <View style={styles.splitCountItem}>
                  <View style={[styles.splitCountDot, { backgroundColor: STATUS_COLORS.present }]} />
                  <Text style={styles.splitCountText}>Present {monthSummary.present}</Text>
                </View>
                <View style={styles.splitCountItem}>
                  <View style={[styles.splitCountDot, { backgroundColor: STATUS_COLORS.late }]} />
                  <Text style={styles.splitCountText}>Late {monthSummary.late}</Text>
                </View>
                <View style={styles.splitCountItem}>
                  <View style={[styles.splitCountDot, { backgroundColor: STATUS_COLORS.absent }]} />
                  <Text style={styles.splitCountText}>Absent {monthSummary.absent}</Text>
                </View>
              </View>
            </View>

            <View style={styles.summarySectionCard}>
              <View style={styles.summarySectionHeader}>
                <Text style={styles.summarySectionTitle}>Calendar</Text>
                <Text style={styles.summaryTargetLabel}>Tap a date for details</Text>
              </View>
              <View style={styles.heatmapWeekdays}>
                {WEEKDAYS.map((weekday, index) => (
                  <Text key={`${weekday}-${index}`} style={styles.heatmapWeekday}>
                    {weekday[0]}
                  </Text>
                ))}
              </View>
              <View style={styles.heatmapGrid}>
                {monthDays.map((day, index) => {
                  if (!day) {
                    return <View key={`empty-${monthLabel}-${index}`} style={styles.heatmapEmptyCell} />;
                  }
                  const status = day.record?.status ?? null;
                  const label = status
                    ? STATUS_LABELS[status]
                    : day.future
                      ? 'Upcoming'
                      : 'No record';
                  const squareColor = status ? STATUS_COLORS[status] : AttendancePalette.border;
                  return (
                    <View key={day.key} style={styles.heatmapCell}>
                      <MotionPressable
                        onPress={() => router.push(`/(employee)/attendance/day-details?date=${day.key}`)}
                        disabled={day.future}
                        accessibilityRole="button"
                        accessibilityLabel={`${formatDate(day.date, { month: 'long', day: 'numeric' })}, ${label}, day details`}
                        style={[
                          styles.heatmapSquare,
                          { backgroundColor: squareColor },
                          day.future && styles.calendarCellFuture,
                        ]}>
                        <Text
                          style={[
                            styles.heatmapDayNumber,
                            !status && styles.heatmapDayNumberNeutral,
                          ]}>
                          {day.date.getDate()}
                        </Text>
                      </MotionPressable>
                    </View>
                  );
                })}
              </View>
              <View style={styles.heatmapLegend}>
                {ATTENDANCE_STATUSES.map((status) => (
                  <View key={status} style={styles.heatmapLegendItem}>
                    <View style={[styles.heatmapLegendSwatch, { backgroundColor: STATUS_COLORS[status] }]} />
                    <Text style={styles.heatmapLegendText}>{STATUS_LABELS[status]}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.summarySectionCard}>
              <View style={styles.summarySectionHeader}>
                <Text style={styles.summarySectionTitle}>Weekly hours</Text>
                <Text style={styles.summaryTargetLabel}>40h target</Text>
              </View>
              <View style={styles.horizontalWeeksList}>
                {summaryWeeks.map((week) => {
                  const pct = Math.min(100, Math.round((week.workingMinutes / maxWeekMinutes) * 100));
                  return (
                    <View key={week.label} style={styles.horizontalWeekRow}>
                      <Text style={styles.horizontalWeekLabel}>{week.label}</Text>
                      <View style={styles.horizontalWeekTrack}>
                        <View
                          style={[
                            styles.horizontalWeekFill,
                            { width: `${pct}%` },
                          ]}
                        />
                      </View>
                      <Text style={styles.horizontalWeekValue}>
                        {formatDuration(week.workingMinutes)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <View style={styles.summaryTotalsCard}>
              {[
                { label: 'Total hours', valueText: formatDuration(monthSummary.workingMinutes) },
                { label: 'Overtime', valueText: formatDuration(monthSummary.overtimeMinutes) },
                { label: 'Early exit', valueText: formatDuration(monthSummary.earlyExitMinutes) },
              ].map((metric, index) => (
                <View key={metric.label}>
                  <View style={styles.plainTableRow}>
                    <Text style={styles.plainTableLabel}>{metric.label}</Text>
                    <Text style={styles.plainTableValue}>{metric.valueText}</Text>
                  </View>
                  {index < 2 ? <View style={styles.plainTableDivider} /> : null}
                </View>
              ))}
            </View>
          </Animated.View>
        ) : (
          <>
            <Animated.View entering={enter()}>{header('Corrections')}</Animated.View>
            <Animated.View entering={enter(60)}>
              <LinearGradient
                colors={[ThemeColors.dark, ThemeColors.primary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.correctionBanner}>
                <Text style={styles.correctionBannerLabel}>REQUEST STATUS</Text>
                <CorrectionStatusCounts
                  pending={correctionCounts.pending}
                  approved={correctionCounts.approved}
                  rejected={correctionCounts.rejected}
                />
              </LinearGradient>
            </Animated.View>
            <Animated.View entering={enter(110)}>
              <CorrectionFilterBar
                value={correctionFilter}
                onChange={(filter) => {
                  setCorrectionFilter(filter);
                  setExpandedCorrectionId(null);
                }}
              />
            </Animated.View>
            {visibleCorrectionRequests.length ? (
              <CorrectionsTimeline
                requests={visibleCorrectionRequests}
                expandedId={expandedCorrectionId}
                onToggle={(id) => {
                  setExpandedCorrectionId((current) => current === id ? null : id);
                }}
                today={today}
              />
            ) : (
              <Animated.View entering={enter(170)} style={styles.correctionEmptyState}>
                <View style={styles.correctionEmptyIcon}>
                  <AppSymbol name="corrections" color={AttendancePalette.primary} size={23} />
                </View>
                <Text style={styles.correctionEmptyTitle}>No requests</Text>
              </Animated.View>
            )}
          </>
        )}
      </ScrollView>
      {screen === 'corrections' ? (
        <MotionPressable
          onPress={openCorrectionForm}
          accessibilityRole="button"
          accessibilityLabel="New Request"
          style={styles.newRequestButton}>
          <AppSymbol name="plus" color={ThemeColors.dark} size={19} />
          <Text style={styles.newRequestText}>New Request</Text>
        </MotionPressable>
      ) : null}
      <RequestFormModal
        visible={requestModal === 'correction'}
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
      />
    </SafeAreaView>
  );
}

function AttendanceAction({
  icon,
  label,
  onPress,
}: {
  icon: 'calendar' | 'history' | 'summary' | 'corrections';
  label: string;
  onPress: () => void;
}) {
  return (
    <MotionPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.navListRow}>
      <View style={styles.navListIcon}>
        <AppSymbol name={icon} color={ThemeColors.charcoal} size={18} />
      </View>
      <Text style={styles.navListLabel}>{label}</Text>
      <AppSymbol name="chevron-right" color={AttendancePalette.secondaryText} size={16} />
    </MotionPressable>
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
}: {
  visible: boolean;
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
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleGroup}>
              <Text style={styles.modalTitle}>Correction</Text>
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
            <DateField
              label="Date"
              value={correctionDate}
              onChange={onCorrectionDateChange}
              maximumDate={startOfDay(new Date())}
              accessibilityLabel="Attendance date"
            />
            <FormLabel text="Punch issue" />
            <OptionChips
              options={CORRECTION_TYPES}
              selected={correctionType}
              onSelect={onCorrectionTypeChange}
            />
            <FormLabel text="Details" />
            <FormInput
              value={correctionDetails}
              onChangeText={onCorrectionDetailsChange}
              placeholder="What needs fixing?"
              accessibilityLabel="Correction details"
              multiline
            />
            <FormLabel text="Reason" />
            <FormInput
              value={correctionReason}
              onChangeText={onCorrectionReasonChange}
              placeholder="Reason"
              accessibilityLabel="Correction request reason"
              multiline
            />
            {correctionError ? <Text style={styles.formError}>{correctionError}</Text> : null}
            <MotionPressable onPress={onSubmitCorrection} style={styles.modalSubmit} accessibilityRole="button">
              <Text style={styles.modalSubmitText}>Send request</Text>
            </MotionPressable>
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
    workingMinutes: number;
    lateMinutes: number;
    earlyExitMinutes: number;
    overtimeMinutes: number;
  },
  employee: Employee,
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
  return `<!doctype html>
  <html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <style>
    @page{size:A4 landscape;margin:22px}
    body{font-family:Arial,sans-serif;color:${AttendancePalette.text};margin:24px}
    header{background:${AttendancePalette.primary};color:${AttendancePalette.card};padding:22px;border-radius:12px}
    h1{font-size:26px;margin:0 0 7px} h2{font-size:20px;margin:24px 0 10px;color:${AttendancePalette.primary}}
    p{margin:5px 0;font-size:14px}.summary{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}
    .stat{background:${AttendancePalette.background};border:1px solid ${AttendancePalette.border};padding:10px;border-radius:8px;font-size:14px}
    table{width:100%;border-collapse:collapse;font-size:11px}
    th{background:${AttendancePalette.primary};color:${AttendancePalette.card};text-align:left}th,td{padding:8px 6px;border:1px solid ${AttendancePalette.border}}
    tr:nth-child(even){background:${AttendancePalette.background}}.foot{margin-top:22px;color:${AttendancePalette.secondaryText};font-size:12px}
  </style></head><body>
    <header><h1>Monthly Attendance Report</h1>
      <p>${escapeHtml(employee.name)} · ${escapeHtml(employee.employeeId)}</p>
      <p>${escapeHtml(monthLabel)}</p>
    </header>
    <div class="summary">
      <div class="stat">Present: ${summary.present}</div>
      <div class="stat">Absent: ${summary.absent}</div>
      <div class="stat">Late: ${summary.late}</div>
      <div class="stat">Working time: ${escapeHtml(formatDuration(summary.workingMinutes))}</div>
      <div class="stat">Late time: ${escapeHtml(formatDuration(summary.lateMinutes))}</div>
      <div class="stat">Early exit: ${escapeHtml(formatDuration(summary.earlyExitMinutes))}</div>
      <div class="stat">Overtime: ${escapeHtml(formatDuration(summary.overtimeMinutes))}</div>
    </div>
    <h2>Date-wise attendance</h2>
    <table><thead><tr><th>Date</th><th>Status</th><th>First IN</th><th>Last OUT</th><th>Hours</th><th>Late</th><th>Early exit</th><th>Overtime</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="8">No dated attendance records.</td></tr>'}</tbody>
    </table>
    <p class="foot">Attendance records are subject to administrator review.</p>
  </body></html>`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: AttendancePalette.ivory },
  scrollView: { flex: 1 },
  screenContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 112, gap: 18 },
  overviewContent: { paddingBottom: 112 },
  overviewBanner: { width: '100%', height: 164, paddingHorizontal: 20, paddingBottom: 38, justifyContent: 'flex-end', backgroundColor: ThemeColors.charcoal, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, overflow: 'hidden' },
  overviewBannerOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: ThemeColors.charcoalOverlay65 },
  overviewBannerTitle: { color: ThemeColors.white, fontSize: 26, lineHeight: 32, fontFamily: 'Inter_700Bold' },
  overviewBannerSubtitle: { marginTop: 3, color: ThemeColors.whiteOverlayStrong, fontSize: 14, fontFamily: 'Inter_500Medium' },
  overviewBody: { paddingHorizontal: 20, gap: 20 },
  todayStrip: { marginTop: -24, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, borderColor: AttendancePalette.border, backgroundColor: AttendancePalette.card },
  todayOffRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  todayOffLabel: { color: AttendancePalette.dark, fontSize: 17, fontFamily: 'Inter_700Bold' },
  todayOffBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: ThemeColors.tint },
  todayOffBadgeText: { color: AttendancePalette.secondaryText, fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  todayStripItem: { flex: 1, gap: 2 },
  todayStripLabel: { color: AttendancePalette.secondaryText, fontSize: 11, fontFamily: 'Inter_500Medium' },
  todayStripValue: { color: AttendancePalette.dark, fontSize: 15, fontFamily: 'Inter_700Bold' },
  todayStripDivider: { width: 1, height: 26, marginHorizontal: 12, backgroundColor: AttendancePalette.border },
  todayStripStatus: { marginLeft: 8 },
  overviewSection: { gap: 10 },
  overviewSectionTitle: { color: AttendancePalette.dark, fontSize: 16, fontFamily: 'Inter_700Bold' },
  weekStripCard: { padding: 14, gap: 14, borderRadius: 16, borderWidth: 1, borderColor: AttendancePalette.border, backgroundColor: AttendancePalette.card },
  weekStripRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  weekDayCell: { flex: 1, paddingVertical: 8, alignItems: 'center', gap: 4, borderRadius: 12 },
  weekDayCellSelected: { backgroundColor: ThemeColors.lime },
  weekDayCellFuture: { opacity: 0.35 },
  weekDayLetter: { color: AttendancePalette.secondaryText, fontSize: 11, fontFamily: 'Inter_500Medium' },
  weekDayNum: { color: AttendancePalette.dark, fontSize: 14, fontFamily: 'Inter_700Bold' },
  weekDayTextSelected: { color: ThemeColors.charcoal },
  weekDayDot: { width: 5, height: 5, borderRadius: 3 },
  weekPunchPanel: { paddingTop: 12, borderTopWidth: 1, borderTopColor: AttendancePalette.border, gap: 8 },
  weekPunchHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  weekPunchDate: { color: AttendancePalette.dark, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  weekPunchHours: { color: ThemeColors.primary, fontSize: 13, fontFamily: 'Inter_700Bold' },
  weekPunchEmptyLabel: { color: AttendancePalette.secondaryText, fontSize: 12, fontFamily: 'Inter_500Medium' },
  weekPunchList: { gap: 6 },
  weekPunchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weekPunchDot: { width: 7, height: 7, borderRadius: 4 },
  weekPunchTime: { width: 78, color: AttendancePalette.dark, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  weekPunchType: { color: AttendancePalette.secondaryText, fontSize: 12, fontFamily: 'Inter_500Medium' },
  weekNoPunchesText: { color: AttendancePalette.secondaryText, fontSize: 13, fontFamily: 'Inter_400Regular' },
  navListCard: { borderRadius: 16, borderWidth: 1, borderColor: AttendancePalette.border, backgroundColor: AttendancePalette.card, overflow: 'hidden' },
  navListRow: { minHeight: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  navListIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: ThemeColors.lime },
  navListLabel: { flex: 1, color: AttendancePalette.dark, fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  navListDivider: { height: 1, marginHorizontal: 14, backgroundColor: AttendancePalette.border },
  pageHeader: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: AttendancePalette.border, backgroundColor: AttendancePalette.card },
  pageTitle: { flex: 1, color: AttendancePalette.dark, fontSize: 22, lineHeight: 28, fontFamily: 'Inter_700Bold' },
  headerSpacer: { width: 44 },
  heroStatusBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: ThemeColors.tint },
  heroStatusText: { color: AttendancePalette.dark, fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  statusBadgeText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  sectionTitle: { color: AttendancePalette.dark, fontSize: 18, lineHeight: 24, fontFamily: 'Inter_700Bold' },
  section: { gap: 12 },
  monthHeader: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  monthButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: AttendancePalette.card },
  disabledControl: { opacity: 0.45 },
  monthTitle: { color: AttendancePalette.dark, fontSize: 18, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  calendarCard: { paddingHorizontal: 10, paddingTop: 14, paddingBottom: 14, borderRadius: 24, backgroundColor: AttendancePalette.card },
  weekdayRow: { flexDirection: 'row', marginBottom: 8 },
  weekdayText: { flex: 1, color: AttendancePalette.secondaryText, fontSize: 12, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarCell: { width: '14.285%', height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  calendarEmptyCell: { width: '14.285%', height: 46 },
  calendarCellSelected: { backgroundColor: AttendancePalette.dark },
  calendarCellFuture: { opacity: 0.35 },
  calendarDay: { color: AttendancePalette.dark, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  calendarDaySelected: { color: '#FFFFFF' },
  calendarDayFuture: { color: AttendancePalette.secondaryText },
  calendarStatusDot: { width: 6, height: 6, marginTop: 3, borderRadius: 3 },
  legendRow: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12, rowGap: 9 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: AttendancePalette.secondaryText, fontSize: 11, fontFamily: 'Inter_500Medium' },
  detailsCard: { padding: 17, borderRadius: 24, backgroundColor: AttendancePalette.card },
  detailsTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  dayDetailDate: { color: AttendancePalette.dark, fontSize: 17, fontFamily: 'Inter_700Bold' },
  noRecordLabel: { color: AttendancePalette.secondaryText, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  detailMetrics: { marginTop: 16, paddingBottom: 15, flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AttendancePalette.border },
  detailMetric: { flex: 1, gap: 5 },
  detailMetricLabel: { color: AttendancePalette.secondaryText, fontSize: 11, fontFamily: 'Inter_500Medium' },
  detailMetricValue: { color: AttendancePalette.dark, fontSize: 14, fontFamily: 'Inter_700Bold' },
  missingPunchNotice: { marginTop: 13, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 15, backgroundColor: AttendancePalette.lateTint },
  missingPunchText: { flex: 1, color: AttendancePalette.late, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  correctionButton: { minHeight: 48, marginTop: 15, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, backgroundColor: AttendancePalette.primary },
  correctionButtonText: { color: '#FFFFFF', fontSize: 14, fontFamily: 'Inter_700Bold' },
  timelineCard: { padding: 16, borderRadius: 24, backgroundColor: AttendancePalette.card },
  timelineRow: { minHeight: 48, flexDirection: 'row' },
  timelineRail: { width: 22, alignItems: 'center' },
  timelineDot: { width: 10, height: 10, marginTop: 5, borderRadius: 5, zIndex: 1 },
  timelineLine: { position: 'absolute', top: 13, bottom: -5, width: 2, backgroundColor: AttendancePalette.border },
  timelineEvent: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  timelineTime: { width: 82, color: AttendancePalette.dark, fontSize: 14, fontFamily: 'Inter_700Bold' },
  timelineType: { flex: 1, color: AttendancePalette.secondaryText, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  timelineEmpty: { minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: 7 },
  timelineFooter: { marginTop: 8, paddingTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: AttendancePalette.border },
  timelineFooterText: { color: AttendancePalette.dark, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  summaryContent: { paddingBottom: 132 },
  summaryReportContainer: { gap: 18 },
  reportHeadlineSection: { gap: 10 },
  reportPercentRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  reportBigPercent: { color: AttendancePalette.dark, fontSize: 44, lineHeight: 50, fontFamily: 'Inter_700Bold' },
  reportDaysBeside: { color: AttendancePalette.secondaryText, fontSize: 15, fontFamily: 'Inter_500Medium' },
  splitBarTrack: { height: 8, flexDirection: 'row', overflow: 'hidden', borderRadius: 4, backgroundColor: AttendancePalette.border },
  splitBarSegment: { height: '100%' },
  splitCountsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  splitCountItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  splitCountDot: { width: 8, height: 8, borderRadius: 4 },
  splitCountText: { color: AttendancePalette.dark, fontSize: 13, fontFamily: 'Inter_500Medium' },
  summarySectionCard: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: AttendancePalette.border, backgroundColor: AttendancePalette.card },
  summarySectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  summarySectionTitle: { color: AttendancePalette.dark, fontSize: 16, fontFamily: 'Inter_700Bold' },
  summaryTargetLabel: { color: AttendancePalette.secondaryText, fontSize: 12, fontFamily: 'Inter_500Medium' },
  horizontalWeeksList: { marginTop: 14, gap: 12 },
  horizontalWeekRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  horizontalWeekLabel: { width: 26, color: AttendancePalette.secondaryText, fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  horizontalWeekTrack: { flex: 1, height: 8, overflow: 'hidden', borderRadius: 4, backgroundColor: ThemeColors.tint },
  horizontalWeekFill: { height: '100%', borderRadius: 4, backgroundColor: ThemeColors.primary },
  horizontalWeekValue: { width: 58, textAlign: 'right', color: AttendancePalette.dark, fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  heatmapWeekdays: { marginTop: 12, marginBottom: 6, flexDirection: 'row' },
  heatmapWeekday: { width: '14.285%', color: AttendancePalette.secondaryText, fontSize: 11, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  heatmapGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  heatmapCell: { width: '14.285%', height: 40, alignItems: 'center', justifyContent: 'center' },
  heatmapEmptyCell: { width: '14.285%', height: 40 },
  heatmapSquare: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  heatmapDayNumber: { color: '#FFFFFF', fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  heatmapDayNumberNeutral: { color: AttendancePalette.dark },
  heatmapLegend: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 8 },
  heatmapLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  heatmapLegendSwatch: { width: 8, height: 8, borderRadius: 3 },
  heatmapLegendText: { color: AttendancePalette.secondaryText, fontSize: 11, fontFamily: 'Inter_500Medium' },
  summaryTotalsCard: { paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: AttendancePalette.border, backgroundColor: AttendancePalette.card },
  plainTableRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  plainTableLabel: { color: AttendancePalette.secondaryText, fontSize: 14, fontFamily: 'Inter_500Medium' },
  plainTableValue: { color: AttendancePalette.dark, fontSize: 14, fontFamily: 'Inter_700Bold' },
  plainTableDivider: { height: 1, backgroundColor: AttendancePalette.border },
  correctionsContent: { paddingBottom: 166 },
  correctionBanner: { minHeight: 112, paddingHorizontal: 17, paddingVertical: 15, justifyContent: 'center', borderRadius: 24, overflow: 'hidden' },
  correctionBannerLabel: { marginBottom: 11, color: ThemeColors.cyan, fontSize: 10, fontFamily: 'Inter_700Bold', letterSpacing: 0.8 },
  correctionCountRow: { flexDirection: 'row', gap: 8 },
  correctionCount: { flex: 1, gap: 3 },
  correctionCountValue: { color: '#F7F8FF', fontSize: 24, lineHeight: 28, fontFamily: 'Inter_700Bold' },
  correctionCountLabel: { color: 'rgba(247,248,255,0.82)', fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  correctionFilterTrack: { minHeight: 46, padding: 4, flexDirection: 'row', position: 'relative', borderRadius: 17, backgroundColor: '#DEE4FF' },
  correctionFilterIndicator: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 13, backgroundColor: AttendancePalette.card },
  correctionFilterButton: { flex: 1, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  correctionFilterText: { color: AttendancePalette.secondaryText, fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  correctionFilterTextSelected: { color: AttendancePalette.dark, fontFamily: 'Inter_700Bold' },
  correctionTimeline: { position: 'relative', gap: 12 },
  correctionTimelineSpine: { position: 'absolute', left: 14, top: 24, width: 2, backgroundColor: AttendancePalette.border, zIndex: 0 },
  correctionTimelineItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, zIndex: 1 },
  correctionNodeGutter: { width: 28, paddingTop: 14, alignItems: 'center' },
  correctionTimelineNode: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, borderWidth: 3, borderColor: AttendancePalette.ivory },
  correctionCard: { flex: 1, overflow: 'hidden', borderRadius: 22, borderWidth: 1, borderColor: AttendancePalette.border, backgroundColor: AttendancePalette.card },
  correctionCardHeader: { padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11 },
  correctionDateBlock: { width: 48, minHeight: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#E8ECFF' },
  correctionDateDay: { color: AttendancePalette.dark, fontSize: 20, lineHeight: 23, fontFamily: 'Inter_700Bold' },
  correctionDateMonth: { marginTop: 1, color: AttendancePalette.primary, fontSize: 9, fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
  correctionCardCopy: { flex: 1, gap: 5 },
  correctionCardMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 },
  correctionRequestId: { color: AttendancePalette.secondaryText, fontSize: 9, fontFamily: 'Inter_600SemiBold' },
  correctionRequestType: { color: AttendancePalette.dark, fontSize: 15, lineHeight: 19, fontFamily: 'Inter_700Bold' },
  correctionDescription: { color: AttendancePalette.secondaryText, fontSize: 11, lineHeight: 16, fontFamily: 'Inter_400Regular' },
  correctionExpanded: { marginHorizontal: 12, paddingTop: 12, paddingBottom: 13, gap: 9, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: AttendancePalette.border },
  correctionExpandedLabel: { color: AttendancePalette.secondaryText, fontSize: 9, fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
  correctionReason: { color: AttendancePalette.dark, fontSize: 12, lineHeight: 18, fontFamily: 'Inter_500Medium' },
  correctionRemarkBubble: { padding: 11, gap: 7, borderRadius: 15, borderTopLeftRadius: 5, backgroundColor: '#E8ECFF' },
  correctionRemarkHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  correctionRemarkText: { color: AttendancePalette.dark, fontSize: 11, lineHeight: 16, fontFamily: 'Inter_500Medium' },
  correctionSteps: { marginTop: 2, flexDirection: 'row', alignItems: 'flex-start' },
  correctionStep: { flex: 1 },
  correctionStepRow: { flexDirection: 'row', alignItems: 'center' },
  correctionStepDot: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: AttendancePalette.border },
  correctionStepConnector: { flex: 1, height: 2, backgroundColor: AttendancePalette.border },
  correctionStepLabel: { marginTop: 5, color: AttendancePalette.secondaryText, fontSize: 8, fontFamily: 'Inter_500Medium' },
  correctionStepLabelActive: { color: AttendancePalette.dark, fontFamily: 'Inter_700Bold' },
  correctionEmptyState: { minHeight: 142, alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 22, backgroundColor: AttendancePalette.card },
  correctionEmptyIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#E8ECFF' },
  correctionEmptyTitle: { color: AttendancePalette.dark, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  newRequestButton: { position: 'absolute', left: 22, right: 22, bottom: 96, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 19, backgroundColor: ThemeColors.lime, shadowColor: AttendancePalette.dark, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.16, shadowRadius: 10, elevation: 5 },
  newRequestText: { color: ThemeColors.dark, fontSize: 14, fontFamily: 'Inter_700Bold' },
  emptyState: { minHeight: 180, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 24, backgroundColor: AttendancePalette.card },
  emptyTitle: { color: AttendancePalette.dark, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  reportButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 15, backgroundColor: AttendancePalette.card },
  reportButtonText: { color: AttendancePalette.primary, fontSize: 13, fontFamily: 'Inter_700Bold' },
  historyRow: { minHeight: 83, marginBottom: 11, paddingRight: 13, flexDirection: 'row', alignItems: 'stretch', overflow: 'hidden', borderRadius: 22, backgroundColor: AttendancePalette.card },
  historyStatusBar: { width: 5, marginRight: 13 },
  historyMain: { flex: 1, justifyContent: 'center', paddingVertical: 12 },
  historyTopLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  historyDate: { color: AttendancePalette.dark, fontSize: 14, fontFamily: 'Inter_700Bold' },
  historyBottomLine: { marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  historyPunches: { color: AttendancePalette.secondaryText, fontSize: 12, fontFamily: 'Inter_500Medium' },
  historyHours: { color: AttendancePalette.dark, fontSize: 12, fontFamily: 'Inter_700Bold' },
  historyFlag: { marginTop: 5, color: AttendancePalette.late, fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  historyOvertime: { marginTop: 5, color: AttendancePalette.success, fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  historyEarly: { marginTop: 5, color: AttendancePalette.late, fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: AttendancePalette.scrim },
  modalSheet: { maxHeight: '90%', paddingTop: 18, paddingHorizontal: 20, paddingBottom: 20, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: AttendancePalette.ivory },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingBottom: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AttendancePalette.border },
  modalTitleGroup: { flex: 1 },
  modalTitle: { color: AttendancePalette.dark, fontSize: 19, fontFamily: 'Inter_700Bold' },
  modalClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: AttendancePalette.card },
  modalScrollContent: { paddingTop: 10, paddingBottom: 10 },
  formLabel: { marginTop: 13, marginBottom: 7, color: AttendancePalette.dark, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  formInput: { minHeight: 50, paddingHorizontal: 14, borderRadius: 16, color: AttendancePalette.dark, backgroundColor: AttendancePalette.card, borderWidth: 1, borderColor: AttendancePalette.border, fontSize: 14 },
  formInputMultiline: { minHeight: 82, paddingTop: 12 },
  optionChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: AttendancePalette.card, borderWidth: 1, borderColor: AttendancePalette.border },
  optionChipSelected: { backgroundColor: AttendancePalette.dark, borderColor: AttendancePalette.dark },
  optionChipText: { color: AttendancePalette.secondaryText, fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  optionChipTextSelected: { color: '#E9ECFF' },
  formError: { marginTop: 10, color: AttendancePalette.error, fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  modalSubmit: { minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 16, borderRadius: 16, backgroundColor: AttendancePalette.primary },
  modalSubmitText: { color: '#FFFFFF', fontSize: 14, fontFamily: 'Inter_700Bold' },
});
