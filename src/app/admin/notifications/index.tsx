import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { NotificationList } from '@/components/notifications/notification-list';

export default function AdminNotificationsScreen() {
  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/dashboard');
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <NotificationList
        recipientRole="admin"
        recipientKey={null}
        onBack={goBack}
        title="Notifications"
        showEyebrow={false}
        showDate
        showMarkAll
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
});
