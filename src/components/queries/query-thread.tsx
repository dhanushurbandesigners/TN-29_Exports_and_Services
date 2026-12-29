import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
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
import type {
  WorkTask,
  WorkTaskQuery,
  WorkTaskQueryMessage,
} from '@/store/app-store';

type QueryThreadProps = {
  task: WorkTask;
  query: WorkTaskQuery;
  messages: WorkTaskQueryMessage[];
  myRole: 'admin' | 'employee';
  myName: string;
  onSend: (body: string) => void;
  onMarkResolved?: () => void;
  onBack: () => void;
};

const SYMBOLS = {
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  send: { ios: 'arrow.up', android: 'send', web: 'send' },
} as const;

function formatMessageTime(value: string): string {
  return new Date(value).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatMessageDate(value: string): string {
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function messageDateKey(value: string): string {
  return value.slice(0, 10);
}

export function QueryThread({
  task,
  query,
  messages,
  myRole,
  myName,
  onSend,
  onMarkResolved,
  onBack,
}: QueryThreadProps) {
  const ordered = useMemo(
    () => [...messages].sort((left, right) => left.createdAtISO.localeCompare(right.createdAtISO)),
    [messages],
  );
  const [draft, setDraft] = useState('');

  function pressSend() {
    if (!draft.trim()) return;
    onSend(draft.trim());
    setDraft('');
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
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
              name={SYMBOLS.back}
              tintColor={AttendancePalette.primary}
              size={20}
            />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>TASK QUERY</Text>
            <Text style={styles.title}>{task.id}</Text>
          </View>
          {query.status === 'Open' && myRole === 'admin' && onMarkResolved ? (
            <Pressable
              onPress={onMarkResolved}
              style={({ pressed }) => [styles.resolveButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Mark query resolved">
              <Text style={styles.resolveButtonText}>Mark resolved</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.statusBar}>
          <View style={[styles.statusChip, query.status === 'Open' ? styles.statusChipOpen : styles.statusChipResolved]}>
            <Text style={styles.statusChipText}>{query.status}</Text>
          </View>
        </View>

        {ordered.length > 0 ? (
          ordered.map((message, index) => {
            const previous = ordered[index - 1];
            const showDate =
              index === 0 || messageDateKey(message.createdAtISO) !== messageDateKey(previous.createdAtISO);
            const isMine = message.senderRole === myRole;
            return (
              <View key={message.id} style={styles.bubbleRow}>
                {showDate ? (
                  <View style={styles.dateSeparator}>
                    <Text style={styles.dateText}>{formatMessageDate(message.createdAtISO)}</Text>
                  </View>
                ) : null}
                <View style={[styles.bubble, isMine && styles.bubbleMine, !isMine && styles.bubbleTheirs]}>
                  {!isMine ? (
                    <Text style={[styles.bubbleSender, isMine && styles.bubbleMineSender]}>{message.senderName}</Text>
                  ) : null}
                  <Text style={[styles.bubbleText, isMine && styles.bubbleMineText]}>{message.body}</Text>
                  <Text style={[styles.bubbleTime, isMine && styles.bubbleMineTime]}>{formatMessageTime(message.createdAtISO)}</Text>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyThread}>
            <Text style={styles.emptyThreadText}>No messages yet</Text>
          </View>
        )}
      </ScrollView>

      <KeyboardAvoidingView
        style={styles.composerWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Type a question…"
            placeholderTextColor={AttendancePalette.secondaryText}
            style={[styles.input, { maxHeight: 88 }]}
            multiline
            textAlignVertical="top"
            accessibilityLabel="Query message"
          />
          <Pressable
            onPress={pressSend}
            disabled={!draft.trim()}
            style={({ pressed }) => [styles.sendButton, !draft.trim() && styles.sendButtonDisabled, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Send message">
            <SymbolView
              name={SYMBOLS.send}
              tintColor={AttendancePalette.card}
              size={16}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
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
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  resolveButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: AttendancePalette.tint,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  resolveButtonText: {
    color: AttendancePalette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  statusBar: {
    marginTop: 10,
    gap: 10,
  },
  statusChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusChipOpen: {
    backgroundColor: AttendancePalette.lateTint,
    borderColor: AttendancePalette.late,
  },
  statusChipResolved: {
    backgroundColor: AttendancePalette.presentTint,
    borderColor: AttendancePalette.present,
  },
  statusChipText: {
    color: AttendancePalette.text,
    fontSize: 12,
    fontWeight: '700',
  },
  dateSeparator: {
    alignSelf: 'center',
    marginVertical: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: AttendancePalette.neutralTint,
  },
  dateText: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '600',
  },
  bubbleRow: {
    marginVertical: 4,
  },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: AttendancePalette.primary,
  },
  bubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: AttendancePalette.neutralTint,
  },
  bubbleSender: {
    color: AttendancePalette.secondaryText,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  bubbleMineSender: { color: AttendancePalette.secondaryText },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleMineText: { color: AttendancePalette.onPrimary },
  bubbleTime: {
    marginTop: 4,
    alignSelf: 'flex-end',
    color: AttendancePalette.secondaryText,
    fontSize: 11,
    fontWeight: '600',
  },
  bubbleMineTime: { color: AttendancePalette.onPrimary },
  emptyThread: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyThreadText: {
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  composerWrapper: {
    flex: 1,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.card,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    backgroundColor: AttendancePalette.background,
    color: AttendancePalette.text,
    fontSize: 14,
    textAlignVertical: 'center',
  },
  sendButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: AttendancePalette.primary,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.82,
  },
});
