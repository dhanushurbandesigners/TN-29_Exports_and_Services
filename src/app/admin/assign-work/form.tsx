import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateField, parseLocalDate, startOfLocalDay, toLocalDateKey } from '@/components/ui/date-field';
import { AttendancePalette } from '@/constants/theme';
import {
  useAppStore,
  type TaskPriority,
} from '@/store/app-store';

type TaskFormFields = {
  employeeKey: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDateISO: string;
};

const EMPTY_FIELDS: TaskFormFields = {
  employeeKey: '',
  title: '',
  description: '',
  priority: 'Medium',
  dueDateISO: '',
};

const PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];

export default function AdminTaskFormScreen() {
  const { taskId: routeTaskId } = useLocalSearchParams<{
    taskId?: string | string[];
  }>();
  const taskId = Array.isArray(routeTaskId) ? routeTaskId[0] : routeTaskId;
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const employees = useAppStore((state) => state.employees);
  const task = useAppStore((state) =>
    taskId ? state.tasks.find((item) => item.id === taskId) : undefined,
  );
  const assignTask = useAppStore((state) => state.assignTask);
  const updateTask = useAppStore((state) => state.updateTask);
  const activeEmployees = employees
    .filter((employee) => employee.isActive)
    .slice()
    .sort((left, right) => left.name.localeCompare(right.name));
  const inactiveCurrentEmployee =
    task && !employees.find(
      (employee) => employee.key === task.employeeKey && employee.isActive,
    )
      ? employees.find((employee) => employee.key === task.employeeKey)
      : undefined;

  const [fields, setFields] = useState<TaskFormFields>(EMPTY_FIELDS);
  const [isReady, setIsReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEditing = Boolean(taskId);

  useEffect(() => {
    if (!hasHydrated) return;
    if (taskId && !task) {
      setIsReady(true);
      return;
    }
    if (task) {
      setFields({
        employeeKey: task.employeeKey,
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDateISO: task.dueDateISO,
      });
    } else {
      setFields(EMPTY_FIELDS);
    }
    setIsReady(true);
  }, [hasHydrated, task, taskId]);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else if (taskId) {
      router.replace({
        pathname: '/admin/assign-work/[taskId]',
        params: { taskId },
      });
    } else {
      router.replace('/admin/assign-work');
    }
  }

  function updateField<Key extends keyof TaskFormFields>(
    key: Key,
    value: TaskFormFields[Key],
  ) {
    setFields((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  function validateFields(): string | null {
    if (!activeEmployees.some((employee) => employee.key === fields.employeeKey)) {
      return 'Select an active employee for this task.';
    }
    if (!fields.title.trim()) return 'Enter a task title.';
    if (!fields.description.trim()) return 'Enter a task description.';
    if (!isValidDate(fields.dueDateISO.trim())) {
      return 'Select a deadline.';
    }
    const startDateKey = task?.assignedDateISO ?? toLocalDateKey(new Date());
    if (fields.dueDateISO.trim() < startDateKey) {
      return 'The deadline cannot be before the start date.';
    }
    return null;
  }

  function saveTask() {
    if (task?.status === 'Completed') {
      setError('Completed tasks are read-only.');
      return;
    }
    const validationMessage = validateFields();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      if (task) {
        updateTask(task.id, {
          employeeKey: fields.employeeKey,
          title: fields.title,
          description: fields.description,
          priority: fields.priority,
          dueDateISO: fields.dueDateISO.trim(),
        });
        router.replace({
          pathname: '/admin/assign-work/[taskId]',
          params: { taskId: task.id },
        });
      } else {
        const createdTask = assignTask({
          employeeKey: fields.employeeKey,
          title: fields.title,
          description: fields.description,
          priority: fields.priority,
          dueDateISO: fields.dueDateISO.trim(),
        });
        router.replace({
          pathname: '/admin/assign-work/[taskId]',
          params: { taskId: createdTask.id },
        });
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to save the task.',
      );
      setIsSaving(false);
    }
  }

  if (!hasHydrated || !isReady) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <ActivityIndicator color={AttendancePalette.primary} size="large" />
        <Text style={styles.mutedText}>Loading task form…</Text>
      </SafeAreaView>
    );
  }

  if (taskId && !task) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Task not found</Text>
        <Pressable onPress={goBack} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Back to Tasks</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (task?.status === 'Completed') {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <View style={styles.content}>
          <FormHeader isEditing onBack={goBack} />
          <View style={styles.readOnlyNotice}>
            <Text style={styles.readOnlyTitle}>Completed task</Text>
            <Text style={styles.readOnlyText}>
              Completed tasks are read-only and cannot be changed.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <FormHeader isEditing={isEditing} onBack={goBack} />

          <View style={styles.formCard}>
            <Text style={styles.fieldLabel}>Employee</Text>
            {inactiveCurrentEmployee ? (
              <Text style={styles.warningText}>
                {inactiveCurrentEmployee.name} is inactive. Choose an active employee before saving.
              </Text>
            ) : null}
            <View style={styles.employeeOptions}>
              {activeEmployees.map((employee) => {
                const selected = fields.employeeKey === employee.key;
                return (
                  <Pressable
                    key={employee.key}
                    onPress={() => updateField('employeeKey', employee.key)}
                    style={[
                      styles.employeeOption,
                      selected && styles.employeeOptionSelected,
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${employee.name}, ${employee.employeeId}`}>
                    <View style={[styles.radio, selected && styles.radioSelected]}>
                      {selected ? <View style={styles.radioCenter} /> : null}
                    </View>
                    <View style={styles.employeeOptionCopy}>
                      <Text style={styles.employeeOptionName}>{employee.name}</Text>
                      <Text style={styles.employeeOptionMeta}>
                        {employee.employeeId} · {employee.department}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Field
              label="Task title"
              value={fields.title}
              onChangeText={(value) => updateField('title', value)}
              placeholder="Enter task title"
              autoCapitalize="sentences"
            />
            <Field
              label="Description"
              value={fields.description}
              onChangeText={(value) => updateField('description', value)}
              placeholder="Describe the expected work"
              multiline
            />

            <Text style={styles.fieldLabel}>Priority</Text>
            <View style={styles.priorityOptions}>
              {PRIORITIES.map((priority) => {
                const selected = fields.priority === priority;
                return (
                  <Pressable
                    key={priority}
                    onPress={() => updateField('priority', priority)}
                    style={[
                      styles.priorityOption,
                      selected && styles.priorityOptionSelected,
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}>
                    <View
                      style={[
                        styles.priorityDot,
                        { backgroundColor: priority === 'High'
                          ? AttendancePalette.absent
                          : priority === 'Medium'
                            ? AttendancePalette.late
                            : AttendancePalette.secondaryText },
                      ]}
                    />
                    <Text
                      style={[
                        styles.priorityText,
                        selected && styles.priorityTextSelected,
                      ]}>
                      {priority}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <DateField
              label="Deadline"
              value={fields.dueDateISO}
              minimumDate={parseLocalDate(task?.assignedDateISO ?? '') ?? startOfLocalDay(new Date())}
              onChange={(value) => updateField('dueDateISO', value)}
              accessibilityLabel="Task deadline"
            />

            {task ? (
              <View style={styles.taskIdNote}>
                <Text style={styles.taskIdLabel}>WORK ID</Text>
                <Text style={styles.taskIdValue}>{task.id}</Text>
              </View>
            ) : (
              <Text style={styles.helperText}>
                A unique Work ID is generated automatically when you assign the task.
              </Text>
            )}
          </View>

          {error ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Pressable
            onPress={saveTask}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && !isSaving && styles.pressed,
              isSaving && styles.disabledButton,
            ]}
            accessibilityRole="button">
            <Text style={styles.primaryButtonText}>
              {isSaving ? 'Saving…' : isEditing ? 'Save Changes' : 'Assign Task'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FormHeader({
  isEditing,
  onBack,
}: {
  isEditing: boolean;
  onBack: () => void;
}) {
  return (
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
        <Text style={styles.eyebrow}>WORK ASSIGNMENT</Text>
        <Text style={styles.title}>{isEditing ? 'Edit task' : 'Assign task'}</Text>
      </View>
    </View>
  );
}

function Field({
  label,
  multiline = false,
  ...inputProps
}: TextInputProps & {
  label: string;
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...inputProps}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        accessibilityLabel={label}
        placeholderTextColor={AttendancePalette.secondaryText}
        style={[styles.input, multiline && styles.multilineInput]}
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
  flex: {
    flex: 1,
  },
  centeredScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
    backgroundColor: AttendancePalette.background,
  },
  mutedText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
  content: {
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 100,
  },
  header: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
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
    gap: 14,
    padding: 15,
    borderRadius: 17,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    color: AttendancePalette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  employeeOptions: {
    gap: 8,
  },
  employeeOption: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: AttendancePalette.background,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  employeeOptionSelected: {
    backgroundColor: AttendancePalette.tint,
    borderColor: AttendancePalette.primary,
  },
  radio: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: AttendancePalette.secondaryText,
  },
  radioSelected: {
    borderColor: AttendancePalette.primary,
  },
  radioCenter: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AttendancePalette.primary,
  },
  employeeOptionCopy: {
    flex: 1,
  },
  employeeOptionName: {
    color: AttendancePalette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  employeeOptionMeta: {
    marginTop: 2,
    color: AttendancePalette.secondaryText,
    fontSize: 12,
  },
  warningText: {
    color: AttendancePalette.late,
    fontSize: 13,
    lineHeight: 19,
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
    minHeight: 105,
    paddingTop: 12,
  },
  priorityOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityOption: {
    minHeight: 40,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 11,
    backgroundColor: AttendancePalette.background,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  priorityOptionSelected: {
    borderColor: AttendancePalette.primary,
    backgroundColor: AttendancePalette.tint,
  },
  priorityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  priorityText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  priorityTextSelected: {
    color: AttendancePalette.primary,
  },
  taskIdNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  taskIdLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  taskIdValue: {
    color: AttendancePalette.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  helperText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    lineHeight: 19,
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
    paddingHorizontal: 18,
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
  readOnlyNotice: {
    marginTop: 14,
    padding: 14,
    borderRadius: 14,
    backgroundColor: AttendancePalette.presentTint,
  },
  readOnlyTitle: {
    color: AttendancePalette.present,
    fontSize: 15,
    fontWeight: '700',
  },
  readOnlyText: {
    marginTop: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.82,
  },
});
