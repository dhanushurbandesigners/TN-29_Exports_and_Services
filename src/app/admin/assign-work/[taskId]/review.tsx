import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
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
import { useAppStore } from '@/store/app-store';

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

export default function AdminTaskReviewScreen() {
  const { taskId: routeTaskId } = useLocalSearchParams<{
    taskId?: string | string[];
  }>();
  const taskId = Array.isArray(routeTaskId) ? routeTaskId[0] : routeTaskId;
  const tasks = useAppStore((state) => state.tasks);
  const employees = useAppStore((state) => state.employees);
  const reviewSubmission = useAppStore((state) => state.reviewSubmission);
  const task = tasks.find((item) => item.id === taskId);
  const employee = employees.find((item) => item.key === task?.employeeKey);

  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/admin/assign-work');
    }
  }

  async function markCompleted() {
    setError(null);
    if (!task) return;
    try {
      reviewSubmission(task.id, 'Completed', remarks.trim());
      void Alert.alert(
        'Marked completed',
        `Work ${task.id} has been marked completed.`,
      );
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to complete the work.');
    }
  }

  async function reject() {
    setError(null);
    if (!task) return;
    if (!remarks.trim()) {
      setError('A reason is required when rejecting a submission.');
      return;
    }
    try {
      reviewSubmission(task.id, 'Rejected', remarks.trim());
      void Alert.alert('Work rejected', `Work ${task.id} was rejected.`);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to reject the work.');
    }
  }

  if (!taskId || !task) {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Task not found</Text>
        <Pressable onPress={goBack} style={styles.completeButton}>
          <Text style={styles.completeButtonText}>Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (task.status !== 'Submitted') {
    return (
      <SafeAreaView style={styles.centeredScreen} edges={['top', 'left', 'right']}>
        <Text style={styles.title}>Not ready for review</Text>
        <Text style={styles.mutedText}>
          Only submitted work can be reviewed.
        </Text>
        <Pressable onPress={goBack} style={styles.completeButton}>
          <Text style={styles.completeButtonText}>Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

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
            accessibilityLabel="Back to task details">
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              tintColor={AttendancePalette.primary}
              size={20}
            />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>REVIEW WORK</Text>
            <Text style={styles.title}>Task details</Text>
          </View>
        </View>

        <View style={styles.taskCard}>
          <View style={styles.taskTopLine}>
            <Text style={styles.taskId}>{task.id}</Text>
            <View style={[styles.statusBadge, styles.statusBadgeSubmitted]}>
              <Text style={styles.statusText}>Submitted</Text>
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
              <Text style={styles.metaLabel}>Employee</Text>
              <Text style={styles.metaValue}>
                {employee?.name ?? task.employeeKey}
                {employee ? ` · ${employee.employeeId}` : ''}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Deadline</Text>
              <Text style={styles.metaValue}>{formatTaskDate(task.dueDateISO)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Priority</Text>
              <Text style={styles.metaValue}>{task.priority}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Submission notes</Text>
            <Text style={styles.sectionText}>{task.submissionNotes || 'No notes provided.'}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Attached files</Text>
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

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Review decision</Text>
            <Text style={styles.fieldLabel}>Remarks</Text>
            <TextInput
              value={remarks}
              onChangeText={(value) => {
                setRemarks(value);
                setError(null);
              }}
              placeholder="Add a review remark (required to reject)"
              placeholderTextColor={AttendancePalette.secondaryText}
              style={[styles.input, { minHeight: 112 }, styles.notesInput]}
              multiline
              textAlignVertical="top"
              accessibilityLabel="Review remarks"
            />
            {error ? (
              <Text style={styles.errorText} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              onPress={markCompleted}
              style={({ pressed }) => [styles.completeButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Mark work completed">
              <Text style={styles.completeButtonText}>Mark Completed</Text>
            </Pressable>
            <Pressable
              onPress={reject}
              style={({ pressed }) => [styles.rejectButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Reject work">
              <Text style={styles.rejectButtonText}>Reject</Text>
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
    backgroundColor: AttendancePalette.background,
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
  title: {
    color: AttendancePalette.charcoal,
    fontSize: 20,
    fontWeight: '700',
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
  taskCard: {
    padding: 16,
    borderRadius: 17,
    backgroundColor: AttendancePalette.card,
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
  statusBadgeSubmitted: {
    backgroundColor: AttendancePalette.leaveTint,
    borderColor: AttendancePalette.leave,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: AttendancePalette.leave,
  },
  taskTitle: {
    marginTop: 12,
    color: AttendancePalette.charcoal,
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
    color: AttendancePalette.charcoal,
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
  fieldLabel: {
    color: AttendancePalette.charcoal,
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
    color: AttendancePalette.charcoal,
    fontSize: 15,
  },
  notesInput: {
    minHeight: 112,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  errorText: {
    marginTop: 12,
    color: AttendancePalette.absent,
    fontSize: 14,
    lineHeight: 20,
  },
  buttonRow: {
    marginTop: 20,
    flexDirection: 'row',
    gap: 10,
  },
  completeButton: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: AttendancePalette.primary,
  },
  completeButtonText: {
    color: AttendancePalette.charcoal,
    fontSize: 16,
    fontWeight: '700',
  },
  rejectButton: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  rejectButtonText: {
    color: AttendancePalette.charcoal,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
