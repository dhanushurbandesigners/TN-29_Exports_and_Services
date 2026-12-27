import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { AttendancePalette } from '@/constants/theme';
import { MotionPressable } from '@/components/employee/employee-home-ui';

export function EmployeeWorkspaceState({
  loading,
  onBack,
}: {
  loading: boolean;
  onBack?: () => void;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.content}>
        {onBack ? (
          <MotionPressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.backButton}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              tintColor={AttendancePalette.dark}
              size={20}
            />
          </MotionPressable>
        ) : null}
        <View style={styles.stateContent}>
          {loading ? <ActivityIndicator color={AttendancePalette.primary} /> : null}
          <Text style={styles.message}>
            {onBack
              ? loading ? 'Loading' : 'Unavailable'
              : loading ? 'Loading your workspace…' : 'Employee information is unavailable.'}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: AttendancePalette.ivory,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  backButton: {
    position: 'absolute',
    top: 12,
    left: 20,
    zIndex: 1,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: AttendancePalette.card,
  },
  stateContent: {
    alignItems: 'center',
    gap: 12,
  },
  message: {
    color: AttendancePalette.secondaryText,
    fontSize: 15,
    textAlign: 'center',
  },
});
