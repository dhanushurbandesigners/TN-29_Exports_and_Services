import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import { NotificationList } from '@/components/notifications/notification-list';

export default function EmployeeNotificationsScreen() {
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const employeeKey = workspace?.employee.key ?? '';

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(employee)/home');
    }
  }

  if (!isHydrated || !workspace) {
    return <EmployeeWorkspaceState loading={!isHydrated} onBack={goBack} />;
  }

  return (
    <>
      <StatusBar
        backgroundColor={AttendancePalette.background}
        style="dark"
      />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <NotificationList
          recipientRole="employee"
          recipientKey={employeeKey}
          onBack={goBack}
          title="Notifications"
          showEyebrow={false}
        />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
});
