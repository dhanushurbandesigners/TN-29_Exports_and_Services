import { useMemo } from 'react';

import { useSession } from '@/auth/session';
import {
  useAppStore,
  type EmployeeWorkspace,
} from '@/store/app-store';

export function useCurrentEmployeeWorkspace(): {
  workspace: EmployeeWorkspace | null;
  isHydrated: boolean;
} {
  const { session } = useSession();
  const employeeKey = session?.role === 'employee' ? session.employeeKey : undefined;
  const employees = useAppStore((state) => state.employees);
  const attendanceRecords = useAppStore((state) => state.attendanceRecords);
  const holidays = useAppStore((state) => state.holidays);
  const biometricDevices = useAppStore((state) => state.biometricDevices);
  const tasks = useAppStore((state) => state.tasks);
  const leaveBalances = useAppStore((state) => state.leaveBalances);
  const leaveRequests = useAppStore((state) => state.leaveRequests);
  const correctionRequests = useAppStore((state) => state.correctionRequests);
  const announcements = useAppStore((state) => state.announcements);
  const isHydrated = useAppStore((state) => state.hasHydrated);

  const workspace = useMemo<EmployeeWorkspace | null>(() => {
    if (!employeeKey) return null;
    const employee = employees.find(
      (item) => item.key === employeeKey && item.isActive,
    );
    if (!employee) return null;

    return {
      employee,
      attendanceRecords: attendanceRecords.filter(
        (record) => record.employeeKey === employeeKey,
      ),
      holidays,
      biometricDevice:
        biometricDevices.find((device) => device.employeeKey === employeeKey) ?? null,
      tasks: tasks.filter((task) => task.employeeKey === employeeKey),
      leaveBalances: leaveBalances.filter(
        (balance) => balance.employeeKey === employeeKey,
      ),
      leaveRequests: leaveRequests.filter(
        (request) => request.employeeKey === employeeKey,
      ),
      correctionRequests: correctionRequests.filter(
        (request) => request.employeeKey === employeeKey,
      ),
      announcements,
    };
  }, [
    announcements,
    attendanceRecords,
    biometricDevices,
    correctionRequests,
    employeeKey,
    employees,
    holidays,
    leaveBalances,
    leaveRequests,
    tasks,
  ]);

  return { workspace, isHydrated };
}
