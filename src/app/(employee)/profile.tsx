import { useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session';
import { AttendancePalette } from '@/constants/theme';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';

type IconName =
  | 'profile'
  | 'mail'
  | 'phone'
  | 'department'
  | 'work'
  | 'manager'
  | 'calendar'
  | 'notifications'
  | 'security'
  | 'support'
  | 'logout';

type ProfileRowData = {
  icon: IconName;
  label: string;
  value: string;
};

const SYMBOLS = {
  profile: { ios: 'person.crop.circle.fill', android: 'person', web: 'person' },
  mail: { ios: 'envelope.fill', android: 'email', web: 'email' },
  phone: { ios: 'phone.fill', android: 'call', web: 'call' },
  department: { ios: 'building.2.fill', android: 'business', web: 'business' },
  work: { ios: 'briefcase.fill', android: 'work', web: 'work' },
  manager: { ios: 'person.2.fill', android: 'supervisor_account', web: 'supervisor_account' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  notifications: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
  security: { ios: 'lock.shield.fill', android: 'security', web: 'security' },
  support: { ios: 'questionmark.circle.fill', android: 'help_outline', web: 'help_outline' },
  logout: {
    ios: 'rectangle.portrait.and.arrow.right',
    android: 'logout',
    web: 'logout',
  },
} as const;

const ACCOUNT_SETTINGS = [
  {
    icon: 'notifications' as const,
    title: 'Notifications',
    subtitle: 'Managed by your organization',
  },
  {
    icon: 'security' as const,
    title: 'Privacy & security',
    subtitle: 'Account protection',
  },
  {
    icon: 'support' as const,
    title: 'Help & support',
    subtitle: 'Contact your administrator',
  },
];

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

export default function EmployeeProfileScreen() {
  const router = useRouter();
  const { signOut } = useSession();
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const reduceMotion = useReducedMotion();
  const employee = workspace?.employee;
  const initials = employee?.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') ?? '';
  const personalInformation: ProfileRowData[] = employee
    ? [
        { icon: 'mail', label: 'Email address', value: employee.email },
        { icon: 'phone', label: 'Phone number', value: employee.phone },
      ]
    : [];
  const workInformation: ProfileRowData[] = employee
    ? [
        { icon: 'department', label: 'Department', value: employee.department },
        { icon: 'work', label: 'Designation', value: employee.designation },
        { icon: 'manager', label: 'Reporting manager', value: 'Not specified' },
        {
          icon: 'calendar',
          label: 'Joining date',
          value: new Date(`${employee.joiningDate}T12:00:00`).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
        },
      ]
    : [];

  const confirmLogout = () => {
    Alert.alert('Sign out', 'Return to the sign-in screen?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const entrance = (delay: number) =>
    reduceMotion ? undefined : FadeInUp.delay(delay).duration(380);

  if (!isHydrated || !workspace || !employee) {
    return <EmployeeWorkspaceState loading={!isHydrated} />;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Animated.View entering={entrance(0)} style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>EMPLOYEE ACCOUNT</Text>
            <Text style={styles.headerTitle}>My Profile</Text>
            <Text style={styles.headerSubtitle}>Your personal and work details</Text>
          </View>
          <View style={styles.headerIcon}>
            <AppSymbol name="profile" color={AttendancePalette.deepTeal} size={22} />
          </View>
        </Animated.View>

        <Animated.View entering={entrance(70)} style={styles.profileCard}>
          <View style={styles.profileAccent} />
          <View style={styles.profileIdentity}>
            <View
              style={styles.avatar}
              accessible
              accessibilityRole="image"
              accessibilityLabel={`Employee initials for ${employee.name}`}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.identityCopy}>
              <Text style={styles.employeeName}>{employee.name}</Text>
              <Text style={styles.designation}>{employee.designation}</Text>
            </View>
          </View>
          <View style={styles.profileDivider} />
          <View style={styles.employeeIdRow}>
            <Text style={styles.employeeIdLabel}>EMPLOYEE ID</Text>
            <Text style={styles.employeeId}>{employee.employeeId}</Text>
          </View>
        </Animated.View>

        <Animated.View entering={entrance(150)}>
          <ProfileInfoSection
            title="Personal Information"
            subtitle="Contact details"
            rows={personalInformation}
          />
        </Animated.View>

        <Animated.View entering={entrance(230)}>
          <ProfileInfoSection
            title="Work Information"
            subtitle="Organization details"
            rows={workInformation}
          />
        </Animated.View>

        <Animated.View entering={entrance(310)} style={styles.settingsSection}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionTitle}>Account Settings</Text>
              <Text style={styles.sectionSubtitle}>Preferences and support</Text>
            </View>
          </View>
          <View style={styles.settingsCard}>
            {ACCOUNT_SETTINGS.map((setting, index) => (
              <View
                key={setting.title}
                style={[
                  styles.settingsRow,
                  index < ACCOUNT_SETTINGS.length - 1 && styles.settingsDivider,
                ]}>
                <View style={styles.rowIcon}>
                  <AppSymbol
                    name={setting.icon}
                    color={AttendancePalette.deepTeal}
                    size={17}
                  />
                </View>
                <View style={styles.settingsCopy}>
                  <Text style={styles.settingsTitle}>{setting.title}</Text>
                  <Text style={styles.settingsSubtitle}>{setting.subtitle}</Text>
                </View>
              </View>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={entrance(390)} style={styles.logoutSection}>
          <Pressable
            onPress={confirmLogout}
            style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutButtonPressed]}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            accessibilityHint="Asks for confirmation before returning to the sign-in screen">
            <AppSymbol name="logout" color={AttendancePalette.error} size={18} />
            <Text style={styles.logoutText}>Sign Out</Text>
          </Pressable>
          <Text style={styles.footerNote}>Attendance Management · Employee portal</Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileInfoSection({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle: string;
  rows: ProfileRowData[];
}) {
  return (
    <View style={styles.infoSection}>
      <View style={styles.sectionHeading}>
        <View>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.infoCard}>
        {rows.map((row, index) => (
          <View
            key={row.label}
            style={[styles.infoRow, index < rows.length - 1 && styles.infoDivider]}>
            <View style={styles.rowIcon}>
              <AppSymbol name={row.icon} color={AttendancePalette.deepTeal} size={17} />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.infoLabel}>{row.label}</Text>
              <Text style={styles.infoValue}>{row.value}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AttendancePalette.ivory,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 18,
  },
  header: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  eyebrow: {
    color: AttendancePalette.champagneGold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  headerTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 20,
  },
  headerIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  profileCard: {
    overflow: 'hidden',
    padding: 18,
    borderRadius: 20,
    backgroundColor: AttendancePalette.deepTeal,
    elevation: 3,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.13,
    shadowRadius: 10,
  },
  profileAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 4,
    height: '100%',
    backgroundColor: AttendancePalette.champagneGold,
  },
  profileIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 33,
    backgroundColor: AttendancePalette.ivory,
    borderWidth: 2,
    borderColor: AttendancePalette.softGold,
  },
  avatarText: {
    color: AttendancePalette.deepTeal,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  identityCopy: {
    flex: 1,
    gap: 4,
  },
  employeeName: {
    color: AttendancePalette.whiteSurface,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '700',
  },
  designation: {
    color: AttendancePalette.whiteOverlayStrong,
    fontSize: 14,
    lineHeight: 20,
  },
  profileDivider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 17,
    marginBottom: 13,
    backgroundColor: AttendancePalette.whiteOverlayMuted,
  },
  employeeIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  employeeIdLabel: {
    color: AttendancePalette.whiteOverlayMedium,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  employeeId: {
    color: AttendancePalette.softGold,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  infoSection: {
    gap: 10,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
  },
  sectionSubtitle: {
    marginTop: 2,
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 18,
  },
  infoCard: {
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    elevation: 1,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 6,
  },
  infoRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
  },
  infoDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AttendancePalette.border,
  },
  rowIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: AttendancePalette.ivory,
  },
  infoCopy: {
    flex: 1,
    gap: 3,
  },
  infoLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '500',
  },
  infoValue: {
    color: AttendancePalette.primaryText,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  settingsSection: {
    gap: 10,
  },
  settingsCard: {
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  settingsRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
  },
  settingsDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AttendancePalette.border,
  },
  settingsCopy: {
    flex: 1,
    gap: 3,
  },
  settingsTitle: {
    color: AttendancePalette.primaryText,
    fontSize: 15,
    fontWeight: '600',
  },
  settingsSubtitle: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  logoutSection: {
    alignItems: 'center',
    gap: 12,
    marginTop: 1,
  },
  logoutButton: {
    minHeight: 50,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: 15,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.dangerBorder,
  },
  logoutButtonPressed: {
    backgroundColor: AttendancePalette.absentTint,
  },
  logoutText: {
    color: AttendancePalette.error,
    fontSize: 16,
    fontWeight: '700',
  },
  footerNote: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
