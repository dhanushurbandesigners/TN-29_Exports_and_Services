import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ThemeColors } from '@/constants/theme';

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

const CALENDAR_ICON = {
  ios: 'calendar',
  android: 'calendar_today',
  web: 'calendar_today',
} as const;

const CHEVRON_LEFT = {
  ios: 'chevron.left',
  android: 'chevron_left',
  web: 'chevron_left',
} as const;

const CHEVRON_RIGHT = {
  ios: 'chevron.right',
  android: 'chevron_right',
  web: 'chevron_right',
} as const;

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

export function formatDisplayDate(value: string): string {
  const parsed = parseLocalDate(value);
  if (!parsed) return '';
  return `${parsed.getDate()} ${MONTH_SHORT[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

function clampDate(date: Date, minimumDate?: Date, maximumDate?: Date): Date {
  const day = startOfLocalDay(date);
  if (minimumDate) {
    const min = startOfLocalDay(minimumDate);
    if (day < min) return min;
  }
  if (maximumDate) {
    const max = startOfLocalDay(maximumDate);
    if (day > max) return max;
  }
  return day;
}

function isDateDisabled(date: Date, minimumDate?: Date, maximumDate?: Date): boolean {
  const day = startOfLocalDay(date);
  if (minimumDate && day < startOfLocalDay(minimumDate)) return true;
  if (maximumDate && day > startOfLocalDay(maximumDate)) return true;
  return false;
}

export type DateFieldProps = {
  label: string;
  value: string;
  onChange: (dateKey: string) => void;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  disabled?: boolean;
  allowClear?: boolean;
  accessibilityLabel?: string;
};

export function DateField({
  label,
  value,
  onChange,
  placeholder = 'Select date',
  minimumDate,
  maximumDate,
  disabled = false,
  allowClear = false,
  accessibilityLabel,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const parsedValue = useMemo(() => parseLocalDate(value), [value]);
  const initialDate = useMemo(
    () => clampDate(parsedValue ?? new Date(), minimumDate, maximumDate),
    [maximumDate, minimumDate, parsedValue],
  );
  const [draftDate, setDraftDate] = useState<Date>(initialDate);
  const [viewMonth, setViewMonth] = useState<Date>(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  );

  const displayText = formatDisplayDate(value);

  function openPicker() {
    if (disabled) return;
    const base = clampDate(parsedValue ?? new Date(), minimumDate, maximumDate);
    setDraftDate(base);
    setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setOpen(true);
  }

  function handleNativeChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (Platform.OS === 'android') {
      setOpen(false);
      if (event.type === 'set' && selectedDate) {
        const clamped = clampDate(selectedDate, minimumDate, maximumDate);
        onChange(toLocalDateKey(clamped));
      }
      return;
    }

    if (selectedDate) {
      setDraftDate(clampDate(selectedDate, minimumDate, maximumDate));
    }
  }

  function confirmDraft() {
    onChange(toLocalDateKey(clampDate(draftDate, minimumDate, maximumDate)));
    setOpen(false);
  }

  function clearDate() {
    onChange('');
    setOpen(false);
  }

  const webCalendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: 42 }, (_, index) => {
      const dayNumber = index - firstWeekday + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) return null;
      return new Date(year, month, dayNumber);
    });
  }, [viewMonth]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={openPicker}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel ?? `${label}${displayText ? `, ${displayText}` : ''}`
        }
        style={({ pressed }) => [
          styles.field,
          disabled && styles.fieldDisabled,
          pressed && !disabled && styles.fieldPressed,
        ]}>
        <Text
          numberOfLines={1}
          style={[styles.valueText, !displayText && styles.placeholderText]}>
          {displayText || placeholder}
        </Text>
        <SymbolView
          name={CALENDAR_ICON}
          tintColor={ThemeColors.charcoal}
          size={18}
        />
      </Pressable>

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={initialDate}
          mode="date"
          display="calendar"
          minimumDate={minimumDate ? startOfLocalDay(minimumDate) : undefined}
          maximumDate={maximumDate ? startOfLocalDay(maximumDate) : undefined}
          onChange={handleNativeChange}
          positiveButton={{ label: 'Select', textColor: ThemeColors.charcoal }}
          negativeButton={{ label: 'Cancel', textColor: ThemeColors.secondaryText }}
        />
      ) : null}

      {open && Platform.OS === 'ios' ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}
          statusBarTranslucent>
          <View style={styles.modalBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
            <View style={styles.modalSheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>{label}</Text>
                {allowClear && value ? (
                  <Pressable onPress={clearDate} accessibilityRole="button">
                    <Text style={styles.clearLink}>Clear</Text>
                  </Pressable>
                ) : null}
              </View>
              <DateTimePicker
                value={draftDate}
                mode="date"
                display="inline"
                minimumDate={minimumDate ? startOfLocalDay(minimumDate) : undefined}
                maximumDate={maximumDate ? startOfLocalDay(maximumDate) : undefined}
                onChange={handleNativeChange}
                accentColor={ThemeColors.charcoal}
                themeVariant="light"
              />
              <View style={styles.sheetFooter}>
                <Pressable
                  onPress={() => setOpen(false)}
                  style={styles.cancelButton}
                  accessibilityRole="button">
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={confirmDraft}
                  style={styles.confirmButton}
                  accessibilityRole="button">
                  <Text style={styles.confirmButtonText}>Done</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}

      {open && Platform.OS === 'web' ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}
          statusBarTranslucent>
          <View style={styles.modalBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
            <View style={styles.webCalendarCard}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>{label}</Text>
                {allowClear && value ? (
                  <Pressable onPress={clearDate} accessibilityRole="button">
                    <Text style={styles.clearLink}>Clear</Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.webMonthBar}>
                <Pressable
                  onPress={() =>
                    setViewMonth(
                      (current) => new Date(current.getFullYear(), current.getMonth() - 1, 1),
                    )
                  }
                  style={styles.monthArrowButton}
                  accessibilityRole="button"
                  accessibilityLabel="Previous month">
                  <SymbolView name={CHEVRON_LEFT} tintColor={ThemeColors.charcoal} size={16} />
                </Pressable>
                <Text style={styles.webMonthLabel}>
                  {MONTH_FULL[viewMonth.getMonth()]} {viewMonth.getFullYear()}
                </Text>
                <Pressable
                  onPress={() =>
                    setViewMonth(
                      (current) => new Date(current.getFullYear(), current.getMonth() + 1, 1),
                    )
                  }
                  style={styles.monthArrowButton}
                  accessibilityRole="button"
                  accessibilityLabel="Next month">
                  <SymbolView name={CHEVRON_RIGHT} tintColor={ThemeColors.charcoal} size={16} />
                </Pressable>
              </View>

              <View style={styles.webWeekdayRow}>
                {WEEKDAYS.map((day) => (
                  <Text key={day} style={styles.webWeekdayText}>
                    {day}
                  </Text>
                ))}
              </View>

              <View style={styles.webGrid}>
                {webCalendarCells.map((cellDate, index) => {
                  if (!cellDate) {
                    return <View key={`empty-${index}`} style={styles.webCell} />;
                  }
                  const cellKey = toLocalDateKey(cellDate);
                  const isSelected = cellKey === toLocalDateKey(draftDate);
                  const isCellDisabled = isDateDisabled(cellDate, minimumDate, maximumDate);

                  return (
                    <Pressable
                      key={cellKey}
                      disabled={isCellDisabled}
                      onPress={() => {
                        onChange(cellKey);
                        setOpen(false);
                      }}
                      style={[
                        styles.webCell,
                        isSelected && styles.webCellSelected,
                        isCellDisabled && styles.webCellDisabled,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={formatDisplayDate(cellKey)}
                      accessibilityState={{ selected: isSelected, disabled: isCellDisabled }}>
                      <Text
                        style={[
                          styles.webCellText,
                          isSelected && styles.webCellTextSelected,
                          isCellDisabled && styles.webCellTextDisabled,
                        ]}>
                        {cellDate.getDate()}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.sheetFooter}>
                <Pressable
                  onPress={() => setOpen(false)}
                  style={styles.cancelButton}
                  accessibilityRole="button">
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
  },
  label: {
    marginBottom: 7,
    color: ThemeColors.charcoal,
    fontSize: 13,
    fontWeight: '600',
  },
  field: {
    minHeight: 48,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.card,
  },
  fieldDisabled: {
    opacity: 0.5,
  },
  fieldPressed: {
    opacity: 0.85,
  },
  valueText: {
    flex: 1,
    color: ThemeColors.charcoal,
    fontSize: 14,
    fontWeight: '500',
  },
  placeholderText: {
    color: ThemeColors.secondaryText,
    fontWeight: '400',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: ThemeColors.scrim,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 380,
    padding: 18,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  webCalendarCard: {
    width: '100%',
    maxWidth: 360,
    padding: 18,
    borderRadius: 16,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    color: ThemeColors.charcoal,
    fontSize: 16,
    fontWeight: '700',
  },
  clearLink: {
    color: ThemeColors.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  webMonthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthArrowButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: ThemeColors.neutralTint,
  },
  webMonthLabel: {
    color: ThemeColors.charcoal,
    fontSize: 15,
    fontWeight: '700',
  },
  webWeekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  webWeekdayText: {
    width: '14.285%',
    textAlign: 'center',
    color: ThemeColors.secondaryText,
    fontSize: 12,
    fontWeight: '600',
  },
  webGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  webCell: {
    width: '14.285%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  webCellSelected: {
    backgroundColor: ThemeColors.lime,
  },
  webCellDisabled: {
    opacity: 0.35,
  },
  webCellText: {
    color: ThemeColors.charcoal,
    fontSize: 13,
    fontWeight: '600',
  },
  webCellTextSelected: {
    color: ThemeColors.charcoal,
    fontWeight: '700',
  },
  webCellTextDisabled: {
    color: ThemeColors.secondaryText,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelButton: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.card,
  },
  cancelButtonText: {
    color: ThemeColors.charcoal,
    fontSize: 14,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: ThemeColors.lime,
  },
  confirmButtonText: {
    color: ThemeColors.charcoal,
    fontSize: 14,
    fontWeight: '700',
  },
});
