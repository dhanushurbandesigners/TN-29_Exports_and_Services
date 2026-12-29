import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateField, startOfLocalDay, toLocalDateKey } from '@/components/ui/date-field';
import { AttendancePalette } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

type EmployeeFormFields = {
  name: string;
  employeeId: string;
  department: string;
  designation: string;
  email: string;
  phone: string;
  joiningDate: string;
  biometricUserId: string;
  password: string;
};

const EMPTY_FIELDS: EmployeeFormFields = {
  name: '',
  employeeId: '',
  department: '',
  designation: '',
  email: '',
  phone: '',
  joiningDate: '',
  biometricUserId: '',
  password: '',
};

export default function AdminEmployeeFormScreen() {
  const { employeeKey: routeEmployeeKey } = useLocalSearchParams<{
    employeeKey?: string | string[];
  }>();
  const employeeKey = Array.isArray(routeEmployeeKey)
    ? routeEmployeeKey[0]
    : routeEmployeeKey;
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const employee = useAppStore((state) =>
    employeeKey
      ? state.employees.find((item) => item.key === employeeKey)
      : undefined,
  );
  const addEmployee = useAppStore((state) => state.addEmployee);
  const updateEmployee = useAppStore((state) => state.updateEmployee);
  const [fields, setFields] = useState<EmployeeFormFields>(EMPTY_FIELDS);
  const [isReady, setIsReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEditing = Boolean(employeeKey);

  useEffect(() => {
    if (!hasHydrated) return;
    if (employeeKey && !employee) {
      setIsReady(true);
      return;
    }
    if (employee) {
      setFields({
        name: employee.name,
        employeeId: employee.employeeId,
        department: employee.department,
        designation: employee.designation,
        email: employee.email,
        phone: employee.phone,
        joiningDate: employee.joiningDate,
        biometricUserId: employee.biometricUserId,
        password: '',
      });
    } else {
      setFields(EMPTY_FIELDS);
    }
    setIsReady(true);
  }, [employee, employeeKey, hasHydrated]);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else if (employeeKey) {
      router.replace({
        pathname: '/admin/employees/[employeeKey]',
        params: { employeeKey },
      });
    } else {
      router.replace('/admin/employees');
    }
  }

  function updateField<Key extends keyof EmployeeFormFields>(
    key: Key,
    value: EmployeeFormFields[Key],
  ) {
    setFields((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  function validateFields(): string | null {
    const requiredFields: (keyof EmployeeFormFields)[] = [
      'name',
      'employeeId',
      'department',
      'designation',
      'email',
      'phone',
      'joiningDate',
      'biometricUserId',
    ];
    if (requiredFields.some((key) => !fields[key].trim())) {
      return 'Complete all employee details before saving.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
      return 'Enter a valid email address.';
    }
    if (!isValidDate(fields.joiningDate.trim())) {
      return 'Select a joining date.';
    }
    if (fields.joiningDate.trim() > toLocalDateKey(new Date())) {
      return 'Joining date cannot be in the future.';
    }
    if (!isEditing && !isValidPassword(fields.password)) {
      return 'Use at least 8 characters with uppercase, lowercase, a number, and a special character.';
    }
    return null;
  }

  function saveEmployee() {
    const validationMessage = validateFields();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    setIsSaving(true);
    setError(null);
    const { password, ...employeeFields } = fields;
    try {
      let savedEmployeeKey: string;
      if (employeeKey && employee) {
        updateEmployee(employeeKey, employeeFields);
        savedEmployeeKey = employee.key;
      } else {
        const newEmployee = addEmployee({ ...employeeFields, password });
        savedEmployeeKey = newEmployee.key;
      }
      router.replace({
        pathname: '/admin/employees/[employeeKey]',
        params: { employeeKey: savedEmployeeKey },
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to save the employee record.',
      );
      setIsSaving(false);
    }
  }

  if (!hasHydrated || !isReady) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.mutedText}>Loading employee form…</Text>
      </SafeAreaView>
    );
  }

  if (employeeKey && !employee) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Employee not found</Text>
        <Pressable onPress={goBack} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Back to employees</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back">
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>EMPLOYEE RECORD</Text>
            <Text style={styles.title}>
              {isEditing ? 'Edit employee' : 'Add employee'}
            </Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <Field
            label="Full name"
            value={fields.name}
            onChangeText={(value) => updateField('name', value)}
            placeholder="Employee name"
            autoCapitalize="words"
          />
          <Field
            label="Employee ID"
            value={fields.employeeId}
            onChangeText={(value) => updateField('employeeId', value)}
            placeholder="EMP1001"
            autoCapitalize="characters"
          />
          <Field
            label="Department"
            value={fields.department}
            onChangeText={(value) => updateField('department', value)}
            placeholder="Department"
            autoCapitalize="words"
          />
          <Field
            label="Designation"
            value={fields.designation}
            onChangeText={(value) => updateField('designation', value)}
            placeholder="Job title"
            autoCapitalize="words"
          />
          <Field
            label="Email address"
            value={fields.email}
            onChangeText={(value) => updateField('email', value)}
            placeholder="name@company.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Field
            label="Phone number"
            value={fields.phone}
            onChangeText={(value) => updateField('phone', value)}
            placeholder="Phone number"
            keyboardType="phone-pad"
          />
          <DateField
            label="Joining date"
            value={fields.joiningDate}
            maximumDate={startOfLocalDay(new Date())}
            onChange={(value) => updateField('joiningDate', value)}
            accessibilityLabel="Joining date"
          />
          <Field
            label="Biometric user ID"
            value={fields.biometricUserId}
            onChangeText={(value) => updateField('biometricUserId', value)}
            placeholder="BIO-1001"
            autoCapitalize="characters"
          />
          {!isEditing ? (
            <Field
              label="Temporary login password"
              value={fields.password}
              onChangeText={(value) => updateField('password', value)}
              placeholder="Set employee password"
              autoCapitalize="none"
              secureTextEntry
            />
          ) : null}
        </View>

        {error ? (
          <Text style={styles.errorText} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        <Pressable
          onPress={saveEmployee}
          disabled={isSaving}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && !isSaving && styles.pressed,
            isSaving && styles.disabledButton,
          ]}
          accessibilityRole="button">
          <Text style={styles.primaryButtonText}>
            {isSaving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Employee'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  ...inputProps
}: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor={AttendancePalette.secondaryText}
        style={[styles.input, inputProps.multiline && styles.multilineInput]}
      />
    </View>
  );
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isValidPassword(value: string): boolean {
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9\s]/.test(value)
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
  formCard: {
    padding: 15,
    borderRadius: 17,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    gap: 13,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    color: AttendancePalette.text,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 11,
    backgroundColor: AttendancePalette.background,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    color: AttendancePalette.text,
    fontSize: 15,
  },
  multilineInput: {
    minHeight: 96,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  errorText: {
    color: AttendancePalette.absent,
    fontSize: 14,
    lineHeight: 20,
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
  disabledButton: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.82,
  },
  mutedText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
});
