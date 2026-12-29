import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AttendancePalette } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

type NotificationListProps = {
  recipientRole: 'admin' | 'employee';
  recipientKey: string | null;
  onBack: () => void;
  title: string;
  showEyebrow?: boolean;
  showDate?: boolean;
  showMarkAll?: boolean;
};

function formatNotificationTime(value: string, showDate: boolean): string {
  const date = new Date(value);
  return date.toLocaleString('en-US', {
    ...(showDate
      ? {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }
      : {}),
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationList({
  recipientRole,
  recipientKey,
  onBack,
  title,
  showEyebrow = true,
  showDate = false,
  showMarkAll = false,
}: NotificationListProps) {
  const notifications = useAppStore((state) => state.notifications);
  const markNotificationRead = useAppStore((state) => state.markNotificationRead);
  const markAllNotificationsRead = useAppStore((state) => state.markAllNotificationsRead);

  const myNotifications = useMemo(
    () =>
      notifications
        .filter(
          (item) =>
            item.recipientRole === recipientRole &&
            (recipientKey === null || item.recipientKey === recipientKey),
        )
        .sort((left, right) => right.createdAtISO.localeCompare(left.createdAtISO)),
    [notifications, recipientRole, recipientKey],
  );

  const unreadCount = myNotifications.filter((item) => item.readAtISO === null).length;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            tintColor={AttendancePalette.primary}
            size={20}
          />
        </Pressable>
        <View style={styles.headerCopy}>
          {showEyebrow ? <Text style={styles.eyebrow}>NOTIFICATIONS</Text> : null}
          <Text style={styles.title}>{title}</Text>
        </View>
        {showMarkAll || unreadCount > 0 ? (
          <Pressable
            onPress={() => markAllNotificationsRead(recipientRole, recipientKey)}
            style={({ pressed }) => [styles.markAllButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Mark all notifications as read">
            <Text style={styles.markAllButtonText}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      {myNotifications.length > 0 ? (
        myNotifications.map((notification) => {
          const isUnread = notification.readAtISO === null;
          return (
              <Pressable
              key={notification.id}
              onPress={() => {
                markNotificationRead(notification.id);
                router.push({
                  pathname: notification.route,
                  params: notification.params,
                } as never);
              }}
              style={({ pressed }) => [
                { ...styles.notificationRow },
                pressed && styles.pressed,
                isUnread && styles.notificationRowUnread,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${notification.title}, ${isUnread ? 'unread' : 'read'}`}>
              <View style={styles.notificationCopy}>
                <Text style={[styles.notificationTitle, isUnread && styles.notificationTitleUnread]}>
                  {notification.title}
                </Text>
                <Text style={[styles.notificationTime, isUnread && styles.notificationTimeUnread]}>
                  {formatNotificationTime(notification.createdAtISO, showDate)}
                </Text>
              </View>
              {isUnread ? (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>New</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })
      ) : (
        <View style={styles.emptyState}>
      <SymbolView
        name={{ ios: 'bell.fill', android: 'notifications', web: 'notifications' }}
        tintColor={AttendancePalette.secondaryText}
        size={40}
      />
          <Text style={styles.emptyTitle}>No notifications</Text>
          <Text style={styles.emptyDescription}>
            You will see updates here when there is news about your tasks, leave, or queries.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 90,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  headerCopy: {
    flex: 1,
    minWidth: 0,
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
    fontSize: 24,
    fontWeight: '700',
  },
  markAllButton: {
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: AttendancePalette.tint,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  markAllButtonText: {
    color: AttendancePalette.text,
    fontSize: 12,
    fontWeight: '600',
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    marginBottom: 10,
  },
  notificationRowUnread: {
    backgroundColor: AttendancePalette.limeTint,
    borderColor: AttendancePalette.primary,
  },
  notificationCopy: {
    flex: 1,
    flexDirection: 'column',
    gap: 4,
  },
  notificationTitle: {
    color: AttendancePalette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  notificationTitleUnread: {
    color: AttendancePalette.text,
  },
  notificationTime: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '600',
  },
  notificationTimeUnread: {
    color: AttendancePalette.secondaryText,
  },
  unreadBadge: {
    minWidth: 26,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: AttendancePalette.primary,
  },
  unreadText: {
    color: AttendancePalette.onPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyTitle: {
    color: AttendancePalette.text,
    fontSize: 18,
    fontWeight: '700',
  },
  emptyDescription: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 260,
  },
  pressed: {
    opacity: 0.82,
  },
});
