import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AttendancePalette } from '@/constants/theme';

const LOGO = require('../../assets/images/tn29-logo.png');

export default function Index() {
  const reduceMotion = useReducedMotion();
  const logoProgress = useSharedValue(reduceMotion ? 1 : 0);
  const productNameProgress = useSharedValue(0);

  useEffect(() => {
    if (!reduceMotion) {
      logoProgress.value = withTiming(1, {
        duration: 600,
        easing: Easing.out(Easing.cubic),
      });
    }

    productNameProgress.value = withDelay(
      1000,
      withTiming(1, {
        duration: reduceMotion ? 0 : 500,
        easing: Easing.out(Easing.cubic),
      }),
    );

    const navigationTimeout = setTimeout(() => {
      router.replace('/(auth)/login');
    }, 2500);

    return () => clearTimeout(navigationTimeout);
  }, [logoProgress, productNameProgress, reduceMotion]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoProgress.value,
    transform: [{ scale: 0.94 + 0.06 * logoProgress.value }],
  }));
  const productNameStyle = useAnimatedStyle(() => ({
    opacity: productNameProgress.value,
    transform: [{ scale: 0.98 + 0.02 * productNameProgress.value }],
  }));

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Animated.Image
          source={LOGO}
          resizeMode="contain"
          accessibilityLabel="TN29 Exports & Services"
          style={[styles.logo, logoStyle]}
        />
        <Text style={styles.companyName}>Exports &amp; Services Pvt Ltd</Text>
        <Animated.Text style={[styles.productName, productNameStyle]}>
          Attendance &amp; Work Management
        </Animated.Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AttendancePalette.card,
    paddingHorizontal: 24,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 220,
    height: 220,
  },
  companyName: {
    marginTop: 16,
    color: AttendancePalette.text,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  productName: {
    marginTop: 9,
    color: AttendancePalette.secondaryText,
    fontSize: 15,
    textAlign: 'center',
  },
});
