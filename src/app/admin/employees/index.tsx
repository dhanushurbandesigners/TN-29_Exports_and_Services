import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AttendancePalette } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

type EmployeeFilter = 'All' | 'Active' | 'Inactive';

const FILTERS: EmployeeFilter[] = ['All', 'Active', 'Inactive'];

export default function AdminEmployeesScreen() {
  const employees = useAppStore((state) => state.employees);
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<EmployeeFilter>('All');

  const filteredEmployees = useMemo(() => {
    const search = query.trim().toLowerCase();
    return employees
      .filter((employee) => {
        if (filter === 'Active' && !employee.isActive) return false;
        if (filter === 'Inactive' && employee.isActive) return false;
        if (!search) return true;
        return [
          employee.name,
          employee.employeeId,
          employee.department,
          employee.designation,
          employee.email,
        ].some((value) => value.toLowerCase().includes(search));
      })
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [employees, filter, query]);

  if (!hasHydrated) {
    return (
      <SafeAreaView style={styles.loadingScreen} edges={['top', 'left', 'right']}>
        <ActivityIndicator color={AttendancePalette.primary} size="large" />
        <Text style={styles.loadingText}>Loading employee records…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>ADMINISTRATION</Text>
          <Text style={styles.title}>Employees</Text>
          <Text style={styles.subtitle}>Manage employee records and access.</Text>
        </View>
        <Pressable
          onPress={() => router.push('/admin/employees/form')}
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Add employee">
          <Text style={styles.addButtonText}>+ Add</Text>
        </Pressable>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryCount}>{employees.length}</Text>
        <Text style={styles.summaryLabel}>Employee records</Text>
        <Text style={styles.summaryMeta}>
          {employees.filter((employee) => employee.isActive).length} active
        </Text>
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search name, ID, department or email"
        placeholderTextColor={AttendancePalette.secondaryText}
        style={styles.searchInput}
        accessibilityLabel="Search employee records"
        returnKeyType="search"
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />

      <View style={styles.filters} accessibilityRole="tablist">
        {FILTERS.map((item) => {
          const selected = filter === item;
          return (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[styles.filterButton, selected && styles.filterButtonSelected]}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={`${item} employee records`}>
              <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filteredEmployees}
        keyExtractor={(employee) => employee.key}
        style={styles.list}
        contentContainerStyle={styles.listContent}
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
            style={({ pressed }) => [styles.employeeCard, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.employeeId}, ${item.isActive ? 'active' : 'inactive'}`}>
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
                <View
                  style={[
                    styles.statusBadge,
                    item.isActive ? styles.activeBadge : styles.inactiveBadge,
                  ]}>
                  <Text
                    style={[
                      styles.statusText,
                      item.isActive ? styles.activeText : styles.inactiveText,
                    ]}>
                    {item.isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
              <Text style={styles.employeeMeta} numberOfLines={1}>
                {item.employeeId} · {item.department}
              </Text>
              <Text style={styles.employeeEmail} numberOfLines={1}>
                {item.email}
              </Text>
            </View>
            <Text style={styles.chevron} accessibilityElementsHidden>
              ›
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No employees found</Text>
            <Text style={styles.emptyMessage}>
              Adjust the search or status filter and try again.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function EmployeeSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AttendancePalette.background,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: AttendancePalette.background,
  },
  loadingText: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    color: AttendancePalette.primary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    marginTop: 3,
    color: AttendancePalette.text,
    fontSize: 25,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 3,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
  },
  addButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 15,
    borderRadius: 13,
    backgroundColor: AttendancePalette.primary,
  },
  addButtonText: {
    color: AttendancePalette.card,
    fontSize: 15,
    fontWeight: '700',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 9,
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 14,
    borderRadius: 15,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  summaryCount: {
    color: AttendancePalette.primary,
    fontSize: 23,
    fontWeight: '700',
  },
  summaryLabel: {
    flex: 1,
    color: AttendancePalette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  summaryMeta: {
    color: AttendancePalette.present,
    fontSize: 13,
    fontWeight: '600',
  },
  searchInput: {
    minHeight: 48,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    borderRadius: 13,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    color: AttendancePalette.text,
    fontSize: 15,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 13,
    paddingBottom: 8,
  },
  filterButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: AttendancePalette.neutralTint,
  },
  filterButtonSelected: {
    backgroundColor: AttendancePalette.primary,
  },
  filterText: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  filterTextSelected: {
    color: AttendancePalette.card,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 100,
  },
  employeeCard: {
    minHeight: 86,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 15,
    backgroundColor: AttendancePalette.card,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
  },
  employeeAvatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: AttendancePalette.tint,
  },
  employeeInitials: {
    color: AttendancePalette.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  employeeCopy: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  employeeName: {
    flex: 1,
    color: AttendancePalette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  activeBadge: {
    backgroundColor: AttendancePalette.presentTint,
  },
  inactiveBadge: {
    backgroundColor: AttendancePalette.neutralTint,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  activeText: {
    color: AttendancePalette.present,
  },
  inactiveText: {
    color: AttendancePalette.secondaryText,
  },
  employeeMeta: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  employeeEmail: {
    color: AttendancePalette.secondaryText,
    fontSize: 13,
  },
  chevron: {
    color: AttendancePalette.secondaryText,
    fontSize: 24,
  },
  separator: {
    height: 9,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 42,
  },
  emptyTitle: {
    color: AttendancePalette.text,
    fontSize: 17,
    fontWeight: '700',
  },
  emptyMessage: {
    marginTop: 6,
    color: AttendancePalette.secondaryText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
});
