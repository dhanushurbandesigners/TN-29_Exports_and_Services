import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type * as ZustandMiddleware from 'zustand/middleware';

// Use Zustand's CommonJS entry; its ESM middleware leaves import.meta untransformed in Expo web.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createJSONStorage, persist } = require('zustand/middleware') as typeof ZustandMiddleware;

export type UserRole = 'admin' | 'employee';
export type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Leave' | 'Holiday';
export type PunchType = 'IN' | 'OUT';
export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus =
  | 'Assigned'
  | 'In Progress'
  | 'Submitted'
  | 'Completed'
  | 'Rejected';
export type LeaveType = 'Casual Leave' | 'Sick Leave' | 'Earned Leave';
export type RequestStatus = 'Pending' | 'Approved' | 'Rejected';

export type Employee = {
  key: string;
  name: string;
  employeeId: string;
  department: string;
  designation: string;
  email: string;
  phone: string;
  joiningDate: string;
  biometricUserId: string;
  isActive: boolean;
};

export type LoginAccount =
  | {
      role: 'admin';
      email: string;
      password: string;
    }
  | {
      role: 'employee';
      email: string;
      password: string;
      employeeKey: string;
    };

export type AuthIdentity =
  | { role: 'admin'; employeeKey: null }
  | { role: 'employee'; employeeKey: string };

export type AttendancePunch = {
  id: string;
  type: PunchType;
  minuteOfDay: number;
};

export type AttendanceRecord = {
  id: string;
  employeeKey: string;
  date: string;
  status: AttendanceStatus;
  punches: AttendancePunch[];
};

export type BiometricDeviceSync = {
  employeeKey: string;
  status: 'Unknown' | 'Online' | 'Offline';
  lastSyncedAt: string | null;
};

export type WorkAttachment = {
  id: string;
  name: string;
  mimeType: string;
  uri: string | null;
};

export type QueryStatus = 'Open' | 'Resolved';

export type WorkTaskQuery = {
  id: string;
  taskId: string;
  employeeKey: string;
  status: QueryStatus;
  createdAtISO: string;
  updatedAtISO: string;
  readAtISO: string | null;
};

export type WorkTaskQueryMessage = {
  id: string;
  queryId: string;
  senderRole: 'admin' | 'employee';
  senderName: string;
  body: string;
  createdAtISO: string;
};

export type NotificationRoute =
  | { pathname: '/(employee)/tasks/[taskId]'; params: { taskId: string } }
  | { pathname: '/admin/assign-work/[taskId]'; params: { taskId: string } }
  | { pathname: '/(employee)/tasks/queries/[taskId]'; params: { taskId: string } }
  | { pathname: '/admin/queries/[queryId]'; params: { queryId: string } }
  | { pathname: '/(employee)/leave/index'; params: Record<string, string> }
  | { pathname: '/(employee)/attendance/corrections'; params: Record<string, string> };

export type AppNotificationType =
  | 'task-assigned'
  | 'task-edited'
  | 'task-completed'
  | 'task-rejected'
  | 'review-requested'
  | 'query-employee'
  | 'query-admin'
  | 'leave-request'
  | 'correction-request'
  | 'leave-decision'
  | 'correction-decision';

export type AppNotification = {
  id: string;
  recipientRole: 'admin' | 'employee';
  recipientKey: string | null;
  type: AppNotificationType;
  title: string;
  route: string;
  params: Record<string, string>;
  createdAtISO: string;
  readAtISO: string | null;
};

export type WorkTask = {
  id: string;
  employeeKey: string;
  title: string;
  description: string;
  priority: TaskPriority;
  assignedDateISO: string;
  dueDateISO: string;
  status: TaskStatus;
  progress: number;
  submissionNotes: string;
  submissionFiles: WorkAttachment[];
  reviewRemarks: string;
};

export type EmployeeLeaveBalance = {
  employeeKey: string;
  type: LeaveType;
  allocated: number;
  used: number;
};

export type EmployeeLeaveRequest = {
  id: string;
  employeeKey: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: RequestStatus;
  adminRemark?: string;
};

export type AttendanceCorrectionRequest = {
  id: string;
  employeeKey: string;
  date: string;
  punchType: 'Missing IN' | 'Missing OUT' | 'Incorrect time';
  details: string;
  reason: string;
  status: RequestStatus;
  adminRemark?: string;
};

export type CompanyHoliday = {
  date: string;
  name: string;
};

export type Announcement = {
  id: string;
  title: string;
  message: string;
  author: string;
  publishedAt: string;
  isRead: boolean;
};

export type NewEmployee = Omit<Employee, 'key' | 'isActive'> & {
  password: string;
};

export type EditableEmployee = Partial<Omit<Employee, 'key' | 'isActive'>>;

export type NewWorkTask = Pick<
  WorkTask,
  'employeeKey' | 'title' | 'description' | 'priority' | 'dueDateISO'
>;

export type EditableWorkTask = Partial<
  Pick<WorkTask, 'employeeKey' | 'title' | 'description' | 'priority' | 'dueDateISO'>
>;

export type NewEmployeeLeaveRequest = Omit<
  EmployeeLeaveRequest,
  'id' | 'employeeKey' | 'status' | 'adminRemark'
>;

export type NewAttendanceCorrectionRequest = Omit<
  AttendanceCorrectionRequest,
  'id' | 'employeeKey' | 'status' | 'adminRemark'
>;

type AppStoreData = {
  employees: Employee[];
  accounts: LoginAccount[];
  attendanceRecords: AttendanceRecord[];
  holidays: CompanyHoliday[];
  biometricDevices: BiometricDeviceSync[];
  tasks: WorkTask[];
  queries: WorkTaskQuery[];
  queryMessages: WorkTaskQueryMessage[];
  notifications: AppNotification[];
  leaveBalances: EmployeeLeaveBalance[];
  leaveRequests: EmployeeLeaveRequest[];
  correctionRequests: AttendanceCorrectionRequest[];
  announcements: Announcement[];
};

type AppStoreActions = {
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  authenticate: (identifier: string, password: string) => AuthIdentity | null;
  addEmployee: (employee: NewEmployee) => Employee;
  updateEmployee: (employeeKey: string, changes: EditableEmployee) => void;
  deactivateEmployee: (employeeKey: string) => void;
  assignTask: (task: NewWorkTask) => WorkTask;
  updateTask: (taskId: string, changes: EditableWorkTask) => void;
  startTask: (taskId: string) => void;
      submitTask: (
        taskId: string,
        notes: string,
        files: WorkAttachment[],
      ) => void;
      sendQueryMessage: (
        taskId: string,
        employeeKey: string,
        body: string,
        senderRole: 'admin' | 'employee',
        senderName: string,
      ) => void;
      getOrCreateQuery: (taskId: string, employeeKey: string) => WorkTaskQuery;
      resolveQuery: (queryId: string) => void;
      markQueryRead: (queryId: string) => void;
      addNotification: (input: {
        recipientRole: 'admin' | 'employee';
        recipientKey: string | null;
        type: AppNotificationType;
        title: string;
        route: string;
        params?: Record<string, string>;
      }) => void;
      markNotificationRead: (notificationId: string) => void;
      markAllNotificationsRead: (
        recipientRole: 'admin' | 'employee',
        recipientKey?: string | null,
      ) => void;
      addLeaveRequest: (
    employeeKey: string,
    request: NewEmployeeLeaveRequest,
  ) => EmployeeLeaveRequest;
  addCorrectionRequest: (
    employeeKey: string,
    request: NewAttendanceCorrectionRequest,
  ) => AttendanceCorrectionRequest;
  reviewLeaveRequest: (
    requestId: string,
    decision: 'Approved' | 'Rejected',
    remark?: string,
  ) => void;
  reviewCorrectionRequest: (
    requestId: string,
    decision: 'Approved' | 'Rejected',
    remark?: string,
  ) => void;
  reviewSubmission: (
    taskId: string,
    decision: 'Completed' | 'Rejected',
    remarks: string,
  ) => void;
};

export type AppStore = AppStoreData & AppStoreActions;

const HOLIDAYS: CompanyHoliday[] = [
  { date: '2026-12-21', name: 'Company holiday' },
  { date: '2026-12-25', name: 'Christmas Day' },
];

const EMPLOYEE_PROFILES: Omit<Employee, 'isActive'>[] = [
  {
    key: 'employee-0842',
    name: 'Jordan Lee',
    employeeId: 'EMP0842',
    department: 'Operations',
    designation: 'Office Coordinator',
    email: 'employee@urbandesigners.com',
    phone: '+1 415 555 0184',
    joiningDate: '2023-08-14',
    biometricUserId: 'BIO-8842',
  },
  {
    key: 'employee-0843',
    name: 'Maya Patel',
    employeeId: 'EMP0843',
    department: 'Human Resources',
    designation: 'People Operations Specialist',
    email: 'maya.patel@urbandesigners.com',
    phone: '+1 415 555 0185',
    joiningDate: '2022-11-07',
    biometricUserId: 'BIO-8843',
  },
  {
    key: 'employee-0844',
    name: 'Aiden Brooks',
    employeeId: 'EMP0844',
    department: 'Engineering',
    designation: 'Software Engineer',
    email: 'aiden.brooks@urbandesigners.com',
    phone: '+1 415 555 0186',
    joiningDate: '2024-02-19',
    biometricUserId: 'BIO-8844',
  },
  {
    key: 'employee-0845',
    name: 'Sofia Chen',
    employeeId: 'EMP0845',
    department: 'Finance',
    designation: 'Financial Analyst',
    email: 'sofia.chen@urbandesigners.com',
    phone: '+1 415 555 0187',
    joiningDate: '2021-06-03',
    biometricUserId: 'BIO-8845',
  },
  {
    key: 'employee-0846',
    name: 'Noah Williams',
    employeeId: 'EMP0846',
    department: 'Sales',
    designation: 'Account Executive',
    email: 'noah.williams@urbandesigners.com',
    phone: '+1 415 555 0188',
    joiningDate: '2023-04-24',
    biometricUserId: 'BIO-8846',
  },
  {
    key: 'employee-0847',
    name: 'Amara Okafor',
    employeeId: 'EMP0847',
    department: 'Customer Support',
    designation: 'Support Team Lead',
    email: 'amara.okafor@urbandesigners.com',
    phone: '+1 415 555 0189',
    joiningDate: '2022-01-10',
    biometricUserId: 'BIO-8847',
  },
  {
    key: 'employee-0848',
    name: 'Diego Ramirez',
    employeeId: 'EMP0848',
    department: 'Marketing',
    designation: 'Marketing Coordinator',
    email: 'diego.ramirez@urbandesigners.com',
    phone: '+1 415 555 0190',
    joiningDate: '2024-05-13',
    biometricUserId: 'BIO-8848',
  },
];

// Prototype-only credentials; never use persisted passwords for production authentication.
const EMPLOYEE_PASSWORD = 'Employee@urban123';

const INITIAL_EMPLOYEES: Employee[] = EMPLOYEE_PROFILES.map((employee) => ({
  ...employee,
  isActive: true,
}));

const INITIAL_ACCOUNTS: LoginAccount[] = [
  {
    role: 'admin',
    email: 'adminurbandesigners@gmail.com',
    password: 'Admin@urban123',
  },
  ...INITIAL_EMPLOYEES.map((employee) => ({
    role: 'employee' as const,
    email: employee.email,
    password: EMPLOYEE_PASSWORD,
    employeeKey: employee.key,
  })),
];

function getDecemberDateKey(day: number): string {
  return `2026-12-${String(day).padStart(2, '0')}`;
}

function getLocalDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function createAttendanceRecords(
  employee: Employee,
  employeeIndex: number,
): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];

  for (let day = 1; day <= 24; day += 1) {
    const date = new Date(2026, 11, day);
    const dateKey = getDecemberDateKey(day);
    if (date.getDay() === 0 || date.getDay() === 6) continue;
    if (HOLIDAYS.some((holiday) => holiday.date === dateKey)) continue;

    const variation = (day + employeeIndex * 3) % 11;
    const status: AttendanceStatus =
      variation === 0 ? 'Absent' : variation <= 2 ? 'Late' : 'Present';
    const punches: AttendancePunch[] =
      status === 'Absent'
        ? []
        : [
            {
              id: `${employee.key}-${dateKey}-in-1`,
              type: 'IN',
              minuteOfDay: 9 * 60 + (status === 'Late' ? 12 + employeeIndex : employeeIndex % 8),
            },
            {
              id: `${employee.key}-${dateKey}-out-1`,
              type: 'OUT',
              minuteOfDay: 13 * 60,
            },
            {
              id: `${employee.key}-${dateKey}-in-2`,
              type: 'IN',
              minuteOfDay: 13 * 60 + 45,
            },
            {
              id: `${employee.key}-${dateKey}-out-2`,
              type: 'OUT',
              minuteOfDay: 17 * 60 + 30 + (employeeIndex % 6),
            },
          ];

    records.push({
      id: `${employee.key}-${dateKey}`,
      employeeKey: employee.key,
      date: dateKey,
      status,
      punches,
    });
  }

  return records;
}

function getInitialTaskStatus(
  employeeIndex: number,
  taskIndex: number,
): TaskStatus {
  if (taskIndex === 0) return employeeIndex % 2 === 0 ? 'In Progress' : 'Assigned';
  if (taskIndex === 1) {
    return employeeIndex % 3 === 0
      ? 'Submitted'
      : employeeIndex % 3 === 1
        ? 'Completed'
        : 'In Progress';
  }
  return employeeIndex % 4 === 0 ? 'Rejected' : 'Assigned';
}

function createInitialTasks(employees: Employee[]): WorkTask[] {
  const taskKinds = [
    {
      title: 'Prepare monthly department summary',
      description: 'Compile the department updates and submit the monthly summary.',
    },
    {
      title: 'Review assigned work checklist',
      description: 'Complete the assigned review and record the outcome for the team.',
    },
    {
      title: 'Update weekly status report',
      description: 'Update current work progress and flag any follow-up items.',
    },
  ];
  const priorities: TaskPriority[] = ['High', 'Medium', 'Low'];

  return employees.flatMap((employee, employeeIndex) =>
    taskKinds.map((taskKind, taskIndex) => {
      const taskNumber = 2601 + employeeIndex * taskKinds.length + taskIndex;
      const id = `WRK-${taskNumber}`;
      const status = getInitialTaskStatus(employeeIndex, taskIndex);
      const isSubmitted = status === 'Submitted';
      const isRejected = status === 'Rejected';

      return {
        id,
        employeeKey: employee.key,
        title: `${employee.department}: ${taskKind.title}`,
        description: taskKind.description,
        priority: priorities[(employeeIndex + taskIndex) % priorities.length],
        assignedDateISO: getDecemberDateKey(2 + employeeIndex + taskIndex),
        dueDateISO: getDecemberDateKey(20 + ((employeeIndex + taskIndex) % 12)),
        status,
        progress:
          status === 'Assigned'
            ? 0
            : status === 'In Progress'
              ? 45 + employeeIndex * 5
              : status === 'Rejected'
                ? 70
                : 100,
        submissionNotes: isSubmitted
          ? 'Completed the requested work and added the department notes.'
          : '',
        submissionFiles: isSubmitted
          ? [
              {
                id: `${id}-attachment-1`,
                name: `${id.toLowerCase()}-summary.pdf`,
                mimeType: 'application/pdf',
                uri: null,
              },
            ]
          : [],
        reviewRemarks: isRejected
          ? 'Please add the missing follow-up details before resubmitting.'
          : '',
      };
    }),
  );
}

const INITIAL_ATTENDANCE_RECORDS = INITIAL_EMPLOYEES.flatMap((employee, index) =>
  createAttendanceRecords(employee, index),
);
const INITIAL_TASKS = createInitialTasks(INITIAL_EMPLOYEES);
const INITIAL_LEAVE_BALANCES: EmployeeLeaveBalance[] = INITIAL_EMPLOYEES.flatMap(
  (employee, index) => [
    { employeeKey: employee.key, type: 'Casual Leave', allocated: 12, used: index % 5 },
    { employeeKey: employee.key, type: 'Sick Leave', allocated: 10, used: index % 3 },
    { employeeKey: employee.key, type: 'Earned Leave', allocated: 15, used: index % 7 },
  ],
);

const INITIAL_DATA: AppStoreData = {
  employees: INITIAL_EMPLOYEES,
  accounts: INITIAL_ACCOUNTS,
  attendanceRecords: INITIAL_ATTENDANCE_RECORDS,
  holidays: HOLIDAYS,
  biometricDevices: INITIAL_EMPLOYEES.map((employee) => ({
    employeeKey: employee.key,
    status: 'Unknown',
    lastSyncedAt: null,
  })),
  tasks: INITIAL_TASKS,
  queries: [],
  queryMessages: [],
  notifications: [],
  leaveBalances: INITIAL_LEAVE_BALANCES,
  leaveRequests: [
    {
      id: 'LEV-2081',
      employeeKey: 'employee-0842',
      type: 'Casual Leave',
      startDate: '2026-12-28',
      endDate: '2026-12-29',
      reason: 'Personal commitments.',
      status: 'Pending',
    },
    {
      id: 'LEV-2059',
      employeeKey: 'employee-0842',
      type: 'Sick Leave',
      startDate: '2026-12-02',
      endDate: '2026-12-03',
      reason: 'Recovery time.',
      status: 'Approved',
      adminRemark: 'Approved by the manager.',
    },
  ],
  correctionRequests: [
    {
      id: 'COR-1042',
      employeeKey: 'employee-0842',
      date: '2026-12-18',
      punchType: 'Missing OUT',
      details: 'Last OUT punch was not recorded.',
      reason: 'The device appeared unavailable at shift end.',
      status: 'Pending',
    },
    {
      id: 'COR-1018',
      employeeKey: 'employee-0842',
      date: '2026-12-09',
      punchType: 'Incorrect time',
      details: 'Please review the recorded first IN time.',
      reason: 'The recorded time differs from my recollection.',
      status: 'Approved',
      adminRemark: 'Reviewed against the device log; request approved.',
    },
  ],
  announcements: [
    {
      id: 'ANN-001',
      title: 'Year-end office schedule',
      message:
        'The office will close at 2:00 PM on December 31. Please coordinate team coverage with your manager.',
      author: 'People & Operations',
      publishedAt: '2026-12-22',
      isRead: false,
    },
  ],
};

function employeeKeyFromId(employeeId: string): string {
  const numericId = employeeId.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `employee-${numericId}`;
}

function getHighestTaskNumber(tasks: WorkTask[]): number {
  return tasks.reduce((highest, task) => {
    const number = Number(task.id.replace(/^WRK-/i, ''));
    return Number.isInteger(number) ? Math.max(highest, number) : highest;
  }, 0);
}

function getNextRequestId(prefix: string, requests: { id: string }[]): string {
  const highestNumber = requests.reduce((highest, request) => {
    const number = Number(request.id.replace(/^\D+/, ''));
    return Number.isInteger(number) ? Math.max(highest, number) : highest;
  }, 0);
  return `${prefix}-${highestNumber + 1}`;
}

function isValidDateKey(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      authenticate: (identifier, password) => {
        const state = get();
        const normalizedIdentifier = identifier.trim().toLowerCase();
        const account = state.accounts.find((candidate) => {
          if (candidate.email.trim().toLowerCase() === normalizedIdentifier) return true;
          if (candidate.role !== 'employee') return false;
          const employee = state.employees.find(
            (item) => item.key === candidate.employeeKey,
          );
          return employee?.employeeId.trim().toLowerCase() === normalizedIdentifier;
        });

        if (!account || account.password !== password) return null;
        if (account.role === 'admin') return { role: 'admin', employeeKey: null };

        const employee = state.employees.find(
          (item) => item.key === account.employeeKey,
        );
        if (!employee?.isActive) return null;
        return { role: 'employee', employeeKey: employee.key };
      },
      addEmployee: (input) => {
        const employeeId = input.employeeId.trim();
        const email = input.email.trim();
        if (!employeeId || !email || !input.password) {
          throw new Error('Employee ID, email, and login password are required.');
        }

        const state = get();
        if (
          state.employees.some(
            (employee) =>
              employee.employeeId.trim().toLowerCase() === employeeId.toLowerCase(),
          ) ||
          state.accounts.some(
            (account) => account.email.trim().toLowerCase() === email.toLowerCase(),
          )
        ) {
          throw new Error('An employee with that ID or email already exists.');
        }

        const { password, ...employeeFields } = input;
        const employee: Employee = {
          ...employeeFields,
          employeeId,
          email,
          key: employeeKeyFromId(employeeId),
          isActive: true,
        };
        if (state.employees.some((item) => item.key === employee.key)) {
          throw new Error('Unable to create a unique employee key.');
        }

        const account: LoginAccount = {
          role: 'employee',
          employeeKey: employee.key,
          email,
          password,
        };
        set((current) => ({
          employees: [...current.employees, employee],
          accounts: [...current.accounts, account],
          biometricDevices: [
            ...current.biometricDevices,
            { employeeKey: employee.key, status: 'Unknown', lastSyncedAt: null },
          ],
          leaveBalances: [
            ...current.leaveBalances,
            { employeeKey: employee.key, type: 'Casual Leave', allocated: 12, used: 0 },
            { employeeKey: employee.key, type: 'Sick Leave', allocated: 10, used: 0 },
            { employeeKey: employee.key, type: 'Earned Leave', allocated: 15, used: 0 },
          ],
        }));
        return employee;
      },
      updateEmployee: (employeeKey, changes) => {
        const state = get();
        const currentEmployee = state.employees.find((item) => item.key === employeeKey);
        if (!currentEmployee) throw new Error('Employee was not found.');

        const updatedEmployee = {
          ...currentEmployee,
          ...changes,
          employeeId: changes.employeeId?.trim() ?? currentEmployee.employeeId,
          email: changes.email?.trim() ?? currentEmployee.email,
        };
        if (!updatedEmployee.employeeId || !updatedEmployee.email) {
          throw new Error('Employee ID and email are required.');
        }
        if (
          state.employees.some(
            (employee) =>
              employee.key !== employeeKey &&
              employee.employeeId.trim().toLowerCase() ===
                updatedEmployee.employeeId.toLowerCase(),
          ) ||
          state.accounts.some(
            (account) =>
              account.email.trim().toLowerCase() === updatedEmployee.email.toLowerCase() &&
              (account.role === 'admin' || account.employeeKey !== employeeKey),
          )
        ) {
          throw new Error('Another employee already uses that ID or email.');
        }

        set((current) => ({
          employees: current.employees.map((employee) =>
            employee.key === employeeKey ? updatedEmployee : employee,
          ),
          accounts: current.accounts.map((account) =>
            account.role === 'employee' && account.employeeKey === employeeKey
              ? { ...account, email: updatedEmployee.email.trim() }
              : account,
          ),
        }));
      },
      deactivateEmployee: (employeeKey) => {
        const employeeExists = get().employees.some((item) => item.key === employeeKey);
        if (!employeeExists) throw new Error('Employee was not found.');
        set((current) => ({
          employees: current.employees.map((employee) =>
            employee.key === employeeKey ? { ...employee, isActive: false } : employee,
          ),
        }));
      },
      assignTask: (input) => {
        const state = get();
        const employee = state.employees.find(
          (item) => item.key === input.employeeKey && item.isActive,
        );
        if (!employee) throw new Error('Choose an active employee for this task.');
        if (!input.title.trim() || !input.description.trim() || !input.dueDateISO) {
          throw new Error('Task title, description, and deadline are required.');
        }

        const task: WorkTask = {
          ...input,
          id: `WRK-${getHighestTaskNumber(state.tasks) + 1}`,
          title: input.title.trim(),
          description: input.description.trim(),
          assignedDateISO: getLocalDateKey(new Date()),
          status: 'Assigned',
          progress: 0,
          submissionNotes: '',
          submissionFiles: [],
          reviewRemarks: '',
        };
        set((current) => ({ tasks: [task, ...current.tasks] }));
        void get().addNotification({
          recipientRole: 'employee',
          recipientKey: employee.key,
          type: 'task-assigned',
          title: `New task: ${task.id}`,
          route: '/(employee)/tasks/[taskId]',
          params: { taskId: task.id },
        });
        return task;
      },
      updateTask: (taskId, changes) => {
        const state = get();
        const task = state.tasks.find((item) => item.id === taskId);
        if (!task) throw new Error('Task was not found.');
        if (task.status === 'Completed') {
          throw new Error('Completed tasks are read-only.');
        }
        if (
          changes.employeeKey &&
          !state.employees.some(
            (employee) => employee.key === changes.employeeKey && employee.isActive,
          )
        ) {
          throw new Error('Choose an active employee for this task.');
        }

        set((current) => ({
          tasks: current.tasks.map((item) =>
            item.id === taskId
              ? {
                  ...item,
                  ...changes,
                  title: changes.title?.trim() ?? item.title,
                  description: changes.description?.trim() ?? item.description,
                }
              : item,
          ),
        }));
        void get().addNotification({
          recipientRole: 'employee',
          recipientKey: task.employeeKey,
          type: 'task-edited',
          title: `Task edited: ${taskId}`,
          route: '/(employee)/tasks/[taskId]',
          params: { taskId },
        });
      },
      startTask: (taskId) => {
        const task = get().tasks.find((item) => item.id === taskId);
        if (!task) throw new Error('Task was not found.');
        if (task.status !== 'Assigned' && task.status !== 'Rejected') {
          throw new Error(`A task in ${task.status} status cannot be started.`);
        }
        set((current) => ({
          tasks: current.tasks.map((item) =>
            item.id === taskId
              ? { ...item, status: 'In Progress', reviewRemarks: '' }
              : item,
          ),
        }));
      },
      submitTask: (taskId, notes, files) => {
        const task = get().tasks.find((item) => item.id === taskId);
        if (!task) throw new Error('Task was not found.');
        if (task.status !== 'In Progress' && task.status !== 'Rejected') {
          throw new Error(`A task in ${task.status} status cannot be submitted.`);
        }
        if (!notes.trim()) throw new Error('Add submission notes before submitting work.');
        set((current) => ({
          tasks: current.tasks.map((item) =>
            item.id === taskId
              ? {
                  ...item,
                  status: 'Submitted',
                  progress: 100,
                  submissionNotes: notes.trim(),
                  submissionFiles: files,
                  reviewRemarks: '',
                }
              : item,
          ),
        }));
        const employee = get().employees.find((item) => item.key === task.employeeKey);
        void get().addNotification({
          recipientRole: 'admin',
          recipientKey: null,
          type: 'review-requested',
          title: `${employee?.name ?? 'An employee'} asked for a review of ${task.id}`,
          route: '/admin/assign-work/[taskId]',
          params: { taskId: task.id },
        });
      },
      sendQueryMessage: (taskId, employeeKey, body, senderRole, senderName) => {
        const query = get().getOrCreateQuery(taskId, employeeKey);
        const now = new Date().toISOString();
        const state = get();
        const message: WorkTaskQueryMessage = {
          id: `QRM-${getNextRequestId('QRM', state.queryMessages)}`,
          queryId: query.id,
          senderRole,
          senderName: senderName.trim(),
          body: body.trim(),
          createdAtISO: now,
        };

        set((current) => ({
          queryMessages: [...current.queryMessages, message],
          queries: current.queries.map((item) =>
            item.id === query.id
              ? {
                  ...item,
                  updatedAtISO: now,
                  status:
                    item.status === 'Resolved' && senderRole === 'employee'
                      ? 'Open'
                      : item.status,
                }
              : item,
          ),
        }));

        const isAdminSender = senderRole === 'admin';
        void get().addNotification({
          recipientRole: isAdminSender ? 'employee' : 'admin',
          recipientKey: isAdminSender ? employeeKey : null,
          type: isAdminSender ? 'query-employee' : 'query-admin',
          title: `New message about ${taskId}`,
          route: isAdminSender
            ? '/(employee)/tasks/queries/[taskId]'
            : '/admin/queries/[queryId]',
          params: { queryId: query.id },
        });

        return message;
      },
      getOrCreateQuery: (taskId, employeeKey) => {
        const state = get();
        let query = state.queries.find(
          (item) => item.taskId === taskId && item.employeeKey === employeeKey,
        );
        if (!query) {
          const now = new Date().toISOString();
          const next: WorkTaskQuery = {
            id: `QRY-${getNextRequestId('QRY', state.queries)}`,
            taskId,
            employeeKey,
            status: 'Open',
            createdAtISO: now,
            updatedAtISO: now,
            readAtISO: null,
          };
          set((current) => ({
            queries: [...current.queries, next],
          }));
          query = next;
        }
        return query;
      },
      resolveQuery: (queryId) => {
        const query = get().queries.find((item) => item.id === queryId);
        if (!query || query.status !== 'Open') return;
        set((current) => ({
          queries: current.queries.map((item) =>
            item.id === queryId ? { ...item, status: 'Resolved' } : item,
          ),
        }));
      },
      markQueryRead: (queryId) => {
        const now = new Date().toISOString();
        set((current) => ({
          queries: current.queries.map((item) =>
            item.id === queryId ? { ...item, readAtISO: now } : item,
          ),
        }));
      },
      addNotification: (input) => {
        const state = get();
        const now = new Date().toISOString();
        const notification: AppNotification = {
          id: `NOT-${getNextRequestId('NOT', state.notifications)}`,
          recipientRole: input.recipientRole,
          recipientKey: input.recipientKey ?? null,
          type: input.type,
          title: input.title,
          route: input.route,
          params: input.params ?? {},
          createdAtISO: now,
          readAtISO: null,
        };
        set((current) => ({ notifications: [...current.notifications, notification] }));
        return notification;
      },
      markNotificationRead: (notificationId) => {
        const now = new Date().toISOString();
        set((current) => ({
          notifications: current.notifications.map((item) =>
            item.id === notificationId ? { ...item, readAtISO: now } : item,
          ),
        }));
      },
      markAllNotificationsRead: (recipientRole, recipientKey) => {
        const now = new Date().toISOString();
        set((current) => ({
          notifications: current.notifications.map((item) =>
            item.recipientRole === recipientRole &&
            (recipientKey === undefined || item.recipientKey === recipientKey)
              ? { ...item, readAtISO: now }
              : item,
          ),
        }));
      },
      addLeaveRequest: (employeeKey, input) => {
        const state = get();
        const employee = state.employees.find(
          (item) => item.key === employeeKey && item.isActive,
        );
        if (!employee) throw new Error('An active employee account is required.');
        if (
          !isValidDateKey(input.startDate) ||
          !isValidDateKey(input.endDate) ||
          input.startDate > input.endDate
        ) {
          throw new Error('Enter a valid leave date range.');
        }
        if (!input.reason.trim()) throw new Error('Add a reason for your leave request.');

        const request: EmployeeLeaveRequest = {
          ...input,
          id: getNextRequestId('LEV', state.leaveRequests),
          employeeKey,
          status: 'Pending',
        };
        set((current) => ({ leaveRequests: [request, ...current.leaveRequests] }));
        void get().addNotification({
          recipientRole: 'admin',
          recipientKey: null,
          type: 'leave-request',
          title: `New leave request from ${employee.name}`,
          route: '/admin/attendance/[employeeKey]',
          params: { employeeKey },
        });
        return request;
      },
      addCorrectionRequest: (employeeKey, input) => {
        const state = get();
        const employee = state.employees.find(
          (item) => item.key === employeeKey && item.isActive,
        );
        if (!employee) throw new Error('An active employee account is required.');
        if (!isValidDateKey(input.date)) {
          throw new Error('Enter a valid attendance date.');
        }
        if (!input.details.trim() || !input.reason.trim()) {
          throw new Error('Add the requested correction details and a reason.');
        }

        const request: AttendanceCorrectionRequest = {
          ...input,
          id: getNextRequestId('COR', state.correctionRequests),
          employeeKey,
          status: 'Pending',
        };
        set((current) => ({
          correctionRequests: [request, ...current.correctionRequests],
        }));
        void get().addNotification({
          recipientRole: 'admin',
          recipientKey: null,
          type: 'correction-request',
          title: `New correction request from ${employee.name}`,
          route: '/admin/attendance/[employeeKey]',
          params: { employeeKey },
        });
        return request;
      },
      reviewLeaveRequest: (requestId, decision, remark) => {
        const state = get();
        const request = state.leaveRequests.find((item) => item.id === requestId);
        if (!request) throw new Error('Leave request was not found.');
        if (request.status !== 'Pending') {
          throw new Error(`Leave request is already ${request.status}.`);
        }
        set((current) => ({
          leaveRequests: current.leaveRequests.map((item) =>
            item.id === requestId
              ? { ...item, status: decision, adminRemark: remark?.trim() ?? '' }
              : item,
          ),
        }));
        void get().addNotification({
          recipientRole: 'employee',
          recipientKey: request.employeeKey,
          type: 'leave-decision',
          title: `Leave request ${decision.toLowerCase()}`,
          route: '/(employee)/leave/index',
          params: {},
        });
      },
      reviewCorrectionRequest: (requestId, decision, remark) => {
        const state = get();
        const request = state.correctionRequests.find((item) => item.id === requestId);
        if (!request) throw new Error('Correction request was not found.');
        if (request.status !== 'Pending') {
          throw new Error(`Correction request is already ${request.status}.`);
        }
        set((current) => ({
          correctionRequests: current.correctionRequests.map((item) =>
            item.id === requestId
              ? { ...item, status: decision, adminRemark: remark?.trim() ?? '' }
              : item,
          ),
        }));
        void get().addNotification({
          recipientRole: 'employee',
          recipientKey: request.employeeKey,
          type: 'correction-decision',
          title: `Correction request ${decision.toLowerCase()}`,
          route: '/(employee)/attendance/corrections',
          params: {},
        });
      },
      reviewSubmission: (taskId, decision, remarks) => {
        const task = get().tasks.find((item) => item.id === taskId);
        if (!task) throw new Error('Task was not found.');
        if (task.status !== 'Submitted') {
          throw new Error('Only submitted work can be reviewed.');
        }
        if (decision === 'Rejected' && !remarks.trim()) {
          throw new Error('Add a remark when rejecting a submission.');
        }

        set((current) => ({
          tasks: current.tasks.map((item) =>
            item.id === taskId
              ? { ...item, status: decision, reviewRemarks: remarks.trim() }
              : item,
          ),
        }));
        void get().addNotification({
          recipientRole: 'employee',
          recipientKey: task.employeeKey,
          type:
            decision === 'Completed' ? 'task-completed' : 'task-rejected',
          title: `${taskId} ${
            decision === 'Completed' ? 'marked completed' : 'was rejected'
          }`,
          route: '/(employee)/tasks/[taskId]',
          params: { taskId },
        });
      },
    }),
    {
      name: 'attendance-management-shared-store',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      skipHydration: true,
      partialize: (state) => ({
        employees: state.employees,
        accounts: state.accounts,
        attendanceRecords: state.attendanceRecords,
        holidays: state.holidays,
        biometricDevices: state.biometricDevices,
        tasks: state.tasks,
        queries: state.queries,
        queryMessages: state.queryMessages,
        notifications: state.notifications,
        leaveBalances: state.leaveBalances,
        leaveRequests: state.leaveRequests,
        correctionRequests: state.correctionRequests,
        announcements: state.announcements,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) console.error('Unable to restore the saved attendance store.', error);
        state?.setHasHydrated(true);
      },
    },
  ),
);

export type EmployeeWorkspace = {
  employee: Employee;
  attendanceRecords: AttendanceRecord[];
  holidays: CompanyHoliday[];
  biometricDevice: BiometricDeviceSync | null;
  tasks: WorkTask[];
  leaveBalances: EmployeeLeaveBalance[];
  leaveRequests: EmployeeLeaveRequest[];
  correctionRequests: AttendanceCorrectionRequest[];
  announcements: Announcement[];
};

export function selectEmployeeWorkspace(
  state: AppStore,
  employeeKey: string,
): EmployeeWorkspace | null {
  const employee = state.employees.find(
    (item) => item.key === employeeKey && item.isActive,
  );
  if (!employee) return null;

  return {
    employee,
    attendanceRecords: state.attendanceRecords.filter(
      (record) => record.employeeKey === employeeKey,
    ),
    holidays: state.holidays,
    biometricDevice:
      state.biometricDevices.find((device) => device.employeeKey === employeeKey) ?? null,
    tasks: state.tasks.filter((task) => task.employeeKey === employeeKey),
    leaveBalances: state.leaveBalances.filter(
      (balance) => balance.employeeKey === employeeKey,
    ),
    leaveRequests: state.leaveRequests.filter(
      (request) => request.employeeKey === employeeKey,
    ),
    correctionRequests: state.correctionRequests.filter(
      (request) => request.employeeKey === employeeKey,
    ),
    announcements: state.announcements,
  };
}
