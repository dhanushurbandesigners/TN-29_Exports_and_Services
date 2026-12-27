import { useLocalSearchParams } from 'expo-router';

import { EmployeeAttendanceScreen } from '@/components/employee/attendance-screen';

export default function AttendanceCalendarRoute() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  return <EmployeeAttendanceScreen screen="calendar" selectedDateKey={date} />;
}
