import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

export default function AdminEmployeeDetailsScreen() {
  const { employeeKey: routeEmployeeKey } = useLocalSearchParams<{
    employeeKey?: string | string[];
  }>();
  const employeeKey = Array.isArray(routeEmployeeKey)
    ? routeEmployeeKey[0]
    : routeEmployeeKey;
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const employee = useAppStore((state) =>
    state.employees.find((item) => item.key === employeeKey),
  );
  const deactivateEmployee = useAppStore((state) => state.deactivateEmployee);
  const [showDeactivationConfirm, setShowDeactivationConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/employees');
    }
  }

  function confirmDeactivation() {
    if (!employee) return;
    try {
      deactivateEmployee(employee.key);
      setShowDeactivationConfirm(false);
      setError(null);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to deactivate this employee.',
      );
    }
  }

  if (!hasHydrated) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.mutedText}>Loading employee record…</Text>
      </SafeAreaView>
    );
  }

  if (!employee) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Employee not found</Text>
        <Pressable onPress={goBack} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Back to employees</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const details = [
    { label: 'Employee ID', value: employee.employeeId },
    { label: 'Department', value: employee.department },
    { label: 'Designation', value: employee.designation },
    { label: 'Email address', value: employee.email },
    { label: 'Phone number', value: employee.phone },
    { label: 'Joining date', value: employee.joiningDate },
    { label: 'Biometric user ID', value: employee.biometricUserId },
  ];

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Back to employee list">
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>EMPLOYEE RECORD</Text>
            <Text style={styles.title}>Details</Text>
          </View>
        </View>

        <View style={styles.identityCard}>
          <View style={styles.identityTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {employee.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase() ?? '')
                  .join('')}
              </Text>
            </View>
            <View style={styles.identityCopy}>
              <Text style={styles.employeeName}>{employee.name}</Text>
              <Text style={styles.employeeRole}>{employee.designation}</Text>
            </View>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Account status</Text>
            <Text
              style={[
                styles.statusValue,
                employee.isActive ? styles.activeText : styles.inactiveText,
              ]}>
              {employee.isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>

        <View style={styles.detailsCard}>
          {details.map((item, index) => (
            <View
              key={item.label}
              style={[
                styles.detailRow,
                index < details.length - 1 && styles.detailDivider,
              ]}>
              <Text style={styles.detailLabel}>{item.label}</Text>
              <Text style={styles.detailValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {showDeactivationConfirm ? (
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>Deactivate this employee?</Text>
            <Text style={styles.confirmMessage}>
              Their records will remain available, but this account will no longer be active.
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                onPress={() => setShowDeactivationConfirm(false)}
                style={styles.cancelButton}
                accessibilityRole="button">
                <Text style={styles.cancelButtonText}>Keep Active</Text>
              </Pressable>
              <Pressable
                onPress={confirmDeactivation}
                style={styles.dangerButton}
                accessibilityRole="button">
                <Text style={styles.dangerButtonText}>Confirm Deactivation</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <Pressable
          onPress={() =>
            router.push({
              pathname: '/admin/employees/form',
              params: { employeeKey: employee.key },
            })
          }
          style={styles.primaryButton}
          accessibilityRole="button">
          <Text style={styles.primaryButtonText}>Edit Details</Text>
        </Pressable>

        {employee.isActive && !showDeactivationConfirm ? (
          <Pressable
            onPress={() => {
              setError(null);
              setShowDeactivationConfirm(true);
            }}
            style={styles.deactivateButton}
            accessibilityRole="button">
            <Text style={styles.deactivateButtonText}>Deactivate Employee</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
  centeredScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: AttendancePalette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 100,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  backArrow: {
    marginTop: -4,
    color: AttendancePalette.primary,
    fontSize: 32,
    lineHeight: 38,
  },
  headerCopy: {
    flex: 1,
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
  identityCard: {
    padding: 17,
    borderRadius: 17,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  avatar: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: AttendancePalette.tint,
  },
  avatarText: {
    color: AttendancePalette.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  identityCopy: {
    flex: 1,
    gap: 3,
  },
  employeeName: {
    color: AttendancePalette.text,
    fontSize: 19,
    fontWeight: '700',
  },
  employeeRole: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: AttendancePalette.border,
  },
  statusLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  activeText: {
    color: AttendancePalette.present,
  },
  inactiveText: {
    color: AttendancePalette.secondaryText,
  },
  detailsCard: {
    paddingHorizontal: 15,
    borderRadius: 17,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  detailRow: {
    gap: 4,
    paddingVertical: 12,
  },
  detailDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AttendancePalette.border,
  },
  detailLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  detailValue: {
    color: AttendancePalette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  errorText: {
    color: AttendancePalette.absent,
    fontSize: 14,
    lineHeight: 20,
  },
  mutedText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
  confirmCard: {
    padding: 15,
    borderRadius: 15,
    backgroundColor: AttendancePalette.absentTint,
    borderWidth: 1,
    borderColor: AttendancePalette.dangerBorder,
    gap: 8,
  },
  confirmTitle: {
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  confirmMessage: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 20,
  },
  confirmActions: {
    gap: 8,
    marginTop: 3,
  },
  cancelButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: AttendancePalette.card,
  },
  cancelButtonText: {
    color: AttendancePalette.text,
    fontSize: 14,
    fontWeight: '600',
  },
  dangerButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: AttendancePalette.absent,
  },
  dangerButtonText: {
    color: AttendancePalette.card,
    fontSize: 14,
    fontWeight: '700',
  },
  primaryButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: AttendancePalette.primary,
  },
  primaryButtonText: {
    color: AttendancePalette.card,
    fontSize: 16,
    fontWeight: '700',
  },
  deactivateButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.dangerBorder,
  },
  deactivateButtonText: {
    color: AttendancePalette.absent,
    fontSize: 15,
    fontWeight: '700',
  },
});
