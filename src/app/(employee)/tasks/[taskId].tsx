import { SymbolView } from 'expo-symbols';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { useCurrentEmployeeWorkspace } from '@/hooks/use-employee-workspace';
import { useAppStore, type TaskStatus, type WorkAttachment } from '@/store/app-store';

type TaskStatusLabel = Record<TaskStatus, string>;

const STATUS_LABELS: TaskStatusLabel = {
  Assigned: 'Assigned',
  'In Progress': 'In Progress',
  Submitted: 'Submitted',
  Completed: 'Completed',
  Rejected: 'Rejected',
};

const STATUS_COLORS: Record<TaskStatus, string> = {
  Assigned: AttendancePalette.secondaryText,
  'In Progress': AttendancePalette.primary,
  Submitted: AttendancePalette.submitted,
  Completed: AttendancePalette.success,
  Rejected: AttendancePalette.error,
};

const STATUS_BACKGROUNDS: Record<TaskStatus, string> = {
  Assigned: AttendancePalette.neutralTint,
  'In Progress': AttendancePalette.tint,
  Submitted: AttendancePalette.leaveTint,
  Completed: AttendancePalette.presentTint,
  Rejected: AttendancePalette.absentTint,
};

const PRIORITY_COLORS: Record<string, string> = {
  High: AttendancePalette.error,
  Medium: AttendancePalette.mediumPriority,
  Low: AttendancePalette.secondaryText,
};

function formatTaskDate(value: string): string {
  const [yearText, monthText, dayText] = value.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return value;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return value;
  }
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export default function EmployeeTaskDetailsScreen() {
  const { taskId: routeTaskId } = useLocalSearchParams<{
    taskId?: string | string[];
  }>();
  const taskId = Array.isArray(routeTaskId) ? routeTaskId[0] : routeTaskId;
  const { workspace, isHydrated } = useCurrentEmployeeWorkspace();
  const tasks = useAppStore((state) => state.tasks);
  const employees = useAppStore((state) => state.employees);
  const submitTask = useAppStore((state) => state.submitTask);
  const startTask = useAppStore((state) => state.startTask);
  const getOrCreateQuery = useAppStore((state) => state.getOrCreateQuery);
  const task = useMemo(() => tasks.find((item) => item.id === taskId), [tasks, taskId]);
  const employee = useMemo(
    () => employees.find((item) => item.key === task?.employeeKey),
    [employees, task],
  );

  const [isSaving, setIsSaving] = useState(false);
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<WorkAttachment[]>([]);
  const [error, setError] = useState<string | null>(null);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(employee)/tasks');
    }
  }

  async function addAttachment() {
    let result;
    try {
      result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
    } catch {
      setError('Unable to pick a file.');
      return;
    }
    if (result.canceled || !result.assets?.[0]) return;
    const file = result.assets[0];
    setFiles((current) => [
      ...current,
      {
        id: `attach-${Date.now()}`,
        name: file.name ?? 'Attachment',
        mimeType: file.mimeType ?? 'application/octet-stream',
        uri: file.uri,
      },
    ]);
    setError(null);
  }

  function removeAttachment(id: string) {
    setFiles((current) => current.filter((file) => file.id !== id));
    setError(null);
  }

  async function completeAndRequestReview() {
    setError(null);
    if (!taskId || !task || !workspace) return;
    if (!notes.trim()) {
      setError('Add submission notes before submitting work.');
      return;
    }
    setIsSaving(true);
    try {
      if (task.status === 'Assigned') {
        startTask(taskId);
      }
      submitTask(taskId, notes, files);
      void Alert.alert('Submitted for review', 'Your work has been sent to the administrator.');
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to submit the work.');
      setIsSaving(false);
    }
  }

  function askQuestion() {
    if (!taskId || !task || !workspace) return;
    getOrCreateQuery(task.id, workspace.employee.key);
    router.push({
      pathname: '/(employee)/tasks/queries/[taskId]',
      params: { taskId: task.id },
    });
  }

  if (!isHydrated) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <ActivityIndicator color={AttendancePalette.primary} size="large" />
        <Text style={styles.mutedText}>Loading task details…</Text>
      </SafeAreaView>
    );
  }

  if (!task) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Task not found</Text>
        <Pressable onPress={goBack} style={styles.backToTasksButton}>
          <Text style={styles.backToTasksButtonText}>Back to Tasks</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const isWaitingForReview = task.status === 'Submitted';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Back to Tasks">
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              tintColor={AttendancePalette.primary}
              size={20}
            />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>WORK ASSIGNMENT</Text>
            <Text style={styles.title}>Task details</Text>
          </View>
        </View>

        <View style={styles.taskCard}>
          <View style={styles.taskTopLine}>
            <Text style={styles.taskId}>{task.id}</Text>
            <View style={[styles.statusBadge, { backgroundColor: STATUS_BACKGROUNDS[task.status] }]}>
              <Text style={[styles.statusText, { color: STATUS_COLORS[task.status] }]}>
                {STATUS_LABELS[task.status]}
              </Text>
            </View>
          </View>
          <Text style={styles.taskTitle}>{task.title}</Text>
          <Text style={styles.description}>{task.description}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>WORK ID</Text>
              <Text style={styles.metaValue}>{task.id}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Priority</Text>
              <Text style={[styles.metaValue, { color: PRIORITY_COLORS[task.priority] }]}>
                {task.priority}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Deadline</Text>
              <Text style={styles.metaValue}>{formatTaskDate(task.dueDateISO)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Status</Text>
              <Text style={[styles.metaValue, { color: STATUS_COLORS[task.status] }]}>
                {STATUS_LABELS[task.status]}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.sectionText}>{task.description}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Assigned to</Text>
            <Text style={styles.sectionText}>
              {employee?.name ?? task.employeeKey}
              {employee ? ` · ${employee.employeeId}` : ''}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Attachments</Text>
            {task.submissionFiles.length > 0 ? (
              task.submissionFiles.map((file) => (
                <Pressable
                  key={file.id}
                  style={styles.attachmentRow}
                  accessibilityRole="button"
                  accessibilityLabel={`Attachment ${file.name}`}>
                  <SymbolView
                    name={{ ios: 'doc.fill', android: 'description', web: 'description' }}
                    tintColor={AttendancePalette.secondaryText}
                    size={14}
                  />
                  <Text style={styles.attachmentName}>{file.name}</Text>
                  <Text style={styles.attachmentMime}>{file.mimeType}</Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.emptyAttachments}>No attachments</Text>
            )}
          </View>

          {task.status === 'Rejected' && task.reviewRemarks ? (
            <View style={styles.remarksCard}>
              <Text style={styles.remarksTitle}>Administrator remarks</Text>
              <Text style={styles.remarksText}>{task.reviewRemarks}</Text>
            </View>
          ) : null}

          {error ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <View style={styles.inputCard}>
            <Text style={styles.fieldLabel}>Submission notes</Text>
            <TextInput
              value={notes}
              onChangeText={(value) => {
                setNotes(value);
                setError(null);
              }}
              placeholder="Add notes for the administrator"
              placeholderTextColor={AttendancePalette.secondaryText}
              style={[styles.input, styles.notesInput]}
              multiline
              textAlignVertical="top"
              accessibilityLabel="Submission notes"
            />
            <View style={styles.attachmentsDraft}>
              <Text style={styles.draftLabel}>Attached files</Text>
              {files.map((file) => (
                <Pressable
                  key={file.id}
                  onPress={() => removeAttachment(file.id)}
                  style={styles.draftFile}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${file.name}`}>
                  <SymbolView
                    name={{ ios: 'xmark', android: 'close', web: 'close' }}
                    tintColor={AttendancePalette.error}
                    size={14}
                  />
                  <Text style={styles.draftFileName}>{file.name}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={addAttachment}
                disabled={isSaving}
                style={styles.addAttachment}
                accessibilityRole="button"
                accessibilityLabel="Attach file">
                <Text style={styles.addAttachmentText}>+ Attach file</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              onPress={askQuestion}
              disabled={isSaving}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, isSaving && styles.disabledButton]}
              accessibilityRole="button"
              accessibilityLabel="Ask a question about this task">
              <Text style={styles.secondaryButtonText}>Ask a question</Text>
            </Pressable>
            <Pressable
              onPress={completeAndRequestReview}
              disabled={isSaving || isWaitingForReview}
              style={({ pressed }) => [styles.primaryButton, pressed && !isSaving && styles.pressed, (isSaving || isWaitingForReview) && styles.disabledButton]}
              accessibilityRole="button"
              accessibilityLabel={isWaitingForReview ? 'Waiting for review' : 'Complete and request review'}>
              <Text style={styles.primaryButtonText}>
                {isWaitingForReview ? 'Waiting for review' : 'Complete & request review'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AttendancePalette.ivory,
  },
  centeredScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
    backgroundColor: AttendancePalette.ivory,
  },
  mutedText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 90,
  },
  header: {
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
    backgroundColor: AttendancePalette.whiteSurface,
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
    color: AttendancePalette.primaryText,
    fontSize: 24,
    fontWeight: '700',
  },
  taskCard: {
    padding: 16,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  taskTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  taskId: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  taskTitle: {
    marginTop: 12,
    color: AttendancePalette.primaryText,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '700',
  },
  description: {
    marginTop: 6,
    color: AttendancePalette.secondaryText,
    fontSize: 15,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 16,
  },
  metaItem: {
    flex: 1,
    minWidth: 110,
    gap: 4,
  },
  metaLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '700',
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginTop: 18,
  },
  sectionTitle: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionText: {
    marginTop: 4,
    color: AttendancePalette.primaryText,
    fontSize: 15,
    lineHeight: 22,
  },
  attachmentRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attachmentName: {
    fontSize: 14,
    fontWeight: '600',
  },
  attachmentMime: {
    marginLeft: 4,
    color: AttendancePalette.secondaryText,
    fontSize: 12,
  },
  emptyAttachments: {
    marginTop: 6,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  remarksCard: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: AttendancePalette.absentTint,
  },
  remarksTitle: {
    color: AttendancePalette.error,
    fontSize: 13,
    fontWeight: '700',
  },
  remarksText: {
    marginTop: 5,
    color: AttendancePalette.primaryText,
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
    marginTop: 12,
    color: AttendancePalette.error,
    fontSize: 14,
    lineHeight: 20,
  },
  inputCard: {
    marginTop: 18,
    padding: 15,
    borderRadius: 17,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  fieldLabel: {
    color: AttendancePalette.primaryText,
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.background,
    color: AttendancePalette.primaryText,
    fontSize: 15,
  },
  notesInput: {
    minHeight: 112,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  attachmentsDraft: {
    marginTop: 12,
    gap: 8,
  },
  draftLabel: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '700',
  },
  draftFile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: AttendancePalette.background,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  draftFileName: {
    fontSize: 13,
    fontWeight: '600',
  },
  addAttachment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: AttendancePalette.background,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  addAttachmentText: {
    color: AttendancePalette.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  buttonRow: {
    marginTop: 20,
    flexDirection: 'row',
    gap: 10,
  },
  backToTasksButton: {
    minHeight: 44,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: AttendancePalette.primary,
  },
  backToTasksButtonText: {
    color: AttendancePalette.text,
    fontSize: 15,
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
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  secondaryButtonText: {
    color: AttendancePalette.primaryText,
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.82,
  },
});
