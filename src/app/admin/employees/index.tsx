import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateField, formatDisplayDate } from '@/components/ui/date-field';
import { ThemeColors } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

type StatusFilter = 'All' | 'Active' | 'Inactive';
type JoiningFilter = 'Anytime' | 'Last 90 days' | 'This year' | 'Earlier';
type SortOption = 'Name' | 'ID' | 'Newest';

type FilterState = {
  department: string;
  designation: string;
  status: StatusFilter;
  joining: JoiningFilter;
  joinedAfter: string;
  sort: SortOption;
};

const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  designation: 'All',
  status: 'All',
  joining: 'Anytime',
  joinedAfter: '',
  sort: 'Name',
};

const STATUS_OPTIONS: StatusFilter[] = ['All', 'Active', 'Inactive'];
const JOINING_OPTIONS: JoiningFilter[] = ['Anytime', 'Last 90 days', 'This year', 'Earlier'];
const SORT_OPTIONS: SortOption[] = ['Name', 'ID', 'Newest'];

const SYMBOLS = {
  filter: { ios: 'line.3.horizontal.decrease.circle', android: 'tune', web: 'tune' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
} as const;

function matchesJoiningFilter(joiningDate: string, filter: JoiningFilter, now: Date): boolean {
  if (filter === 'Anytime') return true;
  const parsed = new Date(`${joiningDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;

  if (filter === 'Last 90 days') {
    const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 90);
    return parsed >= cutoff;
  }
  if (filter === 'This year') {
    return parsed.getFullYear() === now.getFullYear();
  }
  return parsed.getFullYear() < now.getFullYear();
}

export default function AdminEmployeesScreen() {
  const insets = useSafeAreaInsets();
  const employees = useAppStore((state) => state.employees);
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);

  const now = useMemo(() => new Date(), []);

  const departments = useMemo(
    () => [
      'All',
      ...Array.from(new Set(employees.map((employee) => employee.department).filter(Boolean))).sort(),
    ],
    [employees],
  );

  const designations = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set(employees.map((employee) => employee.designation).filter(Boolean)),
      ).sort(),
    ],
    [employees],
  );

  const activeCount = useMemo(
    () => employees.filter((employee) => employee.isActive).length,
    [employees],
  );

  const activeFilterChips = useMemo(() => {
    const chips: { key: keyof FilterState; label: string }[] = [];
    if (filters.department !== 'All') {
      chips.push({ key: 'department', label: filters.department });
    }
    if (filters.designation !== 'All') {
      chips.push({ key: 'designation', label: filters.designation });
    }
    if (filters.status !== 'All') {
      chips.push({ key: 'status', label: filters.status });
    }
    if (filters.joining !== 'Anytime') {
      chips.push({ key: 'joining', label: filters.joining });
    }
    if (filters.joinedAfter) {
      chips.push({
        key: 'joinedAfter',
        label: `Joined ≥ ${formatDisplayDate(filters.joinedAfter)}`,
      });
    }
    if (filters.sort !== 'Name') {
      chips.push({ key: 'sort', label: `Sort: ${filters.sort}` });
    }
    return chips;
  }, [filters]);

  const filteredEmployees = useMemo(() => {
    const search = query.trim().toLowerCase();
    return employees
      .filter((employee) => {
        if (filters.department !== 'All' && employee.department !== filters.department) {
          return false;
        }
        if (filters.designation !== 'All' && employee.designation !== filters.designation) {
          return false;
        }
        if (filters.status === 'Active' && !employee.isActive) return false;
        if (filters.status === 'Inactive' && employee.isActive) return false;
        if (!matchesJoiningFilter(employee.joiningDate, filters.joining, now)) return false;
        if (filters.joinedAfter && employee.joiningDate < filters.joinedAfter) return false;
        if (!search) return true;
        return [
          employee.name,
          employee.employeeId,
          employee.department,
          employee.designation,
          employee.email,
        ].some((value) => value.toLowerCase().includes(search));
      })
      .sort((left, right) => {
        if (filters.sort === 'ID') {
          return left.employeeId.localeCompare(right.employeeId);
        }
        if (filters.sort === 'Newest') {
          return right.joiningDate.localeCompare(left.joiningDate);
        }
        return left.name.localeCompare(right.name);
      });
  }, [employees, filters, now, query]);

  function openFilterSheet() {
    setDraftFilters(filters);
    setFilterOpen(true);
  }

  function applyFilters() {
    setFilters(draftFilters);
    setFilterOpen(false);
  }

  function clearDraftFilters() {
    setDraftFilters(DEFAULT_FILTERS);
  }

  function clearAllFilters() {
    setQuery('');
    setFilters(DEFAULT_FILTERS);
    setDraftFilters(DEFAULT_FILTERS);
  }

  function removeFilterChip(key: keyof FilterState) {
    setFilters((current) => ({
      ...current,
      [key]: DEFAULT_FILTERS[key],
    }));
  }

  if (!hasHydrated) {
    return (
      <SafeAreaView style={styles.loadingScreen} edges={['top', 'left', 'right']}>
        <StatusBar style="dark" backgroundColor={ThemeColors.background} />
        <ActivityIndicator color={ThemeColors.charcoal} size="large" />
        <Text style={styles.loadingText}>Loading employee records…</Text>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" backgroundColor={ThemeColors.background} />

      <View style={[styles.headerBlock, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Employees</Text>
          <Text style={styles.headerCount}>
            {employees.length} {employees.length === 1 ? 'person' : 'people'} · {activeCount} active
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/admin/employees/form')}
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Add employee">
          <Text style={styles.addButtonText}>+ Add</Text>
        </Pressable>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, ID or department"
          placeholderTextColor={ThemeColors.secondaryText}
          style={styles.searchInput}
          accessibilityLabel="Search employee records"
          returnKeyType="search"
          autoCapitalize="none"
          clearButtonMode="while-editing"
        />
        <Pressable
          onPress={openFilterSheet}
          style={({ pressed }) => [styles.filterTrigger, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`Filter employees, ${activeFilterChips.length} active`}>
          <SymbolView
            name={SYMBOLS.filter}
            tintColor={ThemeColors.charcoal}
            size={18}
          />
          <Text style={styles.filterTriggerText}>Filter</Text>
          {activeFilterChips.length > 0 ? (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText}>{activeFilterChips.length}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {activeFilterChips.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.activeChipsRow}
          style={styles.activeChipsScroll}>
          {activeFilterChips.map((chip) => (
            <Pressable
              key={chip.key}
              onPress={() => removeFilterChip(chip.key)}
              style={({ pressed }) => [styles.activeChip, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${chip.label} filter`}>
              <Text style={styles.activeChipText}>{chip.label}</Text>
              <SymbolView name={SYMBOLS.close} tintColor={ThemeColors.white} size={12} />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <FlatList
        data={filteredEmployees}
        keyExtractor={(employee) => employee.key}
        style={styles.list}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(96, insets.bottom + 84) },
        ]}
        ItemSeparatorComponent={EmployeeSeparator}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/admin/employees/[employeeKey]',
                params: { employeeKey: item.key },
              })
            }
            style={({ pressed }) => [styles.employeeRow, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.employeeId}, ${item.department}`}>
            <View style={styles.employeeAvatar}>
              <Text style={styles.employeeInitials}>
                {item.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase() ?? '')
                  .join('')}
              </Text>
            </View>
            <View style={styles.employeeCopy}>
              <View style={styles.nameRow}>
                <Text style={styles.employeeName} numberOfLines={1}>
                  {item.name}
                </Text>
                {!item.isActive ? (
                  <View style={styles.inactiveBadge}>
                    <Text style={styles.inactiveText}>Inactive</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.employeeMeta} numberOfLines={1}>
                {item.employeeId} · {item.department}
              </Text>
            </View>
            <SymbolView name={SYMBOLS.chevron} tintColor={ThemeColors.secondaryText} size={16} />
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No one matches</Text>
            <Pressable
              onPress={clearAllFilters}
              style={({ pressed }) => [styles.clearEmptyButton, pressed && styles.pressed]}
              accessibilityRole="button">
              <Text style={styles.clearEmptyText}>Clear filters</Text>
            </Pressable>
          </View>
        }
      />

      <Modal
        visible={filterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterOpen(false)}
        statusBarTranslucent>
        <View style={styles.sheetBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFilterOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filter &amp; sort</Text>
              <Pressable
                onPress={() => setFilterOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close filters"
                style={styles.sheetClose}>
                <SymbolView name={SYMBOLS.close} tintColor={ThemeColors.charcoal} size={18} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetScroll}>
              <FilterSection
                label="Department"
                options={departments}
                selected={draftFilters.department}
                onSelect={(department) =>
                  setDraftFilters((current) => ({ ...current, department }))
                }
              />
              <FilterSection
                label="Designation"
                options={designations}
                selected={draftFilters.designation}
                onSelect={(designation) =>
                  setDraftFilters((current) => ({ ...current, designation }))
                }
              />
              <FilterSection
                label="Status"
                options={STATUS_OPTIONS}
                selected={draftFilters.status}
                onSelect={(status) =>
                  setDraftFilters((current) => ({ ...current, status }))
                }
              />
              <FilterSection
                label="Joining date"
                options={JOINING_OPTIONS}
                selected={draftFilters.joining}
                onSelect={(joining) =>
                  setDraftFilters((current) => ({ ...current, joining }))
                }
              />
              <DateField
                label="Joined on or after"
                value={draftFilters.joinedAfter}
                maximumDate={now}
                allowClear
                onChange={(joinedAfter) =>
                  setDraftFilters((current) => ({ ...current, joinedAfter }))
                }
              />
              <FilterSection
                label="Sort"
                options={SORT_OPTIONS}
                selected={draftFilters.sort}
                onSelect={(sort) =>
                  setDraftFilters((current) => ({ ...current, sort }))
                }
              />
            </ScrollView>

            <View style={styles.sheetFooter}>
              <Pressable
                onPress={clearDraftFilters}
                style={({ pressed }) => [styles.clearAllButton, pressed && styles.pressed]}
                accessibilityRole="button">
                <Text style={styles.clearAllText}>Clear all</Text>
              </Pressable>
              <Pressable
                onPress={applyFilters}
                style={({ pressed }) => [styles.applyButton, pressed && styles.pressed]}
                accessibilityRole="button">
                <Text style={styles.applyText}>Apply</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function FilterSection<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: T[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterGroupLabel}>{label}</Text>
      <View style={styles.filterChipsWrap}>
        {options.map((option) => {
          const isSelected = selected === option;
          return (
            <Pressable
              key={option}
              onPress={() => onSelect(option)}
              style={[styles.sheetChip, isSelected && styles.sheetChipSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}>
              <Text style={[styles.sheetChipText, isSelected && styles.sheetChipTextSelected]}>
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function EmployeeSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: ThemeColors.background,
  },
  loadingText: {
    color: ThemeColors.secondaryText,
    fontSize: 15,
  },
  headerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: ThemeColors.background,
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: ThemeColors.charcoal,
    fontSize: 26,
    fontWeight: '700',
  },
  headerCount: {
    color: ThemeColors.secondaryText,
    fontSize: 14,
    fontWeight: '500',
  },
  addButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: ThemeColors.lime,
  },
  addButtonText: {
    color: ThemeColors.charcoal,
    fontSize: 14,
    fontWeight: '700',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    color: ThemeColors.text,
    fontSize: 14,
  },
  filterTrigger: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  filterTriggerText: {
    color: ThemeColors.charcoal,
    fontSize: 13,
    fontWeight: '600',
  },
  filterCountBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: ThemeColors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: {
    color: ThemeColors.charcoal,
    fontSize: 11,
    fontWeight: '700',
  },
  activeChipsScroll: {
    flexGrow: 0,
  },
  activeChipsRow: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 8,
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: ThemeColors.charcoal,
  },
  activeChipText: {
    color: ThemeColors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  employeeRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  employeeAvatar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: ThemeColors.border,
  },
  employeeInitials: {
    color: ThemeColors.charcoal,
    fontSize: 14,
    fontWeight: '700',
  },
  employeeCopy: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  employeeName: {
    flexShrink: 1,
    color: ThemeColors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  inactiveBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: ThemeColors.neutralTint,
  },
  inactiveText: {
    color: ThemeColors.secondaryText,
    fontSize: 11,
    fontWeight: '600',
  },
  employeeMeta: {
    color: ThemeColors.secondaryText,
    fontSize: 13,
  },
  separator: {
    height: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
    gap: 12,
  },
  emptyTitle: {
    color: ThemeColors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  clearEmptyButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: ThemeColors.charcoal,
  },
  clearEmptyText: {
    color: ThemeColors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: ThemeColors.scrim,
  },
  sheet: {
    maxHeight: '82%',
    paddingTop: 18,
    paddingHorizontal: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: ThemeColors.card,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: ThemeColors.border,
  },
  sheetTitle: {
    color: ThemeColors.charcoal,
    fontSize: 18,
    fontWeight: '700',
  },
  sheetClose: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: ThemeColors.neutralTint,
  },
  sheetScroll: {
    paddingVertical: 16,
    gap: 18,
  },
  filterGroup: {
    gap: 8,
  },
  filterGroupLabel: {
    color: ThemeColors.charcoal,
    fontSize: 13,
    fontWeight: '700',
  },
  filterChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sheetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: ThemeColors.neutralTint,
  },
  sheetChipSelected: {
    backgroundColor: ThemeColors.charcoal,
  },
  sheetChipText: {
    color: ThemeColors.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  sheetChipTextSelected: {
    color: ThemeColors.white,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: ThemeColors.border,
  },
  clearAllButton: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: ThemeColors.card,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  clearAllText: {
    color: ThemeColors.charcoal,
    fontSize: 14,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: ThemeColors.charcoal,
  },
  applyText: {
    color: ThemeColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
