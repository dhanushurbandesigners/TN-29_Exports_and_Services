import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { EmployeeWorkspaceState } from '@/components/employee/employee-workspace-state';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import { useAppStore, type LeaveType } from '@/store/app-store';

const LEAVE_TYPES: LeaveType[] = ['Casual Leave', 'Sick Leave', 'Earned Leave'];

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
}

export default function LeaveRequestScreen() {
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const addLeaveRequest = useAppStore((state) => state.addLeaveRequest);
  const [type, setType] = useState<LeaveType>('Casual Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(employee)/leave');
    }
  }

  function submitRequest() {
    const start = startDate.trim();
    const end = endDate.trim();
    if (!isValidDate(start) || !isValidDate(end)) {
      setError('Enter both dates in YYYY-MM-DD format.');
      return;
    }
    if (start > end) {
      setError('The end date must be on or after the start date.');
      return;
    }
    if (!reason.trim()) {
      setError('Add a reason for your leave request.');
      return;
    }

    if (!workspace) {
      setError('Employee information is unavailable.');
      return;
    }

    try {
      addLeaveRequest(workspace.employee.key, {
        type,
        startDate: start,
        endDate: end,
        reason: reason.trim(),
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to submit the leave request.',
      );
      return;
    }
    Alert.alert(
      'Request submitted',
      'Your leave request is pending administrator approval.',
    );
    router.replace('/(employee)/leave');
  }

  if (!isHydrated || !workspace) {
    return <EmployeeWorkspaceState loading={!isHydrated} />;
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Pressable
              onPress={goBack}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Go back">
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                tintColor={AttendancePalette.primaryText}
                size={20}
              />
            </Pressable>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>New leave request</Text>
              <Text style={styles.subtitle}>Your request will be reviewed by an administrator.</Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.label}>Leave type</Text>
            <View style={styles.typeOptions}>
              {LEAVE_TYPES.map((leaveType) => (
                <Pressable
                  key={leaveType}
                  onPress={() => {
                    setType(leaveType);
                    setError('');
                  }}
                  style={[styles.typeOption, type === leaveType && styles.typeOptionSelected]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: type === leaveType }}>
                  <Text style={[styles.typeText, type === leaveType && styles.typeTextSelected]}>
                    {leaveType}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>From date</Text>
            <TextInput
              value={startDate}
              onChangeText={(value) => {
                setStartDate(value);
                setError('');
              }}
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={AttendancePalette.secondaryText}
              keyboardType="numbers-and-punctuation"
              accessibilityLabel="Leave start date in year month day format"
            />

            <Text style={styles.label}>To date</Text>
            <TextInput
              value={endDate}
              onChangeText={(value) => {
                setEndDate(value);
                setError('');
              }}
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={AttendancePalette.secondaryText}
              keyboardType="numbers-and-punctuation"
              accessibilityLabel="Leave end date in year month day format"
            />

            <Text style={styles.label}>Reason</Text>
            <TextInput
              value={reason}
              onChangeText={(value) => {
                setReason(value);
                setError('');
              }}
              style={[styles.input, styles.reasonInput]}
              placeholder="Add a brief reason"
              placeholderTextColor={AttendancePalette.secondaryText}
              multiline
              textAlignVertical="top"
              accessibilityLabel="Leave request reason"
            />

            {error ? (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
            <Pressable
              onPress={submitRequest}
              style={({ pressed }) => [styles.submitButton, pressed && styles.pressed]}
              accessibilityRole="button">
              <Text style={styles.submitButtonText}>Submit request</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.ivory,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 30,
  },
  header: {
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_700Bold',
    fontSize: 23,
    lineHeight: 29,
  },
  subtitle: {
    marginTop: 3,
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  formCard: {
    padding: 17,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  label: {
    marginTop: 16,
    marginBottom: 7,
    color: AttendancePalette.primaryText,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  typeOptions: {
    gap: 8,
  },
  typeOption: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.whiteSurface,
  },
  typeOptionSelected: {
    borderColor: AttendancePalette.primary,
    backgroundColor: AttendancePalette.tint,
  },
  typeText: {
    color: AttendancePalette.secondaryText,
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
  typeTextSelected: {
    color: AttendancePalette.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.background,
    color: AttendancePalette.text,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  reasonInput: {
    minHeight: 112,
    paddingTop: 12,
  },
  error: {
    marginTop: 12,
    color: AttendancePalette.error,
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    lineHeight: 20,
  },
  submitButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    borderRadius: 13,
    backgroundColor: AttendancePalette.primary,
  },
  submitButtonText: {
    color: AttendancePalette.card,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  pressed: {
    opacity: 0.82,
  },
});
