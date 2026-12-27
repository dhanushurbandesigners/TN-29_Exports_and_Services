import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';

const ANNOUNCEMENT_SYMBOL = {
  ios: 'megaphone.fill',
  android: 'campaign',
  web: 'campaign',
} as const;

export default function AnnouncementsScreen() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();

  if (!isHydrated || !workspace) {
    return <EmployeeWorkspaceState loading={!isHydrated} />;
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <FlatList
        data={workspace.announcements}
        keyExtractor={(announcement) => announcement.id}
        renderItem={({ item, index }) => (
          <Animated.View entering={reduceMotion ? undefined : FadeInUp.delay(index * 70).duration(320)}>
            <View style={styles.announcementCard}>
              <View style={styles.announcementIcon}>
                <SymbolView
                  name={ANNOUNCEMENT_SYMBOL}
                  tintColor={AttendancePalette.deepTeal}
                  size={20}
                />
              </View>
              <View style={styles.announcementCopy}>
                <View style={styles.titleRow}>
                  <Text style={styles.announcementTitle}>{item.title}</Text>
                  {!item.isRead ? (
                    <View accessible accessibilityLabel="Unread" style={styles.unreadDot} />
                  ) : null}
                </View>
                <Text style={styles.message}>{item.message}</Text>
                <View style={styles.metadata}>
                  <Text style={styles.author}>{item.author}</Text>
                  <View style={styles.metadataDot} />
                  <Text style={styles.date}>{item.publishedAt}</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                tintColor={AttendancePalette.deepTeal}
                size={20}
              />
            </Pressable>
            <View>
              <Text style={styles.title}>Announcements</Text>
              <Text style={styles.subtitle}>Updates from your organization</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No announcements yet</Text>
            <Text style={styles.emptyMessage}>Organization updates will appear here.</Text>
          </View>
        }
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.ivory,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  header: {
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    borderRadius: 14,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  title: {
    color: AttendancePalette.deepTeal,
    fontFamily: 'Inter_700Bold',
    fontSize: 23,
    lineHeight: 29,
  },
  subtitle: {
    marginTop: 2,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  announcementCard: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  announcementIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: AttendancePalette.ivory,
  },
  announcementCopy: {
    flex: 1,
    gap: 7,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
  },
  announcementTitle: {
    flex: 1,
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    lineHeight: 22,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AttendancePalette.champagneGold,
  },
  message: {
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 21,
  },
  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 2,
  },
  author: {
    color: AttendancePalette.deepTeal,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  metadataDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: AttendancePalette.secondaryText,
  },
  date: {
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  emptyState: {
    paddingVertical: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    borderRadius: 16,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  emptyTitle: {
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  emptyMessage: {
    marginTop: 5,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  pressed: {
    opacity: 0.82,
  },
});
