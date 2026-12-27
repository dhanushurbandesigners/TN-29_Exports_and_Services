import { useLocalSearchParams } from 'expo-router';

import { EmployeeAttendanceScreen } from '@/components/employee/attendance-screen';

export default function AttendanceDayDetailsRoute() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  return <EmployeeAttendanceScreen screen="day-details" selectedDateKey={date} />;
}
