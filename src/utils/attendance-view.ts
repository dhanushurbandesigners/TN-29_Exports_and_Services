import type {
  AttendancePunch,
  AttendanceRecord,
  AttendanceStatus,
  CompanyHoliday,
  EmployeeLeaveRequest,
} from '@/store/app-store';

export type AttendanceDayDisplayStatus =
  | AttendanceStatus
  | 'Weekend'
  | 'Upcoming'
  | 'No record';

export type AttendanceDayView = {
  status: AttendanceDayDisplayStatus;
  record: AttendanceRecord | null;
  note?: string;
};

type ResolveAttendanceDayInput = {
  employeeKey: string;
  dateKey: string;
  dayOfWeek: number;
  todayKey: string;
  attendanceRecords: AttendanceRecord[];
  holidays: CompanyHoliday[];
  leaveRequests: EmployeeLeaveRequest[];
};

export type AttendancePunchSummary = {
  firstIn: number | null;
  lastOut: number | null;
  workingMinutes: number;
};

export function calculateAttendancePercentage({
  present,
  late,
  absent,
}: {
  present: number;
  late: number;
  absent: number;
}): number {
  const countedDays = present + late + absent;
  return countedDays === 0 ? 0 : Math.round(((present + late) / countedDays) * 100);
}

export function resolveAttendanceDay({
  employeeKey,
  dateKey,
  dayOfWeek,
  todayKey,
  attendanceRecords,
  holidays,
  leaveRequests,
}: ResolveAttendanceDayInput): AttendanceDayView {
  const holiday = holidays.find((item) => item.date === dateKey);
  if (holiday) return { status: 'Holiday', record: null, note: holiday.name };

  const approvedLeave = leaveRequests.find(
    (request) =>
      request.employeeKey === employeeKey &&
      request.status === 'Approved' &&
      request.startDate <= dateKey &&
      request.endDate >= dateKey,
  );
  if (approvedLeave) {
    return { status: 'Leave', record: null, note: approvedLeave.type };
  }

  const record = attendanceRecords.find(
    (item) => item.employeeKey === employeeKey && item.date === dateKey,
  );
  if (record) {
    return { status: record.status, record };
  }

  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return { status: 'Weekend', record: null };
  }
  if (dateKey > todayKey) {
    return { status: 'Upcoming', record: null };
  }
  return { status: 'No record', record: null };
}

export function summarizeAttendancePunches(
  punches: AttendancePunch[],
): AttendancePunchSummary {
  const orderedPunches = [...punches].sort(
    (left, right) => left.minuteOfDay - right.minuteOfDay,
  );
  let firstIn: number | null = null;
  let lastOut: number | null = null;
  let openIn: number | null = null;
  let workingMinutes = 0;

  for (const punch of orderedPunches) {
    if (punch.type === 'IN') {
      if (firstIn === null) firstIn = punch.minuteOfDay;
      openIn = punch.minuteOfDay;
    } else {
      lastOut = punch.minuteOfDay;
      if (openIn !== null) {
        workingMinutes += Math.max(0, punch.minuteOfDay - openIn);
        openIn = null;
      }
    }
  }

  return { firstIn, lastOut, workingMinutes };
}

export function formatAttendanceClock(minuteOfDay: number | null): string {
  if (minuteOfDay === null) return '—';
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  const hour12 = String(hours % 12 || 12).padStart(2, '0');
  return `${hour12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
}

export function formatWorkingDuration(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}
